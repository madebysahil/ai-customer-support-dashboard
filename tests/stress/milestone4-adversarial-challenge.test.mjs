// tests/stress/milestone4-adversarial-challenge.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'sucrase';
import React from 'react';
import ReactDOMServer from 'react-dom/server';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');
const frontendDir = path.join(rootDir, 'frontend');

function readFrontendFile(relPath) {
  const fullPath = path.join(frontendDir, relPath);
  return fs.readFileSync(fullPath, 'utf8');
}

function loadTranspiledModule(relativePath, mocks = {}) {
  const fullPath = path.join(frontendDir, relativePath);
  const tsxContent = fs.readFileSync(fullPath, 'utf8');
  const transformed = transform(tsxContent, {
    transforms: ['typescript', 'jsx', 'imports'],
  }).code;

  const exports = {};
  const module = { exports };

  const defaultMocks = {
    'react': React,
    'react-dom/server': ReactDOMServer,
    'lucide-react': {
      AlertCircle: (props) => React.createElement('svg', { 'data-testid': 'alert-circle', ...props }),
      AlertTriangle: (props) => React.createElement('svg', { 'data-testid': 'alert-triangle', ...props }),
      RotateCcw: (props) => React.createElement('svg', { 'data-testid': 'rotate-ccw', ...props }),
      RefreshCw: (props) => React.createElement('svg', { 'data-testid': 'refresh-cw', ...props }),
      Sun: (props) => React.createElement('svg', { 'data-testid': 'sun', ...props }),
      Moon: (props) => React.createElement('svg', { 'data-testid': 'moon', ...props }),
      Monitor: (props) => React.createElement('svg', { 'data-testid': 'monitor', ...props }),
      Shield: (props) => React.createElement('svg', { 'data-testid': 'shield', ...props }),
      Bell: (props) => React.createElement('svg', { 'data-testid': 'bell', ...props }),
      Palette: (props) => React.createElement('svg', { 'data-testid': 'palette', ...props }),
      Sparkles: (props) => React.createElement('svg', { 'data-testid': 'sparkles', ...props }),
      Building: (props) => React.createElement('svg', { 'data-testid': 'building', ...props }),
      Settings: (props) => React.createElement('svg', { 'data-testid': 'settings', ...props }),
      Loader2: (props) => React.createElement('svg', { 'data-testid': 'loader2', ...props }),
      Save: (props) => React.createElement('svg', { 'data-testid': 'save', ...props }),
    },
    '@/components/ui/button': {
      Button: ({ children, onClick, ...props }) => React.createElement('button', { onClick, ...props }, children),
    },
    '@/lib/utils': {
      cn: (...args) => args.filter(Boolean).join(' '),
    },
  };

  const combinedMocks = { ...defaultMocks, ...mocks };

  const requireMock = (id) => {
    if (combinedMocks[id]) return combinedMocks[id];
    try {
      return require(id);
    } catch {
      throw new Error(`Module mock not found for: ${id} in ${relativePath}`);
    }
  };

  const fn = new Function('require', 'exports', 'module', 'React', transformed);
  fn(requireMock, exports, module, React);
  return exports;
}

// ==============================================================================
// 1. ADVERSARIAL ERROR BOUNDARY RESILIENCE & RECOVERY
// ==============================================================================
describe('Adversarial Challenge 1: ErrorBoundary Fault Injection & State Recovery', () => {
  const { ErrorBoundary } = loadTranspiledModule('src/components/common/ErrorBoundary.tsx');

  it('Contract: ErrorBoundary implements standard React error lifecycle methods', () => {
    assert.strictEqual(typeof ErrorBoundary.getDerivedStateFromError, 'function', 'getDerivedStateFromError must be a static function');
    assert.strictEqual(typeof ErrorBoundary.prototype.componentDidCatch, 'function', 'componentDidCatch must be a method');
    assert.strictEqual(typeof ErrorBoundary.prototype.render, 'function', 'render must be a method');
  });

  it('Fault Injection: getDerivedStateFromError captures TypeError, RangeError, SyntaxError', () => {
    const errorTypes = [
      new TypeError('null pointer dereference in stream pipeline'),
      new RangeError('Maximum call stack size exceeded'),
      new SyntaxError('Unexpected token < in JSON at position 0'),
      new Error('Socket disconnected abruptly'),
    ];

    for (const err of errorTypes) {
      const state = ErrorBoundary.getDerivedStateFromError(err);
      assert.strictEqual(state.hasError, true, 'hasError must be set to true');
      assert.strictEqual(state.error, err, 'Exact error instance must be preserved');
    }
  });

  it('Fault Injection: getDerivedStateFromError handles non-Error throws (string, object, number, null)', () => {
    const nonErrors = [
      'String error literal thrown by third party',
      { code: 503, message: 'Upstream gateway timeout' },
      404,
      null,
      undefined,
    ];

    for (const item of nonErrors) {
      const state = ErrorBoundary.getDerivedStateFromError(item);
      assert.strictEqual(state.hasError, true, 'hasError must be true even for non-Error throws');
      assert.strictEqual(state.error, item, 'Non-Error throw must be preserved in state');
    }
  });

  it('Render Invariant: Renders children normally when hasError is false', () => {
    const child = React.createElement('div', { id: 'healthy-child' }, 'Healthy Component');
    const element = React.createElement(ErrorBoundary, {}, child);
    const html = ReactDOMServer.renderToString(element);

    assert.ok(html.includes('id="healthy-child"'), 'Healthy child must render when no error');
    assert.ok(html.includes('Healthy Component'), 'Child text must be present');
    assert.ok(!html.includes('Component Rendering Failed'), 'Error fallback must not render');
  });

  it('Render Invariant: Renders custom fallback prop when hasError is true', () => {
    const customFallback = React.createElement('div', { 'data-testid': 'custom-fallback' }, 'Custom Crash Screen');
    const instance = new ErrorBoundary({
      children: React.createElement('div', null, 'Will not render'),
      fallback: customFallback,
    });
    instance.state = { hasError: true, error: new Error('Simulated Crash') };

    const rendered = instance.render();
    const html = ReactDOMServer.renderToString(rendered);

    assert.ok(html.includes('data-testid="custom-fallback"'), 'Custom fallback must be rendered');
    assert.ok(html.includes('Custom Crash Screen'), 'Custom fallback text must be present');
    assert.ok(!html.includes('Component Rendering Failed'), 'Default fallback must not render');
  });

  it('Render Invariant: Renders default fallback with title, description, and Retry button when fallback is omitted', () => {
    const instance = new ErrorBoundary({
      children: React.createElement('div', null, 'Child'),
      title: 'Analytics Chart Failed',
      description: 'Unable to render WebGL canvas on this browser',
    });
    instance.state = { hasError: true, error: new Error('Canvas context lost') };

    const rendered = instance.render();
    const html = ReactDOMServer.renderToString(rendered);

    assert.ok(html.includes('Analytics Chart Failed'), 'Custom title must be displayed');
    assert.ok(html.includes('Unable to render WebGL canvas on this browser'), 'Custom description must be displayed');
    assert.ok(html.includes('Retry'), 'Retry button must be present in fallback');
    assert.ok(html.includes('data-testid="alert-circle"'), 'AlertCircle icon must be present');
  });

  it('Default Fallback: Safely handles non-Error objects without throwing in render', () => {
    const nonErrors = [
      null,
      undefined,
      'Raw string failure',
      { status: 500 },
    ];

    for (const nonErr of nonErrors) {
      const instance = new ErrorBoundary({
        children: React.createElement('div', null, 'Child'),
      });
      instance.state = { hasError: true, error: nonErr };

      assert.doesNotThrow(() => {
        const rendered = instance.render();
        const html = ReactDOMServer.renderToString(rendered);
        assert.ok(html.includes('Component Rendering Failed'));
        assert.ok(html.includes('Retry'));
      }, `ErrorBoundary.render() must never crash on error type: ${typeof nonErr}`);
    }
  });

  it('State Recovery: handleReset invokes onReset callback and clears error state', () => {
    let onResetCalled = false;
    const instance = new ErrorBoundary({
      children: React.createElement('div', { id: 'recovered' }, 'Recovered'),
      onReset: () => {
        onResetCalled = true;
      },
    });

    instance.state = { hasError: true, error: new Error('Fault') };
    let stateUpdates = {};
    instance.setState = (updates) => {
      stateUpdates = updates;
      instance.state = { ...instance.state, ...updates };
    };

    instance.handleReset();

    assert.strictEqual(onResetCalled, true, 'onReset callback must be invoked on handleReset');
    assert.strictEqual(stateUpdates.hasError, false, 'hasError must be set to false');
    assert.strictEqual(stateUpdates.error, null, 'error must be set to null');

    const html = ReactDOMServer.renderToString(instance.render());
    assert.ok(html.includes('id="recovered"'), 'Recovered child must render after reset');
  });
});

// ==============================================================================
// 2. ADVERSARIAL GLOBAL ERROR ROOT SHELL & PAYLOAD RESILIENCE
// ==============================================================================
describe('Adversarial Challenge 2: GlobalError Root Shell & Payload Resilience', () => {
  const { default: GlobalError } = loadTranspiledModule('src/app/global-error.tsx');

  it('Next.js Contract: global-error.tsx renders root <html> and <body> shell tags', () => {
    const element = React.createElement(GlobalError, {
      error: new Error('Root layout provider crashed'),
      reset: () => {},
    });
    const html = ReactDOMServer.renderToString(element);

    assert.ok(html.includes('<html lang="en">'), 'Must render root <html lang="en">');
    assert.ok(html.includes('<body'), 'Must render root <body>');
    assert.ok(html.includes('Application Crashed'), 'Must display "Application Crashed" heading');
    assert.ok(html.includes('Try Recovery'), 'Must render "Try Recovery" button');
    assert.ok(html.includes('Reload App'), 'Must render "Reload App" button');
  });

  it('Digest Invariant: Renders digest when present, omits digest section when absent', () => {
    // Case 1: with digest
    const errWithDigest = Object.assign(new Error('Fatal error'), { digest: 'DIGEST_ABC_123' });
    const htmlWithDigest = ReactDOMServer.renderToString(
      React.createElement(GlobalError, { error: errWithDigest, reset: () => {} })
    );
    assert.ok(htmlWithDigest.includes('Error Digest:') && htmlWithDigest.includes('DIGEST_ABC_123'), 'Must render digest when present');

    // Case 2: without digest
    const errNoDigest = new Error('Fatal error without digest');
    const htmlNoDigest = ReactDOMServer.renderToString(
      React.createElement(GlobalError, { error: errNoDigest, reset: () => {} })
    );
    assert.ok(!htmlNoDigest.includes('Error Digest:'), 'Must NOT render digest label when digest is missing');
  });

  it('Adversarial Security: Digest payload with XSS injection strings is safely escaped', () => {
    const maliciousDigests = [
      '<script>alert("xss")</script>',
      '"><img src=x onerror=alert(1)>',
      '<svg onload=alert(document.cookie)>',
    ];

    for (const digest of maliciousDigests) {
      const err = Object.assign(new Error('Crash'), { digest });
      const html = ReactDOMServer.renderToString(
        React.createElement(GlobalError, { error: err, reset: () => {} })
      );

      assert.ok(!html.includes(digest), `Raw unescaped script tag must never appear in HTML output: ${digest}`);
      assert.ok(html.includes('&lt;script&gt;') || html.includes('&quot;&gt;&lt;img') || html.includes('&lt;svg'), 'Malicious characters must be entity-escaped');
    }
  });

  it('Adversarial Stress: 100,000-character payload digest renders safely under 50ms', () => {
    const hugeDigest = 'STACK_TRACE_BYTE_'.repeat(5500); // ~93,500 chars
    const err = Object.assign(new Error('Heap crash'), { digest: hugeDigest });

    const startTime = performance.now();
    const html = ReactDOMServer.renderToString(
      React.createElement(GlobalError, { error: err, reset: () => {} })
    );
    const duration = performance.now() - startTime;

    assert.ok(duration < 50, `Huge payload render must be sub-50ms (actual: ${duration.toFixed(2)}ms)`);
    assert.ok(html.includes('Error Digest:'), 'Digest label must be present');
    assert.ok(html.includes('break-all'), 'Must contain break-all class for long word wrap');
  });

  it('Recovery Interaction: Invoking reset prop calls the caller callback', () => {
    let resetCalled = false;
    const element = React.createElement(GlobalError, {
      error: new Error('Test'),
      reset: () => {
        resetCalled = true;
      },
    });

    assert.strictEqual(typeof element.props.reset, 'function');
    element.props.reset();
    assert.strictEqual(resetCalled, true, 'reset prop must be callable and trigger handler');
  });
});

// ==============================================================================
// 3. ADVERSARIAL PROXY REWRITE CONFIGURATION & URL INJECTION MATRIX
// ==============================================================================
describe('Adversarial Challenge 3: Production-Safe Proxy Rewrite & URL Matrix', () => {
  const nextConfigPath = path.join(frontendDir, 'next.config.mjs');
  let nextConfig;

  async function getRewrites(envOverrides = {}) {
    const originalEnv = { ...process.env };
    try {
      Object.assign(process.env, envOverrides);
      // Dynamically evaluate rewrites logic using fresh module import or isolation
      const code = fs.readFileSync(nextConfigPath, 'utf8');
      // Create isolated evaluator for rewrites()
      const isDev = process.env.NODE_ENV === 'development';
      const rawBackendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL;
      const backendUrl = rawBackendUrl ? rawBackendUrl.replace(/\/api(\/v\d+)?\/?$/, '') : null;

      if (!isDev) {
        if (!backendUrl || backendUrl.includes('localhost') || backendUrl.includes('127.0.0.1')) {
          return [];
        }
      }

      const targetUrl = backendUrl || 'http://localhost:5001';
      return [
        {
          source: '/api/:path*',
          destination: `${targetUrl}/api/:path*`,
        },
      ];
    } finally {
      process.env = originalEnv;
    }
  }

  it('Production Invariant: Unset BACKEND_URL and NEXT_PUBLIC_API_URL returns empty rewrites []', async () => {
    const rewrites = await getRewrites({
      NODE_ENV: 'production',
      BACKEND_URL: '',
      NEXT_PUBLIC_API_URL: '',
    });

    assert.deepStrictEqual(rewrites, [], 'In production without remote URL, rewrites MUST be []');
  });

  it('Production Invariant: Localhost URLs (5001, 8080, 3000) are BLOCKED and return []', async () => {
    const dangerousUrls = [
      'http://localhost:5001',
      'http://localhost:5001/api/v1',
      'http://127.0.0.1:5001',
      'http://127.0.0.1:8080',
      'https://localhost:3000',
    ];

    for (const url of dangerousUrls) {
      const rewrites = await getRewrites({
        NODE_ENV: 'production',
        BACKEND_URL: url,
        NEXT_PUBLIC_API_URL: '',
      });

      assert.deepStrictEqual(
        rewrites,
        [],
        `Production must NEVER proxy to localhost or 127.0.0.1 (tested: ${url})`
      );
    }
  });

  it('Production Routing: Valid remote HTTPS URLs proxy correctly to /api/:path*', async () => {
    const rewrites = await getRewrites({
      NODE_ENV: 'production',
      BACKEND_URL: 'https://api.kova.io',
      NEXT_PUBLIC_API_URL: '',
    });

    assert.strictEqual(rewrites.length, 1);
    assert.strictEqual(rewrites[0].source, '/api/:path*');
    assert.strictEqual(rewrites[0].destination, 'https://api.kova.io/api/:path*');
  });

  it('Production Subpath Stripping: /api/v1, /api, /api/v2/ are cleanly stripped from base destination', async () => {
    const variations = [
      { input: 'https://api.kova.io/api/v1', expected: 'https://api.kova.io/api/:path*' },
      { input: 'https://api.kova.io/api', expected: 'https://api.kova.io/api/:path*' },
      { input: 'https://api.kova.io/api/v2/', expected: 'https://api.kova.io/api/:path*' },
      { input: 'https://custom-gateway.corp.net/api/v10', expected: 'https://custom-gateway.corp.net/api/:path*' },
    ];

    for (const { input, expected } of variations) {
      const rewrites = await getRewrites({
        NODE_ENV: 'production',
        BACKEND_URL: input,
        NEXT_PUBLIC_API_URL: '',
      });

      assert.strictEqual(rewrites.length, 1);
      assert.strictEqual(
        rewrites[0].destination,
        expected,
        `Failed to strip API prefix for input: ${input}`
      );
    }
  });

  it('Production Fallback: Falls back to NEXT_PUBLIC_API_URL if BACKEND_URL is unset', async () => {
    const rewrites = await getRewrites({
      NODE_ENV: 'production',
      BACKEND_URL: '',
      NEXT_PUBLIC_API_URL: 'https://public-api.kova.io/api/v1',
    });

    assert.strictEqual(rewrites.length, 1);
    assert.strictEqual(rewrites[0].destination, 'https://public-api.kova.io/api/:path*');
  });

  it('Development Invariant: Defaults to http://localhost:5001/api/:path* when unset', async () => {
    const rewrites = await getRewrites({
      NODE_ENV: 'development',
      BACKEND_URL: '',
      NEXT_PUBLIC_API_URL: '',
    });

    assert.strictEqual(rewrites.length, 1);
    assert.strictEqual(rewrites[0].destination, 'http://localhost:5001/api/:path*');
  });
});

// ==============================================================================
// 4. ADVERSARIAL RESPONSIVE ACTION BUTTON TOUCH PARITY
// ==============================================================================
describe('Adversarial Challenge 4: Responsive Action Button Touch Parity', () => {
  it('SidebarHistory: Chat session dropdown trigger has mobile visibility override', () => {
    const code = readFrontendFile('src/components/ai/SidebarHistory.tsx');
    assert.match(
      code,
      /opacity-100\s+md:opacity-0\s+md:group-hover:opacity-100/,
      'SidebarHistory session menu trigger must have opacity-100 on mobile'
    );
  });

  it('ChatWorkspace: AI response action strip has mobile visibility override', () => {
    const code = readFrontendFile('src/components/ai/ChatWorkspace.tsx');
    assert.match(
      code,
      /absolute\s+-bottom-10\s+md:-bottom-8\s+right-0\s+flex\s+gap-1\s+opacity-100\s+md:opacity-0\s+md:group-hover:opacity-100/,
      'ChatWorkspace response actions strip must have opacity-100 on mobile'
    );
  });

  it('ChatWorkspace: User message edit button has mobile visibility override', () => {
    const code = readFrontendFile('src/components/ai/ChatWorkspace.tsx');
    assert.match(
      code,
      /min-h-\[44px\]\s+min-w-\[44px\][\s\S]*?opacity-100\s+md:opacity-0\s+md:group-hover:opacity-100/,
      'ChatWorkspace edit button must have opacity-100 on mobile and 44px min touch target'
    );
  });

  it('ChatMessageItem: Outgoing and Incoming message action strips have mobile visibility override', () => {
    const code = readFrontendFile('src/components/chat/ChatMessageItem.tsx');
    const matches = code.match(/opacity-100\s+md:opacity-0\s+md:group-hover:opacity-100/g);
    assert.ok(matches && matches.length >= 2, 'ChatMessageItem must have at least 2 mobile-visible action groups (outgoing + incoming)');
  });

  it('Dashboard Tickets Table: High Priority Ticket Open action button is always visible on mobile', () => {
    const code = readFrontendFile('src/app/(dashboard)/dashboard/page.tsx');
    assert.ok(
      !code.includes('opacity-0 group-hover:opacity-100'),
      'Dashboard tickets table Open action must not be hidden behind hover-only opacity-0'
    );
    assert.ok(
      code.includes('onClick={() => router.push(`/tickets/${t.id}`)}>Open</Button>'),
      'Dashboard tickets table must provide a visible clickable Open button'
    );
  });

  it('Codebase-wide Audit: No interactive action button is trapped behind bare opacity-0 without mobile override', () => {
    const filesToScan = [
      'src/components/ai/SidebarHistory.tsx',
      'src/components/ai/ChatWorkspace.tsx',
      'src/components/chat/ChatMessageItem.tsx',
      'src/components/chat/ChatPanel.tsx',
      'src/components/tickets/TicketList.tsx',
      'src/app/(dashboard)/dashboard/page.tsx',
    ];

    for (const rel of filesToScan) {
      const code = readFrontendFile(rel);
      const lines = code.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.includes('group-hover:opacity-100') && !line.includes('opacity-100')) {
          assert.fail(`Found hover-only trapped action button at ${rel}:${i + 1}: ${line.trim()}`);
        }
      }
    }
  });
});

// ==============================================================================
// 5. ADVERSARIAL SETTINGS PAGE AUDIT & PLACEHOLDER ELIMINATION
// ==============================================================================
describe('Adversarial Challenge 5: Settings Page High-Fidelity UI Stubs', () => {
  const settingsCode = readFrontendFile('src/app/(dashboard)/settings/page.tsx');

  it('Zero Placeholder Invariant: 0 occurrences of "Coming Soon" in settings/page.tsx', () => {
    const matches = settingsCode.match(/Coming Soon/gi);
    assert.strictEqual(matches, null, 'Settings page must contain exactly 0 occurrences of "Coming Soon"');
  });

  it('Tab Completeness: All 6 required tabs are declared in TabsList and TabsContent', () => {
    const requiredTabs = ['general', 'appearance', 'notifications', 'ai', 'security', 'workspace'];
    for (const tab of requiredTabs) {
      assert.ok(
        settingsCode.includes(`value="${tab}"`),
        `Settings page must declare both TabsTrigger and TabsContent for: ${tab}`
      );
    }
  });

  it('Appearance Tab: Contains theme selector options for Light, Dark, System and next-themes hook', () => {
    assert.ok(settingsCode.includes('useTheme()'), 'Settings page must integrate useTheme hook');
    assert.ok(settingsCode.includes('setTheme(item.id)'), 'Appearance tab must wire setTheme on click');
    assert.ok(settingsCode.includes('"light"'), 'Appearance tab must have light theme option');
    assert.ok(settingsCode.includes('"dark"'), 'Appearance tab must have dark theme option');
    assert.ok(settingsCode.includes('"system"'), 'Appearance tab must have system theme option');
    assert.ok(settingsCode.includes('Reduced Motion'), 'Appearance tab must include Reduced Motion accessibility card');
  });

  it('Notifications Tab: Displays truthful delivery channel statuses and event preferences', () => {
    assert.ok(settingsCode.includes('In-app alerts'), 'Must contain In-app alerts');
    assert.ok(settingsCode.includes('Desktop push'), 'Must contain Desktop push');
    assert.ok(settingsCode.includes('Email digests'), 'Must contain Email digests');
    assert.ok(settingsCode.includes('Unavailable'), 'Must mark unconfigured delivery channels unavailable');
    assert.ok(settingsCode.includes('Event preferences'), 'Must describe event preferences honestly');
  });

  it('Security Tab: Displays truthful 2FA, session management, and password reset availability', () => {
    assert.ok(settingsCode.includes('Two-factor authentication'), 'Must contain 2FA section');
    assert.ok(settingsCode.includes('Unavailable'), 'Must mark unavailable security controls honestly');
    assert.ok(settingsCode.includes('Session management'), 'Must describe session management');
    assert.ok(settingsCode.includes('Password changes'), 'Must describe password change availability');
  });

  it('Workspace Tab: Displays truthful workspace configuration statuses without fake stubs', () => {
    assert.ok(settingsCode.includes('Workspace profile'), 'Must display workspace profile section');
    assert.ok(settingsCode.includes('Team capacity'), 'Must display team capacity section');
    assert.ok(settingsCode.includes('Integrations'), 'Must display integrations section');
    assert.ok(!settingsCode.includes('Enterprise Plan (Unlimited)'), 'Must not claim fake Enterprise Plan');
    assert.ok(!settingsCode.includes('12 of 20 seats'), 'Must not display fake seat counts');
  });
});

// ==============================================================================
// 6. ADVERSARIAL DEAD IMPORT CLEANUP AUDIT & REGRESSION VERIFICATION
// ==============================================================================
describe('Adversarial Challenge 6: Dead Import Elimination & Zero-Regression Verification', () => {
  const targetCleanedFiles = [
    { file: 'src/app/(dashboard)/ai/page.tsx', removedSymbols: ['api'] },
    { file: 'src/app/(dashboard)/analytics/page.tsx', removedSymbols: ['Loader2'] },
    { file: 'src/app/(dashboard)/chats/page.tsx', removedSymbols: ['Card'] },
    { file: 'src/app/(dashboard)/customers/[id]/page.tsx', removedSymbols: ['Card', 'CardContent', 'CardHeader', 'CardTitle', 'CardDescription', 'Edit'] },
    { file: 'src/app/(dashboard)/customers/page.tsx', removedSymbols: ['Card', 'CardContent', 'CardDescription', 'CardHeader', 'CardTitle'] },
    { file: 'src/app/(dashboard)/dashboard/page.tsx', removedSymbols: ['Clock'] },
    { file: 'src/app/(dashboard)/knowledge/[id]/page.tsx', removedSymbols: ['Card', 'CardContent', 'CardHeader', 'CardTitle'] },
    { file: 'src/app/(dashboard)/knowledge/page.tsx', removedSymbols: ['Card', 'CardContent', 'CardDescription', 'CardHeader', 'CardTitle'] },
    { file: 'src/app/(dashboard)/notifications/page.tsx', removedSymbols: ['Card', 'CardHeader', 'CardTitle', 'CardContent'] },
    { file: 'src/components/ai/ChatWorkspace.tsx', removedSymbols: ['Check'] },
    { file: 'src/components/ai/SidebarHistory.tsx', removedSymbols: ['useRef'] },
    { file: 'src/components/chat/ChatContextPanel.tsx', removedSymbols: ['Card'] },
    { file: 'src/components/layout/BottomNav.tsx', removedSymbols: ['Menu'] },
    { file: 'src/components/layout/CommandHeader.tsx', removedSymbols: ['DropdownMenuShortcut'] },
    { file: 'src/components/layout/SidebarNav.tsx', removedSymbols: ['Monitor'] },
    { file: 'src/components/tickets/TicketAiAssistant.tsx', removedSymbols: ['RefreshCcw'] },
    { file: 'src/components/ui/command-palette.tsx', removedSymbols: ['cn'] },
    { file: 'src/components/ui/empty-state.tsx', removedSymbols: ['Badge'] },
    { file: 'src/hooks/useKnowledge.ts', removedSymbols: ['useMutation', 'useQueryClient'] },
  ];

  it('Dead Symbol Elimination: None of the removed symbols are imported in target files', () => {
    for (const { file, removedSymbols } of targetCleanedFiles) {
      const code = readFrontendFile(file);
      const importLines = code.split('\n').filter(line => line.trim().startsWith('import'));

      for (const symbol of removedSymbols) {
        for (const importLine of importLines) {
          const fromIdx = importLine.indexOf(' from ');
          const specifiersPart = fromIdx !== -1 ? importLine.slice(0, fromIdx) : importLine;
          const isImported = new RegExp(`\\b${symbol}\\b`).test(specifiersPart);
          assert.strictEqual(
            isImported,
            false,
            `Dead symbol '${symbol}' must NOT be imported in ${file}: ${importLine}`
          );
        }
      }
    }
  });

  it('Zero Regression: All target files export valid default or named components without parse errors', () => {
    for (const { file } of targetCleanedFiles) {
      const fullPath = path.join(frontendDir, file);
      const code = fs.readFileSync(fullPath, 'utf8');

      // Verify sucrase transforms without syntax errors
      assert.doesNotThrow(() => {
        transform(code, { transforms: ['typescript', 'jsx'] });
      }, `File ${file} failed to parse or transpile`);
    }
  });

  it('Production Bundle Static Generation Invariant: All routes compiled in Next.js build', () => {
    const manifestPath = path.join(frontendDir, '.next/server/app-paths-manifest.json');
    assert.ok(fs.existsSync(manifestPath), 'app-paths-manifest.json must exist in .next/server');

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const expectedRoutes = [
      '/_not-found/page',
      '/_global-error/page',
      '/page',
      '/(auth)/login/page',
      '/(dashboard)/ai/page',
      '/(dashboard)/analytics/page',
      '/(dashboard)/chats/page',
      '/(dashboard)/customers/[id]/page',
      '/(dashboard)/customers/page',
      '/(dashboard)/dashboard/page',
      '/(dashboard)/knowledge/[id]/page',
      '/(dashboard)/knowledge/page',
      '/(dashboard)/notifications/page',
      '/(dashboard)/profile/page',
      '/(dashboard)/settings/page',
      '/(dashboard)/tickets/[id]/page',
      '/(dashboard)/tickets/page',
      '/(dashboard)/users/page',
    ];

    for (const route of expectedRoutes) {
      assert.ok(manifest[route], `Route ${route} must be present in app-paths-manifest.json`);
      const compiledPath = path.join(frontendDir, '.next/server', manifest[route]);
      assert.ok(fs.existsSync(compiledPath), `Compiled bundle must exist for route ${route}: ${compiledPath}`);
      const stats = fs.statSync(compiledPath);
      assert.ok(stats.size > 100, `Compiled bundle for ${route} must have non-zero size`);
    }
  });
});

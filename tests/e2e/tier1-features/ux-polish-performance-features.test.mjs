// tests/e2e/tier1-features/ux-polish-performance-features.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'path';
import { readFrontendFile, projectRoot } from '../helpers/contracts.mjs';

describe('Tier 1: UX Polish, Settings Stubs & Performance Features (M4 / R4)', () => {

  it('FEAT-UX-01: Responsive action buttons visible on touch/mobile viewports', () => {
    const sidebarHistory = readFrontendFile('src/components/ai/SidebarHistory.tsx');
    assert.ok(sidebarHistory, 'SidebarHistory.tsx must exist');
    assert.ok(
      sidebarHistory.includes('opacity-100 md:opacity-0 md:group-hover:opacity-100 shrink-0 transition-opacity'),
      'SidebarHistory session menu trigger must be visible on touch and reveal on desktop hover'
    );

    const chatWorkspace = readFrontendFile('src/components/ai/ChatWorkspace.tsx');
    assert.ok(chatWorkspace, 'ChatWorkspace.tsx must exist');
    assert.ok(
      chatWorkspace.includes('opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity'),
      'ChatWorkspace AI action strip must be visible on touch devices'
    );
    assert.ok(
      chatWorkspace.includes('opacity-100 md:opacity-0 md:group-hover:opacity-100 bg-primary/20'),
      'ChatWorkspace message edit button must be visible on touch devices'
    );

    const chatMessageItem = readFrontendFile('src/components/chat/ChatMessageItem.tsx');
    assert.ok(chatMessageItem, 'ChatMessageItem.tsx must exist');
    assert.ok(
      chatMessageItem.includes('opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity mr-2'),
      'ChatMessageItem outgoing actions must be visible on touch devices'
    );
    assert.ok(
      chatMessageItem.includes('opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity ml-2'),
      'ChatMessageItem incoming actions must be visible on touch devices'
    );

    const dashboard = readFrontendFile('src/app/(dashboard)/dashboard/page.tsx');
    assert.ok(dashboard, 'dashboard/page.tsx must exist');
    assert.ok(
      !dashboard.includes('opacity-0 group-hover:opacity-100'),
      'Dashboard priority queue Open button must always be visible on touch devices (not hover-only)'
    );
    assert.ok(
      dashboard.includes('onClick={() => router.push(`/tickets/${t.id}`)}>Open</Button>'),
      'Dashboard priority queue must provide a clickable Open action'
    );
  });

  it('FEAT-UX-02: Settings Page renders truthful states with zero Coming Soon or fake stubs', () => {
    const settings = readFrontendFile('src/app/(dashboard)/settings/page.tsx');
    assert.ok(settings, 'settings/page.tsx must exist');

    // Zero Coming Soon occurrences or inflated placeholder claims
    assert.ok(!settings.includes('Coming Soon'), 'Settings page must contain 0 generic "Coming Soon" placeholders');
    assert.ok(!settings.includes('Enterprise Plan (Unlimited)'), 'Settings page must not show fake Enterprise Plan copy');
    assert.ok(!settings.includes('12 of 20 seats'), 'Settings page must not show fake seat counts');

    // All 6 tabs present
    assert.ok(settings.includes('value="general"'), 'General tab must exist');
    assert.ok(settings.includes('value="appearance"'), 'Appearance tab must exist');
    assert.ok(settings.includes('value="notifications"'), 'Notifications tab must exist');
    assert.ok(settings.includes('value="ai"'), 'AI Preferences tab must exist');
    assert.ok(settings.includes('value="security"'), 'Security tab must exist');
    assert.ok(settings.includes('value="workspace"'), 'Workspace tab must exist');

    // Appearance tab features
    assert.ok(settings.includes('useTheme'), 'Appearance tab must integrate next-themes useTheme hook');
    assert.ok(settings.includes('setTheme(item.id)'), 'Appearance tab must bind theme switcher triggers');
    assert.ok(settings.includes('Reduced Motion'), 'Appearance tab must show Reduced Motion accessibility card');

    // Notifications tab truthful statuses
    assert.ok(settings.includes('In-app alerts'), 'Notifications tab must display in-app alerts status');
    assert.ok(settings.includes('Email digests'), 'Notifications tab must display email digest availability');
    assert.ok(settings.includes('Desktop push'), 'Notifications tab must display desktop push availability');
    assert.ok(settings.includes('Event preferences'), 'Notifications tab must describe event preferences honestly');

    // Security tab truthful statuses
    assert.ok(settings.includes('Two-factor authentication'), 'Security tab must describe 2FA status honestly');
    assert.ok(settings.includes('Unavailable'), 'Security tab must mark unimplemented controls unavailable');
    assert.ok(settings.includes('Session management'), 'Security tab must describe session management honestly');
    assert.ok(settings.includes('Password changes'), 'Security tab must describe password reset status honestly');

    // Workspace tab truthful statuses
    assert.ok(settings.includes('Workspace profile'), 'Workspace tab must include workspace profile section');
    assert.ok(settings.includes('Team capacity'), 'Workspace tab must include team capacity section');
    assert.ok(settings.includes('Integrations'), 'Workspace tab must include integrations section');
  });

  it('FEAT-UX-03: Dead and unused imports eliminated across target frontend source files', () => {
    const aiPage = readFrontendFile('src/app/(dashboard)/ai/page.tsx');
    assert.ok(!aiPage.includes("import { api,") && !aiPage.includes("import { api }"), 'ai/page.tsx must not import unused api');

    const analyticsPage = readFrontendFile('src/app/(dashboard)/analytics/page.tsx');
    assert.ok(!analyticsPage.includes('Loader2'), 'analytics/page.tsx must not import unused Loader2');

    const chatsPage = readFrontendFile('src/app/(dashboard)/chats/page.tsx');
    assert.ok(!chatsPage.includes('@/components/ui/card'), 'chats/page.tsx must not import unused Card');

    const customerDetailsPage = readFrontendFile('src/app/(dashboard)/customers/[id]/page.tsx');
    assert.ok(!customerDetailsPage.includes('@/components/ui/card'), 'customers/[id]/page.tsx must not import unused Card');
    assert.ok(!customerDetailsPage.includes('Edit,'), 'customers/[id]/page.tsx must not import unused Edit icon');

    const customersPage = readFrontendFile('src/app/(dashboard)/customers/page.tsx');
    assert.ok(!customersPage.includes('@/components/ui/card'), 'customers/page.tsx must not import unused Card');

    const dashboardPage = readFrontendFile('src/app/(dashboard)/dashboard/page.tsx');
    assert.ok(!dashboardPage.includes('Clock,'), 'dashboard/page.tsx must not import unused Clock icon');

    const knowledgeDetailsPage = readFrontendFile('src/app/(dashboard)/knowledge/[id]/page.tsx');
    assert.ok(!knowledgeDetailsPage.includes('@/components/ui/card'), 'knowledge/[id]/page.tsx must not import unused Card');

    const knowledgePage = readFrontendFile('src/app/(dashboard)/knowledge/page.tsx');
    assert.ok(!knowledgePage.includes('@/components/ui/card'), 'knowledge/page.tsx must not import unused Card');

    const notificationsPage = readFrontendFile('src/app/(dashboard)/notifications/page.tsx');
    assert.ok(!notificationsPage.includes('@/components/ui/card'), 'notifications/page.tsx must not import unused Card');

    const chatWorkspace = readFrontendFile('src/components/ai/ChatWorkspace.tsx');
    assert.ok(!chatWorkspace.includes('memo') && !chatWorkspace.includes('Check,'), 'ChatWorkspace.tsx must not import unused memo or Check');

    const contextPanel = readFrontendFile('src/components/ai/ContextPanel.tsx');
    assert.ok(!contextPanel.includes('useState'), 'ContextPanel.tsx must not import unused useState');

    const sidebarHistory = readFrontendFile('src/components/ai/SidebarHistory.tsx');
    assert.ok(!sidebarHistory.includes('useRef') && !sidebarHistory.includes('useEffect'), 'SidebarHistory.tsx must not import unused useRef or useEffect');

    const chatContextPanel = readFrontendFile('src/components/chat/ChatContextPanel.tsx');
    assert.ok(!chatContextPanel.includes('@/components/ui/card'), 'ChatContextPanel.tsx must not import unused Card');

    const bottomNav = readFrontendFile('src/components/layout/BottomNav.tsx');
    assert.ok(!bottomNav.match(/import\s*\{[^}]*\bMenu\b[^}]*\}\s*from\s*['"]lucide-react['"]/), 'BottomNav.tsx must not import unused Menu icon');

    const commandHeader = readFrontendFile('src/components/layout/CommandHeader.tsx');
    assert.ok(!commandHeader.includes('@/components/ui/input'), 'CommandHeader.tsx must not import unused Input');
    assert.ok(!commandHeader.includes('@/components/ui/badge'), 'CommandHeader.tsx must not import unused Badge');
    assert.ok(!commandHeader.includes('DropdownMenuShortcut'), 'CommandHeader.tsx must not import unused DropdownMenuShortcut');

    const sidebarNav = readFrontendFile('src/components/layout/SidebarNav.tsx');
    assert.ok(!sidebarNav.includes('Monitor'), 'SidebarNav.tsx must not import unused Monitor icon');

    const ticketAiAssistant = readFrontendFile('src/components/tickets/TicketAiAssistant.tsx');
    assert.ok(!ticketAiAssistant.includes('RefreshCcw'), 'TicketAiAssistant.tsx must not import unused RefreshCcw icon');

    const commandPalette = readFrontendFile('src/components/ui/command-palette.tsx');
    assert.ok(!commandPalette.includes('@/lib/utils'), 'command-palette.tsx must not import unused cn');

    const emptyState = readFrontendFile('src/components/ui/empty-state.tsx');
    assert.ok(!emptyState.includes('@/components/ui/badge'), 'empty-state.tsx must not import unused Badge');

    const useKnowledgeHook = readFrontendFile('src/hooks/useKnowledge.ts');
    assert.ok(!useKnowledgeHook.includes('useMutation') && !useKnowledgeHook.includes('useQueryClient'), 'useKnowledge.ts must not import unused useMutation or useQueryClient');
  });

  it('FEAT-OPT-12: Production-safe Next.js proxy rewrite configuration', async () => {
    const configPath = path.join(projectRoot, 'frontend', 'next.config.mjs');
    const { default: nextConfig } = await import(configPath);
    assert.ok(typeof nextConfig.rewrites === 'function', 'nextConfig must export async rewrites function');

    // Test 1: Production environment without remote backend URL must return []
    const originalEnv = { ...process.env };
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.BACKEND_URL;
      delete process.env.NEXT_PUBLIC_API_URL;
      const prodRewrites = await nextConfig.rewrites();
      assert.deepEqual(prodRewrites, [], 'Production without remote URL must return empty array to prevent routing crashes');

      // Test 2: Production environment pointing to localhost must return []
      process.env.NEXT_PUBLIC_API_URL = 'http://localhost:5001/api/v1';
      const prodLocalhostRewrites = await nextConfig.rewrites();
      assert.deepEqual(prodLocalhostRewrites, [], 'Production pointing to localhost must return empty array');

      // Test 3: Production environment with valid remote URL must return proxy rewrite
      process.env.NEXT_PUBLIC_API_URL = 'https://api.kova.io/api/v1';
      const prodRemoteRewrites = await nextConfig.rewrites();
      assert.equal(prodRemoteRewrites.length, 1);
      assert.equal(prodRemoteRewrites[0].destination, 'https://api.kova.io/api/:path*');

      // Test 4: Development environment defaults to localhost:5001
      process.env.NODE_ENV = 'development';
      delete process.env.BACKEND_URL;
      delete process.env.NEXT_PUBLIC_API_URL;
      const devRewrites = await nextConfig.rewrites();
      assert.equal(devRewrites.length, 1);
      assert.equal(devRewrites[0].destination, 'http://localhost:5001/api/:path*');
    } finally {
      process.env = originalEnv;
    }
  });

  it('FEAT-RES-01: Global and Component-level React Error Boundaries', () => {
    const globalError = readFrontendFile('src/app/global-error.tsx');
    assert.ok(globalError, 'global-error.tsx must exist');
    assert.ok(globalError.includes('"use client"'), 'global-error.tsx must be a client component');
    assert.ok(globalError.includes('<html') && globalError.includes('<body'), 'global-error.tsx must render self-contained html and body tags');
    assert.ok(globalError.includes('reset()'), 'global-error.tsx must provide reset recovery action');

    const errorBoundary = readFrontendFile('src/components/common/ErrorBoundary.tsx');
    assert.ok(errorBoundary, 'ErrorBoundary.tsx must exist');
    assert.ok(errorBoundary.includes('"use client"'), 'ErrorBoundary.tsx must be a client component');
    assert.ok(errorBoundary.includes('export class ErrorBoundary'), 'ErrorBoundary.tsx must export ErrorBoundary class component');
    assert.ok(errorBoundary.includes('componentDidCatch'), 'ErrorBoundary must implement componentDidCatch');
    assert.ok(errorBoundary.includes('getDerivedStateFromError'), 'ErrorBoundary must implement getDerivedStateFromError');
  });

});

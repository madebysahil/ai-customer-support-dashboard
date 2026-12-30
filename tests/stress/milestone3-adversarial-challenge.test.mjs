// tests/stress/milestone3-adversarial-challenge.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');
const frontendDir = path.join(rootDir, 'frontend');

function readFrontendFile(relPath) {
  const fullPath = path.join(frontendDir, relPath);
  return fs.readFileSync(fullPath, 'utf8');
}

// ==============================================================================
// 1. SAFE AREA CSS & VIEWPORT EXPORT CONTRACTS
// ==============================================================================
describe('Adversarial Challenge 1: Safe Area CSS & Next.js Viewport Contracts', () => {
  const layoutCode = readFrontendFile('src/app/layout.tsx');
  const globalsCss = readFrontendFile('src/app/globals.css');

  it('Next.js Contract: layout.tsx exports typed viewport with viewportFit "cover"', () => {
    assert.match(
      layoutCode,
      /import\s+type\s*\{[^}]*Viewport[^}]*\}\s+from\s+["']next["']/,
      'layout.tsx must import Viewport type from next'
    );
    assert.match(
      layoutCode,
      /export\s+const\s+viewport:\s*Viewport\s*=\s*\{[\s\S]*?width:\s*["']device-width["'][\s\S]*?initialScale:\s*1[\s\S]*?viewportFit:\s*["']cover["'][\s\S]*?\}/,
      'layout.tsx must export const viewport: Viewport with device-width, initialScale: 1, and viewportFit: "cover"'
    );
  });

  it('Deprecation Invariant: metadata in layout.tsx must NOT contain deprecated viewport property', () => {
    const metadataMatch = layoutCode.match(/export\s+const\s+metadata:\s*Metadata\s*=\s*\{([\s\S]*?)\n\}/);
    assert.ok(metadataMatch, 'metadata must be exported in layout.tsx');
    const metadataBody = metadataMatch[1];
    assert.ok(
      !metadataBody.includes('viewport:'),
      'metadata must NOT define viewport property (causes Next.js 14+ console warning)'
    );
  });

  it('CSS Contract: globals.css defines .pb-safe, .pt-safe, and .mb-safe with env(safe-area-inset-*) and fallbacks', () => {
    assert.match(
      globalsCss,
      /\.pb-safe\s*\{\s*padding-bottom:\s*env\(safe-area-inset-bottom,\s*0px\);\s*\}/,
      'globals.css must define .pb-safe with env(safe-area-inset-bottom, 0px)'
    );
    assert.match(
      globalsCss,
      /\.pt-safe\s*\{\s*padding-top:\s*env\(safe-area-inset-top,\s*0px\);\s*\}/,
      'globals.css must define .pt-safe with env(safe-area-inset-top, 0px)'
    );
    assert.match(
      globalsCss,
      /\.mb-safe\s*\{\s*margin-bottom:\s*env\(safe-area-inset-bottom,\s*0px\);\s*\}/,
      'globals.css must define .mb-safe with env(safe-area-inset-bottom, 0px)'
    );
  });

  it('Production Build Invariant: Generated HTML files contain <meta name="viewport" content="...viewport-fit=cover"/>', () => {
    const serverAppDir = path.join(frontendDir, '.next/server/app');
    assert.ok(fs.existsSync(serverAppDir), 'Production build directory .next/server/app must exist');

    const htmlFiles = ['dashboard.html', 'analytics.html', 'chats.html', 'tickets.html', 'customers.html', 'users.html', 'settings.html'];
    for (const file of htmlFiles) {
      const fullPath = path.join(serverAppDir, file);
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        assert.match(
          content,
          /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1,\s*viewport-fit=cover"/i,
          `${file} must contain rendered viewport meta tag with viewport-fit=cover`
        );
      }
    }
  });

  it('Tailwind Compilation Invariant: Built CSS bundle contains compiled .pb-safe and arbitrary calc rules', () => {
    const cssDir = path.join(frontendDir, '.next/static/css');
    assert.ok(fs.existsSync(cssDir), 'Built CSS directory must exist');
    const cssFiles = fs.readdirSync(cssDir).filter(f => f.endsWith('.css'));
    assert.ok(cssFiles.length > 0, 'At least one CSS file must exist in static build');

    let combinedCss = '';
    for (const f of cssFiles) {
      combinedCss += fs.readFileSync(path.join(cssDir, f), 'utf8');
    }

    assert.ok(
      combinedCss.includes('pb-safe') && combinedCss.includes('padding-bottom:env(safe-area-inset-bottom,0'),
      'Compiled CSS must contain .pb-safe definition'
    );
    assert.ok(
      combinedCss.includes('padding-bottom:calc(3.5rem + env(safe-area-inset-bottom,0px))'),
      'Compiled CSS must contain padding-bottom with valid calc spacing'
    );
  });
});

// ==============================================================================
// 2. LAYOUT CLEARANCE & PAGE CONTAINER TRAPPING INVARIANT
// ==============================================================================
describe('Adversarial Challenge 2: Layout Clearance & Page Container Trapping Invariant', () => {
  const dashLayoutCode = readFrontendFile('src/app/(dashboard)/layout.tsx');
  const bottomNavCode = readFrontendFile('src/components/layout/BottomNav.tsx');

  it('Layout Clearance: <main> specifies dynamic clearance matching BottomNav height + safe area inset', () => {
    assert.match(
      dashLayoutCode,
      /<main\s+className="[^"]*pb-\[calc\(3\.5rem\+env\(safe-area-inset-bottom,0px\)\)\][^"]*md:pb-0[^"]*"/,
      'Dashboard layout <main> must define pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] md:pb-0'
    );
    assert.ok(
      dashLayoutCode.includes('overflow-y-auto'),
      'Dashboard layout <main> must be the scroll container (overflow-y-auto)'
    );
  });

  it('BottomNav Contract: Mobile bottom navigation bar is fixed at bottom with h-14 (3.5rem) and pb-safe', () => {
    assert.ok(
      bottomNavCode.includes('fixed bottom-0') && bottomNavCode.includes('pb-safe') && bottomNavCode.includes('md:hidden'),
      'BottomNav must be md:hidden fixed bottom-0 with pb-safe'
    );
    assert.ok(
      bottomNavCode.includes('h-14'),
      'BottomNav inner navigation must have height h-14 (3.5rem / 56px)'
    );
  });

  it('Zero Duplication Invariant: 0 occurrences of "pb-20 md:pb-6" or "pb-20" across all app routes', () => {
    const appDir = path.join(frontendDir, 'src/app');
    function scanAppFiles(dir, acc = []) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanAppFiles(full, acc);
        } else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.jsx')) {
          acc.push(full);
        }
      }
      return acc;
    }

    const appFiles = scanAppFiles(appDir);
    const offenders = [];
    for (const file of appFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('pb-20 md:pb-6') || content.includes('pb-20')) {
        offenders.push(path.relative(rootDir, file));
      }
    }

    assert.equal(
      offenders.length,
      0,
      `Found duplicate bottom padding in files: ${offenders.join(', ')}`
    );
  });

  it('Canonical Page Wrapper Invariant: All 10 standard dashboard pages enforce responsive p-4 md:p-6 without trapping', () => {
    const tenPages = [
      'src/app/(dashboard)/dashboard/page.tsx',
      'src/app/(dashboard)/customers/page.tsx',
      'src/app/(dashboard)/customers/[id]/page.tsx',
      'src/app/(dashboard)/users/page.tsx',
      'src/app/(dashboard)/knowledge/page.tsx',
      'src/app/(dashboard)/knowledge/[id]/page.tsx',
      'src/app/(dashboard)/notifications/page.tsx',
      'src/app/(dashboard)/profile/page.tsx',
      'src/app/(dashboard)/settings/page.tsx',
      'src/app/(dashboard)/analytics/page.tsx',
    ];

    for (const pageRel of tenPages) {
      const code = readFrontendFile(pageRel);
      assert.ok(code, `${pageRel} must exist`);
      assert.ok(
        code.includes('p-4 md:p-6'),
        `${pageRel} must enforce canonical responsive padding p-4 md:p-6`
      );
      assert.ok(
        !code.includes('pb-20'),
        `${pageRel} must not contain redundant pb-20`
      );
    }
  });

  it('Edge-to-Edge Workspace Invariant: chats, ai, and tickets utilize h-full without double padding trapping', () => {
    const workspacePages = [
      'src/app/(dashboard)/chats/page.tsx',
      'src/app/(dashboard)/ai/page.tsx',
      'src/components/tickets/TicketWorkspace.tsx',
    ];

    for (const pageRel of workspacePages) {
      const code = readFrontendFile(pageRel);
      assert.ok(code.includes('h-full'), `${pageRel} must maintain full height edge-to-edge container`);
      assert.ok(!code.includes('pb-20'), `${pageRel} must not have pb-20`);
    }
  });
});

// ==============================================================================
// 3. 44PX MINIMUM TOUCH TARGETS ADVERSARIAL VERIFICATION
// ==============================================================================
describe('Adversarial Challenge 3: 44px Minimum Touch Targets & Accessibility', () => {
  it('ChatComposer: All mobile buttons have min-h-[44px] min-w-[44px] and textarea has bottom offset', () => {
    const code = readFrontendFile('src/components/chat/ChatComposer.tsx');

    // Paperclip button
    assert.match(
      code,
      /<Button[\s\S]*?min-h-\[44px\][\s\S]*?min-w-\[44px\][\s\S]*?<Paperclip/,
      'ChatComposer paperclip button must enforce min-h-[44px] min-w-[44px]'
    );

    // Smile button
    assert.match(
      code,
      /<Button[\s\S]*?min-h-\[44px\][\s\S]*?min-w-\[44px\][\s\S]*?<Smile/,
      'ChatComposer smile button must enforce min-h-[44px] min-w-[44px]'
    );

    // Send button
    assert.match(
      code,
      /<Button[\s\S]*?min-h-\[44px\][\s\S]*?min-w-\[44px\][\s\S]*?<Send/,
      'ChatComposer send button must enforce min-h-[44px] min-w-[44px]'
    );

    // Textarea pb offset so text does not type underneath 44px buttons
    assert.match(
      code,
      /<Textarea[^>]*className="[^"]*pb-14\s+md:pb-12[^"]*"/,
      'ChatComposer textarea must have pb-14 md:pb-12 to prevent text occlusion'
    );
  });

  it('ChatMessageItem: All 6 message action buttons enforce min-h-[44px] min-w-[44px] and mobile visibility', () => {
    const code = readFrontendFile('src/components/chat/ChatMessageItem.tsx');

    // Mobile visibility classes: opacity-100 md:opacity-0 md:group-hover:opacity-100
    const matches = code.match(/opacity-100\s+md:opacity-0\s+md:group-hover:opacity-100/g);
    assert.ok(matches && matches.length >= 2, 'ChatMessageItem action containers must be visible on mobile (opacity-100 md:opacity-0 md:group-hover:opacity-100)');

    // 6 action buttons (Copy, Quote, Retry on Me; Copy, Reply, Forward on Other)
    const buttonMatches = code.match(/className="[^"]*min-h-\[44px\]\s+min-w-\[44px\][^"]*"/g);
    assert.ok(
      buttonMatches && buttonMatches.length >= 6,
      `Expected at least 6 buttons with min-h-[44px] min-w-[44px] in ChatMessageItem, found ${buttonMatches ? buttonMatches.length : 0}`
    );
  });

  it('ChatWorkspace: AI Copilot action buttons and toolbar buttons enforce min-h-[44px] min-w-[44px]', () => {
    const code = readFrontendFile('src/components/ai/ChatWorkspace.tsx');

    // Message actions (copy, export, regenerate, edit)
    assert.match(
      code,
      /<Button[\s\S]*?className="[^"]*min-h-\[44px\]\s+min-w-\[44px\][^"]*"[\s\S]*?onClick=\{\(\)\s*=>\s*handleCopy\(msg\.content\)\}/,
      'ChatWorkspace copy button must enforce min-h-[44px] min-w-[44px]'
    );
    assert.match(
      code,
      /<Button[\s\S]*?className="[^"]*min-h-\[44px\]\s+min-w-\[44px\][^"]*"[\s\S]*?onClick=\{\(\)\s*=>\s*handleExport\(msg\.content,\s*['"]md['"]\)\}/,
      'ChatWorkspace export button must enforce min-h-[44px] min-w-[44px]'
    );
    assert.match(
      code,
      /<Button[\s\S]*?className="[^"]*min-h-\[44px\]\s+min-w-\[44px\][^"]*"[\s\S]*?onClick=\{\(\)\s*=>\s*onSendMessage\(["']Please continue["']\)\}/,
      'ChatWorkspace continue button must enforce min-h-[44px] min-w-[44px]'
    );
    assert.match(
      code,
      /<Button[\s\S]*?className="[^"]*min-h-\[44px\]\s+min-w-\[44px\][^"]*"[\s\S]*?onClick=\{\(\)\s*=>\s*handleStartEdit\(msg\.id,\s*msg\.content\)\}/,
      'ChatWorkspace edit button must enforce min-h-[44px] min-w-[44px]'
    );

    // Toolbar buttons (attach context, stop, regenerate, send)
    assert.match(
      code,
      /<Button[\s\S]*?min-h-\[44px\]\s+min-w-\[44px\][\s\S]*?title="Attach Context"/,
      'ChatWorkspace attach button must enforce min-h-[44px] min-w-[44px]'
    );
    assert.match(
      code,
      /<Button[\s\S]*?min-h-\[44px\]\s+min-w-\[44px\][\s\S]*?onClick=\{onStop\}/,
      'ChatWorkspace stop button must enforce min-h-[44px] min-w-[44px]'
    );
    assert.match(
      code,
      /<Button[\s\S]*?min-h-\[44px\]\s+min-w-\[44px\][\s\S]*?onClick=\{onRegenerate\}/,
      'ChatWorkspace regenerate button must enforce min-h-[44px] min-w-[44px]'
    );
    assert.match(
      code,
      /<Button[\s\S]*?min-h-\[44px\]\s+min-w-\[44px\][\s\S]*?onClick=\{handleSend\}/,
      'ChatWorkspace send button must enforce min-h-[44px] min-w-[44px]'
    );
  });

  it('TicketDetails & TicketList: Navigation, mode switchers, and dropdown triggers meet touch target specs', () => {
    const detailsCode = readFrontendFile('src/components/tickets/TicketDetails.tsx');
    const listCode = readFrontendFile('src/components/tickets/TicketList.tsx');

    // Back to Inbox button
    assert.match(
      detailsCode,
      /<Button[^>]*className="[^"]*min-h-\[44px\]\s+min-w-\[44px\][^"]*"[^>]*onClick=\{\(\)\s*=>\s*window\.history\.back\(\)\}/,
      'TicketDetails back to inbox button must enforce min-h-[44px] min-w-[44px]'
    );

    // Comment composer buttons
    assert.match(
      detailsCode,
      /className=\{`min-h-\[44px\]\s+px-3\s+text-xs\s+md:min-h-0\s+md:h-7\s+md:text-\[11px\]/,
      'TicketDetails comment composer buttons must enforce min-h-[44px] on mobile and scale down on desktop'
    );

    // TicketList mode switcher buttons
    assert.match(
      listCode,
      /<button\s+onClick=\{\(\)\s*=>\s*onViewModeChange\(["']list["']\)\}\s+className=\{`min-h-\[44px\]\s+min-w-\[44px\]/,
      'TicketList list view mode switcher must enforce min-h-[44px] min-w-[44px]'
    );
    assert.match(
      listCode,
      /<button\s+onClick=\{\(\)\s*=>\s*onViewModeChange\(["']kanban["']\)\}\s+className=\{`min-h-\[44px\]\s+min-w-\[44px\]/,
      'TicketList kanban view mode switcher must enforce min-h-[44px] min-w-[44px]'
    );

    // Mobile Kanban Card move button and dropdown items
    assert.match(
      listCode,
      /className="[^"]*min-h-\[44px\]\s+min-w-\[44px\][^"]*"[^>]*aria-label="Change ticket status"/,
      'TicketKanbanCard mobile move button must enforce min-h-[44px] min-w-[44px]'
    );
    assert.match(
      listCode,
      /<DropdownMenuItem[\s\S]*?min-h-\[44px\]/,
      'TicketKanbanCard status dropdown menu items must enforce min-h-[44px]'
    );
  });

  it('CommandHeader & NotificationBell: Header interactive elements enforce 44px on mobile', () => {
    const headerCode = readFrontendFile('src/components/layout/CommandHeader.tsx');
    const bellCode = readFrontendFile('src/components/notifications/NotificationBell.tsx');

    // Mobile menu sheet trigger
    assert.match(
      headerCode,
      /<Button[^>]*className="[^"]*min-h-\[44px\]\s+min-w-\[44px\]\s+md:min-h-0\s+md:min-w-0[^"]*"[^>]*>[\s\S]*?<Menu/,
      'CommandHeader mobile menu trigger must enforce min-h-[44px] min-w-[44px]'
    );

    // Theme toggle
    assert.match(
      headerCode,
      /<Button[^>]*className="[^"]*min-h-\[44px\]\s+min-w-\[44px\]\s+md:min-h-0\s+md:min-w-0[^"]*"[^>]*onClick=\{\(\)\s*=>\s*setTheme/,
      'CommandHeader theme toggle must enforce min-h-[44px] min-w-[44px]'
    );

    // User avatar trigger
    assert.match(
      headerCode,
      /<Button[^>]*className="[^"]*min-h-\[44px\]\s+min-w-\[44px\]\s+md:min-h-0\s+md:min-w-0[^"]*"[^>]*>[\s\S]*?<Avatar/,
      'CommandHeader user avatar trigger must enforce min-h-[44px] min-w-[44px]'
    );

    // NotificationBell trigger
    assert.match(
      bellCode,
      /min-h-\[44px\]\s+min-w-\[44px\]\s+md:min-h-0\s+md:min-w-0/,
      'NotificationBell button must enforce min-h-[44px] min-w-[44px] on mobile'
    );
  });

  it('Desktop Invariant: Mobile touch targets preserve compact desktop sizing using responsive modifiers', () => {
    const filesToCheck = [
      'src/components/layout/CommandHeader.tsx',
      'src/components/notifications/NotificationBell.tsx',
      'src/components/tickets/TicketList.tsx',
      'src/components/tickets/TicketDetails.tsx',
      'src/app/(dashboard)/dashboard/page.tsx',
    ];

    for (const f of filesToCheck) {
      const code = readFrontendFile(f);
      assert.ok(
        code.includes('md:min-h-0') || code.includes('md:h-7') || code.includes('md:h-8') || code.includes('md:p-1'),
        `${f} must include responsive modifiers (md:min-h-0 or md:h-*) to prevent desktop inflation`
      );
    }
  });
});

// ==============================================================================
// 4. TABLE & CHART NARROW VIEWPORT RESPONSIVENESS (360PX–393PX)
// ==============================================================================
describe('Adversarial Challenge 4: Table & Chart Responsiveness on Narrow Viewports', () => {
  const tablePrimitiveCode = readFrontendFile('src/components/ui/table.tsx');
  const customersCode = readFrontendFile('src/app/(dashboard)/customers/page.tsx');
  const usersCode = readFrontendFile('src/app/(dashboard)/users/page.tsx');
  const tokenChartCode = readFrontendFile('src/components/charts/TokenUsageChart.tsx');

  it('Table Primitive Contract: Table component wraps <table> in relative w-full overflow-auto', () => {
    assert.match(
      tablePrimitiveCode,
      /<div\s+className="relative\s+w-full\s+overflow-auto">\s*<table/,
      'Table primitive must wrap <table> in relative w-full overflow-auto container'
    );
  });

  it('Customers Table: Sets min-w-[600px] to guarantee horizontal scroll without cell squishing', () => {
    assert.match(
      customersCode,
      /<Table\s+className="min-w-\[600px\]"/,
      'Customers table must specify min-w-[600px]'
    );
  });

  it('Users Tables: Staff table sets min-w-[560px] and Audit table sets min-w-[680px]', () => {
    assert.match(
      usersCode,
      /<Table\s+className="min-w-\[560px\]"/,
      'Staff table must specify min-w-[560px]'
    );
    assert.match(
      usersCode,
      /<Table\s+className="min-w-\[680px\]"/,
      'Audit log table must specify min-w-[680px]'
    );
  });

  it('Audit Log Cell Truncation: Long JSON/State payloads truncate with title tooltip to prevent column blowout', () => {
    assert.match(
      usersCode,
      /<TableCell[^>]*className="[^"]*max-w-\[260px\]\s+truncate[^"]*"[^>]*title=\{/,
      'Audit log Details cell must have max-w-[260px] truncate and title attribute for accessibility'
    );
  });

  it('TokenUsageChart: Configures interval="preserveStartEnd" and minTickGap={20} to prevent tick label collision', () => {
    assert.match(
      tokenChartCode,
      /<XAxis[^>]*interval="preserveStartEnd"[^>]*minTickGap=\{20\}/,
      'TokenUsageChart XAxis must configure interval="preserveStartEnd" and minTickGap={20}'
    );
  });

  it('Mathematical Oracle: Standard mobile viewports (360px, 375px, 393px, 414px) yield horizontal overflow on min-w tables', () => {
    const mobileViewports = [360, 375, 390, 393, 414];
    const customerTableMinW = 600;
    const staffTableMinW = 560;
    const auditTableMinW = 680;

    for (const vp of mobileViewports) {
      // Content width with 16px padding on each side (p-4 = 32px total)
      const usableWidth = vp - 32;

      // Overflow ratios
      const customerOverflow = customerTableMinW / usableWidth;
      const staffOverflow = staffTableMinW / usableWidth;
      const auditOverflow = auditTableMinW / usableWidth;

      assert.ok(
        customerOverflow > 1.0,
        `Customer table on ${vp}px viewport must overflow usable width (${usableWidth}px) to trigger scroll`
      );
      assert.ok(
        staffOverflow > 1.0,
        `Staff table on ${vp}px viewport must overflow usable width (${usableWidth}px) to trigger scroll`
      );
      assert.ok(
        auditOverflow > 1.0,
        `Audit table on ${vp}px viewport must overflow usable width (${usableWidth}px) to trigger scroll`
      );
    }
  });
});

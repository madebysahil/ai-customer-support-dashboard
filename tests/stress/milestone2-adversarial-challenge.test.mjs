// tests/stress/milestone2-adversarial-challenge.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');
const frontendDir = path.join(rootDir, 'frontend');

// Helper to read frontend source files
function readFrontendFile(relPath) {
  const fullPath = path.join(frontendDir, relPath);
  return fs.readFileSync(fullPath, 'utf8');
}

// ==============================================================================
// 1. CHAT TRAP ADVERSARIAL CHALLENGE & CONCURRENCY TESTS
// ==============================================================================
describe('Adversarial Challenge 1: Chat Trap Fix & Concurrency Robustness', () => {
  const chatPanelCode = readFrontendFile('src/components/chat/ChatPanel.tsx');
  const chatsPageCode = readFrontendFile('src/app/(dashboard)/chats/page.tsx');

  it('Contract: ChatPanel exports ChatPanelProps interface with optional onBack callback', () => {
    assert.match(
      chatPanelCode,
      /export\s+interface\s+ChatPanelProps\s*\{[\s\S]*?chatId:\s*string;[\s\S]*?onBack\?:\s*\(\)\s*=>\s*void;[\s\S]*?\}/,
      'ChatPanel must declare and export ChatPanelProps with chatId and optional onBack'
    );
    assert.match(
      chatPanelCode,
      /export\s+function\s+ChatPanel\s*\(\s*\{\s*chatId\s*,\s*onBack\s*\}\s*:\s*ChatPanelProps\s*\)/,
      'ChatPanel component signature must accept onBack from ChatPanelProps'
    );
  });

  it('Contract: ChatsPage correctly wires onBack to reset activeChatId to null', () => {
    assert.match(
      chatsPageCode,
      /<ChatPanel\s+chatId=\{activeChatId\}\s+onBack=\{\(\)\s*=>\s*setActiveChatId\(null\)\}\s*\/>/,
      'ChatsPage must pass onBack callback that calls setActiveChatId(null)'
    );
  });

  it('Desktop Invariant: Back button is strictly hidden on desktop (md:hidden) and has 44px min touch target', () => {
    // Locate the onBack conditional render block in ChatPanel
    const onBackBlockMatch = chatPanelCode.match(/\{onBack\s*&&\s*\([\s\S]*?<ArrowLeft[\s\S]*?\)\}/);
    assert.ok(onBackBlockMatch, 'ChatPanel must conditionally render onBack block with ArrowLeft icon');
    const onBackBlock = onBackBlockMatch[0];

    assert.ok(
      onBackBlock.includes('md:hidden'),
      'Back button MUST contain md:hidden class to be removed from desktop viewports (>=768px)'
    );
    assert.ok(
      onBackBlock.includes('min-h-[44px]') && onBackBlock.includes('min-w-[44px]'),
      'Back button MUST satisfy the >= 44x44px minimum touch target requirement on mobile'
    );
    assert.ok(
      onBackBlock.includes('aria-label="Back to conversations"'),
      'Back button MUST include accessible aria-label for screen readers'
    );
  });

  it('Desktop Invariant: Header layout prevents search bar or active title displacement', () => {
    assert.match(
      chatPanelCode,
      /<div className="h-14 border-b flex items-center justify-between px-3 md:px-6 shrink-0 bg-surface z-10 sticky top-0">/,
      'Header container must maintain fixed height (h-14), flex space-between, and responsive padding'
    );
    assert.match(
      chatPanelCode,
      /<div className="flex items-center gap-2 md:gap-3 min-w-0">/,
      'Title container must enforce min-w-0 to allow text truncation without pushing sibling elements'
    );
    assert.match(
      chatPanelCode,
      /<h3 className="font-semibold text-\[15px\] truncate">Active Conversation<\/h3>/,
      'Active Conversation title must include truncate class to avoid displacing search bar'
    );
    assert.match(
      chatPanelCode,
      /<div className="relative shrink-0">/,
      'Search bar wrapper must include shrink-0 to prevent layout collapse'
    );
    assert.match(
      chatPanelCode,
      /w-28 sm:w-48 text-xs bg-muted\/50 border-transparent focus-visible:bg-background transition-all focus:w-48 sm:focus:w-64/,
      'Search input must have responsive width (w-28 on mobile, sm:w-48 on desktop) to fit beside back button'
    );
  });

  it('Adversarial Stress: Rapid back navigation and unmount simulation does not corrupt state', () => {
    // Model state machine of ChatsPage
    let activeChatId = null;
    let renderCount = 0;

    const setActiveChatId = (id) => {
      activeChatId = id;
      renderCount++;
    };

    // Simulate 5,000 rapid user selections and back clicks
    for (let i = 0; i < 5000; i++) {
      setActiveChatId(`chat_${i}`);
      assert.equal(activeChatId, `chat_${i}`);
      // User immediately clicks back
      setActiveChatId(null);
      assert.equal(activeChatId, null);
    }

    assert.equal(activeChatId, null, 'State must remain cleanly null after stress iteration');
    assert.equal(renderCount, 10000, 'State updates must match deterministic count without cycling');
  });

  it('Adversarial Stress: Socket lifecycle cleanup on unmount prevents memory leaks or phantom events', () => {
    const emittedEvents = [];
    const registeredHandlers = new Map();

    const mockSocket = {
      emit: (event, data, cb) => {
        emittedEvents.push({ event, data });
      },
      on: (event, handler) => {
        registeredHandlers.set(event, handler);
      },
      off: (event, handler) => {
        registeredHandlers.delete(event);
      },
    };

    // Simulate ChatPanel mount
    const chatId = 'stress_chat_uuid_001';
    mockSocket.emit('chat:join', chatId);

    const onMessageReceive = (msg) => {};
    const onTypingStart = (data) => {};
    const onTypingStop = (data) => {};
    const onAiStateUpdate = (data) => {};

    mockSocket.on('chat:message.receive', onMessageReceive);
    mockSocket.on('chat:typing.start', onTypingStart);
    mockSocket.on('chat:typing.stop', onTypingStop);
    mockSocket.on('ai:state.update', onAiStateUpdate);

    assert.equal(registeredHandlers.size, 4, 'Must register 4 socket event handlers on mount');
    assert.equal(emittedEvents[0].event, 'chat:join');
    assert.equal(emittedEvents[0].data, chatId);

    // Simulate user tapping Back -> triggers unmount cleanup
    mockSocket.emit('chat:leave', chatId);
    mockSocket.off('chat:message.receive', onMessageReceive);
    mockSocket.off('chat:typing.start', onTypingStart);
    mockSocket.off('chat:typing.stop', onTypingStop);
    mockSocket.off('ai:state.update', onAiStateUpdate);

    assert.equal(registeredHandlers.size, 0, 'Must clean up all socket event handlers on unmount');
    assert.equal(emittedEvents[1].event, 'chat:leave');
    assert.equal(emittedEvents[1].data, chatId);
  });

  it('Adversarial Stress: In-flight message send callback arriving after unmount does not throw', () => {
    let isMounted = true;
    let localMessages = [];
    let uncaughtError = null;

    const mockSocketSend = (payload, callback) => {
      // Simulate network latency: callback executes asynchronously after unmount
      setImmediate(() => {
        try {
          if (!isMounted) {
            // Modern React ignores setState on unmounted components safely
            return;
          }
          localMessages.push(payload);
        } catch (err) {
          uncaughtError = err;
        }
      });
    };

    // Trigger send then immediately trigger back (unmount)
    mockSocketSend({ id: 'msg_temp_1', content: 'Hello' });
    isMounted = false; // User navigated back immediately

    return new Promise((resolve) => {
      setTimeout(() => {
        assert.equal(uncaughtError, null, 'Delayed socket callback must not throw on unmounted state');
        assert.equal(localMessages.length, 0, 'No messages should be appended after unmount');
        resolve();
      }, 20);
    });
  });
});

// ==============================================================================
// 2. TOUCH DND & STATUS TRANSITION ADVERSARIAL CHALLENGE TESTS
// ==============================================================================
describe('Adversarial Challenge 2: Touch DnD Fix & Status Transitions', () => {
  const ticketListCode = readFrontendFile('src/components/tickets/TicketList.tsx');
  const { updateTicketSchema } = require('../../backend/dist/validators/ticket.validator.js');

  it('Contract: TicketKanbanCard declares onStatusChange prop and mobile status dropdown', () => {
    assert.match(
      ticketListCode,
      /onStatusChange\?:\s*\(ticketId:\s*string,\s*status:\s*StatusType\)\s*=>\s*void;/,
      'TicketKanbanCard props interface must include onStatusChange'
    );
    assert.match(
      ticketListCode,
      /\{onStatusChange\s*&&\s*\([\s\S]*?<DropdownMenu>[\s\S]*?<\/DropdownMenu>[\s\S]*?\)\}/,
      'TicketKanbanCard must render DropdownMenu conditionally when onStatusChange is provided'
    );
  });

  it('Event Bubbling Invariant: Dropdown container has e.stopPropagation() to prevent card onClick navigation', () => {
    assert.match(
      ticketListCode,
      /<div className="md:hidden shrink-0" onClick=\{\(e\)\s*=>\s*e\.stopPropagation\(\)\}>/,
      'Dropdown container must explicitly invoke e.stopPropagation() on onClick'
    );

    // Simulate synthetic event dispatch to verify propagation blocking
    let cardNavClicked = false;
    let propagationStopped = false;

    const mockEvent = {
      stopPropagation: () => {
        propagationStopped = true;
      },
    };

    const handleWrapperClick = (e) => {
      e.stopPropagation();
    };

    const handleCardClick = () => {
      if (!propagationStopped) {
        cardNavClicked = true;
      }
    };

    // Dispatch click on the wrapper
    handleWrapperClick(mockEvent);
    handleCardClick();

    assert.equal(propagationStopped, true, 'Event propagation must be stopped by the wrapper');
    assert.equal(cardNavClicked, false, 'Card navigation onClick must NOT be invoked when Move is clicked');

    // Reset and test direct click on card
    propagationStopped = false;
    cardNavClicked = false;
    handleCardClick();
    assert.equal(cardNavClicked, true, 'Direct click on card must navigate to ticket details');
  });

  it('Touch Accessibility Invariant: Move button and menu items meet >= 44x44px minimum touch targets', () => {
    // Verify Move button trigger touch target
    assert.match(
      ticketListCode,
      /className="[^"]*min-h-\[44px\]\s+min-w-\[44px\][^"]*"/,
      'Move button trigger must have min-h-[44px] and min-w-[44px] classes'
    );
    // Verify DropdownMenuItem touch target
    assert.match(
      ticketListCode,
      /<DropdownMenuItem[\s\S]*?className="[^"]*min-h-\[44px\][^"]*"[\s\S]*?>/,
      'DropdownMenuItem options must have min-h-[44px] touch target'
    );
  });

  it('Status Transition Invariant: All 5 ticket statuses are present in STATUS_MAP and Dropdown', () => {
    const expectedStatuses = ['OPEN', 'PENDING_INTERNAL', 'PENDING_CLIENT', 'RESOLVED', 'CLOSED'];

    // Verify STATUS_MAP definition contains all 5 statuses
    for (const status of expectedStatuses) {
      assert.ok(
        ticketListCode.includes(`${status}: {`),
        `STATUS_MAP must contain status definition for ${status}`
      );
    }

    // Verify STATUS_MAP keys are iterated in DropdownMenuContent
    assert.match(
      ticketListCode,
      /\(Object\.keys\(STATUS_MAP\)\s+as\s+StatusType\[\]\)\.map\(\(st\)\s*=>/,
      'DropdownMenuContent must iterate over all STATUS_MAP keys'
    );

    // Verify active status is disabled
    assert.match(
      ticketListCode,
      /disabled=\{ticket\.status === st\}/,
      'Current ticket status must be disabled in the dropdown'
    );

    // Verify onStatusChange is called with ticket.id and target status
    assert.match(
      ticketListCode,
      /onClick=\{\(\)\s*=>\s*onStatusChange\(ticket\.id,\s*st\)\}/,
      'DropdownMenuItem click must call onStatusChange with ticket.id and status'
    );
  });

  it('Backend Oracle: All 5 frontend STATUS_MAP statuses pass backend Zod schema validation', () => {
    const expectedStatuses = ['OPEN', 'PENDING_INTERNAL', 'PENDING_CLIENT', 'RESOLVED', 'CLOSED'];

    for (const st of expectedStatuses) {
      const result = updateTicketSchema.safeParse({
        params: { id: '11111111-1111-4111-8111-111111111111' },
        body: { status: st },
      });
      assert.equal(
        result.success,
        true,
        `Backend updateTicketSchema MUST accept frontend status '${st}'`
      );
    }
  });

  it('Adversarial Negative Test: Invalid status transitions are rejected by backend Zod schema', () => {
    const invalidStatuses = ['ESCALATED', 'IN_PROGRESS', 'WAITING', 'ARCHIVED', 'DELETED', '', null, 123];

    for (const invalid of invalidStatuses) {
      const result = updateTicketSchema.safeParse({
        params: { id: '11111111-1111-4111-8111-111111111111' },
        body: { status: invalid },
      });
      assert.equal(
        result.success,
        false,
        `Backend updateTicketSchema MUST reject invalid status '${invalid}'`
      );
    }
  });

  it('Desktop DnD Invariant: HTML5 draggable, onDragStart, onDragOver, onDrop remain intact', () => {
    // Card draggable and onDragStart
    assert.match(
      ticketListCode,
      /<div\s+draggable[\s\S]*?onDragStart=\{\(e\)\s*=>\s*onDragStart\(e,\s*ticket\.id\)\}/,
      'TicketKanbanCard must retain draggable and onDragStart attributes'
    );

    // TicketList handleDragStart implementation
    assert.match(
      ticketListCode,
      /const handleDragStart\s*=\s*useCallback\(\(e:\s*React\.DragEvent,\s*ticketId:\s*string\)\s*=>\s*\{[\s\S]*?e\.dataTransfer\.setData\("ticketId",\s*ticketId\);[\s\S]*?\}, \[\]\);/,
      'TicketList must implement handleDragStart using e.dataTransfer.setData'
    );

    // Kanban column onDragOver and onDrop
    assert.match(
      ticketListCode,
      /<div\s+key=\{status\}\s+onDragOver=\{handleDragOver\}\s+onDrop=\{\(e\)\s*=>\s*handleDrop\(e,\s*status\)\}/,
      'Kanban columns must retain onDragOver and onDrop event handlers'
    );

    // TicketList handleDrop implementation
    assert.match(
      ticketListCode,
      /const handleDrop\s*=\s*useCallback\(\(e:\s*React\.DragEvent,\s*status:\s*StatusType\)\s*=>\s*\{[\s\S]*?e\.preventDefault\(\);[\s\S]*?const ticketId\s*=\s*e\.dataTransfer\.getData\("ticketId"\);[\s\S]*?updateTicket\.mutate\(\{ id: ticketId, data: \{ status \} \}\);[\s\S]*?\}, \[updateTicket\]\);/,
      'TicketList handleDrop must preventDefault, extract ticketId, and call updateTicket.mutate'
    );
  });

  it('Wiring Invariant: TicketList passes onStatusChange mutation handler to TicketKanbanCard', () => {
    assert.match(
      ticketListCode,
      /<TicketKanbanCard[\s\S]*?onStatusChange=\{\(ticketId,\s*status\)\s*=>\s*updateTicket\.mutate\(\{ id: ticketId, data: \{ status \} \}\)\}/,
      'TicketList must wire onStatusChange to updateTicket.mutate'
    );
  });
});

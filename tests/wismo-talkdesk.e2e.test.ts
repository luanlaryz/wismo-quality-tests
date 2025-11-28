import { describe, it, expect } from 'vitest';
import { callTalkdeskDigitalConnect } from '../src/talkdeskClient.js';
import { getActiveScenarios } from '../src/wismoScenarios.js';

// Integration/E2E tests for the WISMO flow via Talkdesk Digital Connect.
// These tests treat the base-monorepo as an external service.

describe('WISMO via Talkdesk Digital Connect (integration/E2E)', () => {
  const scenarios = getActiveScenarios();

  if (scenarios.length === 0) {
    it('has at least one active scenario', () => {
      expect(scenarios.length).toBeGreaterThan(0);
    });
    return;
  }

  for (const scenario of scenarios) {
    it(
      `${scenario.id} — ${scenario.description}`,
      async () => {
        const responses = [];

        // Use a stable phone per scenario so that memory/session
        // is isolated between different scenarios.
        const phone = `+5511${Math.floor(
          Math.random() * 9_000_000_000 + 1_000_000_000
        )}`;

        // First message
        responses.push(await callTalkdeskDigitalConnect(scenario.message, phone));

        // Follow-ups, if any
        if (scenario.followUps && scenario.followUps.length > 0) {
          for (const msg of scenario.followUps) {
            responses.push(await callTalkdeskDigitalConnect(msg, phone));
          }
        }

        const { ok, details } = scenario.evaluate(responses);
        expect(ok, details || `Scenario ${scenario.id} failed`).toBe(true);
      },
      // Give a generous timeout because each scenario may trigger external calls.
      60_000
    );
  }
});


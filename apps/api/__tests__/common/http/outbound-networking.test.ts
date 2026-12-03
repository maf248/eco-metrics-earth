import {
  getDefaultAutoSelectFamilyAttemptTimeout,
  setDefaultAutoSelectFamilyAttemptTimeout,
} from 'node:net';

import {
  AUTO_SELECT_FAMILY_ATTEMPT_TIMEOUT_MS,
  configureOutboundNetworking,
} from '../../../src/common/http/outbound-networking';

describe('configureOutboundNetworking', () => {
  it('should raise the default auto-select-family attempt timeout', () => {
    const previous = getDefaultAutoSelectFamilyAttemptTimeout();
    try {
      configureOutboundNetworking();

      expect(getDefaultAutoSelectFamilyAttemptTimeout()).toBe(
        AUTO_SELECT_FAMILY_ATTEMPT_TIMEOUT_MS,
      );
      expect(AUTO_SELECT_FAMILY_ATTEMPT_TIMEOUT_MS).toBeGreaterThan(250);
    } finally {
      // Restore the process default so other tests are unaffected.
      setDefaultAutoSelectFamilyAttemptTimeout(previous);
    }
  });
});

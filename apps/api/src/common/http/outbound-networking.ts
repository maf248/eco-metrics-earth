import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';

/**
 * Per-attempt timeout of Node's IPv4/IPv6 "happy eyeballs" connection, in milliseconds. The
 * default (250 ms) also aborts a healthy but distant IPv4 connect (about 260 ms to wgms.ch) when
 * the IPv6 attempt before it hangs on a network without IPv6 routing. It stays far below the
 * outbound per-request timeouts.
 */
export const AUTO_SELECT_FAMILY_ATTEMPT_TIMEOUT_MS = 1000;

/** Process-wide outbound networking defaults; call once at bootstrap. */
export function configureOutboundNetworking(): void {
  setDefaultAutoSelectFamilyAttemptTimeout(AUTO_SELECT_FAMILY_ATTEMPT_TIMEOUT_MS);
}

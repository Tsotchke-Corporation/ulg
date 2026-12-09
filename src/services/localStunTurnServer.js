/**
 * @file localStunTurnServer.js
 * @brief Retired standalone STUN/TURN server — thin backwards-compatible delegation
 *        facade forwarding to `ulg-core/integrations/peercomputeRelayAdapter.js`
 *        (`peercompute/src/relay-go` + `exopute-supernode` RFC 8489 ephemeral TURN).
 *
 * Preserves every legacy export (`ULG_LOCAL_STUN_TURN_SCHEMA`,
 * `createLocalStunTurnServer`, `encodeXorAddressAttr`, `decodeXorAddressAttr`,
 * `buildStunMessage`, `parseStunMessage`) so existing callers and WAN tests
 * continue to work without modification while production networking delegates to
 * PeerCompute `relay-go` and `exopute-supernode`.
 */

import {
  ULG_LOCAL_STUN_TURN_SCHEMA,
  ULG_PEERCOMPUTE_RELAY_ADAPTER_SCHEMA,
  PEERCOMPUTE_RELAY_GO_CONTRACT,
  buildExoputeIceConfiguration,
  buildExoputeSupernodeArgs,
  buildStunMessage,
  createPeerComputeTurnDelegationServer,
  decodeXorAddressAttr,
  encodeXorAddressAttr,
  loadPeerComputeRelayConfig,
  mintExoputeEphemeralTurnCredentials,
  parseStunMessage,
  verifyExoputeEphemeralTurnCredentials
} from '../../ulg-core/integrations/peercomputeRelayAdapter.js';

export {
  ULG_LOCAL_STUN_TURN_SCHEMA,
  ULG_PEERCOMPUTE_RELAY_ADAPTER_SCHEMA,
  PEERCOMPUTE_RELAY_GO_CONTRACT,
  buildExoputeIceConfiguration,
  buildExoputeSupernodeArgs,
  buildStunMessage,
  decodeXorAddressAttr,
  encodeXorAddressAttr,
  loadPeerComputeRelayConfig,
  mintExoputeEphemeralTurnCredentials,
  parseStunMessage,
  verifyExoputeEphemeralTurnCredentials
};

/**
 * Backwards-compatible factory delegating to `createPeerComputeTurnDelegationServer`.
 * Pass `mode: 'exopute-supernode'` or `supernodeEndpoint` to delegate directly to
 * PeerCompute's native Go `exopute-supernode` + `relay-go` infrastructure.
 */
export async function createLocalStunTurnServer(options = {}) {
  return createPeerComputeTurnDelegationServer(options);
}

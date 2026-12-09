import { SPH_REACTION_RESIDUAL_LEDGER_LAYOUT as emissionLayout } from './sphReactionResidualLedgerGpu.js';

const histories = new WeakMap();
const historyReads = new WeakMap();

const physicalOffset = Math.ceil(emissionLayout.rowWords / 4) * 4;
const historyRowWords = physicalOffset + 52;

export const SPH_REACTION_RESIDUAL_HISTORY_LAYOUT = Object.freeze({
  ...emissionLayout,
  schema: 'peercompute.ulg.reaction-residual-history.v2',
  version: 2,
  headerWords: 64,
  physicalOffset,
  stateOffset: physicalOffset,
  thermoOffset: physicalOffset + 8,
  mechanicsOffset: physicalOffset + 20,
  rowWords: historyRowWords,
  rowBytes: historyRowWords * 4
});

export const SPH_REACTION_RESIDUAL_HISTORY_ERROR = 1048576;
export const SPH_REACTION_RESIDUAL_HISTORY_TRANSPORT_REQUIRED = 2097152;

export function registerSphReactionResidualHistoryOwner(history, owner) {
  histories.set(history, owner);
}

export function retainSphReactionResidualHistoryRead(history, owner) {
  owner.readers++;
  let live = true;
  const read = Object.freeze({
    history,
    buffer: history.buffer,
    transportRecord: owner.emittedRead ? null : owner.transportRead?.record ?? null,
    controlBuffer: owner.controlBuffer,
    validate() {
      if (!live || owner.retired) throw new TypeError('Residual history read is retired');
      return true;
    },
    release() {
      // The last reader may trigger retirement of an already closed producer.
      // Preserve idempotent reference accounting while retrying failed cleanup.
      if (!live) {
        owner.retire();
        return false;
      }
      live = false;
      owner.readers--;
      owner.retire();
      return true;
    }
  });
  historyReads.set(read, owner);
  return read;
}

export function borrowSphReactionResidualHistory(history, { device } = {}) {
  const owner = histories.get(history);
  if (!owner || owner.device !== device || !owner.privateLive || owner.retired) {
    throw new TypeError('Residual history requires its original live private owner');
  }
  return retainSphReactionResidualHistoryRead(history, owner);
}

export function forkSphReactionResidualHistoryRead(read, { device } = {}) {
  const owner = historyReads.get(read);
  if (!owner || owner.device !== device) {
    throw new TypeError('Residual history fork requires its original retained read');
  }
  read.validate();
  return retainSphReactionResidualHistoryRead(read.history, owner);
}

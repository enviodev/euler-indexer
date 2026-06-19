// Pure id helpers, mirroring the subgraph's Bytes manipulation in
// src/utils/tracking.ts. Addresses are lowercased so ids are stable.

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

const ADDRESS_PREFIX_HEX_LENGTH = 2 + 19 * 2; // "0x" + 19 bytes

/**
 * The EVC address prefix: the first 19 bytes of an address, shared by an
 * owner's main account and all 256 of its sub-accounts. Subgraph equivalent:
 * `Bytes.fromUint8Array(account.slice(0, 19))`.
 */
export function getAddressPrefix(account: string): string {
  return account.toLowerCase().slice(0, ADDRESS_PREFIX_HEX_LENGTH);
}

/**
 * Tracking id for an (account, vault) position: `account ++ vault`.
 * Subgraph equivalent: `account.concat(vault)`.
 */
export function makeTrackingId(account: string, vault: string): string {
  return account.toLowerCase() + vault.toLowerCase().slice(2);
}

export function isZeroAddress(account: string): boolean {
  return account.toLowerCase() === ZERO_ADDRESS;
}

/**
 * Chain-scope an id. The subgraph runs one deployment per network (separate
 * databases); this indexer puts all chains in one database, so entity ids are
 * prefixed with the chain id to keep per-chain positions from colliding (e.g.
 * the same owner active on mainnet and base).
 */
export function scopedId(chainId: number, rawId: string): string {
  return `${chainId}_${rawId}`;
}

import type {
  EvmOnEventContext,
  TrackingActiveAccount,
  TrackingVaultBalance,
} from "envio";
import { getAddressPrefix, isZeroAddress, makeTrackingId, scopedId } from "./ids";

type Meta = {
  blockNumber: bigint;
  blockTimestamp: bigint;
  transactionHash: string;
};

/** Build the block/tx metadata stored on every tracking entity. */
export function metaOf(event: {
  block: { number: number; timestamp: number };
  transaction: { hash: string };
}): Meta {
  return {
    blockNumber: BigInt(event.block.number),
    blockTimestamp: BigInt(event.block.timestamp),
    transactionHash: event.transaction.hash,
  };
}

type Position = { balance: bigint; debt: bigint };

/**
 * Port of the subgraph's `trackActions()`.
 *
 * The subgraph read the account's absolute balance/debt with on-chain
 * `balanceOf` / `debtOf` calls on every event. Here we derive the new position
 * from the previous stored position plus the event delta (`compute`), so the
 * indexer needs no RPC and stays fully HyperSync-speed:
 *   - vault shares come from ERC20 `Transfer` (exact)
 *   - debt comes from `Borrow` / `Repay` (principal; clamped at zero on repay)
 *
 * It then maintains the same two entities the subgraph does:
 *   - TrackingVaultBalance: the (account, vault) position
 *   - TrackingActiveAccount: the per-owner deposits/borrows lists
 */
export async function applyTracking(
  context: EvmOnEventContext,
  chainId: number,
  account: string,
  vault: string,
  compute: (prev: Position) => Position,
  meta: Meta,
): Promise<void> {
  // Skip the zero address (mints / burns), exactly like the subgraph.
  if (isZeroAddress(account)) return;

  const accountLc = account.toLowerCase();
  const vaultLc = vault.toLowerCase();
  const addressPrefix = getAddressPrefix(accountLc);
  // Entity ids are chain-scoped (see scopedId); the descriptive fields below
  // keep the raw on-chain values.
  const activeAccountId = scopedId(chainId, addressPrefix);
  const trackingId = scopedId(chainId, makeTrackingId(accountLc, vaultLc));

  const prevEntity = await context.TrackingVaultBalance.get(trackingId);
  const prev: Position = {
    balance: prevEntity?.balance ?? 0n,
    debt: prevEntity?.debt ?? 0n,
  };
  const next = compute(prev);

  // Load (or start) the per-owner aggregate keyed by the 19-byte prefix.
  const existing = await context.TrackingActiveAccount.get(activeAccountId);
  const deposits = existing ? [...existing.deposits] : [];
  const borrows = existing ? [...existing.borrows] : [];

  const hasDeposits = next.balance > 0n;
  const hasBorrows = next.debt > 0n;

  // deposits list: add when the position has shares, remove when it just
  // dropped to zero (only if it previously held shares).
  if (hasDeposits) {
    if (!deposits.includes(trackingId)) deposits.push(trackingId);
  } else if (prev.balance > 0n) {
    const i = deposits.indexOf(trackingId);
    if (i !== -1) deposits.splice(i, 1);
  }

  // borrows list: same logic, for debt.
  if (hasBorrows) {
    if (!borrows.includes(trackingId)) borrows.push(trackingId);
  } else if (prev.debt > 0n) {
    const i = borrows.indexOf(trackingId);
    if (i !== -1) borrows.splice(i, 1);
  }

  const activeAccount: TrackingActiveAccount = {
    id: activeAccountId,
    addressPrefix,
    deposits,
    borrows,
    blockNumber: meta.blockNumber,
    blockTimestamp: meta.blockTimestamp,
    transactionHash: meta.transactionHash,
  };
  context.TrackingActiveAccount.set(activeAccount);

  const balanceEntity: TrackingVaultBalance = {
    id: trackingId,
    vault: vaultLc,
    addressPrefix,
    account: accountLc,
    balance: next.balance,
    debt: next.debt,
    blockNumber: meta.blockNumber,
    blockTimestamp: meta.blockTimestamp,
    transactionHash: meta.transactionHash,
  };
  context.TrackingVaultBalance.set(balanceEntity);
}

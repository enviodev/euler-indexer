import { indexer } from "envio";
import { applyTracking, metaOf } from "../tracking";

// EulerEarn / Securitize ERC-4626 vault events. Subgraph equivalent:
// src/erc4626-vault.ts (Transfer moves shares; these vaults have no debt).

indexer.onEvent(
  { contract: "EulerEarnVault", event: "Transfer" },
  async ({ event, context }) => {
    const meta = metaOf(event);
    const value = event.params.value;
    await applyTracking(
      context,
      event.chainId,
      event.params.from,
      event.srcAddress,
      (prev) => ({ balance: prev.balance - value, debt: prev.debt }),
      meta,
    );
    await applyTracking(
      context,
      event.chainId,
      event.params.to,
      event.srcAddress,
      (prev) => ({ balance: prev.balance + value, debt: prev.debt }),
      meta,
    );
  },
);

import { indexer } from "envio";
import { applyTracking, metaOf } from "../tracking";

// EVault lending vault events. Subgraph equivalent: src/euler-vault.ts
// (Transfer moves shares; Borrow/Repay move debt). The emitting vault address
// is `event.srcAddress`.

indexer.onEvent(
  { contract: "EulerVault", event: "Transfer" },
  async ({ event, context }) => {
    const meta = metaOf(event);
    const value = event.params.value;
    // from loses shares, to gains shares; debt is untouched by a Transfer.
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

indexer.onEvent(
  { contract: "EulerVault", event: "Borrow" },
  async ({ event, context }) => {
    const assets = event.params.assets;
    await applyTracking(
      context,
      event.chainId,
      event.params.account,
      event.srcAddress,
      (prev) => ({ balance: prev.balance, debt: prev.debt + assets }),
      metaOf(event),
    );
  },
);

indexer.onEvent(
  { contract: "EulerVault", event: "Repay" },
  async ({ event, context }) => {
    const assets = event.params.assets;
    await applyTracking(
      context,
      event.chainId,
      event.params.account,
      event.srcAddress,
      (prev) => {
        const debt = prev.debt - assets;
        return { balance: prev.balance, debt: debt > 0n ? debt : 0n };
      },
      metaOf(event),
    );
  },
);

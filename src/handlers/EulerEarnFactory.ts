import { indexer, type Vault } from "envio";
import { scopedId } from "../ids";

// EulerEarn factory `CreateEulerEarn` -> register the new EulerEarn vault as a
// dynamic EulerEarnVault contract, and record the Vault entity.
// Subgraph equivalent: src/factories/euler-earn-factory.ts

indexer.contractRegister(
  { contract: "EulerEarnFactory", event: "CreateEulerEarn" },
  async ({ event, context }) => {
    context.chain.EulerEarnVault.add(event.params.eulerEarn);
  },
);

indexer.onEvent(
  { contract: "EulerEarnFactory", event: "CreateEulerEarn" },
  async ({ event, context }) => {
    const vault: Vault = {
      id: scopedId(event.chainId, event.params.eulerEarn.toLowerCase()),
      factory: event.srcAddress.toLowerCase(),
    };
    context.Vault.set(vault);
  },
);

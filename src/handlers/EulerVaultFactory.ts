import { indexer, type Vault } from "envio";
import { scopedId } from "../ids";

// EVault factory `ProxyCreated` -> register the new EVault as a dynamic
// EulerVault contract, and record the Vault entity.
// Subgraph equivalent: src/factories/euler-vault-factory.ts

indexer.contractRegister(
  { contract: "EVaultFactory", event: "ProxyCreated" },
  async ({ event, context }) => {
    context.chain.EulerVault.add(event.params.proxy);
  },
);

indexer.onEvent(
  { contract: "EVaultFactory", event: "ProxyCreated" },
  async ({ event, context }) => {
    const vault: Vault = {
      id: scopedId(event.chainId, event.params.proxy.toLowerCase()),
      factory: event.srcAddress.toLowerCase(),
    };
    context.Vault.set(vault);
  },
);

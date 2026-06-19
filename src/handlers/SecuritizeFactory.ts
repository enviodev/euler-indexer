import { indexer, type Vault } from "envio";
import { scopedId } from "../ids";

// Securitize factory `ContractDeployed` -> register the deployed ERC-4626
// vault as a dynamic EulerEarnVault contract, and record the Vault entity.
// Subgraph equivalent: src/factories/base-factory.ts (configured on mainnet).

indexer.contractRegister(
  { contract: "SecuritizeFactory", event: "ContractDeployed" },
  async ({ event, context }) => {
    context.chain.EulerEarnVault.add(event.params.deployedContract);
  },
);

indexer.onEvent(
  { contract: "SecuritizeFactory", event: "ContractDeployed" },
  async ({ event, context }) => {
    const vault: Vault = {
      id: scopedId(event.chainId, event.params.deployedContract.toLowerCase()),
      factory: event.srcAddress.toLowerCase(),
    };
    context.Vault.set(vault);
  },
);

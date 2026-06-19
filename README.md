# Euler V2 — Envio HyperIndex

A [HyperIndex](https://docs.envio.dev) port of the Euler V2 subgraph. It tracks
every Euler vault deployed across **21 HyperSync-supported chains** and, for
every account, which vault positions it currently has a **deposit** or a
**borrow** in — from a single config and a single GraphQL API.

Unlike the subgraph, this indexer is **fully event-sourced**: vault share
balances come from `Transfer` events and debt from `Borrow` / `Repay` events,
so it needs **no RPC endpoints** and runs at full HyperSync speed. (The
subgraph made a `balanceOf` + `debtOf` RPC call on every single event.)

## Entities

| Entity                 | Description                                                                 |
| ---------------------- | --------------------------------------------------------------------------- |
| `Vault`                | Every vault, mapped to the factory that deployed it.                        |
| `TrackingVaultBalance` | Per `(account, vault)` current share `balance` and `debt`.                  |
| `TrackingActiveAccount`| Per EVC owner (19-byte prefix): the lists of positions it deposits/borrows. |

## What's indexed

| Source contract     | Event                | Effect                                            |
| ------------------- | -------------------- | ------------------------------------------------- |
| `EVaultFactory`     | `ProxyCreated`       | Register a new `EulerVault`; write `Vault`.       |
| `EulerEarnFactory`  | `CreateEulerEarn`    | Register a new `EulerEarnVault`; write `Vault`.   |
| `SecuritizeFactory` | `ContractDeployed`   | Register a new `EulerEarnVault`; write `Vault`.   |
| `EulerVault`        | `Transfer/Borrow/Repay` | Update the account's balance/debt + active lists. |
| `EulerEarnVault`    | `Transfer`           | Update the account's balance + active lists.      |

`EulerVault` and `EulerEarnVault` are registered dynamically at runtime as the
factories deploy them (the HyperIndex equivalent of subgraph templates).

## Chains

All 21 HyperSync-supported chains from the subgraph: Ethereum, Optimism, BNB,
Gnosis, Unichain, Polygon, Monad, Sonic, Worldchain, HyperEVM, Swell, Morph,
Mantle, Base, Plasma, Sepolia, Arbitrum, Avalanche, Ink, Linea, Berachain.

> The subgraph's `tac`, `tac-turin` and `bob` networks are **not** supported by
> HyperSync and were intentionally omitted, per scope.

## Run

```bash
pnpm dev          # codegen + spin up Postgres/Hasura + index all 21 chains
```

Visit http://localhost:8080 for the GraphQL playground (local password `testing`).

> Switching between `config.yaml` and `config.test.yaml` changes the chain set,
> so add `--restart` the first time you switch: `pnpm envio start --restart`.

### Fast local verification

`config.test.yaml` indexes a bounded slice of Ethereum mainnet + Base (~120k
blocks each) so a full sync completes in seconds — handy for a smoke test and a
quick multichain demo:

```bash
ENVIO_CONFIG=config.test.yaml pnpm dev
```

## Example queries

```graphql
# Active borrowers and what they owe
{
  TrackingVaultBalance(where: { debt: { _gt: "0" } }, order_by: { debt: desc }) {
    account
    vault
    balance
    debt
  }
}
```

```graphql
# An owner's full position set across all of its EVC sub-accounts
{
  TrackingActiveAccount {
    addressPrefix
    deposits
    borrows
  }
}
```

## Pre-requisites

- [Node.js v22+ (v24 recommended)](https://nodejs.org/en/download/current)
- [pnpm (use v8 or newer)](https://pnpm.io/installation)
- [Docker](https://www.docker.com/products/docker-desktop/) or [Podman](https://podman.io/)

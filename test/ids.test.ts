import { describe, it, expect } from "vitest";
import { getAddressPrefix, makeTrackingId, isZeroAddress, scopedId, ZERO_ADDRESS } from "../src/ids";

const account = "0x1111111111111111111111111111111111111111";
const subAccount = "0x11111111111111111111111111111111111111ff"; // same owner, sub-account 0xff
const vault = "0xABCdEF0000000000000000000000000000000001";

describe("ids", () => {
  it("address prefix is the first 19 bytes, lowercased", () => {
    const prefix = getAddressPrefix(account);
    expect(prefix).toBe("0x11111111111111111111111111111111111111"); // 0x + 38 hex
    expect(prefix.length).toBe(2 + 38);
  });

  it("an account and its EVC sub-account share the same prefix", () => {
    expect(getAddressPrefix(account)).toBe(getAddressPrefix(subAccount));
  });

  it("tracking id is account ++ vault, lowercased", () => {
    expect(makeTrackingId(account, vault)).toBe(
      account.toLowerCase() + vault.toLowerCase().slice(2),
    );
    expect(makeTrackingId(account, vault).length).toBe(2 + 80); // 0x + 40 bytes
  });

  it("detects the zero address regardless of case", () => {
    expect(isZeroAddress(ZERO_ADDRESS)).toBe(true);
    expect(isZeroAddress(account)).toBe(false);
  });

  it("chain-scopes ids so the same position on two chains does not collide", () => {
    const raw = makeTrackingId(account, vault);
    expect(scopedId(1, raw)).toBe(`1_${raw}`);
    expect(scopedId(8453, raw)).not.toBe(scopedId(1, raw));
  });
});

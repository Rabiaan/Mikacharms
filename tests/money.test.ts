import assert from "node:assert/strict";
import test from "node:test";
import { STORE_CURRENCY, formatCompactMoney, formatMoney } from "../src/lib/utils";

test("money is displayed in PKR by default", () => {
  assert.equal(STORE_CURRENCY, "PKR");
  assert.match(formatMoney(3850), /^PKR/);
  assert.match(formatCompactMoney(3850), /^PKR/);
  assert.ok(!formatMoney(3850).includes("$"));
});

test("compact money keeps whole amounts without decimals", () => {
  assert.match(formatCompactMoney(3850), /3,850/);
  assert.ok(!formatCompactMoney(3850).includes("."));
});

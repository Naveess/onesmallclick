// Phase H2: the shop dock's short prices (decision 44: 2.1k, 12k, 1.4M; rounded down like every counter).
// Run: node scripts/check-shop.mjs   (Node 22.6+ reads the TypeScript file directly)
import { shortNum } from "../src/game/format.ts";

const cases = [
  [0, "0"], [150, "150"], [999, "999"], [1000, "1k"], [1550, "1.5k"], [2190, "2.1k"], [9999, "9.9k"],
  [10000, "10k"], [12000, "12k"], [999999, "999k"], [1000000, "1M"], [1450000, "1.4M"], [12345678, "12.3M"],
  [3.2e9, "3.2B"], [1499.9, "1.4k"],
];
let bad = 0;
for (const [n, want] of cases) {
  const got = shortNum(n);
  if (got !== want) { bad++; console.log(`FAIL shortNum(${n}) = ${got}, want ${want}`); }
}
console.log(bad ? `${bad} failed` : `All ${cases.length} short prices OK`);
process.exit(bad ? 1 : 0);

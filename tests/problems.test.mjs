// Checks every daily problem: the stored answer must match the worked solution shown to players.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const html = readFileSync(new URL("../docs/problem.html", import.meta.url), "utf8");
const from = html.indexOf("const P=["), to = html.indexOf("];", from) + 2;
const P = vm.runInNewContext(html.slice(from, to) + "P");
const pick = html.match(/const FIRST=\d+,SWITCH=\d+;\s*const probFor=[^;]+;/)[0];
const probFor = vm.runInNewContext(`${pick}probFor`, { P });

const SUPER = { "⁰": 0, "¹": 1, "²": 2, "³": 3, "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9 };
function numbers(text) {
  const found = [];
  const re = /(\d[\d,]*(?:\.\d+)?)(?:\s*×\s*10([⁰¹²³⁴-⁹]+))?(\s*billion)?/g;
  for (const [, n, power, billion] of text.matchAll(re)) {
    let v = Number(n.replace(/,/g, ""));
    if (power) v *= 10 ** Number([...power].map((c) => SUPER[c]).join(""));
    found.push(billion ? v * 1e9 : v);
  }
  return found;
}
for (const p of P) {
  test(p.title, () => {
    assert.ok(Number.isFinite(p.ans) && p.ans > 0, "the keypad only accepts positive answers");
    assert.ok(numbers(p.sol).some((v) => Math.abs(v / p.ans - 1) < 0.01), `${p.ans} is not in "${p.sol}"`);
    for (const key of ["topic", "text", "unit", "hint", "story"]) assert.ok(p[key]);
  });
}
test("old days keep their problem, and new ones do not repeat for 44 days", () => {
  for (let n = 1; n < 72; n++) assert.equal(probFor(n).title, P[(n - 1) % 14].title);
  assert.equal(P.length, 44);
  assert.equal(new Set(Array.from({ length: 44 }, (_, i) => probFor(72 + i).title)).size, 44);
  assert.equal(probFor(72).title, "The tireless pump");
});

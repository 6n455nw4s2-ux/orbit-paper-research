import { plan, replay } from "./orbit.mjs";

let count = 0;
function check(ok, name) {
  if (!ok) throw new Error(name);
  count++;
}
function rejects(fn, name) {
  try { fn(); } catch (err) { return check(err instanceof RangeError, name); }
  throw new Error(name);
}
const q = (id, time, bid, ask = bid) => ({ id, time, bid, ask });
for (const d of [1, -1]) {
  const p = plan({ side: d === 1 ? "long" : "short", entry: 100,
    stop: 100 - d * 5, target: 100 + d * 8, start: 10, until: 20 });
  const run = (...quotes) => replay(p, quotes);
  check(Object.isFrozen(p), "locked levels");
  check(run(q(1, 9, 100)).status === "waiting", "before activation");
  check(run(q(1, 10, 99, 101)).status === "waiting", "spread");
  check(run(q(1, 10, 100)).status === "open", "exact touch");
  check(run(q(1, 20, 100)).status === "expired", "expiry boundary");
  check(run(q(1, 11, p.stop)).status === "invalidated", "gap past stop");
  const r = run(q(1, 11, 100 + d), q(2, 11, 100 - d), q(3, 11, p.target));
  check(r.fill.id === 2 && r.ticks === 9, "same-time crossing and target");
  const loss = run(q(1, 12, 100), q(2, 21, p.stop - d));
  check(loss.exit.reason === "stop" && loss.ticks === -6, "gap after fill");
  rejects(() => run(q(1, 11, 100), q(1, 12, 101)), "duplicate ID");
  rejects(() => run(q(1, 11, 100), q(2, 10, 101)), "reversed time");
  rejects(() => run(q(1, 11, 102, 101)), "crossed quote");
  rejects(() => plan({ ...p, stop: p.target }), "invalid stop");
}
console.log(count + " checks passed");

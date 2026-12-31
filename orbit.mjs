// Offline replay. Prices are positive integers in the same tick units.
function positive(x) {
  return Number.isSafeInteger(x) && x > 0;
}

export function plan({ side, entry, stop, target, start, until }) {
  const d = side === "long" ? 1 : side === "short" ? -1 : 0;
  if (![entry, stop, target].every(positive) ||
      d * (entry - stop) <= 0 || d * (target - entry) <= 0 ||
      !Number.isSafeInteger(start) || start < 0 ||
      !Number.isSafeInteger(until) || until <= start) {
    throw new RangeError("Invalid direction, price levels or time window");
  }
  return Object.freeze({ side, entry, stop, target, start, until });
}

export function replay(input, quotes) {
  const levels = plan(input);
  const { side, entry, stop, target, start, until } = levels;
  const d = side === "long" ? 1 : -1;
  let lastId = -1, lastTime = -1, fill;
  for (const { id, time, bid, ask } of quotes) {
    if (!Number.isSafeInteger(id) || id <= lastId ||
        !Number.isSafeInteger(time) || time < lastTime || time < 0 ||
        !positive(bid) || !positive(ask) || bid > ask) {
      throw new RangeError("Invalid or out-of-order quote");
    }
    lastId = id;
    lastTime = time;
    if (time < start) continue;
    const take = d === 1 ? ask : bid;
    const mark = d === 1 ? bid : ask;
    if (!fill) {
      if (time >= until) return { levels, status: "expired" };
      if (d * (mark - stop) <= 0) return { levels, status: "invalidated" };
      if (d * (take - entry) > 0) continue;
      fill = { id, time, price: take };
    }
    const stopped = d * (mark - stop) <= 0;
    if (stopped || d * (mark - target) >= 0) {
      const price = stopped ? mark : target;
      const exit = { id, time, price, reason: stopped ? "stop" : "target" };
      return { levels, status: "closed", fill, exit, ticks: d * (price - fill.price) };
    }
  }
  return fill ? { levels, status: "open", fill } : { levels, status: "waiting" };
}

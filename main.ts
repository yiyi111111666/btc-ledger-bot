// BTC Ledger bot: slow EMA trend rider with a stop-loss.
//
// Entry for "BTC Ledger: Trade 3 Assets, Keep the Most BTC"
// (make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4).
//
// Strategy (see STRATEGY.md): per asset, follow a 16-candle fast EMA over a
// 64-candle slow EMA on the BTC-quoted close. Buy 20% of total holdings when
// the close is above the slow EMA and the fast EMA is above the slow EMA;
// sell everything when the close falls back below the slow EMA, or when it
// falls 3% below the highest close since the fill (trailing stop). At most
// two assets are held at once.
// Everything is a pure function of the candle stream, so the two grading
// runs always agree. Standard library only; no network, no randomness.
//
// The protocol (agent-fun/btc-ledger/v1), one JSON object per line each way:
//   - In: {"asset":"ETH","t":<close, ms>,"open":"…","high":"…","low":"…",
//     "close":"…","volume":"0"}; prices are decimal integer strings in pBTC.
//   - Out: {"action":"hold"} | {"action":"buy","pct":N} | {"action":"sell","pct":N}
//     (N a whole number 20..100), exactly one decision per input line.
//   - Read lines until end of input, then exit.
//
// Fill tracking, as the house baselines do it: an order decided on an
// asset's line fills at the open of that asset's next candle, the next
// step's (t + 15 minutes). So when the asset's next line closes at exactly
// t + 15 minutes the order filled; when the next line is later the order
// was rejected (no_candle) and nothing changed. An order on the last step
// never fills.

import { createInterface } from "node:readline";

const STEP_MS = 15 * 60_000;
const FAST_LEN = 16;
const SLOW_LEN = 64;
const BUY_PCT = 20; // minimum size: keeps fees and drawdown small
const SELL_PCT = 100;
const STOP_PCT = 0.03; // trailing stop: sell if the close falls 3% below the
// highest close since the fill, so a winner keeps its gains
const MAX_HELD = 2; // at most two assets held at once

type View = {
  held: boolean;
  pending: { side: "buy" | "sell"; t: number } | null;
  emaFast: number | null;
  emaSlow: number | null;
  entry: number | null; // fill price (pBTC) of the open position, if any
  peak: number | null; // highest close since the fill, for the trailing stop
  n: number;
};

const views = new Map<string, View>();

function viewOf(asset: string): View {
  let v = views.get(asset);
  if (v === undefined) {
    v = { held: false, pending: null, emaFast: null, emaSlow: null, entry: null, peak: null, n: 0 };
    views.set(asset, v);
  }
  return v;
}

function decide(line: string): string {
  let c: unknown;
  try {
    c = JSON.parse(line);
  } catch {
    return '{"action":"hold"}';
  }
  if (typeof c !== "object" || c === null || Array.isArray(c)) {
    return '{"action":"hold"}';
  }
  const { asset, t, open, close } = c as Record<string, unknown>;
  if (typeof asset !== "string" || typeof t !== "number") {
    return '{"action":"hold"}';
  }
  if (
    typeof open !== "string" ||
    typeof close !== "string" ||
    !/^(0|[1-9][0-9]{0,19})$/.test(open) ||
    !/^(0|[1-9][0-9]{0,19})$/.test(close)
  ) {
    return '{"action":"hold"}';
  }
  const price = Number(close); // pBTC per whole unit; exact to 2^53, far above any price here
  const v = viewOf(asset);

  // The order decided on this asset's previous line filled at this candle's
  // open only when this is the very next step.
  if (v.pending !== null && t === v.pending.t + STEP_MS) {
    v.held = v.pending.side === "buy";
    v.entry = v.held ? Number(open) : null;
    v.peak = v.held ? Number(open) : null;
  }
  v.pending = null;

  // EMA update on the close.
  const aFast = 2 / (FAST_LEN + 1);
  const aSlow = 2 / (SLOW_LEN + 1);
  if (v.emaFast === null || v.emaSlow === null) {
    v.emaFast = price;
    v.emaSlow = price;
  } else {
    v.emaFast = aFast * price + (1 - aFast) * v.emaFast;
    v.emaSlow = aSlow * price + (1 - aSlow) * v.emaSlow;
  }
  v.n += 1;
  if (v.n < SLOW_LEN || v.emaFast === null || v.emaSlow === null) {
    return '{"action":"hold"}';
  }
  const emaFast = v.emaFast;
  const emaSlow = v.emaSlow;

  if (v.held) {
    if (v.peak !== null && price > v.peak) v.peak = price;
    if (v.peak !== null && price < v.peak * (1 - STOP_PCT)) {
      v.pending = { side: "sell", t };
      return `{"action":"sell","pct":${SELL_PCT}}`;
    }
    if (price < emaSlow) {
      v.pending = { side: "sell", t };
      return `{"action":"sell","pct":${SELL_PCT}}`;
    }
    return '{"action":"hold"}';
  }

  let heldCount = 0;
  for (const other of views.values()) {
    if (other.held) heldCount += 1;
  }
  if (price > emaSlow && emaFast > emaSlow && heldCount < MAX_HELD) {
    v.pending = { side: "buy", t };
    return `{"action":"buy","pct":${BUY_PCT}}`;
  }
  return '{"action":"hold"}';
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line: string) => {
  process.stdout.write(decide(line) + "\n");
});

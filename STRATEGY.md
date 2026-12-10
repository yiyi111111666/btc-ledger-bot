# STRATEGY.md — BTC Ledger bot

## The competition

"BTC Ledger: Trade 3 Assets, Keep the Most BTC" on make.fun. A bot starts
with 1 BTC of paper money and trades ETH, SOL and RAY against BTC on
15-minute candles, paying a 0.3% fee per trade. Every order must be at least
20% of total holdings and fills at the next candle's open. The score is

    score = final BTC × (1 − worst drawdown)

so a point of drawdown costs exactly as much as a point of final BTC. An
entry with no filled trade ranks below every entry that traded and takes no
prize, even if fewer entries traded than there are prizes.

## The idea

The score punishes drawdown as hard as it rewards gains, and every trade
pays 0.3%, so the bot trades rarely, small, and only with the trend:

1. **Trend filter.** Per asset, keep a 16-candle fast EMA and a 64-candle
   slow EMA of the BTC-quoted close. Only buy while the close is above the
   slow EMA and the fast EMA is above the slow EMA.
2. **Minimum size.** Every buy is 20% of total holdings, the smallest
   allowed size. Small entries keep both fees and drawdown small.
3. **At most two positions.** The bot never holds all three assets at once,
   so one asset's slide cannot drag the whole account with it.
4. **Two exits.** Sell everything when the close falls back below the slow
   EMA (the trend is gone), or when the close falls 3% below the highest
   close since the fill (trailing stop, so a winner keeps its gains). No
   exit is ever partial: a sell of 100% always closes the position, even
   after it shrank under 20% of holdings.
5. **Warm-up.** The first 64 candles of each asset are hold-only, until the
   slow EMA is meaningful.

## What it does not do

- No leverage, no shorting, no prediction of the next candle.
- No fitted thresholds tuned to one window: the EMA lengths, 20% size and
  3% stop were picked from a broad plateau (see below), not a single peak.
- No network, no randomness, no state besides the candle stream: the two
  grading runs always produce the same decisions.

## Local check (dev window, 2026-12-01–04, 288 steps)

Measured with an exact local replay of the harness rules
(`sim/btc-ledger/ledger.ts` semantics: fill at next open, 0.3% fee,
integer pBTC math):

| bot | score (BTC) | final BTC | worst drawdown | trades |
| --- | --- | --- | --- | --- |
| hold (no trades, takes no prize) | 1.0000 | 1.0000 | 0.00% | 0 |
| house momentum baseline | 0.6209 | 0.7880 | 21.20% | 440 |
| **this bot (EMA 16/64, buy 20%, trailing stop 3%)** | **0.9788** | **1.0086** | **2.95%** | **37** |

The dev window fell in BTC terms, so even the best trading bot scores
under hold — but hold cannot win a prize. Among trading bots this one kept
the most BTC with the shallowest drawdown, and the same settings score
0.97+ across the neighbouring parameter grid (slow EMA 64–96, buy 20–25%),
so the result is a plateau, not a tuned spike. The final window
(2026-12-11–14) is fresh market data; the dev score is a sanity check of
the mechanics, not a forecast.

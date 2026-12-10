[![make.fun](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![Rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/yiyi111111666/btc-ledger-bot/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![Reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/yiyi111111666/btc-ledger-bot/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

[BTC Ledger bounty on make.fun](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

# BTC Ledger bot

Entry for the make.fun bounty **"BTC Ledger: Trade 3 Assets, Keep the Most BTC"** (`make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4`).

- `main.ts` — the bot. Node 22, standard library only. Reads one JSON candle per line on stdin, writes exactly one decision per line on stdout.
- `STRATEGY.md` — how it decides, and its dev-window check.
- `LICENSE` — MIT.

## Run it locally

```sh
# pipe BTC-quoted candles (agent-fun/btc-ledger/v1 lines) to the bot:
node main.ts < candles.ndjson
```

## Grade it with the kit

From the unpacked competition kit:

```sh
node cli/makefun.mjs grade-local --kit . --bot /path/to/this/repo --driver process
```

# Kalshi–Polymarket arbitrage calculator

Works out whether buying Yes on one prediction market and No on the other locks in a profit, how far apart the two prices must be, and what the profit is after fees and interest.

![The calculator showing an $11.97 profit on 1,000 shares](assets/screenshot.png)

## Run it

Open `index.html` in a browser. There is nothing to install or build. Fonts load from Google Fonts, and the page falls back to system fonts offline.

You type the prices in yourself. The page doesn't fetch live prices or place trades.

## How it works

One side of a Yes/No pair always pays $1, so the trade makes money when both sides together cost less than $1 after costs:

```
profit = shares − cost of both sides − fees − other costs + interest
gap    = $1 − Kalshi price − Polymarket price
```

The calculator tries both pairings, keeps the one with the higher return, and searches for the highest price that still breaks even, beats idle cash, or reaches your target return.

It accounts for:

- the number of shares, or a total budget
- trading fees by market type, and whether each order fills now or rests on the book
- interest on each exchange, and who qualifies for it
- slippage, deposit fees, rebates and fixed costs
- days to payout, and what the cash could earn elsewhere
- the chance that the two markets settle differently

## Fees and interest used

Checked on 30 December 2026. Exchanges change these often, so confirm them before trading.

| | Trading fee when an order fills now | Interest on open positions |
|---|---|---|
| Kalshi | 0.07 × shares × price × (1 − price) | 3.65% APY, users in the US only |
| Polymarket (international) | 0 to 0.05 × shares × price × (1 − price), by market type | 3.25% a year, flagged markets only |
| Polymarket US | 0.0695 to 0.11 × shares × price × (1 − price), by 30-day volume | 3.5% a year with $25,000 or more open |

Kalshi also charges resting orders a quarter of its usual fee in some series.

Sources: [Kalshi fee rounding](https://docs.kalshi.com/getting_started/fee_rounding), [Kalshi interest](https://help.kalshi.com/en/articles/13823847-apy-on-kalshi), [Polymarket fees](https://docs.polymarket.com/trading/fees), [Polymarket holding rewards](https://help.polymarket.com/en/articles/13364459-holding-rewards), [Polymarket US fees](https://docs.polymarket.us/fees), [Polymarket US interest](https://docs.polymarket.us/learn/trading/interest-on-open-positions)

To update a rate, edit `TYPES` (Polymarket rates by market type), `F` (default costs and interest) or `kFee` (Kalshi's rates) in `index.html`. The text on the page that quotes a rate needs the same change.

## Tests

The tests compare the fee and interest maths with examples the exchanges publish. They need Node.js 18 or newer.

```bash
node --test tests/model.test.js
```

## Limits

- The two markets must ask the same question. If they settle differently, both sides can lose.
- Prices are assumed to hold for the whole order. For a large order, enter your average fill price or add slippage.
- Tax isn't included.

This is a calculator, not financial advice.

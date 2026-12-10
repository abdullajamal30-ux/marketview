# MarketView

A web-based charting workspace for global markets.

## Current build
- Responsive dark charting workspace
- Interactive candlestick chart powered by TradingView Lightweight Charts
- Sample watchlist for metals, forex, crypto, indices and equities
- Timeframe selector UI
- Volume histogram and optional EMA overlay
- Demo-only placeholder market values and generated OHLC candles

## Important data note
No live market-data provider is connected yet. All current prices and candles are illustrative demo data and must not be used for trading decisions.

## Run locally
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Next milestones
1. Select and validate a market-data provider with permitted redistribution and historical coverage.
2. Replace generated candles with historical REST data and live WebSocket updates.
3. Implement drawing tools, indicator settings, saved layouts and alerts.

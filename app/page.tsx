"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";

type Market = { symbol: string; name: string; category: string; price: string; change: string; positive: boolean };
const markets: Market[] = [
  { symbol: "XAUUSD", name: "Gold / US Dollar", category: "METALS", price: "2,650.40", change: "+0.42%", positive: true },
  { symbol: "BTCUSD", name: "Bitcoin / US Dollar", category: "CRYPTO", price: "97,420.00", change: "+1.28%", positive: true },
  { symbol: "EURUSD", name: "Euro / US Dollar", category: "FOREX", price: "1.08426", change: "-0.16%", positive: false },
  { symbol: "AAPL", name: "Apple Inc.", category: "STOCKS", price: "237.49", change: "+0.73%", positive: true },
  { symbol: "ETHUSD", name: "Ethereum / US Dollar", category: "CRYPTO", price: "3,640.20", change: "+0.91%", positive: true },
  { symbol: "GBPUSD", name: "British Pound / US Dollar", category: "FOREX", price: "1.27180", change: "-0.08%", positive: false },
  { symbol: "NAS100", name: "Nasdaq 100", category: "INDICES", price: "21,420.5", change: "+0.34%", positive: true },
];

const intervals = ["1m", "5m", "15m", "30m", "1H", "4H", "1D", "1W"];
const intervalSeconds: Record<string, number> = { "1m":60, "5m":300, "15m":900, "30m":1800, "1H":3600, "4H":14400, "1D":86400, "1W":604800 };
const palettes = { up: "#e9c779", down: "#986b32", grid: "#29251e", text: "#b7a27b" };

function makeCandles(seed: number, interval: string, count = 180) {
  let value = 100 + seed * 2;
  const step = intervalSeconds[interval] ?? 300;\n  const now = Math.floor(Date.now() / 1000 / step) * step;
  return Array.from({ length: count }, (_, i) => {
    const open = value;
    const drift = Math.sin(i / 8 + seed) * 0.7 + Math.cos(i / 17) * 0.35 + Math.sin(i * 1.7 + seed) * 0.8;
    const close = Math.max(2, open + drift);
    const high = Math.max(open, close) + 0.2 + ((i * 7 + seed) % 9) / 10;
    const low = Math.min(open, close) - 0.2 - ((i * 11 + seed) % 8) / 10;
    value = close;
    return {
      time: (now - (count - i) * step) as UTCTimestamp,
      open, high, low, close,
      volume: 120 + ((i * 37 + seed * 19) % 800),
    };
  });
}

export default function Home() {
  const hostRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const drawingToolRef = useRef<"crosshair" | "horizontal" | "trend">("crosshair");
  const firstTrendPointRef = useRef<{time: UTCTimestamp; price: number} | null>(null);
  const drawingSeriesRef = useRef<LineSeries[]>([]);
  const priceLinesRef = useRef<ReturnType<ReturnType<typeof createChart>["addSeries"]>[]>([]);
  const [selected, setSelected] = useState(markets[0]);
  const [interval, setInterval] = useState("5m");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("Watchlist");
  const [showVolume, setShowVolume] = useState(true);
  const [showEma, setShowEma] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawingTool, setDrawingTool] = useState<"crosshair" | "horizontal" | "trend">("crosshair");
  const [drawingsCount, setDrawingsCount] = useState(0);
  const [watch, setWatch] = useState(["XAUUSD", "BTCUSD", "EURUSD", "AAPL", "ETHUSD"]);

  const filtered = useMemo(() => markets.filter(m => (m.symbol + " " + m.name + " " + m.category).toLowerCase().includes(search.toLowerCase())), [search]);

  useEffect(() => {
    if (!hostRef.current) return;
    const chart = createChart(hostRef.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "#100e0a" }, textColor: "#b9aa8b", fontFamily: "Inter, ui-sans-serif, system-ui", fontSize: 11 },
      grid: { vertLines: { color: "#282218" }, horzLines: { color: "#282218" } },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: "#b08b4b", labelBackgroundColor: "#55401f" }, horzLine: { color: "#b08b4b", labelBackgroundColor: "#55401f" } },
      rightPriceScale: { borderColor: "#263244", scaleMargins: { top: 0.12, bottom: 0.22 } },
      timeScale: { borderColor: "#46371f", timeVisible: true, secondsVisible: false, rightOffset: 8 },
      handleScroll: true,
      handleScale: true,
    });
    chartRef.current = chart;
    const seed = markets.findIndex(m => m.symbol === selected.symbol) + 1;
    const candles = makeCandles(seed, interval);
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#e9c779", downColor: "#986b32", borderUpColor: "#ffe8a6",
      borderDownColor: "#c18b43", wickUpColor: "#ffe4a0", wickDownColor: "#d1a45d",
    });
    candleSeries.setData(candles);
    // Layered gold strokes create a visible halo around the close-price trace.
    const goldData = candles.map(c => ({ time: c.time, value: c.close }));
    const goldOuterGlow = chart.addSeries(LineSeries, {
      color: "rgba(231, 181, 78, 0.10)", lineWidth: 10,
      lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false,
    });
    goldOuterGlow.setData(goldData);
    const goldInnerGlow = chart.addSeries(LineSeries, {
      color: "rgba(255, 211, 119, 0.26)", lineWidth: 5,
      lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false,
    });
    goldInnerGlow.setData(goldData);
    const goldTrace = chart.addSeries(LineSeries, {
      color: "#ffe3a0", lineWidth: 2, lastValueVisible: false,
      priceLineVisible: false, crosshairMarkerVisible: true,
    });
    goldTrace.setData(goldData);
    if (showVolume) {
      const volume = chart.addSeries(HistogramSeries, {
        priceFormat: { type: "volume" }, priceScaleId: "volume",
        lastValueVisible: false, priceLineVisible: false,
      });
      volume.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      volume.setData(candles.map((c, i) => ({
        time: c.time, value: c.volume,
        color: c.close >= c.open ? "rgba(22,199,132,.42)" : "rgba(234,57,67,.42)",
      })));
    }
    if (showEma) {
      const ema = candles.map((c, i) => {
        const slice = candles.slice(Math.max(0, i - 19), i + 1);
        return { time: c.time, value: slice.reduce((sum, x) => sum + x.close, 0) / slice.length };
      });
      chart.addSeries(LineSeries, { color: "#7dc8c0", lineWidth: 2, lastValueVisible: false, priceLineVisible: false }).setData(ema);
    }
    drawingSeriesRef.current = [];
    priceLinesRef.current = [];
    firstTrendPointRef.current = null;
    const onChartClick = (param: { time?: unknown; point?: { x: number; y: number } }) => {
      if (!param.time || !param.point || drawingToolRef.current === "crosshair") return;
      const price = candleSeries.coordinateToPrice(param.point.y);
      if (price === null) return;
      const time = param.time as UTCTimestamp;
      if (drawingToolRef.current === "horizontal") {
        const line = candleSeries.createPriceLine({
          price, color: "#e8bd68", lineWidth: 2, lineStyle: 2,
          axisLabelVisible: true, title: "LEVEL",
        });
        priceLinesRef.current.push(line as never);
        setDrawingsCount(v => v + 1);
      } else if (drawingToolRef.current === "trend") {
        if (!firstTrendPointRef.current) {
          firstTrendPointRef.current = { time, price };
        } else {
          const first = firstTrendPointRef.current;
          const series = chart.addSeries(LineSeries, {
            color: "#e8bd68", lineWidth: 2, lastValueVisible: false,
            priceLineVisible: false, crosshairMarkerVisible: true,
          });
          series.setData([{ time: first.time, value: first.price }, { time, value: price }].sort((a,b) => Number(a.time)-Number(b.time)));
          drawingSeriesRef.current.push(series);
          firstTrendPointRef.current = null;
          setDrawingsCount(v => v + 1);
        }
      }
    };
    chart.subscribeClick(onChartClick);
    chart.timeScale().fitContent();
    const resize = () => chart.applyOptions({ width: hostRef.current?.clientWidth ?? 800 });
    window.addEventListener("resize", resize);
    return () => { chart.unsubscribeClick(onChartClick); window.removeEventListener("resize", resize); chart.remove(); chartRef.current = null; };
  }, [selected, interval, showVolume, showEma]);

  useEffect(() => { drawingToolRef.current = drawingTool; }, [drawingTool]);

  const clearDrawings = () => {
    const chart = chartRef.current;
    if (chart) drawingSeriesRef.current.forEach(series => { try { chart.removeSeries(series); } catch {} });
    drawingSeriesRef.current = [];
    priceLinesRef.current = [];
    firstTrendPointRef.current = null;
    setDrawingsCount(0);
  };

  const toggleWatch = (symbol: string) => setWatch(old => old.includes(symbol) ? old.filter(x => x !== symbol) : [...old, symbol]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">M</span><span>MARKET<span className="brand-light">VIEW</span></span></a>
        <div className="top-links"><span className="top-link active">Chart</span><span className="top-link">Markets</span><span className="top-link">Screeners <small>SOON</small></span></div>
        <div className="top-actions"><span className="market-status"><i /> DEMO DATA · LIVE FEED NOT CONNECTED</span><button className="avatar">AJ</button></div>
      </header>

      <section className="workspace">
        <aside className="left-rail">
          <button className="rail-button selected" title="Crosshair">⌖</button>
          <button className="rail-button" title="Trend line">／</button>
          <button className="rail-button" title="Horizontal line">↔</button>
          <button className="rail-button" title="Rectangle">▱</button>
          <button className="rail-button" title="Text">T</button>
          <div className="rail-divider" />
          <button className="rail-button" title="Measure">↗</button>
          <button className="rail-button" title="Magnet">⌁</button>
        </aside>

        <section className="chart-area">
          <div className="symbol-toolbar">
            <div className="symbol-identity"><div className="coin-icon">{selected.symbol === "XAUUSD" ? "Au" : selected.symbol.slice(0, 1)}</div><div><div className="symbol-name">{selected.symbol}<span className="chevron">⌄</span></div><div className="symbol-subtitle">{selected.name}</div></div></div>
            <div className="quote"><strong>{selected.price}</strong><span className={selected.positive ? "positive" : "negative"}>{selected.change}</span></div>
            <button className="icon-button" onClick={() => setMenuOpen(!menuOpen)}>＋</button>
          </div>
          <div className="time-toolbar">
            <div className="intervals">{intervals.map(v => <button key={v} onClick={() => setInterval(v)} className={interval === v ? "interval active" : "interval"}>{v}</button>)}</div>
            <div className="chart-tools"><button onClick={() => setShowEma(!showEma)} className={showEma ? "tool active-tool" : "tool"}>EMA</button><button onClick={() => setShowVolume(!showVolume)} className={showVolume ? "tool active-tool" : "tool"}>VOL</button><button className="tool" onClick={clearDrawings} title="Clear all drawings">CLEAR ({drawingsCount})</button><button className="tool" onClick={() => chartRef.current?.timeScale().fitContent()} title="Fit chart to screen">FIT</button></div>
          </div>
          <div className="chart-legend"><span className="legend-symbol">{selected.symbol} · {interval} · MarketView</span><span className="legend-values">O 2,648.20&nbsp;&nbsp; H 2,653.80&nbsp;&nbsp; L 2,646.10&nbsp;&nbsp; C 2,650.40&nbsp; <b className="positive">+2.20 (+0.08%)</b></span></div>
          <div className="chart-wrap"><div ref={hostRef} className="chart-host" /><div className="watermark">MARKET<span>VIEW</span></div><div className="demo-stamp">ILLUSTRATIVE · NOT LIVE PRICES</div></div>
          <div className="bottom-status"><span>◉ MarketView Chart · {drawingTool === "crosshair" ? "Crosshair" : drawingTool === "trend" ? "Trend: click 2 points" : "Horizontal: click chart"}</span><span>Auto scale&nbsp; · &nbsp;UTC</span><span>Drawings: {drawingsCount}</span></div>
        </section>

        <aside className="right-panel">
          <div className="panel-tabs"><button className={activeTab === "Watchlist" ? "panel-tab active" : "panel-tab"} onClick={() => setActiveTab("Watchlist")}>Watchlist</button><button className={activeTab === "Details" ? "panel-tab active" : "panel-tab"} onClick={() => setActiveTab("Details")}>Details</button></div>
          {activeTab === "Watchlist" ? <>
            <div className="watch-actions"><span>MY MARKETS <b>{watch.length}</b></span><button onClick={() => setMenuOpen(!menuOpen)}>＋ Add</button></div>
            {menuOpen && <div className="search-box"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search symbol or market..." autoFocus />{filtered.map(m => <button key={m.symbol} className="search-result" onClick={() => { setSelected(m); toggleWatch(m.symbol); setMenuOpen(false); setSearch(""); }}><span>{m.symbol}<small>{m.category}</small></span><b>{watch.includes(m.symbol) ? "✓" : "+"}</b></button>)}</div>}
            <div className="watch-head"><span>SYMBOL</span><span>LAST PRICE</span><span>24H</span></div>
            <div className="watch-list">{markets.filter(m => watch.includes(m.symbol)).map(m => <button key={m.symbol} className={selected.symbol === m.symbol ? "watch-row chosen" : "watch-row"} onClick={() => setSelected(m)}><span className="watch-symbol">{m.symbol}<small>{m.category}</small></span><span className="watch-price">{m.price}</span><span className={m.positive ? "watch-change positive" : "watch-change negative"}>{m.change}</span></button>)}</div>
            <div className="panel-note"><span className="note-dot" /> Sample instruments · Prices are placeholders</div>
          </> : <div className="details-panel"><span className="detail-label">SELECTED INSTRUMENT</span><h3>{selected.symbol}</h3><p>{selected.name}</p><div className="detail-stat"><span>Asset class</span><b>{selected.category}</b></div><div className="detail-stat"><span>Feed status</span><b className="muted">Not connected</b></div><div className="detail-stat"><span>Price source</span><b className="muted">Demo only</b></div><p className="details-hint">Connect a market-data provider to display verified live and historical prices.</p></div>}
          <div className="panel-footer"><span>WORKSPACE</span><span>Default layout</span></div>
        </aside>
      </section>
      <footer className="footer"><span>© 2026 MARKETVIEW</span><span>Charting workspace <b>•</b> Data shown is simulated</span><span>Built for global markets</span></footer>
    </main>
  );
}

import * as SciChart from "scichart";

// Sample data: a simulated market maker quoting one share near 100.00, with a 0.01 tick, so the chart looks the
// same every time and needs no market data feed. Every 0.05 s of market time:
// - the mid price can move a tick (more often when volatility is higher);
// - uninformed traders send market orders that fill our quotes, more often the closer our quote is to the mid;
// - informed traders, who know the price is about to move 6 ticks, buy or sell first if our spread is narrow
//   enough to make it worth it, and the price moves against us a moment later (adverse selection).
// We quote around a reservation price that leans away from our position (inventory skew), and stop quoting a side
// at the position limit. Prices are whole ticks to avoid rounding errors.
const TICK = 0.01;
const LOT = 100; // shares per fill
const LIMIT = 2000; // position limit, shares
const DT = 0.05; // market time per step, seconds
const INFORMED_MOVE = 6; // ticks the price moves after an informed trade
const HORIZONS = [0.1, 0.25, 0.5, 1, 2, 5, 10]; // markout horizons, seconds

const SETTINGS = {
    halfSpread: { "1": 1, "2": 2, "3": 3, "4": 4 }, // ticks either side of the reservation price
    skew: { off: 0, gentle: 0.15, strong: 0.4 }, // ticks of lean per 100 shares held
    informed: { none: 0, some: 0.5, many: 1.5 }, // informed trades per second
    volatility: { calm: 2, normal: 6, fast: 20 } // one-tick mid moves per second
};

function createMarketMaker(seed) {
    const start = seed;
    const random = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
    const fresh = () => ({
        t: 0,
        mid: 10000, // ticks
        position: 0, // shares
        cash: 0, // dollars
        spreadCaptured: 0, // dollars
        fills: 0,
        pendingMoves: [], // { at, ticks }: price moves scheduled by informed trades
        pendingMarkouts: [], // { t, sign, mid, next }: fills waiting for their markout horizons
        markoutSum: HORIZONS.map(() => 0),
        markoutCount: HORIZONS.map(() => 0)
    });
    const s = fresh();
    const reset = () => {
        seed = start;
        Object.assign(s, fresh());
    };

    // One step of market time. Returns the quotes and any fills, for the charts.
    function step(cfg) {
        s.t += DT;
        const happens = (perSecond) => random() < perSecond * DT;

        // 1. The mid price moves: random ticks, plus moves that informed traders saw coming
        if (happens(cfg.volatility)) s.mid += random() < 0.5 ? 1 : -1;
        s.pendingMoves = s.pendingMoves.filter((m) => {
            if (m.at > s.t) return true;
            s.mid += m.ticks;
            return false;
        });

        // 2. Our quotes: around a reservation price that leans away from our position
        const reservation = s.mid - (s.position / LOT) * cfg.skew;
        let bid = Math.min(s.mid - 1, Math.floor(reservation - cfg.halfSpread + 0.5));
        let ask = Math.max(s.mid + 1, Math.ceil(reservation + cfg.halfSpread - 0.5));
        if (s.position >= LIMIT) bid = NaN; // at the limit, stop buying
        if (s.position <= -LIMIT) ask = NaN; // and stop selling

        // 3. Market orders arrive and fill our quotes
        const fills = [];
        const fill = (side, priceTicks) => {
            // side +1: we buy at our bid; side -1: we sell at our ask
            s.position += side * LOT;
            s.cash -= side * priceTicks * TICK * LOT;
            s.spreadCaptured += side * (s.mid - priceTicks) * TICK * LOT;
            s.fills++;
            s.pendingMarkouts.push({ t: s.t, sign: side, mid: s.mid, next: 0 });
            fills.push({ side, price: priceTicks * TICK });
        };
        // Uninformed traders: about 2 a second on each side; the further our quote from the mid, the fewer fill us
        if (!isNaN(bid) && happens(2 * Math.exp(-0.6 * (s.mid - bid - 1)))) fill(1, bid);
        if (!isNaN(ask) && happens(2 * Math.exp(-0.6 * (ask - s.mid - 1)))) fill(-1, ask);
        // Informed traders: they only trade if the coming move is bigger than what our spread costs them
        if (happens(cfg.informed)) {
            const up = random() < 0.5;
            const quote = up ? ask : bid;
            if (!isNaN(quote) && Math.abs(quote - s.mid) < INFORMED_MOVE) {
                fill(up ? -1 : 1, quote); // they buy from our ask (we sell), or sell to our bid (we buy)
                s.pendingMoves.push({ at: s.t + 0.3 + random() * 0.7, ticks: up ? INFORMED_MOVE : -INFORMED_MOVE });
            }
        }

        // 4. Markouts: how far the mid has moved in our favour since each fill, per share. They start from the mid at
        //    the fill, not our price, so they show only the price move (the cost of adverse selection)
        s.pendingMarkouts = s.pendingMarkouts.filter((f) => {
            while (f.next < HORIZONS.length && s.t - f.t >= HORIZONS[f.next] - 1e-9) {
                s.markoutSum[f.next] += f.sign * (s.mid - f.mid) * TICK;
                s.markoutCount[f.next]++;
                f.next++;
            }
            return f.next < HORIZONS.length;
        });

        const pnl = s.cash + s.position * s.mid * TICK;
        return {
            t: s.t,
            mid: s.mid * TICK,
            bid: bid * TICK,
            ask: ask * TICK,
            fills,
            position: s.position,
            pnl,
            spreadCaptured: s.spreadCaptured,
            inventoryPnl: pnl - s.spreadCaptured
        };
    }
    const markouts = () => HORIZONS.map((h, i) => (s.markoutCount[i] ? (s.markoutSum[i] / s.markoutCount[i]) * 100 : NaN)); // cents per share
    return { step, reset, markouts, state: s };
}

// The controls, the readout and the four charts each need an element. This splits the page's div into them;
// in your app, they can be elements in your HTML.
function createLayout(divElementId) {
    const root = document.getElementById(divElementId);
    root.style.cssText += "display:flex; flex-direction:column; background:#22365B;";
    const font = "font:14px system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;";
    const bar = document.createElement("div");
    bar.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; gap:6px 16px; padding:6px 12px; color:#ffffff;" + font;
    const select = (id, label, options, selected) =>
        `<label>${label} <select data-id="${id}" style="font:inherit">` +
        options.map(([value, text]) => `<option value="${value}"${value === selected ? " selected" : ""}>${text}</option>`).join("") +
        `</select></label>`;
    const button = "font:inherit; padding:2px 12px; cursor:pointer";
    bar.innerHTML =
        select("halfSpread", "Quoted spread", [["1", "2 ticks"], ["2", "4 ticks"], ["3", "6 ticks"], ["4", "8 ticks"]], "2") +
        select("skew", "Inventory skew", [["off", "Off"], ["gentle", "Gentle"], ["strong", "Strong"]], "gentle") +
        select("informed", "Informed traders", [["none", "None"], ["some", "Some"], ["many", "Many"]], "some") +
        select("volatility", "Volatility", [["calm", "Calm"], ["normal", "Normal"], ["fast", "Fast"]], "normal") +
        `<button data-id="pause" type="button" style="${button}">Pause</button>` +
        `<button data-id="reset" type="button" style="${button}">Reset</button>`;
    const readout = document.createElement("div");
    readout.setAttribute("aria-live", "polite");
    readout.style.cssText = "padding:0 12px 6px; color:#ffffff; font-variant-numeric:tabular-nums;" + font;
    const body = document.createElement("div");
    body.style.cssText = "flex:1; display:flex; min-height:0;";
    const left = document.createElement("div");
    left.style.cssText = "flex:2.2; display:flex; flex-direction:column; min-width:0;";
    const makeDiv = (name, flex) => {
        const div = document.createElement("div");
        div.id = `${divElementId}-${name}`; // each chart's div needs its own id
        div.style.cssText = `flex:${flex}; min-height:120px; min-width:0;`;
        return div;
    };
    const quotesDiv = makeDiv("quotes", 1.3);
    const inventoryDiv = makeDiv("inventory", 0.8);
    const pnlDiv = makeDiv("pnl", 1);
    const markoutDiv = makeDiv("markout", 1);
    left.append(quotesDiv, inventoryDiv, pnlDiv);
    body.append(left, markoutDiv);
    root.append(bar, readout, body);
    const get = (selector) => bar.querySelector(selector);
    return {
        quotesDiv,
        inventoryDiv,
        pnlDiv,
        markoutDiv,
        readout,
        selects: ["halfSpread", "skew", "informed", "volatility"].map((id) => get(`select[data-id="${id}"]`)),
        pauseButton: get('button[data-id="pause"]'),
        resetButton: get('button[data-id="reset"]')
    };
}

async function marketMakerDashboard(divElementId) {
    const ui = createLayout(divElementId);
    const maker = createMarketMaker(20261210);

    // #region_A_start
    // A live market maker dashboard: quotes and fills, inventory, profit and loss, and markouts, with SciChart.js
    const {
        SciChartSurface,
        SciChartVerticalGroup,
        NumericAxis,
        LogarithmicAxis,
        DateTimeNumericAxis,
        NumberRange,
        EAutoRange,
        EAxisAlignment,
        XyDataSeries,
        FastLineRenderableSeries,
        FastMountainRenderableSeries,
        XyScatterRenderableSeries,
        SpritePointMarker,
        EllipsePointMarker,
        createImageAsync,
        HorizontalLineAnnotation,
        SciChartJsNavyTheme,
        CursorModifier,
        LegendModifier,
        ELegendPlacement,
        ELegendOrientation,
        ENumericFormat,
        MouseWheelZoomModifier,
        ZoomPanModifier,
        ZoomExtentsModifier,
        EXyDirection
    } = SciChart;
    // or, for npm, import { SciChartSurface, ... } from "scichart"

    const WINDOW = 60; // seconds of history on screen
    const CAPACITY = Math.round(WINDOW / DT); // points kept per line; older ones drop off (FIFO)
    const CLOCK = Date.UTC(2026, 11, 10, 10, 0) / 1000; // market time 0 is 10:00:00
    const theme = new SciChartJsNavyTheme();
    const axisTitleStyle = { fontSize: 13 };
    const money = (v) => `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // --- Three charts sharing a scrolling time axis ---
    const timeCharts = [];
    async function timeChart(div, title, yTitle, yOptions) {
        const chart = await SciChartSurface.create(div, { theme, title, titleStyle: { fontSize: 14 } });
        const xAxis = new DateTimeNumericAxis(chart.wasmContext, { autoRange: EAutoRange.Always, drawLabels: div === ui.pnlDiv });
        chart.sciChartSurface.xAxes.add(xAxis);
        chart.sciChartSurface.yAxes.add(
            new NumericAxis(chart.wasmContext, { axisTitle: yTitle, axisTitleStyle, axisAlignment: EAxisAlignment.Right, autoRange: EAutoRange.Always, growBy: new NumberRange(0.1, 0.1), ...yOptions })
        );
        chart.sciChartSurface.chartModifiers.add(
            new CursorModifier({ showTooltip: true }),
            new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
            new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
            new ZoomExtentsModifier()
        );
        timeCharts.push({ ...chart, xAxis });
        return chart;
    }
    const series = (wasm, name, scatter = false) => new XyDataSeries(wasm, { dataSeriesName: name, fifoCapacity: scatter ? CAPACITY / 4 : CAPACITY, containsNaN: true, isSorted: true });

    // Quotes: the mid price, our bid and ask (gaps where we stop quoting), and our fills.
    // Fills are drawn as triangles, up for a buy and down for a sell, from small SVG images
    const triangle = (fill, down) =>
        createImageAsync(
            "data:image/svg+xml," +
                encodeURIComponent(
                    `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="12"><path d="${down ? "M1 1h12L7 11z" : "M1 11h12L7 1z"}" fill="${fill}" stroke="#ffffff" stroke-width="1"/></svg>`
                )
        );
    const [buyMarker, sellMarker] = await Promise.all([triangle("#26a69a", false), triangle("#ef5350", true)]);
    const quotes = await timeChart(ui.quotesDiv, "Our bid (green), ask (red) and the mid price; ▲ we buy, ▼ we sell", "Price", { labelPrecision: 2 });
    const qw = quotes.wasmContext;
    const midData = series(qw, "Mid price");
    const bidData = series(qw, "Our bid");
    const askData = series(qw, "Our ask");
    const buyData = series(qw, "We buy", true);
    const sellData = series(qw, "We sell", true);
    quotes.sciChartSurface.renderableSeries.add(
        new FastLineRenderableSeries(qw, { dataSeries: bidData, stroke: "#26a69a", strokeThickness: 2, isDigitalLine: true }),
        new FastLineRenderableSeries(qw, { dataSeries: askData, stroke: "#ef5350", strokeThickness: 2, isDigitalLine: true }),
        new FastLineRenderableSeries(qw, { dataSeries: midData, stroke: "#FFFFFF99", strokeThickness: 1, isDigitalLine: true }),
        new XyScatterRenderableSeries(qw, { dataSeries: buyData, stroke: "#26a69a", pointMarker: new SpritePointMarker(qw, { image: buyMarker }) }),
        new XyScatterRenderableSeries(qw, { dataSeries: sellData, stroke: "#ef5350", pointMarker: new SpritePointMarker(qw, { image: sellMarker }) })
    );

    // Inventory: our position, with the limits where we stop quoting one side
    const inventory = await timeChart(ui.inventoryDiv, "Inventory, with the position limits dashed", "Shares", {
        autoRange: EAutoRange.Never,
        visibleRange: new NumberRange(-LIMIT * 1.25, LIMIT * 1.25),
        labelPrecision: 0
    });
    const positionData = series(inventory.wasmContext, "Position");
    inventory.sciChartSurface.renderableSeries.add(
        new FastMountainRenderableSeries(inventory.wasmContext, { dataSeries: positionData, isDigitalLine: true, stroke: "#50C7E0", fill: "#50C7E066", zeroLineY: 0 })
    );
    for (const y of [LIMIT, -LIMIT]) {
        inventory.sciChartSurface.annotations.add(
            new HorizontalLineAnnotation({ y1: y, stroke: "#F48420", strokeDashArray: [6, 4] })
        );
    }

    // Profit and loss: the total, split into spread captured and inventory P&L
    const pnl = await timeChart(ui.pnlDiv, "Profit and loss", "Dollars", { labelPrecision: 0 });
    const pw = pnl.wasmContext;
    const totalData = series(pw, "Total P&L");
    const spreadData = series(pw, "Spread captured");
    const inventoryPnlData = series(pw, "Inventory P&L");
    pnl.sciChartSurface.renderableSeries.add(
        new FastLineRenderableSeries(pw, { dataSeries: spreadData, stroke: "#26a69a", strokeThickness: 2 }),
        new FastLineRenderableSeries(pw, { dataSeries: inventoryPnlData, stroke: "#F48420", strokeThickness: 2 }),
        new FastLineRenderableSeries(pw, { dataSeries: totalData, stroke: "#FFFFFF", strokeThickness: 3 })
    );
    pnl.sciChartSurface.chartModifiers.add(new LegendModifier({ placement: ELegendPlacement.TopLeft, orientation: ELegendOrientation.Horizontal }));

    const group = new SciChartVerticalGroup();
    for (const c of timeCharts) group.addSurfaceToGroup(c.sciChartSurface);

    // Markouts: the average move in the mid after our fills, in our favour, at each horizon (log scale)
    const markout = await SciChartSurface.create(ui.markoutDiv, { theme, title: "Markouts: mid price move after our fills (log time axis)", titleStyle: { fontSize: 14 } });
    const mw = markout.wasmContext;
    markout.sciChartSurface.xAxes.add(
        new LogarithmicAxis(mw, {
            axisTitle: "Seconds after the fill",
            axisTitleStyle,
            logBase: 10,
            labelFormat: ENumericFormat.SignificantFigures,
            labelPrecision: 2,
            visibleRange: new NumberRange(0.07, 14),
            autoRange: EAutoRange.Never
        })
    );
    markout.sciChartSurface.yAxes.add(new NumericAxis(mw, { axisTitle: "Cents per share", axisTitleStyle, autoRange: EAutoRange.Always, growBy: new NumberRange(0.2, 0.2), labelPrecision: 1 }));
    const markoutData = new XyDataSeries(mw, { dataSeriesName: "Average markout", containsNaN: true });
    markout.sciChartSurface.renderableSeries.add(
        new FastLineRenderableSeries(mw, {
            dataSeries: markoutData,
            stroke: "#50C7E0",
            strokeThickness: 3,
            pointMarker: new EllipsePointMarker(mw, { width: 9, height: 9, fill: "#50C7E0", stroke: "#FFFFFF" })
        })
    );
    markout.sciChartSurface.annotations.add(new HorizontalLineAnnotation({ y1: 0, stroke: "#FFFFFF88", strokeDashArray: [4, 4] }));
    markout.sciChartSurface.chartModifiers.add(new CursorModifier({ showTooltip: true }));

    // --- Run the simulation and append each step to the charts ---
    const settings = () => {
        const [halfSpread, skew, informed, volatility] = ui.selects.map((el) => el.value);
        return {
            halfSpread: SETTINGS.halfSpread[halfSpread],
            skew: SETTINGS.skew[skew],
            informed: SETTINGS.informed[informed],
            volatility: SETTINGS.volatility[volatility]
        };
    };
    function run(steps) {
        const cfg = settings();
        const cols = { t: [], mid: [], bid: [], ask: [], pos: [], total: [], spread: [], inv: [], buyT: [], buyP: [], sellT: [], sellP: [] };
        for (let i = 0; i < steps; i++) {
            const r = maker.step(cfg);
            const x = CLOCK + r.t;
            cols.t.push(x);
            cols.mid.push(r.mid);
            cols.bid.push(r.bid);
            cols.ask.push(r.ask);
            cols.pos.push(r.position);
            cols.total.push(r.pnl);
            cols.spread.push(r.spreadCaptured);
            cols.inv.push(r.inventoryPnl);
            for (const f of r.fills) {
                if (f.side > 0) {
                    cols.buyT.push(x);
                    cols.buyP.push(f.price);
                } else {
                    cols.sellT.push(x);
                    cols.sellP.push(f.price);
                }
            }
        }
        midData.appendRange(cols.t, cols.mid);
        bidData.appendRange(cols.t, cols.bid);
        askData.appendRange(cols.t, cols.ask);
        positionData.appendRange(cols.t, cols.pos);
        totalData.appendRange(cols.t, cols.total);
        spreadData.appendRange(cols.t, cols.spread);
        inventoryPnlData.appendRange(cols.t, cols.inv);
        if (cols.buyT.length) buyData.appendRange(cols.buyT, cols.buyP);
        if (cols.sellT.length) sellData.appendRange(cols.sellT, cols.sellP);

        markoutData.clear();
        markoutData.appendRange(HORIZONS, maker.markouts());

        const s = maker.state;
        const last = cols.t.length - 1;
        ui.readout.textContent =
            `Fills ${s.fills.toLocaleString("en-GB")} · position ${s.position > 0 ? "+" : ""}${s.position.toLocaleString("en-GB")} shares · ` +
            `spread captured ${money(cols.spread[last])} · inventory P&L ${money(cols.inv[last])} · total ${money(cols.total[last])}`;
    }

    const allData = [midData, bidData, askData, buyData, sellData, positionData, totalData, spreadData, inventoryPnlData, markoutData];
    function restart() {
        maker.reset();
        allData.forEach((d) => d.clear());
        run(CAPACITY); // fill the window with two minutes of history straight away
    }
    restart();

    // 20 steps of 0.05 s a second: market time runs at the speed of the clock
    let paused = false;
    const timer = setInterval(() => {
        if (!paused) run(1);
    }, DT * 1000);
    ui.pauseButton.addEventListener("click", () => {
        paused = !paused;
        ui.pauseButton.textContent = paused ? "Resume" : "Pause";
        // While paused, the time axes stop following the data, so you can zoom and pan
        for (const c of timeCharts) c.xAxis.autoRange = paused ? EAutoRange.Never : EAutoRange.Always;
    });
    ui.resetButton.addEventListener("click", restart);
    // A change of setting applies from the next step; Reset starts again with the new settings
    quotes.sciChartSurface.addDeletable({ delete: () => clearInterval(timer) });
    // #region_A_end
}

marketMakerDashboard("scichart-root");

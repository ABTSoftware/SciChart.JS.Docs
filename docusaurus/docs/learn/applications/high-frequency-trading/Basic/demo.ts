import * as SciChart from "scichart";

// Sample data: one simulated trading session (6.5 hours) of order book messages for a share trading near 50.00,
// so the chart looks the same every time and needs no market data feed. Most messages add or cancel a resting
// order; a few are trades. About three dozen times a session, a burst of tens of thousands of messages a second
// adds and cancels orders a few ticks behind the best price without trading: quote stuffing. Timestamps are whole
// nanoseconds from the start of the session, so they stay exact (a 6.5-hour session is 2.34e13 ns, far below 2^53).
const SESSION_SECONDS = 6.5 * 3600;
const SESSION_NS = SESSION_SECONDS * 1e9;
const TICK = 0.01;
const ADD = 0;
const CANCEL = 1;
const TRADE = 2;

function createSession(seed) {
    const random = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
    const exponential = (mean) => -Math.log(1 - random()) * mean;
    const capacity = 3000000;
    const time = new Float64Array(capacity);
    const price = new Float64Array(capacity);
    const type = new Uint8Array(capacity);
    let count = 0;
    const push = (t, p, k) => {
        time[count] = t;
        price[count] = p;
        type[count] = k;
        count++;
    };

    // 1. Ordinary activity: busiest at the open and the close. Best bid and ask kept as whole ticks.
    const base = { time: [], price: [], type: [] };
    const quotes = { time: [0], bid: [4999], ask: [5000] };
    let bid = 4999;
    let ask = 5000;
    let t = 0;
    const ratePerSecond = (s) => 45 * (1 + 1.5 * Math.exp(-s / 1800) + 1.2 * Math.exp(-(SESSION_SECONDS - s) / 1800));
    while (true) {
        t += exponential(1e9 / ratePerSecond(t / 1e9));
        if (t >= SESSION_NS) break;
        const ts = Math.round(t);
        const r = random();
        const buySide = random() < 0.5;
        let depth = 0; // ticks behind the best price
        while (random() < 0.55 && depth < 12) depth++;
        if (r < 0.025) {
            // A trade at the best price, which sometimes moves the quote
            base.time.push(ts);
            base.price.push((buySide ? ask : bid) * TICK);
            base.type.push(TRADE);
            if (random() < 0.3) {
                const step = buySide ? 1 : -1;
                bid += step;
                ask += step;
                if (random() < 0.15) ask += 1; // the spread widens to two ticks for a moment
                else if (ask - bid > 1 && random() < 0.5) ask -= 1;
                quotes.time.push(ts);
                quotes.bid.push(bid);
                quotes.ask.push(ask);
            }
        } else {
            base.time.push(ts);
            base.price.push((buySide ? bid - depth : ask + depth) * TICK);
            base.type.push(r < 0.52 ? ADD : CANCEL);
        }
    }
    quotes.time.push(SESSION_NS);
    quotes.bid.push(bid);
    quotes.ask.push(ask);

    // The best bid at any moment, from the list of quote changes
    const bidAt = (ts) => {
        let lo = 0;
        let hi = quotes.time.length - 1;
        while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if (quotes.time[mid] <= ts) lo = mid;
            else hi = mid - 1;
        }
        return quotes.bid[lo];
    };

    // 2. Quote stuffing bursts: packets of messages a few hundred nanoseconds apart, adding and cancelling at two
    //    price levels behind the best price, with no trades
    const bursts = [];
    const burst = { time: [], price: [], type: [] };
    const slot = SESSION_NS / 36;
    for (let i = 0; i < 36; i++) {
        const start = Math.round(i * slot + (0.1 + 0.7 * random()) * slot);
        const end = start + Math.round((0.3 + 1.2 * random()) * 1e9);
        const rate = 15000 + 25000 * random(); // messages per second
        const side = random() < 0.5 ? 1 : -1;
        const behind = 2 + Math.floor(random() * 3);
        bursts.push({ start, end });
        let bt = start;
        let n = 0;
        while (bt < end) {
            const packet = 4 + Math.floor(random() * 9);
            for (let j = 0; j < packet && bt < end; j++) {
                const pair = Math.floor(n / 2) % 2; // each order is added, then cancelled at the same price
                const level = side > 0 ? bidAt(bt) - behind - pair : bidAt(bt) + 1 + behind + pair;
                burst.time.push(Math.round(bt));
                burst.price.push(level * TICK);
                burst.type.push(n % 2 === 0 ? ADD : CANCEL);
                n++;
                bt += 150 + random() * 750; // nanoseconds between messages in a packet
            }
            bt += exponential((packet * 1e9) / rate);
        }
    }

    // 3. Merge the two time-ordered streams into one
    let i = 0;
    let j = 0;
    while (i < base.time.length || j < burst.time.length) {
        if (j >= burst.time.length || (i < base.time.length && base.time[i] <= burst.time[j])) {
            push(base.time[i], base.price[i], base.type[i]);
            i++;
        } else {
            push(burst.time[j], burst.price[j], burst.type[j]);
            j++;
        }
    }
    return { time: time.subarray(0, count), price: price.subarray(0, count), type: type.subarray(0, count), quotes, bursts };
}

// The buttons, the readout and the two charts each need an element. This splits the page's div into them;
// in your app, they can be elements in your HTML.
function createLayout(divElementId) {
    const root = document.getElementById(divElementId);
    root.style.cssText += "display:flex; flex-direction:column; background:#22365B;";
    const font = "font:14px system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;";
    const bar = document.createElement("div");
    bar.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; padding:6px 12px; color:#ffffff;" + font;
    const button = "font:inherit; padding:2px 12px; cursor:pointer";
    bar.innerHTML =
        `<span>Zoom to:</span>` +
        `<button data-id="session" type="button" style="${button}">Whole session</button>` +
        `<button data-id="burst" type="button" style="${button}">Next burst</button>` +
        `<button data-id="inside" type="button" style="${button}">10 µs inside the burst</button>` +
        `<span style="opacity:0.75">Scroll to zoom, drag to pan</span>`;
    const makeDiv = (name, flex) => {
        const div = document.createElement("div");
        div.id = `${divElementId}-${name}`; // each chart's div needs its own id
        div.style.cssText = `flex:${flex}; min-height:160px;`;
        return div;
    };
    const rateDiv = makeDiv("rate", 0.8);
    const eventsDiv = makeDiv("events", 1.2);
    const readout = document.createElement("div");
    readout.setAttribute("aria-live", "polite");
    readout.style.cssText = "padding:2px 12px 6px; color:#ffffff; font-variant-numeric:tabular-nums;" + font;
    root.append(bar, readout, rateDiv, eventsDiv);
    const get = (id) => bar.querySelector(`button[data-id="${id}"]`);
    return { rateDiv, eventsDiv, readout, sessionButton: get("session"), burstButton: get("burst"), insideButton: get("inside") };
}

async function highFrequencyTradingChart(divElementId) {
    const ui = createLayout(divElementId);
    const session = createSession(20261209);

    // #region_A_start
    // Order book messages from a whole trading session, with nanosecond timestamps, drawn with SciChart.js
    const {
        SciChartSurface,
        SciChartVerticalGroup,
        NumericAxis,
        DateTimeNumericAxis,
        EDatePrecision,
        EHighPrecisionLabelMode,
        NumberRange,
        EAutoRange,
        XyDataSeries,
        XyScatterRenderableSeries,
        FastLineRenderableSeries,
        FastMountainRenderableSeries,
        EllipsePointMarker,
        SciChartJsNavyTheme,
        CursorModifier,
        LegendModifier,
        ELegendPlacement,
        MouseWheelZoomModifier,
        ZoomPanModifier,
        ZoomExtentsModifier,
        EXyDirection,
        CustomChartModifier2D,
        translateFromCanvasToSeriesViewRect,
        DpiHelper
    } = SciChart;
    // or, for npm, import { SciChartSurface, ... } from "scichart"

    // The session starts at 09:30:00 on a sample date. Times on the x axis are nanoseconds after this moment.
    const SESSION_START = Date.UTC(2026, 11, 9, 9, 30) / 1000; // in seconds
    const { time, price, type, quotes, bursts } = session;

    // --- Plain JavaScript: split the messages by type, and count them fast ---

    // Each message type becomes its own series, still in time order
    const byType = [ADD, CANCEL, TRADE].map((k) => {
        let n = 0;
        for (let i = 0; i < type.length; i++) if (type[i] === k) n++;
        const x = new Float64Array(n);
        const y = new Float64Array(n);
        for (let i = 0, m = 0; i < type.length; i++) {
            if (type[i] === k) {
                x[m] = time[i];
                y[m++] = price[i];
            }
        }
        return { x, y };
    });
    const tradeTimes = byType[TRADE].x;

    // The index of the first time >= t in a sorted array (binary search), so counting messages between two
    // times costs two searches, however many millions of messages there are
    const firstAtOrAfter = (times, t) => {
        let lo = 0;
        let hi = times.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (times[mid] < t) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    };
    const countBetween = (times, from, to) => firstAtOrAfter(times, to) - firstAtOrAfter(times, from);

    const formatDuration = (ns) => {
        if (ns >= 1e9) return `${+(ns / 1e9).toPrecision(3)} s`;
        if (ns >= 1e6) return `${+(ns / 1e6).toPrecision(3)} ms`;
        if (ns >= 1e3) return `${+(ns / 1e3).toPrecision(3)} µs`;
        return `${+ns.toPrecision(3)} ns`;
    };
    const fmt = (value) => Math.round(value).toLocaleString("en-GB");
    // Time of day to the nanosecond, e.g. 09:58:12.123456789, from nanoseconds after the session start
    const clock = (ns) => {
        const seconds = Math.floor(ns / 1e9);
        const start = new Date(SESSION_START * 1000 + seconds * 1000).toISOString().slice(11, 19);
        return `${start}.${String(Math.round(ns - seconds * 1e9)).padStart(9, "0")}`;
    };
    // The best bid and ask at a moment, from the list of quote changes
    const quoteAt = (t) => {
        const i = Math.max(0, firstAtOrAfter(quotes.time, t + 1) - 1);
        return { bid: quotes.bid[i] * TICK, ask: quotes.ask[i] * TICK };
    };

    // --- A custom chart modifier that shows an HTML tooltip ---
    // SciChart calls modifierMouseMove for every mouse move over the chart. This one turns the mouse position into
    // data values with the axes' coordinate calculators, asks describe() for some HTML, and shows it in a styled
    // div next to the cursor. Because the HTML is yours, the tooltip can show anything: here, details that aren't in
    // the chart's data series at all, such as the gap since the previous message.
    // CustomChartModifier2D is the base class for your own modifiers.
    class HtmlTooltipModifier extends CustomChartModifier2D {
        container;
        describe;
        tip = document.createElement("div");
        constructor(container, describe) {
            super();
            this.container = container;
            this.describe = describe;
            this.tip.style.cssText =
                "position:absolute; display:none; pointer-events:none; z-index:10; padding:6px 10px; border-radius:6px;" +
                "background:rgba(14,22,44,0.94); border:1px solid #50C7E066; box-shadow:0 2px 8px rgba(0,0,0,0.4);" +
                "color:#ffffff; font:13px/1.45 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;" +
                "font-variant-numeric:tabular-nums; white-space:nowrap;";
            container.style.position = "relative";
            container.append(this.tip);
        }
        modifierMouseMove(args) {
            super.modifierMouseMove(args);
            const surface = this.parentSurface;
            // Mouse positions are in canvas pixels; the coordinate calculators work inside the plot area
            const point = translateFromCanvasToSeriesViewRect(args.mousePoint, surface.seriesViewRect);
            if (!point) return this.hide();
            const xCalc = surface.xAxes.get(0).getCurrentCoordinateCalculator();
            const yCalc = surface.yAxes.get(0).getCurrentCoordinateCalculator();
            const html = this.describe({ point, xCalc, yCalc, x: xCalc.getDataValue(point.x), y: yCalc.getDataValue(point.y) });
            if (!html) return this.hide();
            this.tip.innerHTML = html;
            this.tip.style.display = "block";
            // Canvas pixels to CSS pixels; keep the tooltip inside the chart, flipping it left of the cursor if needed
            const left = args.mousePoint.x / DpiHelper.PIXEL_RATIO;
            const top = args.mousePoint.y / DpiHelper.PIXEL_RATIO;
            const fitsRight = left + 16 + this.tip.offsetWidth < this.container.clientWidth;
            this.tip.style.left = `${fitsRight ? left + 16 : left - 16 - this.tip.offsetWidth}px`;
            this.tip.style.top = `${Math.max(0, Math.min(top + 12, this.container.clientHeight - this.tip.offsetHeight))}px`;
        }
        modifierMouseLeave(args) {
            super.modifierMouseLeave(args);
            this.hide();
        }
        hide() {
            this.tip.style.display = "none";
        }
        onDetach() {
            super.onDetach();
            this.tip.remove();
        }
    }
    const row = (label, value) => `<div><span style="opacity:0.7">${label}</span> ${value}</div>`;

    // --- Two charts, one above the other, sharing the time axis ---
    const theme = new SciChartJsNavyTheme();
    const makeTimeAxis = (wasmContext, visible) =>
        new DateTimeNumericAxis(wasmContext, {
            datePrecision: EDatePrecision.Nanoseconds, // 1 unit on the axis = 1 ns
            dateOffset: SESSION_START, // added to every value, so the labels show the real time of day
            highPrecisionLabelMode: EHighPrecisionLabelMode.Fractional, // e.g. "30.000250" seconds
            showSecondsOnPreciseDate: true,
            visibleRange: new NumberRange(0, SESSION_NS),
            visibleRangeLimit: new NumberRange(0, SESSION_NS),
            autoRange: EAutoRange.Never,
            isVisible: visible
        });
    const zoomModifiers = () => [
        new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
        new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
        new ZoomExtentsModifier({ xyDirection: EXyDirection.XDirection })
    ];

    // Top chart: messages per second, counted again for the visible time range every time it changes
    const rate = await SciChartSurface.create(ui.rateDiv, { theme, title: "Message rate", titleStyle: { fontSize: 15 } });
    const rateX = makeTimeAxis(rate.wasmContext, false);
    rate.sciChartSurface.xAxes.add(rateX);
    const rateY = new NumericAxis(rate.wasmContext, { axisTitle: "Messages per second", autoRange: EAutoRange.Always, growBy: new NumberRange(0, 0.1) });
    const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
    rateY.labelProvider.formatLabel = (value) => compact.format(value); // 1,200 shows as 1.2K, 3,000,000 as 3M
    rate.sciChartSurface.yAxes.add(rateY);
    const rateSeries = new XyDataSeries(rate.wasmContext, { dataSeriesName: "Messages per second", isSorted: true, containsNaN: false });
    rate.sciChartSurface.renderableSeries.add(
        new FastMountainRenderableSeries(rate.wasmContext, {
            dataSeries: rateSeries,
            isDigitalLine: true, // each bin is a flat step, like a histogram
            stroke: "#50C7E0",
            fill: "#50C7E099"
        })
    );
    // The tooltip shows the bin under the mouse: when it starts, how wide it is, and what it holds
    let binning = { from: 0, width: 1 };
    rate.sciChartSurface.chartModifiers.add(
        ...zoomModifiers(),
        new CursorModifier({ showTooltip: false, showYLine: false, showAxisLabels: false }),
        new HtmlTooltipModifier(ui.rateDiv, ({ x }) => {
            const start = binning.from + Math.floor((x - binning.from) / binning.width) * binning.width;
            const end = start + binning.width;
            if (start < 0 || start >= SESSION_NS) return null;
            const count = countBetween(time, start, end);
            return (
                `<div style="font-weight:600">${fmt((count * 1e9) / binning.width)} messages/s</div>` +
                row("From", clock(start)) +
                row("Bin width", formatDuration(binning.width)) +
                row("Messages", fmt(count)) +
                row("Trades", fmt(countBetween(tradeTimes, start, end)))
            );
        })
    );

    // Bottom chart: every message, by price, and the best bid and ask
    const events = await SciChartSurface.create(ui.eventsDiv, { theme, title: "Order book messages by price", titleStyle: { fontSize: 15 } });
    const wasm = events.wasmContext;
    const eventsX = makeTimeAxis(wasm, true);
    events.sciChartSurface.xAxes.add(eventsX);
    events.sciChartSurface.yAxes.add(
        new NumericAxis(wasm, { axisTitle: "Price", labelPrecision: 2, autoRange: EAutoRange.Always, growBy: new NumberRange(0.05, 0.05) })
    );
    const quoteLine = (values, name, stroke) =>
        new FastLineRenderableSeries(wasm, {
            dataSeries: new XyDataSeries(wasm, {
                xValues: quotes.time,
                yValues: values.map((ticks) => ticks * TICK),
                dataSeriesName: name,
                isSorted: true,
                containsNaN: false
            }),
            isDigitalLine: true, // the quote holds until it changes
            stroke,
            strokeThickness: 2
        });
    const messages = (data, name, fill, size) => {
        const dataSeries = new XyDataSeries(wasm, { dataSeriesName: name, isSorted: true, containsNaN: false });
        dataSeries.appendRange(data.x, data.y);
        return new XyScatterRenderableSeries(wasm, {
            dataSeries,
            stroke: fill, // the legend swatch colour
            pointMarker: new EllipsePointMarker(wasm, { width: size, height: size, fill, stroke: fill, strokeThickness: 1 })
        });
    };
    const STYLE = [
        { name: "Add order", colour: "#50C7E0" },
        { name: "Cancel order", colour: "#F48420" },
        { name: "Trade", colour: "#FFFFFF" }
    ]; // indexed by message type: ADD, CANCEL, TRADE
    const messageSeries = [
        messages(byType[ADD], STYLE[ADD].name, STYLE[ADD].colour, 5),
        messages(byType[CANCEL], STYLE[CANCEL].name, STYLE[CANCEL].colour, 5),
        messages(byType[TRADE], STYLE[TRADE].name, STYLE[TRADE].colour, 7)
    ];
    events.sciChartSurface.renderableSeries.add(
        messageSeries[ADD],
        messageSeries[CANCEL],
        quoteLine(quotes.bid, "Best bid", "#26a69a"),
        quoteLine(quotes.ask, "Best ask", "#ef5350"),
        messageSeries[TRADE]
    );

    // The tooltip finds the message nearest the mouse, within 8 pixels, straight from the sorted arrays: a binary
    // search for the time window under the mouse, then a scan of just those messages. Hidden types are skipped.
    const nearestMessage = ({ point, xCalc, yCalc }) => {
        const radius = 8 * DpiHelper.PIXEL_RATIO;
        const from = xCalc.getDataValue(point.x - radius);
        const to = xCalc.getDataValue(point.x + radius);
        let best = -1;
        let bestDistance = radius * radius;
        let nearby = 0;
        for (let i = firstAtOrAfter(time, from), scanned = 0; i < time.length && time[i] <= to && scanned < 200000; i++, scanned++) {
            if (!messageSeries[type[i]].isVisible) continue;
            const dx = xCalc.getCoordinate(time[i]) - point.x;
            const dy = yCalc.getCoordinate(price[i]) - point.y;
            const distance = dx * dx + dy * dy;
            if (distance > radius * radius) continue;
            nearby++;
            if (distance < bestDistance) {
                best = i;
                bestDistance = distance;
            }
        }
        return { index: best, nearby };
    };
    events.sciChartSurface.chartModifiers.add(
        ...zoomModifiers(),
        new CursorModifier({ showTooltip: false, showAxisLabels: false }),
        new HtmlTooltipModifier(ui.eventsDiv, (hit) => {
            const { index: i, nearby } = nearestMessage(hit);
            if (i < 0) return null;
            const { name, colour } = STYLE[type[i]];
            const quote = quoteAt(time[i]);
            return (
                `<div style="font-weight:600"><span style="color:${colour}">●</span> ${name} at ${price[i].toFixed(2)}</div>` +
                row("Time", clock(time[i])) +
                row("Best bid / ask", `${quote.bid.toFixed(2)} / ${quote.ask.toFixed(2)}`) +
                (i > 0 ? row("Since the previous message", formatDuration(time[i] - time[i - 1])) : "") +
                (nearby > 1 ? row("Messages under the cursor", fmt(nearby)) : "")
            );
        }),
        new LegendModifier({ showCheckboxes: true, placement: ELegendPlacement.TopRight })
    );

    // Line the two charts' axes up, and keep their time ranges in step
    const group = new SciChartVerticalGroup();
    group.addSurfaceToGroup(rate.sciChartSurface);
    group.addSurfaceToGroup(events.sciChartSurface);
    const syncFrom = (source, target) =>
        source.visibleRangeChanged.subscribe(({ visibleRange }) => {
            if (!target.visibleRange.equals(visibleRange)) target.visibleRange = visibleRange;
        });
    syncFrom(eventsX, rateX);
    syncFrom(rateX, eventsX);

    // Count the visible messages into up to 600 bins, and show the totals for the visible range
    const BINS = 600;
    function update(range) {
        const from = Math.max(0, range.min);
        const to = Math.min(SESSION_NS, range.max);
        // Bins are never narrower than 1 µs: below that, a "rate per second" stops meaning much
        const width = Math.max(1000, (to - from) / BINS);
        const bins = Math.max(1, Math.ceil((to - from) / width));
        const xs = new Float64Array(bins + 1);
        const ys = new Float64Array(bins + 1);
        let start = firstAtOrAfter(time, from);
        let peak = 0;
        for (let b = 0; b <= bins; b++) {
            const binStart = from + b * width;
            const end = firstAtOrAfter(time, binStart + width);
            xs[b] = binStart;
            ys[b] = b < bins ? ((end - start) * 1e9) / width : ys[b - 1]; // count per second
            peak = Math.max(peak, ys[b]);
            start = end;
        }
        rateSeries.clear();
        rateSeries.appendRange(xs, ys);
        binning = { from, width };

        const all = countBetween(time, from, to);
        const trades = countBetween(tradeTimes, from, to);
        const ratio = trades > 0 ? `${fmt((all - trades) / trades)} : 1` : "no trades";
        ui.readout.textContent =
            `Showing ${formatDuration(to - from)}: ${fmt(all)} messages, ${fmt(trades)} trades, ` +
            `order-to-trade ratio ${ratio}, peak ${fmt(peak)} messages/s (bins of ${formatDuration(width)})`;
    }
    eventsX.visibleRangeChanged.subscribe(({ visibleRange }) => update(visibleRange));
    update(eventsX.visibleRange);

    // Buttons: the whole session, one quote stuffing burst, and 10 microseconds inside it
    let current = -1;
    const zoomTo = (min, max) => {
        eventsX.visibleRange = new NumberRange(Math.max(0, min), Math.min(SESSION_NS, max));
    };
    ui.sessionButton.addEventListener("click", () => zoomTo(0, SESSION_NS));
    ui.burstButton.addEventListener("click", () => {
        current = (current + 1) % bursts.length;
        const { start, end } = bursts[current];
        const pad = (end - start) * 0.6;
        zoomTo(start - pad, end + pad);
    });
    ui.insideButton.addEventListener("click", () => {
        if (current < 0) current = 0;
        const { start, end } = bursts[current];
        // Start just before the first message after the middle of the burst, so the window opens on a packet
        const first = time[firstAtOrAfter(time, (start + end) / 2)];
        zoomTo(first - 1000, first + 9000); // 10 µs = 10,000 ns
    });
    // #region_A_end
}

highFrequencyTradingChart("scichart-root");

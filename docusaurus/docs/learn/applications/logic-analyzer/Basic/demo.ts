import * as SciChart from "scichart";

// A logic analyzer capture: 16 digital channels sampled at 10 MS/s (one sample every 100 ns) from a simulated
// microcontroller board. A sensor raises IRQ and is read over SPI, a temperature sensor is read over I2C, the board
// prints over a UART, drives a motor with PWM and reads its quadrature encoder, and four STATE pins show what the
// firmware is doing. The signals come from a fixed schedule and a seeded hash, so every capture is the same.
const SAMPLE_RATE = 10e6; // samples per second
const SAMPLE_US = 1e6 / SAMPLE_RATE; // 0.1 µs between samples; the X axis is in microseconds
const ROW_CHOICES = [1_000_000, 4_000_000, 10_000_000]; // samples per channel: 0.1 s, 0.4 s or 1 s of capture
const CHUNK_ROWS = 500_000; // rows generated and appended at a time, to keep memory low

// SPI: a 1 MHz clock (10 samples a bit), one 4-byte read every 100 µs
const SPI_PERIOD = 1000;
const SPI_START = 200; // first clock edge of each read, in samples from the start of its period
const SPI_BIT = 10;
// I2C: a 100 kHz clock (100 samples a bit), one 2-byte read every 1 ms
const I2C_PERIOD = 10_000;
const I2C_START = 3000;
const I2C_BIT = 100;
// UART: 115,200 baud, 8 data bits, no parity, 1 stop bit; one line of text every 5 ms
const UART_PERIOD = 50_000;
const UART_START = 7000;
const UART_BIT = SAMPLE_RATE / 115_200; // 86.8 samples a bit
const UART_REPLY = 25_000; // the reply starts 2.5 ms after the message
// PWM: 20 kHz, its duty cycle sweeping slowly; the motor's encoder turns back and forth
const PWM_PERIOD = 500;

const CHANNELS = [
    { name: "IRQ", colour: "#FF6B6B" },
    { name: "SPI CS#", colour: "#50C7E0" },
    { name: "SPI SCLK", colour: "#50C7E0" },
    { name: "SPI MOSI", colour: "#50C7E0" },
    { name: "SPI MISO", colour: "#50C7E0" },
    { name: "I2C SCL", colour: "#68D391" },
    { name: "I2C SDA", colour: "#68D391" },
    { name: "UART TX", colour: "#F6AD55" },
    { name: "UART RX", colour: "#F6AD55" },
    { name: "PWM", colour: "#B794F4" },
    { name: "ENC A", colour: "#F6E05E" },
    { name: "ENC B", colour: "#F6E05E" },
    { name: "STATE0", colour: "#F687B3" },
    { name: "STATE1", colour: "#F687B3" },
    { name: "STATE2", colour: "#F687B3" },
    { name: "STATE3", colour: "#F687B3" }
];
const [IRQ, CS, SCLK, MOSI, MISO, SCL, SDA, TX, RX, PWM, ENC_A, ENC_B, STATE0] = CHANNELS.map((_, i) => i);

// A seeded hash: the same n always gives the same number between 0 and 1
function hash(n) {
    let r = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
    r = Math.imul(r ^ (r >>> 13), 0xc2b2ae35);
    return ((r ^ (r >>> 16)) >>> 0) / 4294967296;
}

// What the devices send. SPI: read 3 registers from an accelerometer, X axis low byte, high byte and status
function spiBytes(read) {
    const accel = Math.round(4000 * Math.sin(read / 40) + 300 * (hash(read) - 0.5)) & 0xffff;
    return { mosi: [0xa8, 0x00, 0x00, 0x00], miso: [0x00, accel & 0xff, accel >> 8, 0x0f] };
}
// I2C: the address byte (0x48, read), then one byte of temperature in °C
function i2cBits(read) {
    const temperature = 22 + Math.round(3 * Math.sin(read / 7));
    const bits = [];
    for (const [byte, ack] of [[(0x48 << 1) | 1, 0], [temperature, 1]]) {
        for (let b = 7; b >= 0; b--) bits.push((byte >> b) & 1);
        bits.push(ack); // the address is acknowledged (0); the last byte read is not (1)
    }
    return bits;
}
const uartText = (line) => `T=${22 + Math.round(3 * Math.sin((line * 5) / 7))}C X=${Math.round(4000 * Math.sin((line * 50) / 40))}\r\n`;

// The level of each channel at sample n, for a block of rows: one Float64Array per channel
function generateRows(start, count, columns) {
    let spiRead = -1, spi;
    let i2cRead = -1, i2c;
    let uartLine = -1, tx = "";
    for (let i = 0; i < count; i++) {
        const n = start + i;
        // SPI, with IRQ raised by the sensor before each read and cleared once it has been read
        const read = Math.floor(n / SPI_PERIOD);
        const r = n - read * SPI_PERIOD - SPI_START;
        if (read !== spiRead) [spiRead, spi] = [read, spiBytes(read)];
        const inFrame = r >= 0 && r < 32 * SPI_BIT;
        const bit = Math.floor(r / SPI_BIT);
        const shift = 7 - (bit & 7);
        columns[IRQ][i] = r >= -150 && r < 32 * SPI_BIT + 10 ? 1 : 0;
        columns[CS][i] = r >= -20 && r < 32 * SPI_BIT + 20 ? 0 : 1;
        columns[SCLK][i] = inFrame && r % SPI_BIT >= SPI_BIT / 2 ? 1 : 0; // mode 0: data is sampled on the rising edge
        columns[MOSI][i] = inFrame ? (spi.mosi[bit >> 3] >> shift) & 1 : 0;
        columns[MISO][i] = inFrame ? (spi.miso[bit >> 3] >> shift) & 1 : 0;

        // I2C: START (SDA falls while SCL is high), 18 bits, STOP (SDA rises while SCL is high)
        const frame = Math.floor(n / I2C_PERIOD);
        const s = n - frame * I2C_PERIOD - I2C_START;
        if (frame !== i2cRead) [i2cRead, i2c] = [frame, i2cBits(frame)];
        let scl = 1, sda = 1;
        if (s >= 0 && s < 50) [scl, sda] = [s < 25 ? 1 : 0, 0];
        else if (s >= 50 && s < 50 + 18 * I2C_BIT) {
            const b = Math.floor((s - 50) / I2C_BIT);
            const phase = (s - 50) % I2C_BIT;
            scl = phase >= I2C_BIT / 2 ? 1 : 0; // SDA changes only while SCL is low
            sda = phase < I2C_BIT / 4 ? (b === 0 ? 0 : i2c[b - 1]) : i2c[b];
        } else if (s >= 50 + 18 * I2C_BIT && s < 50 + 19 * I2C_BIT) {
            const phase = s - 50 - 18 * I2C_BIT;
            scl = phase >= I2C_BIT / 2 ? 1 : 0;
            sda = phase < I2C_BIT / 4 ? i2c[17] : phase < 75 ? 0 : 1;
        }
        columns[SCL][i] = scl;
        columns[SDA][i] = sda;

        // UART: idle high; each character is a start bit (0), 8 data bits, least significant first, and a stop bit (1)
        const line = Math.floor(n / UART_PERIOD);
        if (line !== uartLine) [uartLine, tx] = [line, uartText(line)];
        const u = n - line * UART_PERIOD;
        columns[TX][i] = uartLevel(tx, u - UART_START);
        columns[RX][i] = uartLevel("OK\r\n", u - UART_START - UART_REPLY);

        // PWM at 20 kHz, duty cycle from 10% to 90% and back every 50 ms
        const duty = 0.5 + 0.4 * Math.sin((2 * Math.PI * n) / 500_000);
        columns[PWM][i] = n % PWM_PERIOD < duty * PWM_PERIOD ? 1 : 0;

        // Quadrature encoder: B lags A by a quarter cycle while the motor turns forwards, and leads it in reverse
        const cycles = n * 2e-4 + 100 * Math.sin((2 * Math.PI * n) / 2_000_000);
        columns[ENC_A][i] = cycles - Math.floor(cycles) < 0.5 ? 1 : 0;
        columns[ENC_B][i] = cycles - 0.25 - Math.floor(cycles - 0.25) < 0.5 ? 1 : 0;

        // STATE[3:0]: what the firmware is busy with, 0 when idle
        const state = columns[CS][i] === 0 ? 2 : columns[IRQ][i] === 1 ? 1 : s >= 0 && s < 1950 ? 3 : columns[TX][i] === 0 || (u >= UART_START && u < UART_START + tx.length * 10 * UART_BIT) ? 4 : 0;
        for (let b = 0; b < 4; b++) columns[STATE0 + b][i] = (state >> b) & 1;
    }
}
function uartLevel(text, u) {
    if (u < 0) return 1;
    const char = Math.floor(u / (10 * UART_BIT));
    if (char >= text.length) return 1;
    const bit = Math.floor((u - char * 10 * UART_BIT) / UART_BIT);
    return bit === 0 ? 0 : bit === 9 ? 1 : (text.charCodeAt(char) >> (bit - 1)) & 1;
}

// Formats a time in microseconds with a unit that suits the span on screen
function formatTime(us, spanUs) {
    if (spanUs < 1) return `${(us * 1000).toFixed(0)} ns`;
    if (spanUs < 2000) return `${us.toFixed(spanUs < 20 ? 2 : spanUs < 200 ? 1 : 0)} µs`;
    return `${(us / 1000).toFixed(spanUs < 20_000 ? 2 : spanUs < 200_000 ? 1 : 0)} ms`;
}
// Formats a frequency given in MHz
const formatFrequency = (mhz) => (mhz >= 1 ? `${+mhz.toPrecision(4)} MHz` : `${+(mhz * 1000).toPrecision(4)} kHz`);
const hex = (v) => "0x" + v.toString(16).toUpperCase().padStart(2, "0");

// The controls, the readouts and the chart each need an element. In your app, they can simply be elements in your HTML.
function createLayout(divElementId) {
    const root = document.getElementById(divElementId);
    root.style.cssText += "display:flex; flex-direction:column; background:#22365B;";
    const font = "font:14px system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;";
    const row = "display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; margin-bottom:4px";
    const button = "font:inherit; padding:1px 10px; cursor:pointer";
    const header = document.createElement("div");
    header.style.cssText = "padding:6px 12px 2px; color:#ffffff;" + font;
    header.innerHTML =
        `<div style="${row}">` +
        `<label>Samples per channel <select data-id="rows" style="font:inherit">` +
        ROW_CHOICES.map((n) => `<option value="${n}">${n.toLocaleString("en-US")}</option>`).join("") +
        `</select></label>` +
        `<span style="color:#9fb3d6">Zoom to:</span>` +
        `<button data-zoom="all" style="${button}">Whole capture</button>` +
        `<button data-zoom="spi" style="${button}">SPI read</button>` +
        `<button data-zoom="i2c" style="${button}">I2C read</button>` +
        `<button data-zoom="uart" style="${button}">UART line</button>` +
        `<span data-id="status" style="color:#9fb3d6"></span></div>` +
        `<div data-id="markers" style="${row}; color:#e8eef7"></div>` +
        `<div data-id="decode" aria-live="off" style="${row}; min-height:1.4em; color:#e8eef7; font-family:ui-monospace, Menlo, Consolas, monospace; font-size:13px"></div>`;
    const chart = document.createElement("div");
    chart.id = `${divElementId}-chart`;
    chart.style.cssText = "flex:1; min-height:0;";
    root.append(header, chart);
    const get = (selector) => header.querySelector(selector);
    return {
        chart,
        rows: get('select[data-id="rows"]'),
        status: get('span[data-id="status"]'),
        markers: get('div[data-id="markers"]'),
        decode: get('div[data-id="decode"]'),
        zoomButtons: header.querySelectorAll("button[data-zoom]")
    };
}

async function logicAnalyzer(divElementId) {
    const ui = createLayout(divElementId);

    // #region_A_start
    // A 16-channel logic analyzer with SciChart.js: one TableDataSeries holds every channel, each channel is a
    // digital line in a lane of its own, and the readout decodes SPI, I2C and UART at the mouse position
    const {
        SciChartSurface,
        NumericAxis,
        NumberRange,
        EAutoRange,
        EAxisAlignment,
        ELineType,
        EXyDirection,
        ECoordinateMode,
        EHorizontalAnchorPoint,
        EVerticalAnchorPoint,
        FastLineRenderableSeries,
        TableDataSeries,
        NativeTextAnnotation,
        VerticalLineAnnotation,
        LeftAlignedOuterVerticallyStackedAxisLayoutStrategy,
        CustomChartModifier2D,
        ZoomPanModifier,
        MouseWheelZoomModifier,
        ZoomExtentsModifier,
        SciChartJsNavyTheme,
        translateFromCanvasToSeriesViewRect
    } = SciChart;
    // or, for npm, import { SciChartSurface, ... } from "scichart"

    const { sciChartSurface, wasmContext } = await SciChartSurface.create(ui.chart, {
        theme: new SciChartJsNavyTheme()
    });
    // One lane per channel: the Y axes are stacked one above another down the left of the chart
    sciChartSurface.layoutManager.leftOuterAxesLayoutStrategy = new LeftAlignedOuterVerticallyStackedAxisLayoutStrategy();

    let rowCount = ROW_CHOICES[0];
    const xAxis = new NumericAxis(wasmContext, {
        axisTitle: "Time",
        autoRange: EAutoRange.Never,
        visibleRange: new NumberRange(600, 1500),
        drawMinorGridLines: false
    });
    xAxis.labelProvider.formatLabel = (us) => formatTime(us, xAxis.visibleRange.max - xAxis.visibleRange.min);
    sciChartSurface.xAxes.add(xAxis);

    // One table holds the whole capture: the sample times once, and a column of 0s and 1s for each channel
    // SciChart.js TableDataSeries supports Float32 or Float64 columns. Float32 halves the memory and resamples faster;
    // Float64 keeps full precision. Choose per column to suit your memory and performance needs. These columns are Float64
    // (the default); set valueDataTypes to choose
    const createTable = () =>
        new TableDataSeries(wasmContext, {
            arrayCount: CHANNELS.length,
            valueNames: CHANNELS.map((channel) => channel.name),
            dataIsSortedInX: true,
            dataEvenlySpacedInX: true,
            containsNaN: false
        });
    let table = createTable();

    const lanes = CHANNELS.map((channel, index) => {
        const yAxis = new NumericAxis(wasmContext, {
            id: `lane${index}`,
            axisAlignment: EAxisAlignment.Left,
            stackedAxisLength: "5.75%", // 16 lanes share 92% of the height
            autoRange: EAutoRange.Never,
            visibleRange: new NumberRange(-0.2, 2), // room above the high level for the channel's name
            drawLabels: false,
            drawMajorTickLines: false,
            drawMinorTickLines: false,
            drawMajorGridLines: false,
            drawMinorGridLines: false,
            drawMajorBands: false
        });
        sciChartSurface.yAxes.add(yAxis);
        // Each line draws one column of the table, chosen with yArrayFilter, as a digital (stepped) line
        const line = new FastLineRenderableSeries(wasmContext, {
            dataSeries: table,
            yArrayFilter: index,
            yAxisId: yAxis.id,
            stroke: channel.colour,
            strokeThickness: 1.5,
            lineType: ELineType.Digital
        });
        sciChartSurface.renderableSeries.add(line);
        // The channel's name, and its level at the mouse, in the top left of its lane
        const label = new NativeTextAnnotation({
            text: channel.name,
            xCoordinateMode: ECoordinateMode.Relative,
            x1: 0.004,
            y1: 1.95,
            yAxisId: yAxis.id,
            horizontalAnchorPoint: EHorizontalAnchorPoint.Left,
            verticalAnchorPoint: EVerticalAnchorPoint.Top,
            fontSize: 12,
            textColor: "#c8d2e0"
        });
        sciChartSurface.annotations.add(label);
        return { channel, index, line, label };
    });
    // An empty lane at the bottom, so the SciChart logo in the corner doesn't cover a channel
    sciChartSurface.yAxes.add(new NumericAxis(wasmContext, { id: "logoSpace", stackedAxisLength: "8%", drawLabels: false, drawMajorTickLines: false, drawMinorTickLines: false, drawMajorGridLines: false, drawMinorGridLines: false, drawMajorBands: false }));

    // Generates the capture in blocks, appending each one to the table, so only one block is in memory at a time
    let loadId = 0;
    const loadCapture = async (rows) => {
        const id = ++loadId;
        ui.rows.disabled = true;
        const started = performance.now();
        const next = createTable();
        const xs = new Float64Array(CHUNK_ROWS);
        const columns = CHANNELS.map(() => new Float64Array(CHUNK_ROWS));
        for (let start = 0; start < rows; start += CHUNK_ROWS) {
            const count = Math.min(CHUNK_ROWS, rows - start);
            for (let i = 0; i < count; i++) xs[i] = (start + i) * SAMPLE_US;
            generateRows(start, count, columns);
            const sub = (a) => (count === CHUNK_ROWS ? a : a.subarray(0, count));
            next.appendRangeN(sub(xs), columns.map(sub));
            ui.status.textContent = `Loading ${(start + count).toLocaleString("en-US")} of ${rows.toLocaleString("en-US")} samples…`;
            await new Promise((resolve) => setTimeout(resolve, 0)); // let the page update
            if (id !== loadId) return next.delete();
        }
        for (const lane of lanes) lane.line.dataSeries = next;
        table.delete();
        table = next;
        columnVectors = CHANNELS.map((_, index) => table.getNativeYValues(index));
        rowCount = rows;
        const seconds = (performance.now() - started) / 1000;
        ui.status.textContent =
            `${CHANNELS.length} channels × ${rows.toLocaleString("en-US")} samples = ` +
            `${(CHANNELS.length * rows).toLocaleString("en-US")} points, made and loaded in ${seconds.toFixed(1)} s`;
        xAxis.visibleRangeLimit = new NumberRange(0, rows * SAMPLE_US);
        ui.rows.disabled = false;
    };

    // Two timing markers, A and B: drag them onto edges and read the time between them
    const marker = (x1, label, stroke) =>
        new VerticalLineAnnotation({ x1, stroke, strokeThickness: 2, isEditable: true, showLabel: true, axisLabelFill: stroke, axisLabelStroke: "#0b1626", labelValue: label });
    const markerA = marker(700, "A", "#FFD166");
    const markerB = marker(708.68, "B", "#06D6A0");
    sciChartSurface.annotations.add(markerA, markerB);
    const showMarkers = () => {
        const dt = Math.abs(markerB.x1 - markerA.x1);
        const span = Math.min(xAxis.visibleRange.max - xAxis.visibleRange.min, 100);
        ui.markers.innerHTML =
            `<span>Markers: A ${formatTime(markerA.x1, span)}</span><span>B ${formatTime(markerB.x1, span)}</span>` +
            `<span><b>B − A = ${formatTime(dt, dt)}</b></span>` +
            (dt > 0 ? `<span>1 ÷ (B − A) = ${formatFrequency(1 / dt)}</span>` : "");
    };
    for (const m of [markerA, markerB]) m.dragDelta.subscribe(showMarkers);

    // Decoders: they read the levels back from the table, as a logic analyzer's protocol decoder does
    let columnVectors = [];
    const levelAt = (channel, row) => columnVectors[channel].get(row);
    const decodeSpi = (row) => {
        if (levelAt(CS, row) !== 0) return "";
        let first = row;
        while (first > 0 && levelAt(CS, first - 1) === 0) first--;
        const mosi = [], miso = [];
        let bits = 0, here = -1;
        for (let i = first + 1; i < rowCount && levelAt(CS, i) === 0; i++) {
            if (levelAt(SCLK, i - 1) === 0 && levelAt(SCLK, i) === 1) {
                // A rising clock edge: shift one bit of each data line into the current byte
                const byte = bits >> 3;
                mosi[byte] = ((mosi[byte] || 0) << 1) | levelAt(MOSI, i);
                miso[byte] = ((miso[byte] || 0) << 1) | levelAt(MISO, i);
                if (i <= row) here = byte;
                bits++;
            }
        }
        const show = (bytes) => bytes.map((b, i) => (i === here ? `[${hex(b)}]` : hex(b))).join(" ");
        return `SPI  MOSI ${show(mosi)}   MISO ${show(miso)}`;
    };
    const decodeI2c = (row) => {
        // Look back for a START: SDA falling while SCL is high
        let start = -1;
        for (let i = row; i > 0 && i > row - 2500; i--) {
            if (levelAt(SCL, i) === 1 && levelAt(SDA, i - 1) === 1 && levelAt(SDA, i) === 0) {
                start = i;
                break;
            }
        }
        if (start < 0) return "";
        const bits = [];
        for (let i = start + 1; i < rowCount && bits.length < 18; i++) {
            if (levelAt(SCL, i - 1) === 0 && levelAt(SCL, i) === 1) bits.push(levelAt(SDA, i));
            if (levelAt(SCL, i) === 1 && levelAt(SDA, i - 1) === 0 && levelAt(SDA, i) === 1) break; // STOP
        }
        if (bits.length < 18 || row > start + 19 * I2C_BIT + 50) return "";
        const byte = (from) => bits.slice(from, from + 8).reduce((v, b) => (v << 1) | b, 0);
        const address = byte(0);
        return (
            `I2C  address ${hex(address >> 1)} ${address & 1 ? "read" : "write"} ${bits[8] ? "NACK" : "ACK"}, ` +
            `data ${hex(byte(9))} (${byte(9)} °C) ${bits[17] ? "NACK" : "ACK"}`
        );
    };
    const decodeUart = (channel, row) => {
        // Find the start of the line of text (the line idle high for more than a character), then decode up to `row`
        let idle = 0, i = row;
        for (; i > 0 && idle < 12 * UART_BIT; i--) idle = levelAt(channel, i) === 1 ? idle + 1 : 0;
        if (idle < 12 * UART_BIT) return "";
        while (i < row && levelAt(channel, i) === 1) i++;
        if (i >= row) return "";
        let text = "";
        while (i <= row && i < rowCount) {
            // A start bit: sample each data bit in the middle of its bit time
            let code = 0;
            for (let b = 0; b < 8; b++) code |= levelAt(channel, Math.round(i + (1.5 + b) * UART_BIT)) << b;
            text += code === 13 ? "\\r" : code === 10 ? "\\n" : String.fromCharCode(code);
            i = Math.round(i + 9.5 * UART_BIT);
            while (i < rowCount && levelAt(channel, i) === 1 && i < row + 12 * UART_BIT) i++;
            if (levelAt(channel, i) === 1) break;
        }
        return `${CHANNELS[channel].name}  "${text}"`;
    };

    // The cursor: on every mouse move, show each channel's level in its lane, and decode what's on the buses
    const cursor = new VerticalLineAnnotation({ x1: 0, stroke: "#ffffff88", strokeThickness: 1, isHidden: true });
    sciChartSurface.annotations.add(cursor);
    const showCursor = (x) => {
        cursor.isHidden = x === undefined;
        const row = x === undefined ? -1 : Math.round(x / SAMPLE_US);
        const inside = row >= 0 && row < rowCount;
        for (const lane of lanes) {
            lane.label.text = inside ? `${lane.channel.name}  ${levelAt(lane.index, row)}` : lane.channel.name;
        }
        if (!inside) {
            ui.decode.textContent = "Move the mouse over the chart to read every channel and decode the buses.";
            return;
        }
        cursor.x1 = row * SAMPLE_US;
        let state = 0;
        for (let b = 0; b < 4; b++) state |= levelAt(STATE0 + b, row) << b;
        const span = xAxis.visibleRange.max - xAxis.visibleRange.min;
        const parts = [`t = ${formatTime(row * SAMPLE_US, Math.min(span, 20))}`, `STATE ${state}`];
        for (const text of [decodeSpi(row), decodeI2c(row), decodeUart(TX, row), decodeUart(RX, row)]) {
            if (text) parts.push(text);
        }
        ui.decode.innerHTML = parts.map((p) => `<span>${p}</span>`).join("");
    };
    class CursorReadoutModifier extends CustomChartModifier2D {
        modifierMouseMove(args) {
            super.modifierMouseMove(args);
            const point = translateFromCanvasToSeriesViewRect(args.mousePoint, this.parentSurface.seriesViewRect);
            showCursor(point ? xAxis.getCurrentCoordinateCalculator().getDataValue(point.x) : undefined);
        }
        modifierMouseLeave(args) {
            super.modifierMouseLeave(args);
            showCursor(undefined);
        }
    }

    // Zoom and pan in time only: drag to pan, mouse wheel to zoom, double-click for the whole capture
    sciChartSurface.chartModifiers.add(
        new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
        new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
        new ZoomExtentsModifier({ xyDirection: EXyDirection.XDirection }),
        new CursorReadoutModifier()
    );

    // Presets that show one transaction each, with the markers on one bit
    const zoomTo = (from, to, a, b) => {
        xAxis.visibleRange = new NumberRange(from, to);
        markerA.x1 = a;
        markerB.x1 = b;
        showMarkers();
    };
    const spiFrom = (3 * SPI_PERIOD + SPI_START) * SAMPLE_US;
    const i2cFrom = (I2C_PERIOD + I2C_START) * SAMPLE_US;
    const uartFrom = UART_START * SAMPLE_US;
    const presets = {
        all: () => zoomTo(0, rowCount * SAMPLE_US, markerA.x1, markerB.x1),
        spi: () => zoomTo(spiFrom - 4, spiFrom + 38, spiFrom + 0.5, spiFrom + 1.5),
        i2c: () => zoomTo(i2cFrom - 10, i2cFrom + 200, i2cFrom + 10, i2cFrom + 20),
        uart: () => zoomTo(uartFrom - 50, uartFrom + 1450, uartFrom, uartFrom + UART_BIT * SAMPLE_US)
    };
    ui.zoomButtons.forEach((zoomButton) => zoomButton.addEventListener("click", () => presets[zoomButton.getAttribute("data-zoom")]()));
    ui.rows.addEventListener("change", () => loadCapture(Number(ui.rows.value)));

    await loadCapture(rowCount);
    showMarkers();
    showCursor(undefined);
    sciChartSurface.addDeletable({ delete: () => loadId++ });
    // #region_A_end
}

logicAnalyzer("scichart-root");

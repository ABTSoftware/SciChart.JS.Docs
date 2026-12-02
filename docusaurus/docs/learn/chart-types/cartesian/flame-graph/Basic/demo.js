import * as SciChart from "scichart";

// Example data: a CPU profile of a Node.js web server, as 100,000 stack samples.
// The server has three routes (a report, a search and an export), plus logging, authentication and garbage collection.
// Below those, a seeded random generator adds thousands of helper calls, from libraries and the runtime, as a real
// profile has. Seeded, so the profile looks the same every time. These are illustrative values, not a real profile.
// The result is in the "folded stacks" text format most profilers can export: each line is one call stack, from the
// outermost function to the innermost, separated by ";", then the number of samples in which the program was in
// exactly that stack.
function getProfileData() {
    // f(name, self, ...callees): "self" is how often the function is caught running its own code
    const f = (name, self, ...children) => ({ name, self, children, weight: 0 });
    const program = f(
        "all",
        0,
        f("gc", 0, f("markObjects", 320), f("sweepSpace", 160), f("compactHeap", 70)),
        f(
            "main",
            10,
            f("loadConfig", 10, f("fs.readFileSync", 60), f("JSON.parse", 50)),
            f(
                "eventLoop",
                20,
                f(
                    "onRequest",
                    30,
                    f(
                        "router.handle",
                        20,
                        f("logger", 40, f("formatLogLine", 60, f("Date.toISOString", 50)), f("stream.write", 70)),
                        f("authenticate", 30, f("verifyToken", 40, f("crypto.hmac", 230), f("base64Decode", 40)), f("cache.get", 60)),
                        f(
                            "handleReport",
                            20,
                            f(
                                "loadData",
                                30,
                                f("readFile", 30, f("fs.read", 420)),
                                f(
                                    "parseCSV",
                                    120,
                                    f("splitLines", 180, f("String.indexOf", 300)),
                                    f(
                                        "parseRow",
                                        100,
                                        f("splitFields", 220, f("String.indexOf", 200), f("String.substring", 160)),
                                        f("parseNumber", 260, f("parseFloat", 1250), f("String.trim", 180)),
                                        f("parseDate", 40, f("Date.parse", 260))
                                    )
                                )
                            ),
                            f(
                                "computeStats",
                                40,
                                f("groupBy", 90, f("Map.get", 160), f("Map.set", 120)),
                                f("sortValues", 120, f("Array.sort", 60, f("compare", 520, f("String.localeCompare", 380)))),
                                f("percentile", 140),
                                f("mean", 110)
                            ),
                            f(
                                "renderReport",
                                40,
                                f(
                                    "renderTable",
                                    80,
                                    f(
                                        "formatRows",
                                        120,
                                        f("formatNumber", 90, f("Number.toFixed", 400), f("Number.toLocaleString", 220)),
                                        f("escapeHtml", 40, f("String.replace", 210))
                                    )
                                ),
                                f("renderChart", 30, f("buildSvgPath", 120, f("Number.toFixed", 230))),
                                f("compressResponse", 20, f("zlib.gzip", 30, f("deflate", 310)))
                            ),
                            f("writeResponse", 20, f("socket.write", 260))
                        ),
                        f(
                            "handleSearch",
                            20,
                            f("parseQuery", 40, f("decodeURIComponent", 60)),
                            f(
                                "searchIndex",
                                60,
                                f("tokenize", 120, f("String.toLowerCase", 90), f("String.split", 80)),
                                f("scoreDocuments", 260, f("Math.log", 70), f("Map.get", 110)),
                                f("topK", 50, f("Array.sort", 20, f("compare", 90)))
                            ),
                            f("JSON.stringify", 240),
                            f("socket.write", 80)
                        ),
                        f(
                            "handleExport",
                            15,
                            f("queryDatabase", 10, f("db.query", 40, f("pg.parseRow", 210, f("parseFloat", 90)))),
                            f("toXlsx", 60, f("zipEntries", 30, f("deflate", 260)), f("xmlEscape", 90)),
                            f("stream.pipe", 70)
                        )
                    )
                )
            )
        )
    );
    // Seeded random numbers (mulberry32), so every run gives the same profile
    let seed = 2026;
    const random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const pick = (list) => list[Math.floor(random() * list.length)];
    const total = (node) => node.self + node.children.reduce((sum, child) => sum + total(child), 0);

    // Helper functions from libraries and the runtime, such as "pg.decodeRow" or "buffer.copyChunk"
    const modules = ["http", "net", "tls", "pg", "orm", "cache", "jwt", "csvParser", "lodash", "template", "metrics", "v8", "uv", "events", "buffer", "util"];
    const verbs = ["read", "write", "parse", "encode", "decode", "dispatch", "resolve", "compile", "emit", "flush", "hash", "validate", "serialize", "lookup", "build", "format", "scan", "merge", "visit", "load", "apply", "copy", "alloc", "check"];
    const nouns = ["Header", "Request", "Row", "Token", "Value", "Buffer", "Chunk", "Node", "Field", "Query", "Result", "Frame", "Entry", "Block", "Batch", "Index", "Record", "Packet", "String", "Object"];
    const helpers = Array.from({ length: 500 }, () => `${pick(modules)}.${pick(verbs)}${pick(nouns)}`);

    // Add a callee, merging it into a sibling of the same name (a function appears once per call path)
    const addCallee = (node, callee) => {
        const same = node.children.find((child) => child.name === callee.name);
        if (same) same.self += total(callee);
        else node.children.push(callee);
    };
    // Grow a random subtree of helper calls with the given weight. Sometimes it starts with a recursive
    // function calling itself, which draws a tall, thin tower
    const grow = (weight, depth) => {
        const name = pick(helpers);
        const node = f(name, 0);
        let tip = node;
        if (random() < 0.05) {
            const levels = 4 + Math.floor(random() * 16);
            for (let i = 0; i < levels && weight > 0.6; i++) {
                tip.self += weight * 0.06;
                weight *= 0.94;
                const next = f(name, 0);
                tip.children.push(next);
                tip = next;
                depth++;
            }
        }
        fill(tip, weight, depth);
        return node;
    };
    // Keep a little of the weight as the function's own time and share the rest among one to four callees.
    // Now and then a call path just ends, so the towers have different heights
    const fill = (node, weight, depth) => {
        const own = weight * (0.03 + random() * 0.22);
        node.self += own;
        const rest = weight - own;
        if (rest < 0.6 || depth > 55 || random() < 0.05) {
            node.self += rest;
            return;
        }
        const shares = Array.from({ length: 1 + Math.floor(random() ** 2 * 3.5) }, () => random() ** 1.5 + 0.05);
        const sum = shares.reduce((a, b) => a + b, 0);
        shares.forEach((share) => addCallee(node, grow((rest * share) / sum, depth + 1)));
    };
    // Move most of each function's own time into helper calls. The hot spots in the worked example stay as they are
    const keepAsIs = ["parseFloat", "Number.toFixed", "deflate", "compare", "String.localeCompare"];
    const addDetail = (node, depth) => {
        node.children.slice().forEach((child) => addDetail(child, depth + 1));
        if (node.name === "all" || keepAsIs.includes(node.name) || node.self * 0.85 < 0.6) return;
        const moved = node.self * 0.85;
        node.self -= moved;
        const count = 1 + Math.floor(random() * 3);
        for (let i = 0; i < count; i++) addCallee(node, grow(moved / count, depth + 1));
    };
    addDetail(program, 0);

    const weigh = (node) => (node.weight = node.self + node.children.reduce((sum, child) => sum + weigh(child), 0));
    weigh(program);

    // Take 100,000 samples: walk down from the root, stopping in a function in proportion to its own weight
    const counts = new Map();
    for (let i = 0; i < 100000; i++) {
        const stack = [];
        let node = program;
        for (;;) {
            let r = random() * node.weight - node.self;
            if (r < 0) break;
            const next = node.children.find((child) => (r -= child.weight) < 0) || node.children[node.children.length - 1];
            stack.push(next.name);
            node = next;
        }
        const key = stack.join(";");
        counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts, ([stack, samples]) => `${stack} ${samples}`).join("\n");
}

async function flameGraph(divElementId) {
    // #region_A_start
    // Create a JavaScript flame graph with SciChart.js: one rectangle per stack frame,
    // width = share of samples, height = stack depth, with an HTML tooltip and click-to-zoom
    const {
        SciChartSurface,
        NumericAxis,
        FastRectangleRenderableSeries,
        XyxyDataSeries,
        BoxAnnotation,
        CustomChartModifier2D,
        DpiHelper,
        EColumnMode,
        EColumnYMode,
        EAutoRange,
        EXyDirection,
        NumberRange,
        SciChartJsNavyTheme,
        MouseWheelZoomModifier,
        ZoomPanModifier
    } = SciChart;
    // or, for npm, import { SciChartSurface, ... } from "scichart"

    const { wasmContext, sciChartSurface } = await SciChartSurface.create(divElementId, {
        theme: new SciChartJsNavyTheme()
    });

    // 1. Merge the folded stacks into a tree. Each node counts the samples where its function was on the stack
    const root = { name: "all", total: 0, self: 0, children: {} };
    getProfileData()
        .trim()
        .split("\n")
        .forEach((line) => {
            const splitAt = line.lastIndexOf(" ");
            const samples = Number(line.substring(splitAt + 1));
            let node = root;
            node.total += samples;
            line.substring(0, splitAt)
                .split(";")
                .filter(Boolean)
                .forEach((name) => {
                    node.children[name] = node.children[name] || { name, total: 0, self: 0, children: {} };
                    node = node.children[name];
                    node.total += samples;
                });
            node.self += samples;
        });

    // 2. Lay out the frames: the root spans 0 to 100% at the bottom, and each child sits on top of its parent,
    // with a width in proportion to its samples. Siblings are sorted by name, as in most flame graphs:
    // left to right means nothing, so the x-axis is not time.
    // Colours are warm shades picked from the function name, so the same function has the same colour
    // everywhere. They only tell neighbouring frames apart; the tooltip says what kind of code each frame is.
    const warmColours = [
        "#E8553D", "#EE6A3A", "#F27E36", "#F59234", "#F6A535", "#F8B83C", "#F9C94A", "#E9473F",
        "#F0743F", "#F49A45", "#F6B24F", "#F8C65C", "#E3603A", "#EC8A3B", "#F3AD40", "#F7D06A"
    ];
    const colourIndex = (name) => {
        let hash = 0;
        for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
        return name === "all" ? -1 : Math.abs(hash) % warmColours.length;
    };
    const colourOf = (name) => (colourIndex(name) < 0 ? "#9AA3B5" : warmColours[colourIndex(name)]);
    // A darker outline of the same hue keeps neighbouring frames apart without hiding thin ones
    const darker = (hex) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.substr(i, 2), 16) * 0.72).toString(16).padStart(2, "0")).join("")}`;
    const builtIns = ["parseFloat", "decodeURIComponent", "deflate"];
    const kindOf = (name, parent) =>
        name === "all"
            ? "All samples"
            : name === "gc" || (parent && parent.kind === "Garbage collector")
            ? "Garbage collector"
            : name.includes(".") || builtIns.includes(name)
            ? "Built-in or library"
            : "Your code"; // shown in the tooltip
    const percent = (samples) => (samples / root.total) * 100;
    const formatPercent = (value) => `${value < 10 ? value.toFixed(1) : value.toFixed(0)}%`;
    // A function can appear in several call paths (several towers). Add up its samples across all of them,
    // skipping calls nested inside another call of the same function so recursion isn't counted twice
    const allPaths = {};
    const sumByName = (node, open) => {
        if (!open.includes(node.name)) {
            allPaths[node.name] = allPaths[node.name] || { samples: 0, towers: 0 };
            allPaths[node.name].samples += node.total;
            allPaths[node.name].towers += 1;
        }
        Object.values(node.children).forEach((child) => sumByName(child, [...open, node.name]));
    };
    sumByName(root, []);

    const frames = [];
    const layout = (node, start, depth, parent) => {
        const frame = {
            isSelected: false, // the frame object is also the rectangle's metadata
            name: node.name,
            start,
            end: start + percent(node.total),
            samples: node.total,
            depth,
            parent,
            kind: kindOf(node.name, parent),
            top: depth, // the deepest row in this frame's subtree, for zooming
            label: node.name,
            html: ""
        };
        // The HTML for this frame's tooltip
        const path = [];
        for (let p = parent; p && p.name !== "all"; p = p.parent) path.unshift(p.name);
        const shownPath = path.length > 3 ? ["…", ...path.slice(-3)] : path;
        const share = percent(node.total);
        const colour = colourOf(node.name);
        const everywhere = allPaths[node.name];
        const muted = "color: #9AA3B5";
        frame.html = `
            <div style="font-weight: 600; font-size: 15px; color: #FFFFFF">${node.name}</div>
            <div style="font-size: 12px; ${muted}; margin: 2px 0 8px">${shownPath.join(" › ") || "the whole profile"}</div>
            <div style="height: 6px; border-radius: 3px; background: #2A3550; margin-bottom: 8px">
                <div style="height: 6px; border-radius: 3px; width: ${Math.max(share, 1)}%; background: ${colour}"></div>
            </div>
            <div style="display: grid; grid-template-columns: auto auto; gap: 3px 14px">
                <span style="${muted}">On the stack</span>
                <span>${formatPercent(share)} · ${node.total.toLocaleString("en-GB")} samples</span>
                <span style="${muted}">Self time</span>
                <span>${formatPercent(percent(node.self))} · ${node.self.toLocaleString("en-GB")} samples</span>
                ${parent ? `<span style="${muted}">Share of caller</span><span>${Math.round((node.total / parent.samples) * 100)}% of ${parent.name}</span>` : ""}
                ${everywhere.towers > 1 ? `<span style="${muted}">All call paths</span><span>${formatPercent(percent(everywhere.samples))} in ${everywhere.towers} places</span>` : ""}
                <span style="${muted}">Kind</span>
                <span><span style="color: ${colour}">■</span> ${frame.kind}</span>
            </div>`;
        frames.push(frame);
        let childStart = start;
        Object.keys(node.children)
            .sort()
            .forEach((name) => {
                const child = node.children[name];
                const childFrame = layout(child, childStart, depth + 1, frame);
                frame.top = Math.max(frame.top, childFrame.top);
                childStart += percent(child.total);
            });
        return frame;
    };
    layout(root, 0, 0, null);
    const maxDepth = Math.max(...frames.map((frame) => frame.depth));

    // X axis: % of all samples. Y axis: stack depth, one row per level, root at the bottom
    const xAxis = new NumericAxis(wasmContext, {
        axisTitle: "Share of samples (not time)",
        labelPostfix: "%",
        labelPrecision: 0,
        autoRange: EAutoRange.Never,
        visibleRange: new NumberRange(0, 100),
        visibleRangeLimit: new NumberRange(0, 100),
        drawMinorGridLines: false
    });
    sciChartSurface.xAxes.add(xAxis);
    sciChartSurface.yAxes.add(
        new NumericAxis(wasmContext, {
            axisTitle: "Stack depth",
            autoRange: EAutoRange.Never,
            visibleRange: new NumberRange(-5, maxDepth + 3), // room below the root for the watermark, above for the buttons
            drawLabels: false,
            drawMajorTickLines: false,
            drawMinorTickLines: false,
            drawMajorGridLines: false,
            drawMinorGridLines: false,
            drawMajorBands: false
        })
    );

    // 3. One rectangle series per colour: x to x1 is the frame's share of samples, y to y1 its row
    const frameSeries = [-1, ...warmColours.keys()].map((index) => {
        const ofKind = frames.filter((frame) => colourIndex(frame.name) === index);
        const series = new FastRectangleRenderableSeries(wasmContext, {
            dataSeries: new XyxyDataSeries(wasmContext, {
                xValues: ofKind.map((frame) => frame.start),
                x1Values: ofKind.map((frame) => frame.end),
                yValues: ofKind.map((frame) => frame.depth + 0.95),
                y1Values: ofKind.map((frame) => frame.depth + 0.05),
                metadata: ofKind
            }),
            columnXMode: EColumnMode.StartEnd, // x = left edge, x1 = right edge
            columnYMode: EColumnYMode.TopBottom, // y = top of the frame, y1 = bottom
            fill: index < 0 ? "#9AA3B5" : warmColours[index],
            stroke: darker(index < 0 ? "#9AA3B5" : warmColours[index]),
            strokeThickness: 1,
            // The function name, written inside its frame
            dataLabels: {
                color: "#1C1C1C",
                style: { fontSize: 12, fontFamily: "Arial" },
                metaDataSelector: (frame) => frame["label"]
            }
        });
        sciChartSurface.renderableSeries.add(series);
        return { series, frames: ofKind };
    });

    // 4. Fit each name to its frame as you zoom: shorten it, or hide it in frames too narrow to read
    const yAxis = sciChartSurface.yAxes.get(0);
    const fitLabels = () => {
        const visible = xAxis.visibleRange;
        const view = sciChartSurface.seriesViewRect;
        const plotWidth = view ? view.width / DpiHelper.PIXEL_RATIO : 800;
        const rowHeight = view ? view.height / DpiHelper.PIXEL_RATIO / yAxis.visibleRange.diff : 10;
        frames.forEach((frame) => {
            if (rowHeight < 14) {
                frame.label = ""; // rows too thin for text: click a frame to zoom in and make them taller
                return;
            }
            const left = Math.max(frame.start, visible.min);
            const right = Math.min(frame.end, visible.max);
            const pixels = ((right - left) / (visible.max - visible.min)) * plotWidth;
            const maxChars = Math.floor((pixels - 6) / 7); // about 7 px per character at 12 px Arial; under 5, hide it
            frame.label = maxChars < 5 ? "" : frame.name.length <= maxChars ? frame.name : `${frame.name.substring(0, maxChars - 2)}..`;
        });
    };
    xAxis.visibleRangeChanged.subscribe(fitLabels);
    yAxis.visibleRangeChanged.subscribe(fitLabels);
    let fittedToLayout = false;
    sciChartSurface.rendered.subscribe(() => {
        // Once the chart has been laid out, fit the labels to the real plot width
        if (!fittedToLayout && sciChartSurface.seriesViewRect) {
            fittedToLayout = true;
            fitLabels();
            sciChartSurface.invalidateElement();
        }
    });
    fitLabels();

    // 5. Zoom: click a frame to fill the width with it and show its subtree tall enough to label,
    // "Zoom out" goes to its caller, "Reset" shows everything.
    // HTML buttons and a breadcrumb sit over the top-left corner of the chart.
    const chartRoot = sciChartSurface.domChartRoot;
    if (getComputedStyle(chartRoot).position === "static") chartRoot.style.position = "relative";
    const toolbar = document.createElement("div");
    toolbar.style.cssText =
        "position: absolute; top: 10px; left: 12px; z-index: 10; display: flex; align-items: center; gap: 6px; " +
        "font: 13px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #C8D0E0";
    const makeButton = (text, title) => {
        const button = document.createElement("button");
        button.textContent = text;
        button.title = title;
        button.style.cssText =
            "background: #1E2A45; color: #FFFFFF; border: 1px solid #3A4A6B; border-radius: 6px; padding: 4px 10px; " +
            "font: inherit; cursor: pointer";
        toolbar.appendChild(button);
        return button;
    };
    const zoomOutButton = makeButton("− Zoom out", "Zoom out to the caller");
    const resetButton = makeButton("Reset", "Show the whole profile");
    const breadcrumb = document.createElement("span");
    breadcrumb.style.cssText = "margin-left: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 420px";
    toolbar.appendChild(breadcrumb);
    chartRoot.appendChild(toolbar);

    const allFrame = frames[0];
    let focused = allFrame;
    const zoomTo = (frame) => {
        focused = frame;
        xAxis.animateVisibleRange(new NumberRange(frame.start, frame.end), 400);
        // Rows: from just below the frame to the top of its subtree, at least 16 rows so labels fit
        const bottom = frame === allFrame ? -5 : frame.depth - 0.6;
        const top = frame === allFrame ? maxDepth + 3 : Math.min(Math.max(frame.top + 2.4, bottom + 16), maxDepth + 3);
        yAxis.animateVisibleRange(new NumberRange(bottom, top), 400);
        const path = [];
        for (let p = frame; p && p !== allFrame; p = p.parent) path.unshift(p.name);
        breadcrumb.textContent = path.length ? path.join(" › ") : "Click a frame to zoom in";
    };
    zoomOutButton.onclick = () => zoomTo(focused.parent || allFrame);
    resetButton.onclick = () => zoomTo(allFrame);
    breadcrumb.textContent = "Click a frame to zoom in";

    // 6. A custom modifier: hit-tests the frames under the mouse, shows an HTML tooltip and outlines the frame,
    // and turns a click (but not a drag, which pans) into a zoom. Double-click resets.
    class FlameGraphModifier extends CustomChartModifier2D {
        tooltip;
        outline;
        downPoint;
        clickTimer;

        constructor() {
            super();
            this.receiveHandledEvents = true; // still see mouse events that the pan modifier has handled
            this.tooltip = document.createElement("div");
            this.tooltip.style.cssText =
                "position: absolute; z-index: 20; pointer-events: none; display: none; min-width: 230px; max-width: 340px; " +
                "padding: 10px 12px; border-radius: 8px; background: rgba(14, 22, 40, 0.95); border: 1px solid #3A4A6B; " +
                "box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45); color: #E6EAF2; " +
                "font: 13px/1.4 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
            this.outline = new BoxAnnotation({ isHidden: true, fill: "#FFFFFF22", stroke: "#FFFFFF", strokeThickness: 2 });
        }

        onAttach() {
            super.onAttach();
            this.parentSurface.annotations.add(this.outline);
            this.parentSurface.domChartRoot.appendChild(this.tooltip);
        }

        onDetach() {
            this.parentSurface?.annotations.remove(this.outline);
            this.tooltip.remove();
            super.onDetach();
        }

        // The frame under the mouse, or null. hitTest says whether the point is inside one of a series' rectangles
        hitTestFrame(mousePoint) {
            for (const { series, frames: ofKind } of frameSeries) {
                const hit = series.hitTestProvider.hitTest(mousePoint.x, mousePoint.y);
                if (hit.isHit) return ofKind[hit.dataSeriesIndex];
            }
            return null;
        }

        hide() {
            this.tooltip.style.display = "none";
            this.outline.isHidden = true;
        }

        modifierMouseMove(args) {
            super.modifierMouseMove(args);
            const frame = this.hitTestFrame(args.mousePoint);
            if (!frame) {
                this.hide();
                return;
            }
            Object.assign(this.outline, { x1: frame.start, x2: frame.end, y1: frame.depth + 0.05, y2: frame.depth + 0.95 });
            this.outline.isHidden = false;

            // Place the tooltip beside the mouse, flipped left or up near the right or bottom edge.
            // mousePoint is in canvas pixels, so divide by the pixel ratio to get CSS pixels
            this.tooltip.innerHTML = frame.html;
            this.tooltip.style.borderLeft = `4px solid ${colourOf(frame.name)}`;
            this.tooltip.style.display = "block";
            const x = args.mousePoint.x / DpiHelper.PIXEL_RATIO;
            const y = args.mousePoint.y / DpiHelper.PIXEL_RATIO;
            const width = this.tooltip.offsetWidth;
            const height = this.tooltip.offsetHeight;
            const flipLeft = x + 16 + width > chartRoot.clientWidth;
            const flipUp = y + 16 + height > chartRoot.clientHeight;
            this.tooltip.style.left = `${flipLeft ? x - width - 16 : x + 16}px`;
            this.tooltip.style.top = `${Math.max(4, flipUp ? y - height - 12 : y + 16)}px`;
        }

        modifierMouseDown(args) {
            super.modifierMouseDown(args);
            this.downPoint = args.button === 0 ? args.mousePoint : undefined;
        }

        modifierMouseUp(args) {
            super.modifierMouseUp(args);
            const down = this.downPoint;
            this.downPoint = undefined;
            // A click, not a drag: the mouse moved less than a few pixels
            if (!down || Math.hypot(args.mousePoint.x - down.x, args.mousePoint.y - down.y) > 5 * DpiHelper.PIXEL_RATIO) return;
            const frame = this.hitTestFrame(args.mousePoint);
            if (!frame) return;
            // Wait briefly, so a double-click resets instead of zooming in twice
            clearTimeout(this.clickTimer);
            this.clickTimer = setTimeout(() => zoomTo(frame), 250);
        }

        modifierDoubleClick(args) {
            super.modifierDoubleClick(args);
            clearTimeout(this.clickTimer);
            zoomTo(allFrame);
        }

        modifierMouseLeave(args) {
            super.modifierMouseLeave(args);
            this.hide();
        }
    }

    // Scroll to zoom and drag to pan, on the x-axis only, so the rows keep their height
    sciChartSurface.chartModifiers.add(
        new FlameGraphModifier(),
        new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
        new ZoomPanModifier({ xyDirection: EXyDirection.XDirection })
    );
    // #region_A_end
}

flameGraph("scichart-root");

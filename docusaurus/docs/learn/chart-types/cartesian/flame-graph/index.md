---
sidebar_position: 130
sidebar_label: Flame Graph
title: "Flame Graph: What It Is & How to Read It (Interactive Example)"
description: "What a flame graph is, how to read one, how it differs from a flame chart and how flame graphs are made, with a live, zoomable flame graph of a CPU profile."
keywords:
    [
        "flame graph",
        "flamegraph",
        "flame chart",
        "what is a flame graph",
        "how to read a flame graph",
        "flame graph vs flame chart",
        "cpu flame graph",
        "icicle graph"
    ]
image: /img/learn/flame-graph-og.png
related: [sunburst-chart, treemap, timeline-chart, bar-chart]
datePublished: 2026-12-02
---

<head>
    <script type="application/ld+json">
        {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": "What does a flame graph show?",
                    "acceptedAnswer": { "@type": "Answer", "text": "A flame graph shows where a program spends its time. It is built from many samples of the program's call stack. Each rectangle is a function, stacked on top of the function that called it, and its width is the share of samples in which that function was on the stack. The widest frames with nothing on top of them are the code that used the most CPU." }
                },
                {
                    "@type": "Question",
                    "name": "What is the difference between a flame graph and a flame chart?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Both stack functions on top of their callers, but their x-axes differ. In a flame chart, such as the Main track of the Chrome DevTools Performance panel, the x-axis is time, so every call appears where it happened and repeated calls show as separate blocks. In a flame graph, identical stacks are merged and sorted alphabetically, so the x-axis is the share of samples and each function appears once per call path, as wide as its total." }
                },
                {
                    "@type": "Question",
                    "name": "Why is it called a flame graph?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Because the first flame graphs, created by Brendan Gregg in 2011 to profile CPU usage, were drawn in random warm colours (reds, oranges and yellows) and their jagged towers of stack frames look like flames. The colours usually carry no meaning; some tools use them for the kind of code instead, such as user code, kernel or garbage collection." }
                },
                {
                    "@type": "Question",
                    "name": "How do you generate a flame graph?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Run a sampling profiler while the program does the slow work, so it records the call stack many times a second. Merge identical stacks and count them, usually in the folded-stacks text format (one stack per line, frames separated by semicolons, then a count). Then draw each stack as a column of frames, with widths in proportion to the counts. Many profilers, including perf with Brendan Gregg's FlameGraph scripts, async-profiler, py-spy and the Firefox Profiler, can output flame graphs directly." }
                },
                {
                    "@type": "Question",
                    "name": "What is an icicle graph?",
                    "acceptedAnswer": { "@type": "Answer", "text": "An icicle graph is a flame graph drawn upside down, with the root of the call stack at the top and the frames hanging down. It shows the same data and is read the same way. Some tools offer both, and some use the icicle layout by default so the outermost functions stay at the top of the screen." }
                },
                {
                    "@type": "Question",
                    "name": "How do I make a flame graph in JavaScript?",
                    "acceptedAnswer": { "@type": "Answer", "text": "With SciChart.js, merge your stack samples into a tree, then give each function a start and end (its share of samples, sorted by name) and a row (its stack depth). Draw the frames with a FastRectangleRenderableSeries and an XyxyDataSeries, using EColumnMode.StartEnd and EColumnYMode.TopBottom, and put the function names in the data series' metadata for the labels and tooltips. React (scichart-react) and Angular (scichart-angular) components wrap the same code." }
                }
            ]
        })}
    </script>
</head>

# Flame Graph

## What is a flame graph?

A **flame graph** is a chart of where a program spends its time, built from many samples of its call stack. Each rectangle (a frame) is a function, stacked on top of the function that called it. A frame's width is the share of samples in which that function was on the stack, so the widest frames cost the most.

![A dense flame graph of a Node.js web server: about 8,000 frames in warm reds, oranges and yellows on a navy background, with wide frames at the bottom for main and the request handlers, wide flat plateaus in the middle where parseFloat and the sort comparison run, and dozens of thin spiky towers up to 46 levels deep, on an x-axis from 0% to 100% of samples](/img/learn/flame-graph-og.png)

*A flame graph of 100,000 CPU samples from a web server with three routes (sample data). [Try the interactive version](#how-to-create-a-flame-graph-in-javascript-react-or-angular).*

:::tip Key takeaways
- Each frame is a function. The frame below it is its caller; the frames on top are the functions it called.
- Width is the share of samples, not time. Frames are usually sorted alphabetically, so left to right means nothing.
- Look for wide plateaus: wide frames with nothing on top. That is the code that was actually running, and the place to start optimising.
- A flame chart looks the same but has time on the x-axis. Use it to see the order of events; use a flame graph to see totals.
- Colours are usually random warm shades. If a tool gives them a meaning, such as the kind of code, it says so in a key.
:::

## How to read a flame graph

Read a flame graph from the bottom up to follow a call path, and across to compare costs.

![The parts of a flame graph: main at the bottom spans the full width; load and render sit on it; parse, read, draw and layout above; measure on top of layout. Callouts show callers below and callees above, draw's width of 25% of samples, measure as the widest plateau at 30%, empty space above render as its self time, and an x-axis sorted A to Z, not by time](./flame-graph-anatomy.svg)

1. **Start at the bottom.** The bottom frame is the root, often the whole program or "all" samples, and it spans 100%. Each row up is one level deeper in the call stack.
2. **Compare widths.** A frame's width is the share of samples in which that function was on the stack, either running its own code or waiting on a function it called. A frame twice as wide was seen twice as often.
3. **Find the plateaus.** The top edge of the graph is what the CPU was actually running. A wide frame with nothing above it (a plateau) is a function that spent its time in its own code.
4. **Read the gaps.** If a frame is wider than all the frames on top of it, the uncovered part is its **self time**: samples where it was running its own code rather than a callee.
5. **Ignore left and right.** In most flame graphs, siblings are sorted alphabetically, so a frame's position says nothing about when it ran. For the order of events, use a flame chart.
6. **Check the colours.** In the original flame graphs, colours are random warm shades chosen to tell frames apart. Some tools colour by language, by library or by user versus kernel code; read the tool's key.

Then zoom in. Real profiles have thousands of frames, and the narrow ones only get a readable label once you click into their parent.

## Worked example: a slow report endpoint

The flame graph at the top of this page is a CPU profile of a Node.js web server. A profiler sampled the call stack 100,000 times while the server handled three kinds of request: a report, a search and an export. Like a real profile, it has thousands of frames: most are small helper calls in libraries and the runtime, which make the thin spikes. The routes sit side by side on top of `router.handle`. The report route, `handleReport`, is by far the widest at 67.6% of samples, against 12.4% for `handleSearch` and 7.8% for `handleExport`. Its tower breaks down like this:

| Frame | On the stack | Self time | What it tells you |
| --- | --- | --- | --- |
| `loadData` | 33.0% | 0.0% | Almost half of the report's time goes on loading the data, not processing it |
| `parseCSV` | 28.8% | 0.2% | Most of that is parsing the text file; reading it (`readFile`) is only 3.9% |
| `parseNumber` | 15.1% | 0.3% | Turning text into numbers is the single biggest cost inside the parser |
| `parseFloat` | 11.2% | 11.2% | The widest plateau: the CPU is running this one built-in in one sample in nine |
| `renderReport` | 16.8% | 0.1% | Building the response costs more than the statistics |
| `computeStats` | 15.3% | 0.0% | Statistics, mostly sorting: `sortValues` is 9.5%, of which its `compare` callback is 8.0% |
| `Number.toFixed` | 3.5% + 2.0% | 3.5% + 2.0% | Formatting numbers appears in two towers (the table and the chart), 5.5% in all |
| `gc` | 4.9% | 0.0% | The garbage collector, beside `main` rather than under it |

Notice that most frames have almost no self time: they spend it in the functions they call. That is normal, and it is why you read a flame graph from the plateaus at the top of each tower, not from the wide frames at the bottom.

Three conclusions follow. First, the fastest win is in parsing, not in the statistics code a developer might suspect: storing the data as numbers, or caching the parsed result, removes up to 15% of all CPU work (`parseNumber`), and more if the whole parse goes. Second, the sort is the next target, for example by sorting once and reusing the result. Third, look across towers as well as up them: `Number.toFixed`, `deflate` and `parseFloat` each appear in more than one place, and a function split across several narrow towers can cost more than it looks. Hover over a frame in the live chart to see its total across all its call paths.

A CPU flame graph shows only time spent running. If the export also waits on its database, that waiting doesn't appear here (see off-CPU flame graphs below).

### How to describe a flame graph

Use this template when you report what a flame graph shows:

> [Function] is on the stack in [x]% of samples, mostly through [child] ([y]%). The widest plateau is [function] at [z]%, so [what to change] would save up to [z]% of CPU time.

For example: "`loadData` is on the stack in 33% of samples, mostly through `parseCSV` (28.8%). The widest plateau is `parseFloat` at 11%, so storing the data as numbers instead of text would save up to 15% of CPU time, counting the rest of `parseNumber`."

## Flame graph vs flame chart

A **flame chart** draws the same stacked frames, but with **time** on the x-axis. Every call appears where it happened, so a function called five times shows up as five separate blocks. The Main track of the Chrome DevTools Performance panel is a flame chart.

A **flame graph** merges identical stacks and sorts them alphabetically, so each function appears once in each call path, as wide as its total. That throws away the order of events but makes the expensive code stand out, however many times it was called.

![The same samples drawn twice. Top: a flame chart with time from 0 to 10 seconds, where tick calls fetch, draw, fetch, draw and fetch in turn as five separate blocks. Bottom: a flame graph where the calls are merged into one draw frame (40%) and one fetch frame (60%), sorted alphabetically](./flame-graph-vs-flame-chart.svg)

| | Flame chart | Flame graph |
| --- | --- | --- |
| X-axis | Time | Share of samples (sorted A to Z) |
| Repeated calls | Shown separately, in order | Merged into one frame |
| Best for | When things happened: long tasks, jank, the sequence of a request | Where time went overall: the hottest code paths |
| Typical tools | Browser DevTools performance panels, tracing tools | Sampling profilers for servers, browsers and native code |

## Types of flame graph

The flame graph layout works for any measurement that can be added up along a call stack. The most common types are:

| Type | Width means | Use it to find |
| --- | --- | --- |
| CPU flame graph (on-CPU) | Samples while the code was running on a CPU | Code that burns CPU time |
| Off-CPU flame graph | Time spent blocked: waiting for disk, network, locks or sleep | Why a request is slow when the CPU is idle |
| Memory (allocation) flame graph | Bytes or objects allocated | Code that allocates the most memory or causes garbage collection |
| Differential flame graph | The same layout, coloured red or blue by the change between two profiles | What got slower or faster after a change |
| Icicle graph | The same as a flame graph, drawn upside down with the root at the top | The same things; some tools prefer this layout |

Related layouts show the same hierarchy differently. A [sunburst chart](/learn/chart-types/radial/sunburst-chart/) bends the rows into rings, and its [icicle chart](/learn/chart-types/radial/sunburst-chart/#icicle-chart) is the same idea for any nested data. A [treemap](/learn/chart-types/complex/treemap/) nests the rectangles inside each other.

## How flame graphs are made

Flame graphs were created by Brendan Gregg in 2011 while he was investigating a MySQL performance problem, and he published the original scripts as open source. Most tools now follow the same three steps:

1. **Sample the stack.** A sampling profiler interrupts the program many times a second and records the call stack each time. Gregg's examples sample at 99 Hz rather than 100 Hz so the samples don't line up with work that runs on a regular timer.
2. **Fold the stacks.** Identical stacks are merged and counted. The common text form, "folded stacks", puts one stack per line with frames separated by semicolons, then the count: `main;handleRequest;loadData;parseCSV 25`.
3. **Draw the graph.** Each folded stack becomes a column of frames. Shared prefixes are merged, siblings are sorted, and each frame gets a width in proportion to its samples.

Profilers that output flame graphs, or folded stacks you can turn into one, include `perf` on Linux, async-profiler for Java, py-spy for Python, `cargo flamegraph` for Rust, `pprof` for Go and the Firefox Profiler for web pages. The more samples you collect, the more you can trust the narrow frames: a frame seen in 3 samples out of 1,000 could easily be noise. The example on this page uses 100,000.

## When to use a flame graph

Use a flame graph when you want to know which code paths account for most of a cost, across many calls and many samples. Typical uses:

- CPU profiling of servers, desktop apps, games and browser code;
- finding what allocates memory or triggers garbage collection;
- comparing two builds or two configurations with a differential flame graph;
- any other hierarchy of costs, such as disk usage by folder or cloud spend by service.

| Chart | Best for |
| --- | --- |
| Flame graph | Which call paths account for most of the samples, merged across every call |
| Flame chart or [timeline chart](/learn/chart-types/cartesian/timeline-chart/) | When each call or event happened, and in what order |
| [Bar chart](/learn/chart-types/cartesian/bar-chart/) of the top functions | A quick ranked list of self time, without the call paths |
| [Sunburst chart](/learn/chart-types/radial/sunburst-chart/) or [treemap](/learn/chart-types/complex/treemap/) | Shares of a total in nested levels, for a general audience |

## Common flame graph mistakes

Most flame graph mistakes come from reading it like an ordinary chart with time on the x-axis.

- **Reading the x-axis as time.** In a flame graph, left to right is alphabetical. A frame on the left didn't run first, and two neighbouring frames didn't run one after the other.
- **Chasing tall towers.** Height is only call depth. A deep stack is not a slow one; a wide one is.
- **Missing a function that is split up.** The same function called from several places appears in several towers, each narrower than its total. Add them up, or use the tool's search or "merge" view, before you rank the costs.
- **Optimising the wrong frame.** A wide frame low down mostly counts time spent in its callees. Look at the plateaus on top, and at the self time of each frame, before you change code.
- **Reading meaning into random colours.** Unless the tool has a key, the colours are there only to tell neighbouring frames apart.
- **Trusting a short profile.** With a few hundred samples, narrow frames are mostly noise. Sample for longer, or while the slow work is repeating.
- **Missing the waiting time.** A CPU flame graph doesn't show time spent waiting for the disk, the network or a lock. If the CPU was mostly idle, use an off-CPU flame graph or a trace.
- **Broken stacks.** Missing frame pointers or debug symbols produce truncated stacks and frames labelled with raw addresses. Fix the profiler's settings before drawing conclusions.

## How to create a flame graph in JavaScript, React or Angular

SciChart.js draws flame graphs with a rectangle series: one rectangle per frame, with its share of samples on the x-axis and its stack depth on the y-axis. Drawing with WebGL keeps a profile with thousands of frames smooth to zoom. The chart below is the web server profile from the worked example: 100,000 samples in about 8,000 frames, up to 46 levels deep. Hover over a frame for a tooltip with its call path, samples, self time and share of its caller. Click a frame to zoom into it: it fills the width and its rows grow tall enough for the function names. Then use **Zoom out** to step back to its caller and **Reset** (or double-click) to see the whole profile again. You can also scroll to zoom and drag to pan. As you zoom, function names appear in frames that were too narrow to label.

<LiveDocSnippet maxWidth={'100%'} height={640} name="./Basic/demo" />

<LearnCta position="top" chart="flame graph" demo="gantt-chart" demoLabel="Gantt chart" docs="/2d-charts/chart-types/fast-rectangle-renderable-series/" docsLabel="SciChart.js rectangle series documentation" />

Here is the code for this chart:

<CodeSnippetBlock labels={["JavaScript", "React", "Angular"]}>
    ```ts showLineNumbers file=./Basic/demo.ts start=#region_A_start end=#region_A_end
    ```

    ```tsx
    import { SciChartReact } from "scichart-react";
    import {
        SciChartSurface,
        NumericAxis,
        FastRectangleRenderableSeries,
        XyxyDataSeries,
        EColumnMode,
        EColumnYMode,
        EAutoRange,
        EXyDirection,
        NumberRange,
        SciChartJsNavyTheme,
        CursorModifier,
        MouseWheelZoomModifier,
        ZoomPanModifier,
        ZoomExtentsModifier
    } from "scichart";

    // initChart builds the chart; SciChartReact creates it, sizes it and cleans it up
    const initChart = async (rootElement: string | HTMLDivElement) => {
        const { wasmContext, sciChartSurface } = await SciChartSurface.create(rootElement, {
            theme: new SciChartJsNavyTheme()
        });

        // frames: { name, start, end, depth }, with start and end in % of samples (see steps 1 and 2 in the JavaScript tab)
        const frames = getYourFlameGraphFrames();
        const maxDepth = Math.max(...frames.map((f) => f.depth));

        sciChartSurface.xAxes.add(
            new NumericAxis(wasmContext, {
                axisTitle: "Share of samples",
                labelPostfix: "%",
                autoRange: EAutoRange.Never,
                visibleRange: new NumberRange(0, 100),
                visibleRangeLimit: new NumberRange(0, 100)
            })
        );
        sciChartSurface.yAxes.add(
            new NumericAxis(wasmContext, {
                autoRange: EAutoRange.Never,
                visibleRange: new NumberRange(-1.4, maxDepth + 1.6),
                drawLabels: false
            })
        );

        // One rectangle per frame: x to x1 is its share of samples, y to y1 its row in the stack
        sciChartSurface.renderableSeries.add(
            new FastRectangleRenderableSeries(wasmContext, {
                dataSeries: new XyxyDataSeries(wasmContext, {
                    xValues: frames.map((f) => f.start),
                    x1Values: frames.map((f) => f.end),
                    yValues: frames.map((f) => f.depth + 0.95),
                    y1Values: frames.map((f) => f.depth + 0.05),
                    metadata: frames.map((f) => ({ isSelected: false, label: f.name }))
                }),
                columnXMode: EColumnMode.StartEnd,
                columnYMode: EColumnYMode.TopBottom,
                fill: "#F28C38",
                stroke: "#1C2A4A",
                strokeThickness: 1,
                dataLabels: {
                    color: "#1C1C1C",
                    style: { fontSize: 13, fontFamily: "Arial" },
                    metaDataSelector: (md) => md["label"]
                }
            })
        );

        sciChartSurface.chartModifiers.add(
            new CursorModifier({ showTooltip: true, showXLine: false, showYLine: false }),
            new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
            new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
            new ZoomExtentsModifier({ xyDirection: EXyDirection.XDirection })
        );
        return { sciChartSurface };
    };

    export const FlameGraph = () => (
        <SciChartReact initChart={initChart} style={{ width: "100%", height: 450 }} />
    );
    ```

    ```ts
    import { Component } from "@angular/core";
    import { ScichartAngularComponent } from "scichart-angular";
    import {
        SciChartSurface,
        NumericAxis,
        FastRectangleRenderableSeries,
        XyxyDataSeries,
        EColumnMode,
        EColumnYMode,
        EAutoRange,
        EXyDirection,
        NumberRange,
        SciChartJsNavyTheme,
        CursorModifier,
        MouseWheelZoomModifier,
        ZoomPanModifier,
        ZoomExtentsModifier
    } from "scichart";

    @Component({
        selector: "app-flame-graph",
        standalone: true,
        imports: [ScichartAngularComponent],
        template: `<scichart-angular [initChart]="initChart" style="display: block; width: 100%; height: 450px"></scichart-angular>`
    })
    export class FlameGraphComponent {
        // initChart builds the chart; scichart-angular creates it, sizes it and cleans it up
        initChart = async (rootElement: string | HTMLDivElement) => {
            const { wasmContext, sciChartSurface } = await SciChartSurface.create(rootElement, {
                theme: new SciChartJsNavyTheme()
            });

            // frames: { name, start, end, depth }, with start and end in % of samples (see steps 1 and 2 in the JavaScript tab)
            const frames = getYourFlameGraphFrames();
            const maxDepth = Math.max(...frames.map((f) => f.depth));

            sciChartSurface.xAxes.add(
                new NumericAxis(wasmContext, {
                    axisTitle: "Share of samples",
                    labelPostfix: "%",
                    autoRange: EAutoRange.Never,
                    visibleRange: new NumberRange(0, 100),
                    visibleRangeLimit: new NumberRange(0, 100)
                })
            );
            sciChartSurface.yAxes.add(
                new NumericAxis(wasmContext, {
                    autoRange: EAutoRange.Never,
                    visibleRange: new NumberRange(-1.4, maxDepth + 1.6),
                    drawLabels: false
                })
            );

            // One rectangle per frame: x to x1 is its share of samples, y to y1 its row in the stack
            sciChartSurface.renderableSeries.add(
                new FastRectangleRenderableSeries(wasmContext, {
                    dataSeries: new XyxyDataSeries(wasmContext, {
                        xValues: frames.map((f) => f.start),
                        x1Values: frames.map((f) => f.end),
                        yValues: frames.map((f) => f.depth + 0.95),
                        y1Values: frames.map((f) => f.depth + 0.05),
                        metadata: frames.map((f) => ({ isSelected: false, label: f.name }))
                    }),
                    columnXMode: EColumnMode.StartEnd,
                    columnYMode: EColumnYMode.TopBottom,
                    fill: "#F28C38",
                    stroke: "#1C2A4A",
                    strokeThickness: 1,
                    dataLabels: {
                        color: "#1C1C1C",
                        style: { fontSize: 13, fontFamily: "Arial" },
                        metaDataSelector: (md) => md["label"]
                    }
                })
            );

            sciChartSurface.chartModifiers.add(
                new CursorModifier({ showTooltip: true, showXLine: false, showYLine: false }),
                new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
                new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
                new ZoomExtentsModifier({ xyDirection: EXyDirection.XDirection })
            );
            return { sciChartSurface };
        };
    }
    ```
</CodeSnippetBlock>

Key points:

- Profilers often export **folded stacks**: one call stack per line, with a sample count. Step 1 in the code merges them into a tree, adding each line's count to every function on its stack. Step 2 lays the tree out: each child starts where the previous sibling ended, so siblings fill their parent from left to right.
- A [FastRectangleRenderableSeries](/2d-charts/chart-types/fast-rectangle-renderable-series/) with an `XyxyDataSeries` draws each frame from `x` to `x1` (its share of samples) and from `y` to `y1` (its row), set by `columnXMode: EColumnMode.StartEnd` and `columnYMode: EColumnYMode.TopBottom`. Each frame's colour is one of 16 warm shades, picked from its function name, so the same function has the same colour in every tower; one series per shade keeps that to 16 series for 8,000 rectangles.
- The function names are [data labels](/2d-charts/chart-types/data-point-labels/data-labels-api-overview/) read from each frame's `metadata`. Step 4 shortens or hides them to fit each frame's width in pixels, and hides them all while the rows are too thin for text, whenever either axis range changes, so names appear as you zoom.
- The tooltip is plain HTML, styled however you like. A custom modifier (`CustomChartModifier2D`, step 6) calls each series' `hitTestProvider.hitTest()` on every mouse move to find the frame under the mouse, then fills and places a `<div>` in the chart's root element. Divide `mousePoint` by `DpiHelper.PIXEL_RATIO` to turn canvas pixels into CSS pixels.
- Zooming works on the x-axis only (`xyDirection: EXyDirection.XDirection`), so rows keep their height. The same modifier turns a click (but not a drag) into `animateVisibleRange` to the frame's start and end; the **Zoom out** and **Reset** buttons call the same function with the frame's caller or the root.

**See it in the demo app:** [JavaScript Gantt chart](https://www.scichart.com/demo/javascript/gantt-chart) · [React Gantt chart](https://www.scichart.com/demo/react/gantt-chart) · [Angular Gantt chart](https://www.scichart.com/demo/angular/gantt-chart), which draws bars from a start to an end value with the same rectangle series.

**Go deeper:** [SciChart.js rectangle series documentation](/2d-charts/chart-types/fast-rectangle-renderable-series/), which draws the frames, and the [SciChart.js custom chart modifier documentation](/2d-charts/chart-modifier-api/custom-modifiers/custom-modifiers-overview/) for the tooltip and click-to-zoom.

## Frequently asked questions

### What does a flame graph show?

A flame graph shows where a program spends its time. It is built from many samples of the program's call stack. Each rectangle is a function, stacked on top of the function that called it, and its width is the share of samples in which that function was on the stack. The widest frames with nothing on top of them are the code that used the most CPU.

### What is the difference between a flame graph and a flame chart?

Both stack functions on top of their callers, but their x-axes differ. In a flame chart, such as the Main track of the Chrome DevTools Performance panel, the x-axis is time, so every call appears where it happened and repeated calls show as separate blocks. In a flame graph, identical stacks are merged and sorted alphabetically, so the x-axis is the share of samples and each function appears once per call path, as wide as its total.

### Why is it called a flame graph?

Because the first flame graphs, created by Brendan Gregg in 2011 to profile CPU usage, were drawn in random warm colours (reds, oranges and yellows) and their jagged towers of stack frames look like flames. The colours usually carry no meaning; some tools use them for the kind of code instead, such as user code, kernel or garbage collection.

### How do you generate a flame graph?

Run a sampling profiler while the program does the slow work, so it records the call stack many times a second. Merge identical stacks and count them, usually in the folded-stacks text format (one stack per line, frames separated by semicolons, then a count). Then draw each stack as a column of frames, with widths in proportion to the counts. Many profilers, including perf with Brendan Gregg's FlameGraph scripts, async-profiler, py-spy and the Firefox Profiler, can output flame graphs directly.

### What is an icicle graph?

An icicle graph is a flame graph drawn upside down, with the root of the call stack at the top and the frames hanging down. It shows the same data and is read the same way. Some tools offer both, and some use the icicle layout by default so the outermost functions stay at the top of the screen.

### How do I make a flame graph in JavaScript?

With SciChart.js, merge your stack samples into a tree, then give each function a start and end (its share of samples, sorted by name) and a row (its stack depth). Draw the frames with a `FastRectangleRenderableSeries` and an `XyxyDataSeries`, using `EColumnMode.StartEnd` and `EColumnYMode.TopBottom`, and put the function names in the data series' metadata for the labels and tooltips. React (`scichart-react`) and Angular (`scichart-angular`) components wrap the same code.

## Sources

- Brendan Gregg, [Flame Graphs](https://www.brendangregg.com/flamegraphs.html). The inventor's reference page: the origin in 2011, CPU, off-CPU, memory and differential flame graphs, and the FlameGraph scripts.
- Brendan Gregg, [The Flame Graph](https://queue.acm.org/detail.cfm?id=2927301), ACM Queue, vol. 14 no. 2 (2016); also in Communications of the ACM, vol. 59 no. 6. How flame graphs are built and read, including sampling at 99 Hz.
- Chrome for Developers, [Performance features reference](https://developer.chrome.com/docs/devtools/performance/reference). The Main track's flame chart, with time on the x-axis and the call stack on the y-axis.
- Wikipedia, [Flame graph](https://en.wikipedia.org/wiki/Flame_graph). Overview, variants and tools.

<LearnCta position="bottom" chart="flame graph" demo="gantt-chart" demoLabel="Gantt chart" docs="/2d-charts/chart-types/fast-rectangle-renderable-series/" docsLabel="SciChart.js rectangle series documentation" />

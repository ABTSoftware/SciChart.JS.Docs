---
sidebar_position: 95
sidebar_label: High-Frequency Trading
title: "High-Frequency Trading: How HFT Works & What Its Data Looks Like"
description: "What high-frequency trading is, how HFT firms trade in microseconds, what quote stuffing and order-to-trade ratios are, and how to chart a day of tick-level order messages."
keywords:
    [
        "high frequency trading",
        "hft",
        "what is high frequency trading",
        "how does high frequency trading work",
        "how fast is high frequency trading",
        "is high frequency trading legal",
        "quote stuffing",
        "order to trade ratio",
        "message rate",
        "order book messages",
        "tick data",
        "nanosecond timestamps",
        "how to visualize high frequency trading data"
    ]
image: /img/learn/high-frequency-trading-og.png
related: [market-depth, tick-chart, footprint-chart, volume-profile]
datePublished: 2026-12-09
---

<head>
    <script type="application/ld+json">
        {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": "What is high-frequency trading?",
                    "acceptedAnswer": { "@type": "Answer", "text": "High-frequency trading (HFT) is automated trading in which computer programs send, change and cancel very large numbers of orders within microseconds, usually from servers placed next to the exchange's matching engine. HFT firms hold positions for very short periods, often seconds or less, and aim to end the day with almost no position, earning small amounts on a very large number of trades." }
                },
                {
                    "@type": "Question",
                    "name": "How fast is high-frequency trading?",
                    "acceptedAnswer": { "@type": "Answer", "text": "HFT systems react to market data in microseconds (millionths of a second). Light in optical fibre takes about 4.9 microseconds to travel one kilometre, so distance matters and HFT firms rent space in the exchange's own data centre. Exchange data feeds carry nanosecond timestamps, and European rules require HFT firms to timestamp their records to the microsecond." }
                },
                {
                    "@type": "Question",
                    "name": "Is high-frequency trading legal?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Yes. High-frequency trading is legal in the US, Europe and most other markets, but it is regulated. Brokers with direct market access must run pre-trade risk checks, European HFT firms must be authorised and keep records of every order, and manipulative practices that HFT can be used for, such as spoofing, layering and quote stuffing, are illegal." }
                },
                {
                    "@type": "Question",
                    "name": "What is quote stuffing?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Quote stuffing is sending a flood of orders, cancellations and order updates that are not meant to trade, in order to slow down or confuse other traders and the exchange's systems. On a chart it shows as a sudden spike in the message rate with no matching rise in trades, so the order-to-trade ratio soars. EU market abuse rules name it as a form of market manipulation." }
                },
                {
                    "@type": "Question",
                    "name": "What is an order-to-trade ratio?",
                    "acceptedAnswer": { "@type": "Answer", "text": "An order-to-trade ratio compares the number of order messages (new orders, changes and cancellations) with the number of trades. A ratio of 50 to 1 means 50 order messages for every trade. Market makers' ratios are naturally high because they update their quotes constantly, and in Europe every trading venue must set a maximum ratio of unexecuted orders to transactions for its members." }
                },
                {
                    "@type": "Question",
                    "name": "How do I chart high-frequency trading data in JavaScript?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Store each message's time as whole nanoseconds from a recent starting point, such as the start of the session, so the values stay exact in a JavaScript number. Plot the messages as scatter series on a time axis set to nanosecond precision, and count messages into bins for the visible time range each time the user zooms. With SciChart.js that is a DateTimeNumericAxis with datePrecision set to nanoseconds and a dateOffset, XyScatterRenderableSeries for the messages and a step mountain series for the rate. In React or Angular, the same function runs inside scichart-react or scichart-angular." }
                }
            ]
        })}
    </script>
</head>

# High-Frequency Trading

## What is high-frequency trading?

**High-frequency trading** (HFT) is automated trading in which computer programs send, change and cancel very large numbers of orders within microseconds, usually from servers placed next to the exchange's matching engine. HFT firms hold positions for very short periods, often seconds or less, and aim to end the day with almost no position, earning small amounts on a very large number of trades.

![Two dark navy charts sharing a time axis, zoomed in to about three seconds of a simulated trading session around 09:58:12: a message rate chart along the top that jumps from almost nothing to between 10,000 and 40,000 messages a second for just over a second, and below it the order messages by price, with scattered blue adds and orange cancels, a teal best bid and red best ask stepping up from about 49.85 and 49.87 to 49.88 and 49.90, a few white trades, and two dense rows of messages at price levels just below the best bid that move up a tick when the bid does](/img/learn/high-frequency-trading-og.png)

*One burst of quote stuffing in a simulated trading session, about three seconds wide: the message rate above, and every add, cancel and trade by price below. The dense rows are tens of thousands of orders added and cancelled at two price levels behind the best bid, with no trades. [Try the interactive version](#how-to-create-a-high-frequency-trading-chart-in-javascript-react-or-angular).*

:::tip Key takeaways
- HFT firms compete on speed. They react to market data in microseconds, from servers inside the exchange's data centre.
- Most of what they send are not trades but order messages: new orders, changes and cancellations. A busy share can produce millions in a day.
- The order-to-trade ratio compares messages with trades. A sudden spike in messages with no extra trades is the signature of quote stuffing.
- To chart HFT data you need every message at its exact time: averaging over seconds hides the bursts, and millisecond timestamps merge thousands of events.
:::

This page explains how high-frequency trading works and how its data is read and charted, and is not investment advice.

## How does high-frequency trading work?

An HFT system is a loop that runs for every market data message, millions of times a day:

1. Market data in. The exchange publishes every change to its order book as a message on a direct data feed: an order added, changed, cancelled or filled. HFT firms take these feeds directly from the exchange, rather than the slower consolidated feeds most brokers show.
2. Rebuild the order book. The system applies each message to its own copy of the book, so it always knows the best bid, best ask and the size waiting at each price (see [market depth](/learn/applications/market-depth/)).
3. Decide. A strategy reads the new book and decides whether to send, move or cancel orders. The decision is made in software, or in hardware on a programmable chip (an FPGA), with no human in the loop.
4. Check risk. Before an order leaves, automatic checks stop orders that are too large, look erroneous or would break the firm's credit limits. In the US, brokers that give firms access to an exchange must run these checks under the SEC's market access rule.
5. Order out. The order goes to the exchange, which sends back acknowledgements and fills, and publishes the change on its feed, which starts the loop again for every other firm.

The time from a market data message arriving to an order leaving is called **tick-to-trade latency**, and it is what HFT firms compete on. To cut the distance the signal travels, they rent rack space in the exchange's own data centre (**co-location**).

HFT has no single legal definition. The US Securities and Exchange Commission called the term "not yet clearly defined" and described it by its features instead: very fast programs for generating, routing and executing orders, co-location and direct data feeds, positions held for very short times, many orders cancelled soon after they are sent, and ending the day close to flat. European rules (MiFID II) define a high-frequency trading technique by low-latency infrastructure, orders generated without human intervention and high message rates; a firm averaging at least 2 messages a second in one instrument, or 4 a second across a venue, counts as having high message rates.

## How fast is high-frequency trading?

HFT works in microseconds (µs, millionths of a second), and exchange data is timestamped in nanoseconds (ns, billionths). The units are easier to grasp side by side:

| Time | What happens in that time |
| --- | --- |
| 1 second | A busy share can see thousands of order book messages; in a burst, tens of thousands |
| 1 millisecond (1,000 µs) | Light in optical fibre travels about 200 km |
| 1 microsecond (1,000 ns) | Light in fibre travels about 200 m; a fast HFT system can react to a message in this time or less |
| 1 nanosecond | Light in fibre travels about 20 cm; the resolution of exchange feed timestamps |

Light in glass fibre travels at about two thirds of its speed in a vacuum: standard single-mode fibre has a group index of about 1.468, so each kilometre takes about 4.9 µs, against 3.3 µs through air or a vacuum. That is why a server in the exchange's building has an edge over one across town, and why some firms send signals between cities over microwave links instead of fibre.

## What HFT data looks like: order messages, not trades

A price chart shows trades. An HFT system mostly sees, and sends, **order messages**. A trading day for a busy share is a stream of millions of these:

| Message | What it means |
| --- | --- |
| Add | A new limit order rests in the book at a price |
| Modify | An order's size or price changes (often sent as a cancel and a new add) |
| Cancel | An order is withdrawn before it trades |
| Execute (trade) | An incoming order matches a resting one |

Most resting orders are cancelled rather than filled. Market makers send a new quote every time the price moves, and every new quote replaces an old one. So the useful measures of HFT activity count messages:

- **Message rate:** messages per second (or per millisecond). It follows the market's activity through the day, highest at the open and the close, with short bursts that can be hundreds of times the normal rate.
- **Order-to-trade ratio:** order messages for each trade. In the simulated session in the demo there are about 2.2 million messages and 31,771 trades, a ratio of about 67 to 1 for the day.
- **Cancel-to-fill ratio** and **order lifetime:** how many orders are withdrawn for each one filled, and how long an order rests before it is cancelled.

### Order-to-trade ratio: a worked example

In one second, a market maker sends 1,800 new orders, changes 600 and cancels 1,500, and 30 of its orders trade.

- Order messages: 1,800 + 600 + 1,500 = 3,900.
- Order-to-trade ratio: 3,900 ÷ 30 = 130 to 1.

For a firm that keeps quotes on both sides of many shares, that can be normal. Now add a one-second burst of 30,000 adds and cancels with no trades in it. For that second the ratio is 33,900 to 30, or 1,130 to 1, nearly nine times higher, with nothing more traded. Exchanges and regulators watch these ratios. In Europe, every trading venue must set a maximum ratio of unexecuted orders to transactions for its members, counted by number of orders and by volume at least at the end of every session.

## What is quote stuffing?

**Quote stuffing** is sending a flood of orders, cancellations and order updates that are not meant to trade, in order to slow down or confuse other traders and the exchange's systems. Every participant has to process every message, so a burst of tens of thousands of messages a second can delay everyone else's view of the market while they work through it. EU market abuse rules name it: entering large numbers of orders, cancellations or updates "so as to create uncertainty for other participants, slowing down their process and/or to camouflage their own strategy".

A study of US shares in 2010 (Egginton, Van Ness and Van Ness) found quote stuffing episodes in more than 74% of exchange-listed securities, and that during them liquidity fell, trading costs rose and short-term volatility increased.

### How to read a quote stuffing burst

![Two charts on a shared time axis. Top: messages per second, low and flat, then a block about one second long that is over 100 times higher. Bottom: price against time, with a green best bid line at 50.00 and a red best ask line at 50.01 that stay flat through the burst, a few blue add and orange cancel dots around them, a dense band of adds and cancels at 49.97 and 49.96 during the burst, and white trade dots before and after but none during it. Callouts: 1 rate jumps over 100 times; 2 adds and cancels pile up behind the best bid; 3 best bid and ask barely move; 4 no trades, so the order-to-trade ratio soars.](./quote-stuffing-anatomy.svg)

- 1. The message rate jumps. A spike tens or hundreds of times above the normal rate, lasting from a fraction of a second to a few seconds.
- 2. Adds and cancels pile up in one place. The messages repeat at one or two prices, often a few ticks behind the best price, where they are unlikely to trade.
- 3. The best bid and ask barely move. The burst doesn't change the prices that matter, so it carries no new information.
- 4. No trades. Messages soar and trades don't, so the order-to-trade ratio for those seconds is far above normal.

A chart can show the pattern but not the intent behind it. A market maker repricing quickly in a fast market also sends bursts of messages. Surveillance teams combine the pattern with who sent the orders and what they traded around it.

### Quote stuffing vs spoofing vs layering

| Practice | What is sent | Aim | On a chart |
| --- | --- | --- | --- |
| Quote stuffing | A flood of orders, cancellations and updates | Slow down or confuse other traders and systems | A spike in the message rate, few trades |
| Spoofing | A large order the trader means to cancel before it trades | Make others think there is buying or selling interest | A large order near the best price that vanishes as the price nears it |
| Layering | Several such orders at different prices on one side | The same, with a false impression of depth | A stack of large orders on one side, cancelled after a trade on the other side |

All three are treated as market manipulation in the US and the EU. In US futures markets, spoofing is banned outright by the Commodity Exchange Act. The [order book heatmap](/learn/applications/market-depth/#order-book-heatmap-depth-over-time) is the usual way to see spoofing and layering; a message rate chart is the way to see quote stuffing.

## Is high-frequency trading legal?

Yes. High-frequency trading is legal in the US, Europe and most other markets, but it is regulated. In the US, brokers that give firms access to an exchange must run pre-trade risk checks under the SEC's market access rule (Rule 15c3-5, adopted in 2010). In the EU, MiFID II requires firms using HFT techniques to be authorised, to keep records of every order they send, and to timestamp their activity to the microsecond, within 100 µs of UTC. Practices HFT can be used for, such as spoofing, layering and quote stuffing, are illegal.

HFT also came under scrutiny after the "flash crash" of 6 May 2010. A joint report by the US regulators found that HFT firms first bought from a large seller, then sold aggressively to cut their positions, and traded contracts back and forth among themselves, so that high volume was not a sign of real liquidity.

## How to visualise high-frequency trading data

HFT data is large (millions of messages a day for one share), uneven (a quiet minute, then tens of thousands of messages in a second) and precise (nanosecond timestamps). Each of these changes how it should be charted:

| Question | Chart | What it shows |
| --- | --- | --- |
| How busy is the market, and where are the bursts? | Message rate (a [histogram](/learn/chart-types/cartesian/histogram/) of messages per bin over time; top chart in the [demo below](#how-to-create-a-high-frequency-trading-chart-in-javascript-react-or-angular)) | Activity through the day; bursts as spikes |
| What exactly happened in that burst? | Message scatter (a [scatter plot](/learn/chart-types/cartesian/scatter-plot/) of every add, cancel and trade by price and time; bottom chart in the [demo below](#how-to-create-a-high-frequency-trading-chart-in-javascript-react-or-angular)) | Where orders went, and whether anything traded |
| Where is liquidity resting, and where did it vanish? | [Order book heatmap](/learn/applications/market-depth/) | Resting size by price over time |
| How did trades build each bar? | [Tick chart](/learn/chart-types/cartesian/tick-chart/) and [footprint chart](/learn/chart-types/cartesian/footprint-chart/) | Bars by trade count; buying and selling at each price |
| How fast is our own system? | Latency [histogram](/learn/chart-types/cartesian/histogram/) on a [log scale](/learn/axes-and-scales/log-scale-graph/) | The spread of tick-to-trade times, including the slow tail |
| How did the strategy do? | [Equity curve and drawdown](/learn/applications/drawdown-and-equity-curve/) | Profit and loss and its worst falls |

Three principles keep the bursts visible:

- Count again when the zoom changes. A message rate counted in fixed one-minute bins turns a one-second burst of 30,000 messages into a bump of 500 a second. Counting messages into bins sized to the visible time range shows the burst at full height at every zoom level.
- Keep every point. The bursts, and the single trade that set one off, are the points that matter. A chart that drops or averages points to stay fast can lose exactly those, whereas SciChart's built-in [downsampling](/learn/big-data/downsampling/) is designed to keep all data including relevant spikes.
- Keep timestamps exact. Store times as whole nanoseconds from a recent starting point, such as midnight or the start of the session, as exchange feeds do. A JavaScript number holds whole numbers exactly only up to 2⁵³ (about 9 × 10¹⁵), which is enough for 104 days of nanoseconds but not for nanoseconds since 1970 (about 1.8 × 10¹⁸).

## Common mistakes when charting HFT data

- **Averaging over seconds or minutes:** a one-second burst averaged into a one-minute bin is diluted sixty times, and short bursts disappear into the background.
- **Rounding timestamps to milliseconds:** at tens of thousands of messages a second, dozens of messages share each millisecond, so their order is lost and the chart draws them on top of each other.
- **Storing nanoseconds since 1970 in a double:** numbers that large are rounded to the nearest 256 ns, so neighbouring messages swap places or merge. Use an offset.
- **Mixing exchange and local timestamps:** the exchange's timestamp says when the event happened at the exchange; your receive timestamp adds network and processing delay. Plot one or the other, and label which.
- **Plotting only trades:** in the demo session, more than 98% of messages are not trades, so a trade chart misses bursts like quote stuffing entirely.

## How to create a high-frequency trading chart in JavaScript, React or Angular

SciChart.js draws millions of points with WebGL and keeps timestamps exact down to the nanosecond, so a whole session of order messages stays on one chart that you can zoom from hours to nanoseconds. The demo below holds about 2.2 million simulated messages from a 6.5-hour session. Use **Next burst** to jump to a quote stuffing burst, then **10 µs inside the burst** to see single messages a few hundred nanoseconds apart. Scroll to zoom, drag to pan, and double-click to return to the whole session. Hover over a message to see its type, its time to the nanosecond, the best bid and ask at that moment and the gap since the previous message, or over the message rate to see the bin under the mouse. The readout shows the messages, trades and order-to-trade ratio for the visible range.

<LiveDocSnippet maxWidth={'100%'} height={760} name="./Basic/demo" />

<LearnCta position="top" chart="high-frequency trading chart" demo="high-precision-date-axis" demoLabel="high precision date axis" docs="/2d-charts/axis-api/axis-types/date-time-numeric-axis/" docsLabel="SciChart.js date-time axis documentation" />

<CodeSnippetBlock labels={["JavaScript", "React", "Angular"]}>
    ```js file=./Basic/demo.js start=region_A_start end=region_A_end
    ```

    ```tsx
    import { SciChartReact } from "scichart-react";
    import {
        SciChartSurface,
        DateTimeNumericAxis,
        EDatePrecision,
        EHighPrecisionLabelMode,
        NumericAxis,
        NumberRange,
        EAutoRange,
        XyDataSeries,
        XyScatterRenderableSeries,
        EllipsePointMarker,
        SciChartJsNavyTheme,
        CursorModifier,
        MouseWheelZoomModifier,
        ZoomPanModifier,
        ZoomExtentsModifier,
        EXyDirection
    } from "scichart";

    const initChart = async (rootElement: string | HTMLDivElement) => {
        const { wasmContext, sciChartSurface } = await SciChartSurface.create(rootElement, {
            theme: new SciChartJsNavyTheme()
        });
        // Times are whole nanoseconds after sessionStart (Unix seconds), so they stay exact
        const { sessionStart, adds, cancels, trades } = getYourOrderMessages();
        sciChartSurface.xAxes.add(
            new DateTimeNumericAxis(wasmContext, {
                datePrecision: EDatePrecision.Nanoseconds,
                dateOffset: sessionStart,
                highPrecisionLabelMode: EHighPrecisionLabelMode.Fractional
            })
        );
        sciChartSurface.yAxes.add(
            new NumericAxis(wasmContext, { axisTitle: "Price", labelPrecision: 2, autoRange: EAutoRange.Always, growBy: new NumberRange(0.05, 0.05) })
        );
        // One scatter series per message type, filled once from Float64Arrays of time (x) and price (y)
        const messages = (data: { x: Float64Array; y: Float64Array }, name: string, fill: string, size: number) => {
            const dataSeries = new XyDataSeries(wasmContext, { dataSeriesName: name, isSorted: true, containsNaN: false });
            dataSeries.appendRange(data.x, data.y);
            return new XyScatterRenderableSeries(wasmContext, {
                dataSeries,
                stroke: fill,
                pointMarker: new EllipsePointMarker(wasmContext, { width: size, height: size, fill, stroke: fill })
            });
        };
        sciChartSurface.renderableSeries.add(
            messages(adds, "Add order", "#50C7E0", 5),
            messages(cancels, "Cancel order", "#F48420", 5),
            messages(trades, "Trade", "#FFFFFF", 7)
        );
        sciChartSurface.chartModifiers.add(
            new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
            new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
            new ZoomExtentsModifier(),
            new CursorModifier({ showTooltip: true })
        );
        return { sciChartSurface };
    };

    export const OrderMessageChart = () => (
        <SciChartReact initChart={initChart} style={{ width: "100%", height: 500 }} />
    );
    ```

    ```ts
    import { Component } from "@angular/core";
    import { ScichartAngularComponent } from "scichart-angular";
    import {
        SciChartSurface,
        DateTimeNumericAxis,
        EDatePrecision,
        EHighPrecisionLabelMode,
        NumericAxis,
        NumberRange,
        EAutoRange,
        XyDataSeries,
        XyScatterRenderableSeries,
        EllipsePointMarker,
        SciChartJsNavyTheme,
        CursorModifier,
        MouseWheelZoomModifier,
        ZoomPanModifier,
        ZoomExtentsModifier,
        EXyDirection
    } from "scichart";

    @Component({
        selector: "app-order-message-chart",
        standalone: true,
        imports: [ScichartAngularComponent],
        template: `<scichart-angular [initChart]="initChart" style="display: block; width: 100%; height: 500px"></scichart-angular>`
    })
    export class OrderMessageChartComponent {
        // initChart builds the chart; scichart-angular creates it, sizes it and cleans it up
        initChart = async (rootElement: string | HTMLDivElement) => {
            const { wasmContext, sciChartSurface } = await SciChartSurface.create(rootElement, {
                theme: new SciChartJsNavyTheme()
            });
            // Times are whole nanoseconds after sessionStart (Unix seconds), so they stay exact
            const { sessionStart, adds, cancels, trades } = getYourOrderMessages();
            sciChartSurface.xAxes.add(
                new DateTimeNumericAxis(wasmContext, {
                    datePrecision: EDatePrecision.Nanoseconds,
                    dateOffset: sessionStart,
                    highPrecisionLabelMode: EHighPrecisionLabelMode.Fractional
                })
            );
            sciChartSurface.yAxes.add(
                new NumericAxis(wasmContext, { axisTitle: "Price", labelPrecision: 2, autoRange: EAutoRange.Always, growBy: new NumberRange(0.05, 0.05) })
            );
            // One scatter series per message type, filled once from Float64Arrays of time (x) and price (y)
            const messages = (data: { x: Float64Array; y: Float64Array }, name: string, fill: string, size: number) => {
                const dataSeries = new XyDataSeries(wasmContext, { dataSeriesName: name, isSorted: true, containsNaN: false });
                dataSeries.appendRange(data.x, data.y);
                return new XyScatterRenderableSeries(wasmContext, {
                    dataSeries,
                    stroke: fill,
                    pointMarker: new EllipsePointMarker(wasmContext, { width: size, height: size, fill, stroke: fill })
                });
            };
            sciChartSurface.renderableSeries.add(
                messages(adds, "Add order", "#50C7E0", 5),
                messages(cancels, "Cancel order", "#F48420", 5),
                messages(trades, "Trade", "#FFFFFF", 7)
            );
            sciChartSurface.chartModifiers.add(
                new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
                new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
                new ZoomExtentsModifier(),
                new CursorModifier({ showTooltip: true })
            );
            return { sciChartSurface };
        };
    }
    ```
</CodeSnippetBlock>

Key points:

- The time axis is a [DateTimeNumericAxis](/2d-charts/axis-api/axis-types/date-time-numeric-axis/) with `datePrecision: EDatePrecision.Nanoseconds`, so one unit on the axis is one nanosecond, and `dateOffset` set to the session's start in Unix seconds, so the labels show the real time of day. The values themselves stay small enough (under 2.4 × 10¹³ for a 6.5-hour session) to be exact.
- Each message type is an [XyScatterRenderableSeries](/2d-charts/chart-types/xy-scatter-renderable-series/) over an `XyDataSeries` filled once with `appendRange` from `Float64Array`s, with `isSorted` and `containsNaN: false` set so zooming and hit-testing can use fast searches.
- The message rate is a [step (digital) mountain series](/2d-charts/chart-types/fast-mountain-area-digital-renderable-series/) that is filled again on every `visibleRangeChanged`: binary searches on the sorted timestamps count the messages in each of up to 600 bins, however many millions there are.
- The two charts are lined up with a `SciChartVerticalGroup`, and their time ranges are kept in step by copying the visible range between the axes (see [synchronising multiple charts](/2d-charts/chart-synchronization-api/synchronizing-multiple-charts/)).
- The tooltips come from a [custom chart modifier](/2d-charts/chart-modifier-api/custom-modifiers/custom-modifiers-overview/), a class that extends `CustomChartModifier2D`. Its `modifierMouseMove` turns the mouse position into a time and a price with the axes' coordinate calculators, finds the nearest message in the sorted arrays with a binary search, and fills an HTML element next to the cursor. Because the tooltip is your own HTML, it can show details that aren't in the chart's data series, such as the gap since the previous message.

**See it in the demo app:** [JavaScript high precision date axis](https://www.scichart.com/demo/javascript/high-precision-date-axis) · [React high precision date axis](https://www.scichart.com/demo/react/high-precision-date-axis) · [Angular high precision date axis](https://www.scichart.com/demo/angular/high-precision-date-axis), and for resting liquidity, [JavaScript order book heatmap](https://www.scichart.com/demo/javascript/order-book-heatmap) · [React order book heatmap](https://www.scichart.com/demo/react/order-book-heatmap) · [Angular order book heatmap](https://www.scichart.com/demo/angular/order-book-heatmap).

**Go deeper:** [SciChart.js date-time axis documentation](/2d-charts/axis-api/axis-types/date-time-numeric-axis/), including high-precision dates, and the [scatter chart documentation](/2d-charts/chart-types/xy-scatter-renderable-series/). For how trading software uses SciChart, see [SciChart for financial and stock trading applications](https://www.scichart.com/why-scichart-best-for-financial-stock-trading-applications/).

## Building a full trading app?

[SciTrader.js](/financial-charts/overview/), SciChart's financial charts SDK, has the views order flow traders use built in: an order book heatmap and a book imbalance study behind the price, a [market depth panel](/financial-charts/ui-components/market-depth/) beside it, and candles down to one-second bars. It reads from data sources you implement for your exchange or server; see [order book data](/financial-charts/data-sources/order-book-data/). See what it can do on the [JavaScript stock charts](https://www.scichart.com/javascript-stock-charts/) page.

## Frequently asked questions

### What is high-frequency trading?

High-frequency trading (HFT) is automated trading in which computer programs send, change and cancel very large numbers of orders within microseconds, usually from servers placed next to the exchange's matching engine. HFT firms hold positions for very short periods, often seconds or less, and aim to end the day with almost no position, earning small amounts on a very large number of trades.

### How fast is high-frequency trading?

HFT systems react to market data in microseconds (millionths of a second). Light in optical fibre takes about 4.9 microseconds to travel one kilometre, so distance matters and HFT firms rent space in the exchange's own data centre. Exchange data feeds carry nanosecond timestamps, and European rules require HFT firms to timestamp their records to the microsecond.

### Is high-frequency trading legal?

Yes. High-frequency trading is legal in the US, Europe and most other markets, but it is regulated. Brokers with direct market access must run pre-trade risk checks, European HFT firms must be authorised and keep records of every order, and manipulative practices that HFT can be used for, such as spoofing, layering and quote stuffing, are illegal.

### What is quote stuffing?

Quote stuffing is sending a flood of orders, cancellations and order updates that are not meant to trade, in order to slow down or confuse other traders and the exchange's systems. On a chart it shows as a sudden spike in the message rate with no matching rise in trades, so the order-to-trade ratio soars. EU market abuse rules name it as a form of market manipulation.

### What is an order-to-trade ratio?

An order-to-trade ratio compares the number of order messages (new orders, changes and cancellations) with the number of trades. A ratio of 50 to 1 means 50 order messages for every trade. Market makers' ratios are naturally high because they update their quotes constantly, and in Europe every trading venue must set a maximum ratio of unexecuted orders to transactions for its members.

### How do I chart high-frequency trading data in JavaScript?

Store each message's time as whole nanoseconds from a recent starting point, such as the start of the session, so the values stay exact in a JavaScript number. Plot the messages as scatter series on a time axis set to nanosecond precision, and count messages into bins for the visible time range each time the user zooms. With SciChart.js that is a `DateTimeNumericAxis` with `datePrecision` set to nanoseconds and a `dateOffset`, `XyScatterRenderableSeries` for the messages and a step mountain series for the rate. In React or Angular, the same function runs inside `scichart-react` or `scichart-angular`.

## Sources

- U.S. Securities and Exchange Commission (2010), [Concept Release on Equity Market Structure](https://www.federalregister.gov/documents/2010/01/21/2010-1045/concept-release-on-equity-market-structure), Release No. 34-61358, 75 FR 3594. Section IV.B describes the characteristics of high-frequency trading.
- U.S. Securities and Exchange Commission (2010), [Risk Management Controls for Brokers or Dealers With Market Access](https://www.federalregister.gov/documents/2010/11/15/2010-28303/risk-management-controls-for-brokers-or-dealers-with-market-access), Release No. 34-63241, 75 FR 69792 (Rule 15c3-5).
- [Directive 2014/65/EU (MiFID II)](https://eur-lex.europa.eu/eli/dir/2014/65/oj), Article 4(1)(40), the definition of a high-frequency algorithmic trading technique, with [Delegated Regulation (EU) 2017/565](https://eur-lex.europa.eu/eli/reg_del/2017/565/oj), Article 19 (high message intraday rates), [Delegated Regulation (EU) 2017/566](https://eur-lex.europa.eu/eli/reg_del/2017/566/oj) (ratio of unexecuted orders to transactions) and [Delegated Regulation (EU) 2017/574](https://eur-lex.europa.eu/eli/reg_del/2017/574/oj) (accuracy of business clocks).
- [Delegated Regulation (EU) 2016/522](https://eur-lex.europa.eu/eli/reg_del/2016/522/oj), Annex II, indicators of manipulative behaviour under the Market Abuse Regulation, including quote stuffing, layering and spoofing.
- Egginton, J. F., Van Ness, B. F. and Van Ness, R. A. (2016), [Quote stuffing](https://doi.org/10.1111/fima.12126). *Financial Management*, 45(3), 583–608.
- Staffs of the CFTC and SEC (2010), [Findings Regarding the Market Events of May 6, 2010](https://www.sec.gov/files/marketevents-report.pdf).
- Nasdaq, [TotalView-ITCH 5.0 specification](https://www.nasdaqtrader.com/content/technicalsupport/specifications/dataproducts/NQTVITCHspecification.pdf). An exchange feed that timestamps every message in nanoseconds since midnight.
- Corning, [SMF-28 Ultra optical fiber product information](https://www.corning.com/media/worldwide/coc/documents/Fiber/product-information-sheets/PI-1424-AEN.pdf). Gives the fibre's effective group index (about 1.468), from which the delay of about 4.9 µs per km follows.

<LearnCta position="bottom" chart="high-frequency trading chart" demo="high-precision-date-axis" demoLabel="high precision date axis" docs="/2d-charts/axis-api/axis-types/date-time-numeric-axis/" docsLabel="SciChart.js date-time axis documentation" />

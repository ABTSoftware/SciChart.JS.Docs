---
sidebar_position: 145
sidebar_label: Market Making Dashboard
title: "Market Making Dashboard: How to Visualise Quotes, Inventory, P&L and Markouts"
description: "Which charts a market making dashboard needs and how to read them: quotes against the market's best bid and ask, time at the best price, inventory, P&L split, markouts. With a live JavaScript demo."
keywords:
    [
        "market making dashboard",
        "market maker dashboard",
        "market making visualization",
        "visualise market making data",
        "market maker P&L",
        "markout",
        "markout curve",
        "markout analysis",
        "time at the best price",
        "inventory risk",
        "inventory skew",
        "adverse selection",
        "real-time trading dashboard",
        "market maker",
        "what is a market maker"
    ]
image: /img/learn/market-making-og.png
related: [high-frequency-trading, market-depth, tick-chart, drawdown-and-equity-curve]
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
                    "name": "What is a market maker?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "A market maker is a firm or trader that quotes both a price to buy (the bid) and a price to sell (the ask) for a security, all day, and trades with anyone who accepts either price. Market makers earn the gap between the two prices, the bid-ask spread, and make it possible for other investors to trade at once instead of waiting for a buyer or seller to turn up."
                    }
                },
                {
                    "@type": "Question",
                    "name": "What should a market making dashboard show?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "At least five things: your bid and ask against the market's best bid and ask, with your fills marked; how much of the time you are at the best price; your position against its limits; your profit and loss split into spread captured and inventory P&L; and a markout curve, the average price move after your fills. Desks quoting many instruments add a heatmap of P&L or position by instrument, and an order book view around their quotes."
                    }
                },
                {
                    "@type": "Question",
                    "name": "What is a markout?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "A markout is how far the price has moved, for or against the market maker, at a fixed time after one of its fills, such as 1 second or 10 seconds. Averaged over many fills and plotted against the time since the fill, markouts form a curve. A curve that drops soon after the fill shows that some traders knew the price was about to move, which is the cost of adverse selection."
                    }
                },
                {
                    "@type": "Question",
                    "name": "What is adverse selection in market making?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Adverse selection is the loss a market maker takes when it trades with someone who knows more about where the price is going. The informed trader buys just before the price rises or sells just before it falls, so the market maker's new position loses value straight away. Market makers widen their spreads to cover these losses, and measure them with markouts."
                    }
                },
                {
                    "@type": "Question",
                    "name": "What does time at the best price mean for a market maker?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "It is the share of the trading day in which a market maker's bid is the highest bid in the market, or its ask the lowest ask. Quotes at the best price get the most fills, and market making agreements with trading venues usually require firms to quote within a maximum spread for a minimum share of the day. A narrower spread raises the figure, but also the losses to informed traders."
                    }
                },
                {
                    "@type": "Question",
                    "name": "How do I build a market maker dashboard in JavaScript?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Use a charting library that can append data in real time, such as SciChart.js. Plot your bid and ask as step lines over a band of the market's best bid and ask, with your fills as markers; your position as a step chart with the limits marked; your P&L split into spread captured and inventory P&L; and your average markout at several horizons on a log time axis. Append each update to a data series with a FIFO capacity so old points scroll off."
                    }
                }
            ]
        })}
    </script>
</head>

# Market Making Dashboard

## What is a market maker?

A **market maker** is a firm or trader that quotes both a price to buy (the **bid**) and a price to sell (the **ask**) for a security throughout the trading day, and trades with anyone who accepts either price. It earns the gap between the two, the **bid-ask spread**, and in return lets other investors trade straight away instead of waiting for a buyer or seller to turn up. In US shares, many market makers are [high-frequency trading](/learn/applications/high-frequency-trading/) firms that reprice thousands of quotes many times a second.

Each fill earns a little, often a cent a share or less, and two risks can take it all back. Every fill leaves the market maker holding a position it didn't choose, which loses money if the price moves against it: **inventory risk**. And some of the traders who take its quotes know where the price is going next: **adverse selection**. A **market making dashboard** puts the quotes, the position, the profit and loss and the cost of those risks on linked live charts, so a trader or risk manager can see in seconds whether the strategy is earning its spread or giving it back.

![A dark navy market making dashboard. Top left, the last 20 seconds of a market maker's quotes, around 100.10 to 100.50: a grey band shows the market's best bid and ask, and the market maker's green bid and red ask step lines sit just outside it or on its edges, with small green up-triangles where it bought and red down-triangles where it sold. Below it, two minutes of the position in shares, moving between about minus 900 and plus 500, with dashed limits at plus and minus 2,000. Below that, three P&L lines: spread captured rising steadily to about 1,600 dollars, inventory P&L falling to about minus 1,200, and the total between them at about 350. On the right, a markout curve on a log time axis from 0.1 to 10 seconds that starts at about minus 0.8 cents per share, falls to about minus 1.65 at 5 seconds and ends near minus 1.3.](/img/learn/market-making-og.png)

*A simulated market maker: its quotes against the market's best bid and ask, its position, its profit and loss split into two parts, and the average price move after its fills. [Try the interactive version](#how-to-create-a-market-maker-dashboard-in-javascript-react-or-angular).*

:::tip Key takeaways
- A market making dashboard answers one question: is the strategy earning the spread, or losing it back to price moves and informed traders?
- Show your quotes against the market's best bid and ask, not only the mid, so you can see whether they compete, and track the time you spend at the best price.
- Split the P&L into spread captured and inventory P&L. A flat total can hide a healthy spread that is being lost on the position.
- A markout curve, the average price move after your fills, shows the cost of adverse selection.
- Show the quotes over seconds and the position and P&L over minutes or the day, on time axes that line up.
:::

This page explains how market making data is read and charted, and is not investment advice.

## How to visualise market making data

A market making dashboard is a set of linked live charts, updated many times a second. Each chart answers one question:

| Question | Chart | What it shows |
| --- | --- | --- |
| Are our quotes competitive? | Our bid and ask as step lines over a band of the market's best bid and ask, with fills as markers (top chart in the [demo below](#how-to-create-a-market-maker-dashboard-in-javascript-react-or-angular)) | Where we quote against the rest of the market, and where we were filled |
| How often are we at the best price? | Time at the best price for each side, as a figure or as a [line chart](/learn/chart-types/cartesian/line-chart/) of each minute through the day | How often we set the market's price, and why our fills rise or fall |
| How big is our position, and how close to the limits? | Position as a stepped [area chart](/learn/chart-types/cartesian/area-chart/) with the limits marked | The position building up, and when we stop quoting one side |
| Are we earning the spread, or losing it back? | Spread captured, inventory P&L and the total as lines | Whether losses come from the spread or from price moves on the position |
| How much do informed traders cost us? | Markout curve on a [log scale](/learn/axes-and-scales/log-scale-graph/) | The average price move after our fills, from 0.1 to 10 seconds |
| Which fills cost the most? | [Histogram](/learn/chart-types/cartesian/histogram/) of each fill's 1-second markout | A long tail on the losing side, where informed traders took our quotes |
| Which instruments need attention? | [Heatmap](/learn/chart-types/cartesian/heatmap/) of P&L or position by instrument and time | The few symbols losing money or near their limits, out of hundreds |
| How much is offered around our quotes? | [Market depth chart](/learn/applications/market-depth/) or order book heatmap | The size other firms show at each price near ours |
| How far has the day's P&L fallen from its best? | [Drawdown chart](/learn/applications/drawdown-and-equity-curve/) | The worst fall from the peak, and how long it lasted |

Three principles make these charts readable together:

- Line up the time axes. A jump in the position should sit directly above the fills that caused it and the fall in inventory P&L that followed.
- Zoom each chart to its own timescale. Quotes change many times a second and a tick is a cent, so the quotes chart needs seconds on screen. The position and P&L need minutes or the whole day.
- Keep every update. A chart of one-second averages smooths away the moments when the quotes were pulled or the position jumped.

### Inventory and inventory skew

A position built up from fills is the market maker's inventory. If sellers keep hitting its bid, it ends up holding thousands of shares it didn't set out to buy, and a small fall in the price can wipe out the spread earned on hundreds of round trips. The bigger the position and the more volatile the price, the bigger the risk.

Market makers manage it with their quotes. Instead of centring them on the mid price, they centre them on a **reservation price**: what the share is worth to them, given what they already hold. When they are long, the reservation price is below the mid, so both quotes move down. The ask becomes the more attractive one, and the next trade is more likely to reduce the position. At a set maximum position, they stop quoting the side that would make it bigger.

![Two price ladders from 100.00 to 100.10. Left, with no position: the mid price is 100.05, the reservation price equals the mid, the bid is 100.03 and the ask 100.07. Right, long 1,000 shares: the mid is still 100.05 but the reservation price is 1.5 ticks lower, so the bid moves down to 100.02 and the ask to 100.06, one tick above the mid. Callouts: 1 the mid price; 2 the reservation price leans away from the position; 3 the ask moves closer to the mid, so a sale is more likely; 4 the bid moves away, so buying more is less likely.](./inventory-skew-quotes.svg)

On the dashboard, inventory skew shows as the quotes leaning away from the position: while the position chart is above zero, the bid and ask sit lower against the market's best prices. If the position keeps running into its limits, the skew is too gentle for the flow.

### Adverse selection and markouts

**Adverse selection** is the loss from trading with someone who knows more than you about where the price is going. A trader who has worked out that the share is about to rise buys from the market maker's ask, and a moment later the price is higher, so the market maker sold too cheaply. In Glosten and Milgrom's 1985 model, informed traders alone are enough to create a spread, because the market maker charges every trader enough to cover its losses to the informed ones. For example, if one fill in five comes from traders who see a 6-cent move coming, a 2-cent spread loses money on average.

A **markout** measures that cost: it is how far the mid price has moved, for or against the market maker, at a fixed time after a fill. If the market maker bought when the mid was 100.01, and the mid is 99.98 one second later, the one-second markout is −3 cents a share. Averaged over many fills and plotted against the time since the fill, markouts form a curve:

- A curve that stays near zero means the fills came from traders with no edge, and the market maker keeps its half-spread.
- A curve that drops within a second or two means some takers knew, or saw faster, that the price was about to move. The depth of the drop is the cost of adverse selection per share.
- At long horizons, 30 seconds and more, markouts are noisy: the price wanders for other reasons, and it takes many more fills to read them.

Markouts can start from the mid at the time of the fill or from the fill price. From the mid, the markout shows only the price move, which is the cost of adverse selection. From the fill price, it also includes the half-spread earned, so it shows what the market maker kept: the **realised spread**, which US brokers must report at set horizons. This page and its demo start from the mid. Check which one a report uses before comparing numbers.

### Time at the best price

The market's **best bid** is the highest price any firm is bidding, and its **best ask** the lowest price any firm is offering. A market maker's **time at the best price** is the share of the trading day in which its own bid or ask is one of them. Quotes at the best price get the most fills. Venues also set quoting obligations. In the EU, a firm whose algorithms quote both sides at competitive prices for at least half of the continuous trading hours, on at least half the trading days in a month, is running a market making strategy and must sign a market making agreement with the venue. "Competitive" there means within a maximum spread the venue sets, not at the best price, so desks track both: time within the venue's maximum spread for the obligations, and time at the best price for the fills.

It trades off against adverse selection. A narrow spread keeps a firm at the best price most of the day, but informed traders take the narrow quotes too. Plot the time at the best price next to the markout curve and the P&L split to see whether a narrower spread is paying for itself.

## Common mistakes when analysing market making

- **Charting your quotes against the mid only.** The mid can't show whether your quotes compete with other firms'. Plot the market's best bid and ask with them.
- **Judging by total P&L alone.** A flat total can hide a healthy spread captured that is being lost back to informed traders. Split it into spread captured and inventory P&L.
- **Mixing up the two kinds of markout.** A markout from the fill price includes the half-spread earned, so it looks better than one from the mid. Check which one you are reading, and don't compare one with the other.
- **Reading one horizon only.** A 1-second markout misses slower informed flow, and a 1-minute markout is noisier and needs many more fills to read. Plot the curve across horizons.
- **Reading a worse markout as a worse strategy.** Wider quotes put off uninformed traders more than informed ones, who expect a bigger move, so a bigger share of the remaining fills are informed. The average markout from the mid can get worse even while total P&L improves.
- **Ignoring the cost of getting out.** Valuing the position at the mid assumes it could be sold at the mid. A large position costs more than that to unwind.

## How to create a market maker dashboard in JavaScript, React or Angular

SciChart.js redraws many linked charts in real time with WebGL, so a dashboard can take every quote update and fill as it happens. The demo below simulates a market maker quoting one share around 100.00 among other firms, with time running at normal speed. The quotes chart shows the last 20 seconds; the position and P&L show the last two minutes. The readout above the charts shows the fills, the position, the time at the best price and the P&L so far.

Change the **Quoted spread**, **Inventory skew**, **Informed traders** or **Volatility** setting and the demo runs the two minutes again with the new setting, against the same run of random price moves, so you see only what the setting changed. Try these:

- **Quoted spread** set to 2 ticks: the bid and ask run along the edges of the grey band, at the best price about 90% of the time instead of about 40%.
- **Informed traders** set to None: the markout curve sits near zero and the total climbs steadily.
- **Informed traders** set to Many with a 2-tick spread: spread captured keeps rising, but inventory P&L falls faster and the total turns negative. Widen the spread to 8 ticks and the loss shrinks, or turns into a profit, while the time at the best price falls to almost nothing.
- **Volatility** set to Fast with a 2-tick spread: the price often jumps through the quotes before they can move, faster traders take them at the old price, and the total usually turns negative. An 8-tick spread stays profitable.
- **Inventory skew** off: the position runs out to its limits, and the total now depends on where the price goes.

Press **Pause** to stop the clock, then scroll to zoom and drag to pan. **Reset** runs the two minutes again.

<LiveDocSnippet maxWidth={'100%'} height={820} name="./Basic/demo" />

<LearnCta position="top" chart="market maker dashboard" demo="realtime-ticking-stock-charts" demoLabel="real-time ticking stock chart" docs="/2d-charts/chart-types/data-series-api/realtime-updates/" docsLabel="SciChart.js real-time updates documentation" />

<CodeSnippetBlock labels={["JavaScript", "React", "Angular"]}>
    ```js file=./Basic/demo.js start=region_A_start end=region_A_end
    ```

    ```tsx
    import { SciChartReact } from "scichart-react";
    import {
        SciChartSurface,
        DateTimeNumericAxis,
        NumericAxis,
        NumberRange,
        EAutoRange,
        EAxisAlignment,
        XyDataSeries,
        XyyDataSeries,
        FastBandRenderableSeries,
        FastLineRenderableSeries,
        XyScatterRenderableSeries,
        EllipsePointMarker,
        SciChartJsNavyTheme,
        CursorModifier,
        ZoomExtentsModifier
    } from "scichart";

    // Your quotes and fills. Call onUpdate for each change; return a function that stops the feed.
    // bid or ask is NaN while you aren't quoting that side; bestBid and bestAsk are the market's best prices.
    type QuoteUpdate = { time: number; bestBid: number; bestAsk: number; bid: number; ask: number; fillPrice?: number };
    declare function subscribeToYourQuotes(onUpdate: (update: QuoteUpdate) => void): () => void;

    const initChart = async (rootElement: string | HTMLDivElement) => {
        const { sciChartSurface, wasmContext } = await SciChartSurface.create(rootElement, {
            theme: new SciChartJsNavyTheme()
        });
        sciChartSurface.xAxes.add(new DateTimeNumericAxis(wasmContext, { autoRange: EAutoRange.Always }));
        sciChartSurface.yAxes.add(
            new NumericAxis(wasmContext, {
                axisAlignment: EAxisAlignment.Right,
                autoRange: EAutoRange.Always,
                growBy: new NumberRange(0.1, 0.1),
                labelPrecision: 2
            })
        );
        // Each line keeps the last 1,200 updates; older ones scroll off (FIFO)
        const line = (name: string, stroke: string) => {
            const dataSeries = new XyDataSeries(wasmContext, { dataSeriesName: name, fifoCapacity: 1200, containsNaN: true, isSorted: true });
            sciChartSurface.renderableSeries.add(
                new FastLineRenderableSeries(wasmContext, { dataSeries, stroke, strokeThickness: 2, isDigitalLine: true })
            );
            return dataSeries;
        };
        // The market's best bid and ask as a grey band; where our line runs along its edge, we are the best price
        const market = new XyyDataSeries(wasmContext, { dataSeriesName: "Market best ask / bid", fifoCapacity: 1200, isSorted: true });
        sciChartSurface.renderableSeries.add(
            new FastBandRenderableSeries(wasmContext, { dataSeries: market, isDigitalLine: true, stroke: "#FFFFFF55", strokeY1: "#FFFFFF55", fill: "#FFFFFF26", fillY1: "#FFFFFF26" })
        );
        const bid = line("Our bid", "#26a69a");
        const ask = line("Our ask", "#ef5350");
        const fills = new XyDataSeries(wasmContext, { dataSeriesName: "Fills", fifoCapacity: 300, isSorted: true });
        sciChartSurface.renderableSeries.add(
            new XyScatterRenderableSeries(wasmContext, {
                dataSeries: fills,
                pointMarker: new EllipsePointMarker(wasmContext, { width: 8, height: 8, fill: "#F48420", stroke: "#FFFFFF" })
            })
        );
        sciChartSurface.chartModifiers.add(new CursorModifier({ showTooltip: true }), new ZoomExtentsModifier());

        const stop = subscribeToYourQuotes((update) => {
            const t = update.time / 1000; // milliseconds to seconds
            bid.append(t, update.bid);
            ask.append(t, update.ask);
            market.append(t, update.bestAsk, update.bestBid);
            if (update.fillPrice !== undefined) fills.append(t, update.fillPrice);
        });
        sciChartSurface.addDeletable({ delete: stop }); // stop the feed when the chart is deleted
        return { sciChartSurface };
    };

    export const QuotesChart = () => (
        <SciChartReact initChart={initChart} style={{ width: "100%", height: 400 }} />
    );
    ```

    ```ts
    import { Component } from "@angular/core";
    import { ScichartAngularComponent } from "scichart-angular";
    import {
        SciChartSurface,
        DateTimeNumericAxis,
        NumericAxis,
        NumberRange,
        EAutoRange,
        EAxisAlignment,
        XyDataSeries,
        XyyDataSeries,
        FastBandRenderableSeries,
        FastLineRenderableSeries,
        XyScatterRenderableSeries,
        EllipsePointMarker,
        SciChartJsNavyTheme,
        CursorModifier,
        ZoomExtentsModifier
    } from "scichart";

    // Your quotes and fills. Call onUpdate for each change; return a function that stops the feed.
    // bid or ask is NaN while you aren't quoting that side; bestBid and bestAsk are the market's best prices.
    type QuoteUpdate = { time: number; bestBid: number; bestAsk: number; bid: number; ask: number; fillPrice?: number };
    declare function subscribeToYourQuotes(onUpdate: (update: QuoteUpdate) => void): () => void;

    @Component({
        selector: "app-quotes-chart",
        standalone: true,
        imports: [ScichartAngularComponent],
        template: `<scichart-angular [initChart]="initChart" style="display: block; width: 100%; height: 400px"></scichart-angular>`
    })
    export class QuotesChartComponent {
        // initChart builds the chart; scichart-angular creates it, sizes it and cleans it up
        initChart = async (rootElement: string | HTMLDivElement) => {
            const { sciChartSurface, wasmContext } = await SciChartSurface.create(rootElement, {
                theme: new SciChartJsNavyTheme()
            });
            sciChartSurface.xAxes.add(new DateTimeNumericAxis(wasmContext, { autoRange: EAutoRange.Always }));
            sciChartSurface.yAxes.add(
                new NumericAxis(wasmContext, {
                    axisAlignment: EAxisAlignment.Right,
                    autoRange: EAutoRange.Always,
                    growBy: new NumberRange(0.1, 0.1),
                    labelPrecision: 2
                })
            );
            // Each line keeps the last 1,200 updates; older ones scroll off (FIFO)
            const line = (name: string, stroke: string) => {
                const dataSeries = new XyDataSeries(wasmContext, { dataSeriesName: name, fifoCapacity: 1200, containsNaN: true, isSorted: true });
                sciChartSurface.renderableSeries.add(
                    new FastLineRenderableSeries(wasmContext, { dataSeries, stroke, strokeThickness: 2, isDigitalLine: true })
                );
                return dataSeries;
            };
            // The market's best bid and ask as a grey band; where our line runs along its edge, we are the best price
            const market = new XyyDataSeries(wasmContext, { dataSeriesName: "Market best ask / bid", fifoCapacity: 1200, isSorted: true });
            sciChartSurface.renderableSeries.add(
                new FastBandRenderableSeries(wasmContext, { dataSeries: market, isDigitalLine: true, stroke: "#FFFFFF55", strokeY1: "#FFFFFF55", fill: "#FFFFFF26", fillY1: "#FFFFFF26" })
            );
            const bid = line("Our bid", "#26a69a");
            const ask = line("Our ask", "#ef5350");
            const fills = new XyDataSeries(wasmContext, { dataSeriesName: "Fills", fifoCapacity: 300, isSorted: true });
            sciChartSurface.renderableSeries.add(
                new XyScatterRenderableSeries(wasmContext, {
                    dataSeries: fills,
                    pointMarker: new EllipsePointMarker(wasmContext, { width: 8, height: 8, fill: "#F48420", stroke: "#FFFFFF" })
                })
            );
            sciChartSurface.chartModifiers.add(new CursorModifier({ showTooltip: true }), new ZoomExtentsModifier());

            const stop = subscribeToYourQuotes((update) => {
                const t = update.time / 1000; // milliseconds to seconds
                bid.append(t, update.bid);
                ask.append(t, update.ask);
                market.append(t, update.bestAsk, update.bestBid);
                if (update.fillPrice !== undefined) fills.append(t, update.fillPrice);
            });
            sciChartSurface.addDeletable({ delete: stop }); // stop the feed when the chart is deleted
            return { sciChartSurface };
        };
    }
    ```
</CodeSnippetBlock>

Key points:

- Every line appends to an `XyDataSeries` with a `fifoCapacity`, so the newest points push the oldest off and memory stays fixed however long the dashboard runs (see [real-time updates](/2d-charts/chart-types/data-series-api/realtime-updates/)). The demo adds each step's values with `appendRange`, one call per series.
- The market's best bid and ask are one `XyyDataSeries` drawn as a [band series](/2d-charts/chart-types/fast-band-renderable-series/), so the gap between them is shaded. Where our bid or ask line runs along the edge of the band, our quote is the best price.
- The bid and ask are step lines (`isDigitalLine: true`), because a quote holds its price until it changes. A `NaN` in the data, allowed by `containsNaN: true`, leaves a gap where the market maker stopped quoting a side at its position limit.
- The demo's three time charts are lined up with a `SciChartVerticalGroup`. The position and P&L [DateTimeNumericAxis](/2d-charts/axis-api/axis-types/date-time-numeric-axis/) time axes follow the newest data with `autoRange: EAutoRange.Always`; the quotes chart sets its `visibleRange` to the last 20 seconds after each update. The Pause button stops both, so you can zoom and pan.
- The markout curve uses a [LogarithmicAxis](/2d-charts/axis-api/axis-types/logarithmic-axis/) for the time after the fill. The fills are drawn with a `SpritePointMarker` from small SVG triangles, up for buys and down for sells.

**See it in the demo app:** [JavaScript real-time ticking stock chart](https://www.scichart.com/demo/javascript/realtime-ticking-stock-charts) · [React real-time ticking stock chart](https://www.scichart.com/demo/react/realtime-ticking-stock-charts) · [Angular real-time ticking stock chart](https://www.scichart.com/demo/angular/realtime-ticking-stock-charts), and for the order book around the quotes, [JavaScript order book heatmap](https://www.scichart.com/demo/javascript/order-book-heatmap) · [React order book heatmap](https://www.scichart.com/demo/react/order-book-heatmap) · [Angular order book heatmap](https://www.scichart.com/demo/angular/order-book-heatmap).

**Go deeper:** [SciChart.js real-time updates documentation](/2d-charts/chart-types/data-series-api/realtime-updates/), and [synchronising vertical charts](/2d-charts/chart-synchronization-api/synchronizing-vertical-charts/) for lining up a dashboard's panels. For how trading software uses SciChart, see [SciChart for financial and stock trading applications](https://www.scichart.com/why-scichart-best-for-financial-stock-trading-applications/).

## Building a full trading app?

[SciTrader.js](/financial-charts/overview/), SciChart's financial charts SDK, has the views order flow traders use built in: an order book heatmap and a book imbalance study behind the price, a [market depth panel](/financial-charts/ui-components/market-depth/) beside it, and candles down to one-second bars. It reads from data sources you implement for your exchange or server; see [order book data](/financial-charts/data-sources/order-book-data/). See what it can do on the [JavaScript stock charts](https://www.scichart.com/javascript-stock-charts/) page.

## Frequently asked questions

### What is a market maker?

A market maker is a firm or trader that quotes both a price to buy (the bid) and a price to sell (the ask) for a security, all day, and trades with anyone who accepts either price. Market makers earn the gap between the two prices, the bid-ask spread, and make it possible for other investors to trade at once instead of waiting for a buyer or seller to turn up.

### What should a market making dashboard show?

At least five things: your bid and ask against the market's best bid and ask, with your fills marked; how much of the time you are at the best price; your position against its limits; your profit and loss split into spread captured and inventory P&L; and a markout curve, the average price move after your fills. Desks quoting many instruments add a heatmap of P&L or position by instrument, and an order book view around their quotes.

### What is a markout?

A markout is how far the price has moved, for or against the market maker, at a fixed time after one of its fills, such as 1 second or 10 seconds. Averaged over many fills and plotted against the time since the fill, markouts form a curve. A curve that drops soon after the fill shows that some traders knew the price was about to move, which is the cost of adverse selection.

### What is adverse selection in market making?

Adverse selection is the loss a market maker takes when it trades with someone who knows more about where the price is going. The informed trader buys just before the price rises or sells just before it falls, so the market maker's new position loses value straight away. Market makers widen their spreads to cover these losses, and measure them with markouts.

### What does time at the best price mean for a market maker?

It is the share of the trading day in which a market maker's bid is the highest bid in the market, or its ask the lowest ask. Quotes at the best price get the most fills, and market making agreements with trading venues usually require firms to quote within a maximum spread for a minimum share of the day. A narrower spread raises the figure, but also the losses to informed traders.

### How do I build a market maker dashboard in JavaScript?

Use a charting library that can append data in real time, such as SciChart.js. Plot your bid and ask as step lines over a band of the market's best bid and ask, with your fills as markers; your position as a step chart with the limits marked; your P&L split into spread captured and inventory P&L; and your average markout at several horizons on a log time axis. Append each update to a data series with a FIFO capacity so old points scroll off.

## Sources

1. US Securities and Exchange Commission, Investor.gov. [Market makers](https://www.investor.gov/introduction-investing/investing-basics/glossary/market-makers) (glossary).
2. Glosten, L. R. and Milgrom, P. R. (1985). [Bid, ask and transaction prices in a specialist market with heterogeneously informed traders](https://doi.org/10.1016/0304-405X(85)90044-3). *Journal of Financial Economics*, 14(1), 71–100.
3. [Directive 2014/65/EU (MiFID II)](https://eur-lex.europa.eu/eli/dir/2014/65/oj), Article 17(3) and (4), and [Commission Delegated Regulation (EU) 2017/578](https://eur-lex.europa.eu/eli/reg_del/2017/578/oj) on market making agreements and schemes.
4. US Securities and Exchange Commission (2010). [Concept release on equity market structure](https://www.federalregister.gov/documents/2010/01/21/2010-1045/concept-release-on-equity-market-structure), Release No. 34-61358, 75 FR 3594.
5. US Securities and Exchange Commission (2024). [Disclosure of order execution information](https://www.federalregister.gov/documents/2024/04/15/2024-05556/disclosure-of-order-execution-information) (Rule 605 amendments, including realised spread horizons), Release No. 34-99679, 89 FR 26428.

<LearnCta position="bottom" chart="market maker dashboard" demo="realtime-ticking-stock-charts" demoLabel="real-time ticking stock chart" docs="/2d-charts/chart-types/data-series-api/realtime-updates/" docsLabel="SciChart.js real-time updates documentation" />

---
sidebar_position: 145
sidebar_label: Market Making
title: "Market Making: What Market Makers Do & How They Manage Risk"
description: "What a market maker is, how market makers earn the bid-ask spread, the two risks they run (inventory and adverse selection), and how a market making dashboard charts quotes, inventory, P&L and markouts."
keywords:
    [
        "market maker",
        "market makers",
        "market making",
        "what is a market maker",
        "what is market making",
        "how does market making work",
        "how do market makers make money",
        "is market making profitable",
        "market maker vs trader",
        "designated market maker",
        "inventory risk",
        "adverse selection",
        "markout",
        "inventory skew",
        "market making strategy"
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
                    "name": "How do market makers make money?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Mainly by buying at their bid and selling at their ask, which is slightly higher. Each round trip earns the spread, often a cent or less per share, so profit depends on trading very large volumes. Some exchanges also pay rebates to firms whose orders add liquidity. Market makers lose money when prices move against the shares they hold, and when they trade with better-informed traders."
                    }
                },
                {
                    "@type": "Question",
                    "name": "Is market making profitable?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "It can be, but the margin per trade is tiny and losses are common. A market maker earns a small spread on most trades and gives much of it back on the trades where the price then moves against it. It stays profitable only if the spread it captures exceeds what it loses to informed traders and to price moves on its inventory, after fees and technology costs."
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
                    "name": "What is the difference between a market maker and a trader?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "A directional trader takes a position because they expect the price to rise or fall. A market maker doesn't try to predict the price: it quotes on both sides, earns the spread from people who want to trade now, and tries to keep its position close to zero. Its profit comes from volume and the spread, not from being right about direction."
                    }
                },
                {
                    "@type": "Question",
                    "name": "How do I build a market maker dashboard in JavaScript?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Use a charting library that can append data in real time, such as SciChart.js. Plot your bid and ask as step lines around the mid price with your fills as markers, your position as a step chart with the limits marked, your P&L split into spread captured and inventory P&L, and your average markout at several horizons on a log time axis. Append each update to a data series with a FIFO capacity so old points scroll off."
                    }
                }
            ]
        })}
    </script>
</head>

# Market Making

## What is a market maker?

A **market maker** is a firm or trader that quotes both a price to buy (the **bid**) and a price to sell (the **ask**) for a security throughout the trading day, and trades with anyone who accepts either price. It earns the gap between the two, the **bid-ask spread**, and in return lets other investors trade straight away instead of waiting for a buyer or seller to turn up.

![A dark navy market making dashboard. Top left, a market maker's green bid and red ask as step lines either side of the mid price, which wanders between about 99.90 and 100.60 over one minute, with green up-triangles where it bought and red down-triangles where it sold. Below it, the position in shares, moving between about minus 500 and zero, with dashed limits at plus and minus 2,000. Below that, three P&L lines: spread captured rising steadily to about 300 dollars, inventory P&L falling to about minus 300, and the total between them just above zero. On the right, a markout curve on a log time axis from 0.1 to 10 seconds that starts just above zero and falls to between minus 1 and minus 1.5 cents per share.](/img/learn/market-making-og.png)

*One minute of a simulated market maker: its quotes and fills, its position, its profit and loss split into two parts, and the average price move after its fills. [Try the interactive version](#how-to-create-a-market-maker-dashboard-in-javascript-react-or-angular).*

:::tip Key takeaways
- A market maker quotes a bid and an ask at the same time and earns the spread between them on each round trip.
- Every fill leaves it holding shares it didn't choose, so it runs inventory risk until it can trade them away.
- Some of the people it trades with know where the price is going next. Those trades lose money, which is called adverse selection.
- Market makers manage these risks by leaning their quotes away from their position, setting position limits and widening the spread when the flow turns against them.
- A markout, the price move a few seconds after each fill, shows how much adverse selection costs.
:::

This page explains how market making works and how its data is read and charted, and is not investment advice.

## How does market making work?

A market maker posts a bid and an ask in the order book and keeps them there, updating them as the market moves. Anyone who wants to sell straight away can sell at its bid, and anyone who wants to buy can buy at its ask. Traders who trade against a resting quote like this are called **takers**. The market maker, whose orders rest in the book until someone takes them, is the **maker**.

Take a share whose market maker quotes 100.00 bid and 100.02 ask, for 100 shares on each side. The point halfway between the two, the **mid price**, is 100.01.

1. A seller hits the bid. The market maker buys 100 shares at 100.00 and now holds +100 shares.
2. A minute later a buyer lifts the ask. The market maker sells 100 shares at 100.02 and is back to zero.
3. It made 100 × 0.02 = \$2, the full spread, on the round trip. Measured against the mid, it earned \$1 on each fill.

Real market makers do this across thousands of securities, with automated systems that reprice their quotes many times a second. In US shares, many are [high-frequency trading](/learn/applications/high-frequency-trading/) firms. Some have a formal role: on the New York Stock Exchange, each listed stock has a **designated market maker** (DMM), which has obligations to keep trading in that stock fair and orderly. In the EU, MiFID II requires firms that run a market making strategy with algorithms to sign an agreement with the trading venue and quote continuously for a set share of its trading hours.

### How do market makers make money?

Mostly from the spread. A cent a share is not much, so the business depends on very high volume and a low cost per trade. Some exchanges also pay a small rebate per share to the side whose resting order is filled. Market makers don't aim to profit from the direction of the price; a good day ends with almost no position.

## The two risks: inventory and adverse selection

The \$2 example assumes the price stood still between the two fills. It rarely does, and the market maker can't choose when, or with whom, it trades.

### What is inventory risk?

**Inventory risk** is the chance that prices move against the position a market maker builds up from its fills. If sellers keep hitting its bid, it ends up holding thousands of shares it didn't set out to buy. A small fall in the price on that position can wipe out the spread earned on hundreds of round trips. The bigger the position and the more volatile the price, the bigger the risk.

### What is adverse selection?

**Adverse selection** is the loss from trading with someone who knows more than you about where the price is going. A trader who has worked out that the share is about to rise buys from the market maker's ask, and a moment later the price is higher, so the market maker sold too cheaply. The idea goes back to Bagehot in 1971. Glosten and Milgrom's 1985 model is the standard version: in it, informed traders alone are enough to create a spread, because the market maker charges every trader enough to cover its losses to the informed ones.

A worked example, with each result measured from the mid at the time of the fill:

| Fill | Share of fills | Earned against the mid | Mid move afterwards | Result per share |
|---|---|---|---|---|
| From an uninformed trader | 4 in 5 | +1 cent (half the 2-cent spread) | none on average | +1 cent |
| From an informed trader | 1 in 5 | +1 cent | 6 cents against the market maker | −5 cents |
| Average over all fills | | | | (4 × 1 − 5) ÷ 5 = −0.2 cents |

With one fill in five coming from traders who see a 6-cent move coming, a 2-cent spread loses money. If the mix of traders stayed the same, the half-spread that breaks even would be 1.2 cents (a fifth of 6 cents), a spread of 2.4 cents. On a 1-cent tick that means quoting 3 cents. In practice a wider spread also puts off some uninformed traders, so the market maker may need to go wider still. The alternatives are to trade less with informed traders, or to stop quoting.

## How market makers manage risk: quoting around a reservation price

A market maker controls only its quotes, so it manages both risks through where it puts them and how much it shows.

- Inventory skew. Instead of centring its quotes on the mid, the market maker centres them on a **reservation price**: what the share is worth to it, given what it already holds. When it is long, the reservation price is below the mid, so both quotes move down. Its ask becomes the more attractive one, and the next trade is more likely to reduce its position.
- Position limits. At a set maximum position, it stops quoting the side that would make the position bigger.
- Spread width. When prices are more volatile, or the flow looks more informed, it widens the spread, so each fill earns more and fewer fills happen.
- Speed. It cancels and replaces stale quotes as fast as it can, because a quote left behind after the market moves is an easy profit for a faster trader.

![Two price ladders from 100.00 to 100.10. Left, with no position: the mid price is 100.05, the reservation price equals the mid, the bid is 100.03 and the ask 100.07. Right, long 1,000 shares: the mid is still 100.05 but the reservation price is 1.5 ticks lower, so the bid moves down to 100.02 and the ask to 100.06, one tick above the mid. Callouts: 1 the mid price; 2 the reservation price leans away from the position; 3 the ask moves closer to the mid, so a sale is more likely; 4 the bid moves away, so buying more is less likely.](./inventory-skew-quotes.svg)

Dealer models have described quotes that shift with inventory since at least Ho and Stoll in 1981. The best-known version for electronic markets is a 2008 model by Avellaneda and Stoikov. In it, the reservation price r is the mid price s minus the position q, times a risk-aversion factor γ, times the variance of the mid price per unit of time σ², times the time left to trade, T − t:

`r = s − q × γ × σ² × (T − t)`

Holding more shares, being more cautious or trading a more volatile share all move the reservation price further from the mid. The demo on this page uses a simpler rule, a fixed lean in ticks per 100 shares held, which behaves the same way.

## What is a markout?

A **markout** is how far the mid price has moved, in the market maker's favour or against it, at a fixed time after a fill. If the market maker bought when the mid was 100.01, and the mid is 99.98 one second later, the one-second markout is −3 cents a share. Averaged over many fills and plotted against the time since the fill, markouts form a curve:

- A curve that stays near zero means the fills came from traders with no edge, and the market maker keeps its half-spread.
- A curve that drops within a second or two means some takers knew, or saw faster, that the price was about to move. The depth of the drop is the cost of adverse selection per share.
- At long horizons, 30 seconds and more, markouts are noisy: the price wanders for other reasons, and it takes many more fills to read them.

Markouts can start from the mid at the time of the fill or from the fill price. From the mid, the markout shows only the price move, which is the cost of adverse selection. From the fill price, it also includes the half-spread earned, so it shows what the market maker kept: the **realised spread**, which US brokers must report at set horizons. This page and its demo start from the mid. Check which one a report uses before comparing numbers.

## Market maker vs trader vs designated market maker

| | Market maker | Directional trader | Designated market maker |
|---|---|---|---|
| Aim | Earn the spread from people who want to trade now | Profit from the price rising or falling | Earn the spread, and keep trading fair and orderly in its assigned stocks |
| Position | Kept close to zero | Built on purpose and held | Kept small, but it runs the opening and closing auctions and adds liquidity when orders are out of balance |
| Quotes | Both sides, most of the time | One side, when it wants to trade | Both sides, with obligations set by the exchange |
| Main risks | Inventory risk and adverse selection | Being wrong about direction | Those of a market maker, plus meeting its obligations |
| Measured by | Spread captured, inventory P&L, markouts, fill rates | Total return, drawdown | Those of a market maker, plus the exchange's quality standards |

## What a market making dashboard shows

A market maker follows its activity on a dashboard of linked live charts, updated many times a second.

| Chart | What it answers | Chart type |
|---|---|---|
| Quotes and fills | Where are our bid and ask against the mid, and where were we filled? | Step lines for the quotes, markers for buys and sells |
| Inventory | How large is our position, and how close to the limits? | Step (digital) area chart with the limits marked |
| P&L split | Are we earning the spread, and losing it back on inventory? | Line chart of spread captured, inventory P&L and the total |
| Markout curve | How much do informed traders cost us per share? | Line chart against time after the fill, on a log scale |
| Order book | How much is offered at each price around our quotes? | [Market depth chart](/learn/applications/market-depth/) or order book heatmap |
| Drawdown | How far below its peak has the total P&L fallen? | [Drawdown chart](/learn/applications/drawdown-and-equity-curve/) |

The time charts share one time axis, so a jump in inventory lines up with the fills that caused it and with the fall in inventory P&L that followed. A [log scale](/learn/axes-and-scales/log-scale-graph/) on the markout chart spreads out the first second, where adverse selection shows, while still fitting the longer horizons.

## Common mistakes when analysing market making

- **Judging by total P&L alone.** A flat total can hide a healthy spread captured that is being lost back to informed traders. Split it into spread captured and inventory P&L.
- **Mixing up the two kinds of markout.** A markout from the fill price includes the half-spread earned, so it looks better than one from the mid. Check which one you are reading, and don't compare one with the other.
- **Reading one horizon only.** A 1-second markout misses slower informed flow, and a 1-minute markout is noisier and needs many more fills to read. Plot the curve across horizons.
- **Reading a worse markout as a worse strategy.** Wider quotes put off uninformed traders more than informed ones, who expect a bigger move, so a bigger share of the remaining fills are informed. The average markout from the mid can get worse even while total P&L improves.
- **Ignoring the cost of getting out.** Valuing the position at the mid assumes it could be sold at the mid. A large position costs more than that to unwind.
- **Averaging the quotes over time.** A chart of one-second averages smooths away the moments when the quotes were pulled or the position jumped. Plot every update.

## How to create a market maker dashboard in JavaScript, React or Angular

SciChart.js redraws many linked charts in real time with WebGL, so a dashboard can take every quote update and fill as it happens. The demo below simulates a market maker quoting one share around 100.00, with time running at normal speed and a minute of history on screen. Change the **Quoted spread**, **Inventory skew**, **Informed traders** and **Volatility** settings, then press **Reset** to start again with them. With **Informed traders** set to Many and a 2-tick spread, spread captured keeps rising but inventory P&L falls faster, and the total usually turns negative. With **Inventory skew** off, the position wanders out to its limits. Press **Pause** to stop the clock, then scroll to zoom and drag to pan. The readout above the charts shows the fills, the position and the P&L so far.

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
        FastLineRenderableSeries,
        XyScatterRenderableSeries,
        EllipsePointMarker,
        SciChartJsNavyTheme,
        CursorModifier,
        ZoomExtentsModifier
    } from "scichart";

    // Your quotes and fills. Call onUpdate for each change; return a function that stops the feed.
    // bid or ask is NaN while you aren't quoting that side.
    type QuoteUpdate = { time: number; mid: number; bid: number; ask: number; fillPrice?: number };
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
        const bid = line("Our bid", "#26a69a");
        const ask = line("Our ask", "#ef5350");
        const mid = line("Mid price", "#FFFFFF99");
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
            mid.append(t, update.mid);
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
        FastLineRenderableSeries,
        XyScatterRenderableSeries,
        EllipsePointMarker,
        SciChartJsNavyTheme,
        CursorModifier,
        ZoomExtentsModifier
    } from "scichart";

    // Your quotes and fills. Call onUpdate for each change; return a function that stops the feed.
    // bid or ask is NaN while you aren't quoting that side.
    type QuoteUpdate = { time: number; mid: number; bid: number; ask: number; fillPrice?: number };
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
            const bid = line("Our bid", "#26a69a");
            const ask = line("Our ask", "#ef5350");
            const mid = line("Mid price", "#FFFFFF99");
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
                mid.append(t, update.mid);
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
- The bid and ask are step lines (`isDigitalLine: true`), because a quote holds its price until it changes. A `NaN` in the data, allowed by `containsNaN: true`, leaves a gap where the market maker stopped quoting a side at its position limit.
- The demo's three time charts are lined up with a `SciChartVerticalGroup`, and their [DateTimeNumericAxis](/2d-charts/axis-api/axis-types/date-time-numeric-axis/) time axes follow the newest data with `autoRange: EAutoRange.Always`. The Pause button switches that off so you can zoom and pan.
- The markout curve uses a [LogarithmicAxis](/2d-charts/axis-api/axis-types/logarithmic-axis/) for the time after the fill. The fills are drawn with a `SpritePointMarker` from small SVG triangles, up for buys and down for sells.

**See it in the demo app:** [JavaScript real-time ticking stock chart](https://www.scichart.com/demo/javascript/realtime-ticking-stock-charts) · [React real-time ticking stock chart](https://www.scichart.com/demo/react/realtime-ticking-stock-charts) · [Angular real-time ticking stock chart](https://www.scichart.com/demo/angular/realtime-ticking-stock-charts), and for the order book around the quotes, [JavaScript order book heatmap](https://www.scichart.com/demo/javascript/order-book-heatmap) · [React order book heatmap](https://www.scichart.com/demo/react/order-book-heatmap) · [Angular order book heatmap](https://www.scichart.com/demo/angular/order-book-heatmap).

**Go deeper:** [SciChart.js real-time updates documentation](/2d-charts/chart-types/data-series-api/realtime-updates/), and [synchronising vertical charts](/2d-charts/chart-synchronization-api/synchronizing-vertical-charts/) for lining up a dashboard's panels. For how trading software uses SciChart, see [SciChart for financial and stock trading applications](https://www.scichart.com/why-scichart-best-for-financial-stock-trading-applications/).

## Building a full trading app?

[SciTrader.js](/financial-charts/overview/), SciChart's financial charts SDK, has the views order flow traders use built in: an order book heatmap and a book imbalance study behind the price, a [market depth panel](/financial-charts/ui-components/market-depth/) beside it, and candles down to one-second bars. It reads from data sources you implement for your exchange or server; see [order book data](/financial-charts/data-sources/order-book-data/). See what it can do on the [JavaScript stock charts](https://www.scichart.com/javascript-stock-charts/) page.

## Frequently asked questions

### What is a market maker?

A market maker is a firm or trader that quotes both a price to buy (the bid) and a price to sell (the ask) for a security, all day, and trades with anyone who accepts either price. Market makers earn the gap between the two prices, the bid-ask spread, and make it possible for other investors to trade at once instead of waiting for a buyer or seller to turn up.

### How do market makers make money?

Mainly by buying at their bid and selling at their ask, which is slightly higher. Each round trip earns the spread, often a cent or less per share, so profit depends on trading very large volumes. Some exchanges also pay rebates to firms whose orders add liquidity. Market makers lose money when prices move against the shares they hold, and when they trade with better-informed traders.

### Is market making profitable?

It can be, but the margin per trade is tiny and losses are common. A market maker earns a small spread on most trades and gives much of it back on the trades where the price then moves against it. It stays profitable only if the spread it captures exceeds what it loses to informed traders and to price moves on its inventory, after fees and technology costs.

### What is adverse selection in market making?

Adverse selection is the loss a market maker takes when it trades with someone who knows more about where the price is going. The informed trader buys just before the price rises or sells just before it falls, so the market maker's new position loses value straight away. Market makers widen their spreads to cover these losses, and measure them with markouts.

### What is the difference between a market maker and a trader?

A directional trader takes a position because they expect the price to rise or fall. A market maker doesn't try to predict the price: it quotes on both sides, earns the spread from people who want to trade now, and tries to keep its position close to zero. Its profit comes from volume and the spread, not from being right about direction.

### How do I build a market maker dashboard in JavaScript?

Use a charting library that can append data in real time, such as SciChart.js. Plot your bid and ask as step lines around the mid price with your fills as markers, your position as a step chart with the limits marked, your P&L split into spread captured and inventory P&L, and your average markout at several horizons on a log time axis. Append each update to a data series with a FIFO capacity so old points scroll off.

## Sources

1. US Securities and Exchange Commission, Investor.gov. [Market makers](https://www.investor.gov/introduction-investing/investing-basics/glossary/market-makers) (glossary).
2. Glosten, L. R. and Milgrom, P. R. (1985). [Bid, ask and transaction prices in a specialist market with heterogeneously informed traders](https://doi.org/10.1016/0304-405X(85)90044-3). *Journal of Financial Economics*, 14(1), 71–100.
3. Ho, T. and Stoll, H. R. (1981). [Optimal dealer pricing under transactions and return uncertainty](https://doi.org/10.1016/0304-405X(81)90020-9). *Journal of Financial Economics*, 9(1), 47–73.
4. Avellaneda, M. and Stoikov, S. (2008). [High-frequency trading in a limit order book](https://doi.org/10.1080/14697680701381228). *Quantitative Finance*, 8(3), 217–224.
5. [Directive 2014/65/EU (MiFID II)](https://eur-lex.europa.eu/eli/dir/2014/65/oj), Article 17(3) and (4), and [Commission Delegated Regulation (EU) 2017/578](https://eur-lex.europa.eu/eli/reg_del/2017/578/oj) on market making agreements and schemes.
6. New York Stock Exchange. [NYSE equities: designated market makers](https://www.nyse.com/trade/equities).
7. US Securities and Exchange Commission (2010). [Concept release on equity market structure](https://www.federalregister.gov/documents/2010/01/21/2010-1045/concept-release-on-equity-market-structure), Release No. 34-61358, 75 FR 3594.
8. US Securities and Exchange Commission (2024). [Disclosure of order execution information](https://www.federalregister.gov/documents/2024/04/15/2024-05556/disclosure-of-order-execution-information) (Rule 605 amendments, including realised spread horizons), Release No. 34-99679, 89 FR 26428.
9. Bagehot, W. (1971). [The only game in town](https://doi.org/10.2469/faj.v27.n2.12). *Financial Analysts Journal*, 27(2), 12–14.

<LearnCta position="bottom" chart="market maker dashboard" demo="realtime-ticking-stock-charts" demoLabel="real-time ticking stock chart" docs="/2d-charts/chart-types/data-series-api/realtime-updates/" docsLabel="SciChart.js real-time updates documentation" />

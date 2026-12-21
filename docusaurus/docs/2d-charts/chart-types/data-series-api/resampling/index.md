---
sidebar_position: 5
---

# DataSeries Resampling

:::tip
**New to SciChart.js v2.1!** Resampling in SciChart.js enables [_tens of millions of data-points_](https://www.scichart.com/blog/surpassing-limits-javascript-bigdata-webassembly/) to be displayed in a JavaScript chart, or insane levels of high performance such as ten million candlesticks, enough for the entire history of Bitcoin to be displayed in a 1-minute chart.
:::

By default, SciChart.js uses resampling of data to ensure the minimum viable data-set is displayed on the screen. SciChart.js resampling algorithms are sophisticated time-series simplification algorithms which result in **visually imperceptible changes to the chart**, but hugely improved performance. They improve performance by allowing you to draw datasets with millions, or tens of millions of points in a JavaScript Chart.

:::tip New to downsampling? Read our guide: [Downsampling: what it is, LTTB vs min-max, and how to choose](/learn/big-data/downsampling/), with a live comparison of five methods on a million points.
:::

Effect of Resampling on Visual Output
-------------------------------------

Resampling algorithms in SciChart are designed to preserve information about the dataset and not affect the visual output. Specifically, peaks and trough information is preserved as are all major turning points of a time-series. **Resampling algorithms in SciChart are not decimation, and information is not lost.** However, the number of points on screen are reduced so you may end up with a "thinner" or less dense looking dataset. The changes should be visually imperceptible and can be tuned if required (see more on resamplingPrecision below).

Here are some before/after images with resampling applied to show the effect on the visual output with resampling applied / not applied.

<CenteredImageWrapper
   src="/images/scichart-js-resampling-vs-no-resampling-random-walk.png"
/>

_**Above**: Random walk data with and without resampling applied. All peak/trough information is preserved when resampling applied._

<CenteredImageWrapper
   src="/images/scichart-js-resampling-vs-no-resampling-spikey-sinewave.png"
/>

_**Above**: Sinewave data with random spikes with and without resampling applied. All peak/trough information is preserved when resampling applied._

<CenteredImageWrapper
   src="/images/scichart-js-resampling-vs-no-resampling-noisy-sine.png"
/>

_**Above**: Noisy sinewave data with and without resampling applied. All peak/trough information is preserved when resampling applied._

Properties which affect Resampling
----------------------------------

The following properties affect resampling mode and precision. Defaults are included in the table below.


| **Property**                                                                                                                                                      | **Default** | Comment |
|-------------------------------------------------------------------------------------------------------------------------------------------------------------------|--|--|
| [BaseRenderableSeries.resamplingMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/baserenderableseries.html#resamplingmode)           | [Auto:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/eresamplingmode.html) | Locally sets resampling mode for this series. Values of [Auto:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/eresamplingmode.html) or [None:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/eresamplingmode.html) are the most useful. |
| [BaseRenderableSeries.resamplingPrecision:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/baserenderableseries.html#resamplingprecision) | 0 | Locally sets resampling precision for this series. Default = 0. Value of 1.0 means double precision, increasing density of output series but at an approx ~20% performance decrease. Value of 2.0 means quad precision etc... |
| [SciChartDefaults.debugDisableResampling:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartdefaults.html#debugdisableresampling)   | false | NOT RECOMMENDED UNLESS IN DEBUG MODE: Turn on/off adaptive, visually lossless resampling algorithms globally for the entire application. |

In addition, the distribution of data (which can be auto-detected or specified) or the series type will dictate which resampling mode is chosen automatically - in order to maximise performance without affecting visual output.

Globally enabling or Disabling Resampling
-----------------------------------------

It is possible to globally enable or disable resampling for all series by setting the [SciChartDefaults.debugDisableResampling:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartdefaults.html#debugdisableresampling) property.

:::warning
We recommend not disabling resampling unless debugging visual output of the chart. This will massively impact performance and is not necessary, as SciChart automatically chooses the correct algorithm and strategy to maintain visual output while hugely improving performance.
:::

```ts
// Globally disabling resampling

import { SciChartDefaults } from "scichart";
// Prior to version 3.5 this was called SciChartDefaults.enableResampling = false
// in v3.5 and above you can set debugDisableResampling = true
SciChartDefaults.debugDisableResampling = true;
```

Disabling Resampling or Setting Mode per-series
-----------------------------------------------

By default [EResamplingMode.Auto:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/eresamplingmode.html) is applied to DataSeries. you can also disable resampling on a per-series basis by setting [BaseRenderableSeries.resamplingMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/baserenderableseries.html#resamplingmode) = [EResamplingMode.None:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/eresamplingmode.html).

```ts
// Setting ResamplingModes

import { FastLineRenderableSeries, EResamplingMode } from "scichart";

// By default, EResamplingMode.Auto enables resampling (where available)
const lineSeries = new FastLineRenderableSeries(wasmContext, {
   resamplingMode: EResamplingMode.Auto,
   resamplingPrecision: 1 // See the TypeDoc on resamplingPrecision for more details
} );

// Setting the property to none disables resampling for this series
const lineSeries = new FastLineRenderableSeries(wasmContext, {
   resamplingMode: EResamplingMode.None
} );
```

Other resampling modes are also available in the [EResamplingMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/eresamplingmode.html) enumeration. We suggest leaving these to Auto or None unless directed to by SciChart.js support.

:::warning
We recommend leaving resamplingMode as Auto unless debugging the visual output of the chart. This will massively impact performance and is not necessary, as SciChart automatically chooses the correct algorithm and strategy to maintain visual output while hugely improving performance.
:::

Data Distribution
-----------------

Resampling algorithms make assumptions about the data in order to produce a valid output. SciChart.js provides variety of the resampling modes internally, and auto detects the most suitable one depending on your series-type, dataset size and data distribution.

For correct resampling, the data distribution matters. For example. SciChart.js uses different drawing algorithms if the data is evenly spaced in X vs not evenly spaced, for unsorted vs. sorted data and for when the yValues contain NaN (not a number) or not. All this is to balance optimal performance while maintaining visual accuracy.

By default, SciChart.js will calculate:

*   If your data is sorted in the X-direction or not (aka a Time-series)
*   If your data is uniformly spaced in the X-direction or not
*   If your data contains NaN (Not a Number - used to render gaps) in the Y-values or not

When specified, SciChart.js will not calculate these flags. This improves performance on data append/update/insert/remove operations.

```ts
// Specify Data and Flags when constructing

import { SciChartSurface, XyDataSeries } from "scichart";

const { sciChartSurface, wasmContext } = await SciChartSurface.create("scichart-div-id");
const dataSeries = new XyDataSeries(wasmContext, {
        // Optional: pass data distribution properties (this improves performance)
        // else SciChart.js will auto-detect these properties as you update data
        dataIsSortedInX: true,
        dataEvenlySpacedInX: true,
        containsNaN: false,
});

// These properties may also be set after the dataseries has been created
dataSeries.isSorted = true;
dataSeries.containsNaN = true;
```
:::tip
When specified in the constructor options of a DataSeries, SciChart.js will not calculate **dataIsSortedInX** and **containsNaN**. This improves performance on data append/update/insert/remove operations by a factor of 5.
:::

What is ResamplingPrecision?
-------------------

The [BaseRenderableSeries.resamplingPrecision:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/baserenderableseries.html#resamplingprecision) property may be tuned to affect the output result. In some cases where the dataset is very noisy, a higher resampling precision may provide a more visually appealing result.

Here is an example of a very noisy dataset (random values between 0-1) with varying `resamplingPrecision`.

<CenteredImageWrapper
   src="/images/scichart-js-resampling-vs-no-resampling-random-precision0.png"
/>

_**Above**: Random Noise (0..1) with Resampling Enabled vs. Disabled and XOR Difference (`resamplingPrecision = 0`)_

<CenteredImageWrapper
   src="/images/scichart-js-resampling-vs-no-resampling-random-precision1.png"
/>

_**Above**: Random Noise (0..1) with Resampling Enabled vs. Disabled and XOR Difference (`resamplingPrecision = 1`)_

:::tip
In most cases the default `resamplingPrecision` value of 0 is sufficient. In some cases where the visual output is not appealing, simply increasing `resamplingPrecision` from 0 to 1 results in 2x the output points and a better result. This will incur an approx 20% performance hit for very large datasets.
:::

## Faster Resampling for Real-time and Very Large Data {#partial-resampling}

From SciChart.js v6.1, resampling is much faster when data is appended to or updated in a large series, as in real-time and streaming charts: the cost of a frame no longer grows with the number of points, and the chart looks the same. See [What's New in SciChart.js SDK v6.1](/whats-new/sdk-6.1/#algorithmic-improvements-for-resampled-data) for measurements.

This is **on by default** for series whose data series has a `fifoCapacity`, so most real-time charts get it with no code change. It is used where the resampling mode resolves to MinMax (from `EResamplingMode.Auto`, `MinMax` or `MinMaxWithUnevenSpacing`), for an `XyDataSeries`, `TableDataSeries` or `XyyDataSeries` (band series) on a numeric X axis, with no NaN in the data and not FIFO sweeping. Other series are resampled as before.

| **Property** | **Default** | Comment |
|---|---|---|
| `BaseRenderableSeries.partialResampling` | not set | `true` uses the faster resampling for this series wherever it can, with or without `fifoCapacity`. `false` never uses it. Not set follows `SciChartDefaults.preferPartialResampling` for FIFO data |
| `SciChartDefaults.preferPartialResampling` | true | Whether FIFO series that don't set `partialResampling` use the faster resampling |
| `BaseRenderableSeries.resamplingCache` | undefined | A `ResamplingCache` for very large data that is zoomed and panned. See below |

```ts
import { FastLineRenderableSeries, XyDataSeries, SciChartDefaults } from "scichart";

// A non-FIFO series that grows by appending: opt in
const lineSeries = new FastLineRenderableSeries(wasmContext, {
    dataSeries: new XyDataSeries(wasmContext, { dataIsSortedInX: true, containsNaN: false }),
    partialResampling: true,
});

// Or turn the default off for FIFO series
SciChartDefaults.preferPartialResampling = false;
```

:::note
The output is the same as full MinMax resampling, with one exception: for data flagged `dataEvenlySpacedInX` whose step is not exact in binary (0.1, 1/60, ...), a point that falls exactly on the edge between two resampled pixels can be drawn in the neighbouring one. Set `partialResampling: false` on a series if output identical to full MinMax resampling matters more than speed.
:::

### ResamplingCache: Zooming and Panning Very Large Data {#resampling-cache}

For a very large series that is zoomed and panned rather than appended to, give it a `ResamplingCache`. The cache keeps resampled data for the whole series at the zoom levels from fully zoomed out down to `pointsInViewLimit` points in view, so that after the first draw, zooming and panning don't read the whole series again. An update in place of a Y value re-reads only the part of the series around it. In a 20 million point test, the worst resample while zooming fell from 7.3 ms to 0.5 ms.

The cache is **opt-in**, because it uses memory: by default up to half the size of the series' X and Y data. Giving a series a cache turns on `partialResampling` for it, unless the series sets `partialResampling: false`.

```ts
import { FastLineRenderableSeries, ResamplingCache } from "scichart";

// One cache can be shared by several series on the same data series
const resamplingCache = new ResamplingCache(wasmContext, {
    pointsInViewLimit: 100_000, // the default
});

sciChartSurface.renderableSeries.add(
    new FastLineRenderableSeries(wasmContext, { dataSeries, resamplingCache })
);

// When no series uses it any more
resamplingCache.delete();
```

- **Sharing:** series that share a cache share what they have in common, the same X and Y columns of the same data series.
- **One wasm context:** make the cache on the wasm context of the surfaces whose series use it. It can't be shared between charts made with `SciChartSurface.createSingle()`.
- **Delete it** when no series uses it any more. A series given a deleted cache resamples without one.

| **IResamplingCacheOptions** | **Default** | Comment |
|---|---|---|
| `pointsInViewLimit` | 100,000 | Zoom levels are kept for the whole data only while a view at that level shows at least this many points. Closer in, the visible points are resampled directly |
| `memoryLimitBytes` | see comment | The most memory the cache may take for one Y column. Default: half the size of the column's X and Y data, or half the memory the wasm heap can still grow by, whichever is less |

<details>
<summary>The IResamplingCacheOptions interface, with its TSDoc</summary>

```ts
interface IResamplingCacheOptions {
    /**
     * A bucket width is kept for the whole data only if a view at that width shows at least this many points. Below
     * it the visible points are resampled directly, which is fast enough not to need the memory. Default 100,000
     */
    pointsInViewLimit?: number;
    /**
     * The most memory the kept levels of one Y column may take, in bytes. Default: half the size of the column's X
     * and Y data, or half the memory the wasm heap can still grow by, whichever is less
     */
    memoryLimitBytes?: number;
}
```

</details>

| **ResamplingCache member** | Description |
|---|---|
| `constructor(wasmContext, options?)` | Makes a cache on a wasm context, with optional `IResamplingCacheOptions` |
| `pointsInViewLimit`, `memoryLimitBytes` | The options, which can be changed after construction |
| `clear()` | Drops everything the cache holds. The series using it build it again when next drawn |
| `delete()` | Frees the cache's memory |
| `getIsDeleted()` | True once `delete()` has been called |
| `columnCount`, `storedLevelCount`, `keptLevelCount`, `storedBytes` | Statistics: the Y columns cached, the zoom levels held and kept, and the memory used in bytes |

<details>
<summary>The ResamplingCache class, with its TSDoc</summary>

```ts
/**
 * A level-of-detail cache for resampled data, which several renderable series can share by each being given it as
 * {@link IRenderableSeries.resamplingCache}. It is for a very large series that is zoomed and panned: resampled
 * buckets are kept for the whole series at the zoom levels from fully zoomed out down to
 * {@link IResamplingCacheOptions.pointsInViewLimit}, so that after the first draw a zoom or pan does not read the
 * series again, and an update in place of a Y value re-reads only the bucket it falls in.
 *
 * @remarks A series uses it where it can use {@link IRenderableSeries.partialResampling}, which giving it a cache
 * turns on. Series sharing a cache share what they have in common: the same X and Y columns of the same data series.
 * The cache must be made on the wasm context of the surfaces whose series use it, so it cannot be shared between
 * charts made with `createSingle`. Call {@link delete} when no series uses it any more.
 */
class ResamplingCache extends DeletableEntity implements IDeletable {
    pointsInViewLimit: number;
    memoryLimitBytes: number | undefined;
    constructor(wasmContext: TSciChart, options?: IResamplingCacheOptions);
    /** True once {@link delete} has been called. A series given a deleted cache resamples without one */
    getIsDeleted(): boolean;
    /** The number of Y columns the cache holds buckets for */
    get columnCount(): number;
    /** The bucket widths held, over all columns */
    get storedLevelCount(): number;
    /** How many of {@link storedLevelCount} are kept for the whole data */
    get keptLevelCount(): number;
    /** The memory allocated for buckets, in bytes */
    get storedBytes(): number;
    /**
     * The memory limit for one column's kept levels
     * @param pointCount the number of points in the column
     * @param bytesPerPoint the size of one point's X and Y values
     */
    getMemoryLimitBytes(pointCount: number, bytesPerPoint: number): number;
    /** Drops every bucket. The series using the cache build them again when next drawn */
    clear(): void;
    /** @inheritDoc */
    delete(): void;
}
```

</details>

Resampling effect on Performance
--------------------------------

For smaller datasets Resampling will have no effect on performance. SciChart.js is already very highly optimised for datasets up to 1 million datapoints.

For larger datasets, Resampling has a linear trade-off by dynamically reducing the data to the minimum viable set for visually identical drawing on the fly. You will start to see performance improvements from around 100,000 datapoints or more.

With SciChart.js resampling, we were able to render [10,000,000 (ten million) data-points](https://www.scichart.com/blog/javascript-chart-performance-plotting-10-million-datapoints-in-under-25ms/) in under 25 milliseconds:

<iframe width="100%" height="480" src="https://www.youtube.com/embed/gZIivKIpaO4" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>

We were also able to achieve 10,000,000 (10 million) candles in a Candlestick Chart, enough to draw the entire history of Bitcoin BTC/USD in a 1-minute chart!

:::tip
Read further info on how to get the best performance from SciChart.js on our [performance tips & tricks](/2d-charts/performance-tips/performance-tips-and-tricks/) page.
:::

#### See Also

- [The DataSeries API](/2d-charts/chart-types/data-series-api/data-series-api-overview/)

- [How SciChart.js Transforms Trading Performance](https://www.scichart.com/blog/javascript-candlestick-charts-plotting-years-1-minute-data/)

##### Miscellaneous APIs

- [performance tips & tricks](/2d-charts/performance-tips/performance-tips-and-tricks/)

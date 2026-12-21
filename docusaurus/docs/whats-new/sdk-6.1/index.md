---
sidebar_position: -1
---

# What's New in SciChart.js SDK v6.1

SciChart.js v6.1 makes **resampling 24 to 247 times faster** when data is appended to a large series, shrinks the 2D WebAssembly binary from **1.69 MB to 1.24 MB**, and adds **Float32 Y columns** to `TableDataSeries`.

v6.1 has one possible breaking change from v6.0, for code that reads native Y vectors directly: see [Float32 columns in TableDataSeries](#float32-columns-in-tabledataseries). For upgrading from v5.2, see [What's New in SciChart.js SDK v6.0](/whats-new/sdk-6.0/) and [Breaking Changes in SciChart.js v6.0 from v5.2](/whats-new/breaking-changes-v5.2-v6.0/).

## Performance

### Algorithmic improvements for resampled data

[Resampling](/2d-charts/chart-types/data-series-api/resampling/) is much faster in v6.1 when data is appended to or updated in a large series, as in real-time and streaming charts. The cost of a frame no longer grows with the number of points, and the chart looks the same as before (SCJS-1392).

Time to resample, measured on 10 channels, appending N/600 points per channel per frame (Apple M5 Max, median):

| Points per channel | v6.0 | v6.1 | Speed-up |
|---|---|---|---|
| 1 million, default X spacing | 21.1 ms | 0.18 ms | 118× |
| 10 million, default X spacing | 70.7 ms | 0.29 ms | 247× |
| 1 million, `dataEvenlySpacedInX` | 4.3 ms | 0.18 ms | 24× |
| 10 million, `dataEvenlySpacedInX` | 29.2 ms | 0.28 ms | 104× |

One line series growing by 1% a frame, wasm64 in Chrome, mean per frame:

| Points | Resample, v6.0 | Resample, v6.1 | Frame interval, v6.0 → v6.1 |
|---|---|---|---|
| 50 million | 19.2 ms | 0.38 ms | 27.9 ms → 16.6 ms |
| 100 million | 37.4 ms | 0.52 ms | 54.4 ms → 16.8 ms |

The improvement is **on by default** for FIFO series whose resampling resolves to MinMax (from `EResamplingMode.Auto`, `MinMax` or `MinMaxWithUnevenSpacing`), with a numeric X axis and no NaN. It applies to `XyDataSeries`, `TableDataSeries` (Float64 and Float32 columns) and band series. Set `partialResampling` on a series to turn it on or off for that series, or `SciChartDefaults.preferPartialResampling = false` to turn the default off. See [Faster Resampling for Real-time and Very Large Data](/2d-charts/chart-types/data-series-api/resampling/#partial-resampling).

:::info New: ResamplingCache for very large data that is zoomed and panned
For very large data that is zoomed and panned rather than appended to, pass a `ResamplingCache` as the series' `resamplingCache` option. In a 20 million point test the worst resample while zooming fell from 7.3 ms to 0.5 ms. The cache is opt-in, because it uses memory. See [ResamplingCache: Zooming and Panning Very Large Data](/2d-charts/chart-types/data-series-api/resampling/#resampling-cache).
:::

### Smaller library, faster load

In v6.1 the 2D WebAssembly binary is 27% smaller than in 6.0.19 and the 3D one 14% smaller, and the browser bundle `index.min.js` shrank from 2.35 MB to 1.73 MB in 6.0.19. The 2D library loads **more than 20% faster**. File sizes on jsDelivr, uncompressed unless noted:

| File | 6.0.18 | 6.0.19 | 6.1.1 | 6.1.1 gzip / brotli |
|---|---|---|---|---|
| 2D wasm (`scichart.wasm`) | 1.65 MB | 1.69 MB | **1.24 MB** | 0.66 MB / 0.58 MB |
| 3D wasm (`scichart-charting3d.wasm`) | 0.40 MB | 0.40 MB | **0.35 MB** | 0.17 MB / 0.15 MB |
| 2D wasm64 (`scichart-64.wasm`) | 1.72 MB | 1.76 MB | **1.29 MB** | 0.68 MB / 0.60 MB |
| Browser bundle (`index.min.js`) | 2.35 MB | 1.73 MB | **1.75 MB** | 0.40 MB / 0.30 MB |

Most servers and CDNs send files compressed with gzip or brotli, so the compressed sizes are what a browser downloads. Apps that bundle SciChart from npm don't use `index.min.js`; their JavaScript size depends on which parts of SciChart they import.

### Hardware lines for 1px line segment series

A `FastLineSegmentRenderableSeries` with a 1px stroke now draws with hardware lines (SCJS-9340).

### Spline series skip interpolation on resampled data

Spline series no longer interpolate data that has been resampled.

## Float32 columns in TableDataSeries

A `TableDataSeries` can now store numeric Y columns as **32-bit floats**: pass a `Float32Array`, or set `dataType: ENumericDataType.Float32` on a column. A Float32 column takes half the memory of a Float64 one and resamples faster. It keeps about 7 significant digits, so use it for data that doesn't need more. X values stay Float64 (SCJS-9297). See [Storing Y values as Float32 in a TableDataSeries](/2d-charts/chart-types/data-series-api/data-series-api-overview/#storing-y-values-as-float32-in-a-tabledataseries).

:::warning Possible breaking change: native Y vectors can now be Float32
`getNativeYValues()` and other methods that return a native Y vector are now typed `TNumericVector` (`SCRTDoubleVector | SCRTFloatVector`). Existing code still compiles, and series without a Float32 column behave exactly as before.

If your code reads a native vector's memory directly (`dataPtr()` with `HEAPF64`), check `isFloat32Vector()` first or use `vectorToArrayViewNumeric()`. The Float64 helpers `vectorToArrayViewF64`, `vectorToWritableArrayViewF64` and `copyToVectorF64` now throw if they are given a Float32 vector, instead of returning wrong values. See [Reading Y values that may be Float32](/2d-charts/chart-types/data-series-api/get-set-value-at-index/#reading-y-values-that-may-be-float32).
:::

## Sub-pixel lines for smoother real-time charts

Line, mountain and band strokes can now be drawn with **sub-pixel antialiasing**: each pixel a stroke crosses gets the share of the stroke that covers it. A line that moves by a fraction of a pixel, as on a scrolling real-time chart, then moves smoothly instead of jumping a whole pixel at a time and shimmering.

![Two identical scrolling line charts of 500,000 points. With ESubPixelLines.Never the 1px line is jagged; with ESubPixelLines.Auto it is smooth](./subpixel-lines-compare.png)

Zoomed in 4 times, the difference is in the edges: `Never` lights whole pixels, `Auto` shades each pixel by how much of the line covers it.

![The same region of both charts at 4x zoom. Never shows hard-edged whole-pixel steps; Auto shows soft, partly shaded edge pixels](./subpixel-lines-zoom.png)

Turn it on for every series with `SciChartDefaults.subPixelLines`, or for one series with its `subPixelLines` option:

```ts
import { SciChartDefaults, ESubPixelLines, FastLineRenderableSeries } from "scichart";

// For all series created after this line
SciChartDefaults.subPixelLines = ESubPixelLines.Auto;

// Or for one series
const lineSeries = new FastLineRenderableSeries(wasmContext, {
    dataSeries,
    subPixelLines: ESubPixelLines.Auto,
});
```

| `ESubPixelLines` value | Behaviour |
|---|---|
| `Never` (default) | Strokes are drawn as in earlier versions: 1px lines light whole pixels |
| `Auto` | Sub-pixel lines when the series' data was resampled for this frame. Large data then draws at most a few points per pixel, so the cost is small and scrolling is smooth |
| `Always` | Sub-pixel lines always. Unresampled data with thousands of points per pixel costs more GPU time |

`SciChartDefaults.subPixelLines` is read when a series creates its stroke pen, so set it before creating series. Sub-pixel lines are not applied to digital (step) lines, and `FastLineSegmentRenderableSeries` ignores the option.

## wasm64 loader renamed to index-64.min.js

With the browser bundle, the lazily loaded [wasm64](/2d-charts/surface/larger-datasets-with-wasm64/) loader is now called `index-64.min.js` / `index-64.min.mjs`. If you self-host `index.min.js` and use wasm64, serve `index-64.min.js` from the same folder. See [Deploying the binaries](/2d-charts/surface/larger-datasets-with-wasm64/#deploying-the-binaries).

## Security

* Fixed a DOM injection cross-site scripting (XSS) vulnerability (SCJS-9271). We recommend that all users upgrade.

## Bug fixes

* SCJS-9337: Palette providers can now be attached to text and triangle series
* SCJS-9338: The visible range start index of triangle series was wrong
* SCJS-9299: With NaN in the data, `EResamplingMode.Min`, `Mid` and `MinOrMax` drew the wrong mode: `Min` drew `MinOrMax`, `Mid` drew `Min`, and `MinOrMax` drew `Mid`. `MinOrMax` with NaN also kept the point nearest zero rather than the farthest. FIFO series were not affected. A non-FIFO line using one of these modes on data with NaN gaps now draws what the mode describes, so it can look different after upgrading.

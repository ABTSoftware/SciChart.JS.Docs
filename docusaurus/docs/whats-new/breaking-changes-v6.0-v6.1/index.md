---
sidebar_position: 3.5
toc_min_heading_level: 2
toc_max_heading_level: 2
---

# Breaking Changes in SciChart.js v6.1 from v6.0

This page lists the breaking changes between SciChart.js v6.0 and v6.1, with what to change in your code. For the new features, see [What's New in SciChart.js SDK v6.1](/whats-new/sdk-6.1/).

## HTML escaping of text rendered into SVG/HTML

Text that can originate from application data is now escaped before it is written into the chart's
SVG/HTML, closing a DOM-injection (XSS) hole. A string such as `<img src=x onerror=...>` is now shown
literally instead of being parsed as markup.

Escaped by default:

-   `TextAnnotation.text` — opt back in with `allowMarkup: true` (raw SVG such as `<tspan>`; trusted text only). Entities such as `&deg;` now show literally; use the character (`°`) instead
-   Pie segment labels (`PieLabelProvider.getSegmentText`) — rendered as plain text; opt back in with
    `new PieLabelProvider({ allowMarkup: true })` or `labelProvider.allowMarkup = true`
-   Legend item names, ids and colors. Text that was already HTML-escaped by the app is now escaped twice (`&amp;` shows as `&amp;`), so pass raw text
-   The title and series name in the default Cursor, Rollover and 3D tooltip templates, and the
    tooltip fill/text colors

```ts
// Before: markup in the label was rendered
new TextAnnotation({ text: `Peak<tspan dy="-6" font-size="9">max</tspan>` });
// After: pass allowMarkup to keep that behaviour
new TextAnnotation({ text: `Peak<tspan dy="-6" font-size="9">max</tspan>`, allowMarkup: true });

// Pie labels with markup
const labelProvider = new PieLabelProvider({ allowMarkup: true });
labelProvider.getSegmentText = (segment, total) => `<b>${segment.text}</b><br/>${segment.value}`;
```

Not changed: custom `tooltipDataTemplate`, `tooltipTemplate` and `getLegendItemHTML` functions, the
`CustomAnnotation` `svgString` / `getSvgString`, and anything you put into a `HtmlCustomAnnotation`
element return or hold markup that is still inserted as-is — escape any untrusted text in them yourself.

The rollover tooltip element id is also now reduced to `[A-Za-z0-9_-]`; ids built from a series or
tooltip title no longer keep other characters.

Saved chart definitions: `TextAnnotation` and `PieLabelProvider` now write `allowMarkup` in `toJSON()`, and the
builder reads it back. A definition saved before 6.1 has no `allowMarkup`, so it loads as `false` and any markup
in its text is shown literally. Add `allowMarkup: true` to those stored definitions, or load and save them again
from code that sets it.

```ts
// A definition stored by 6.0
{ type: EAnnotationType.SVGTextAnnotation, options: { text: `Peak<tspan dy="-6">max</tspan>` } }
// Add allowMarkup to keep the markup
{ type: EAnnotationType.SVGTextAnnotation, options: { text: `Peak<tspan dy="-6">max</tspan>`, allowMarkup: true } }
```

## The wasm64 loader is a separate file, `index-64.min.js`, to serve next to a script-tag bundle

If you opt into wasm64 (Memory64) and load SciChart with a script tag (`index.min.js` / `index.min.mjs`)
that you host yourself, also serve `index-64.min.js` / `index-64.min.mjs` from the same folder as the
bundle: it is the wasm64 loader, fetched only when wasm64 is used. jsDelivr and npm bundler users need do
nothing extra.

In 6.0.19 this file was called `scichart.browser.wasm64.js` / `.mjs`: if you copied it under that name,
copy `index-64.min.js` / `.mjs` instead.

If the loader can't be fetched, `EUseWasm64.Auto` logs a warning and uses wasm32, and `EUseWasm64.Always`
makes `SciChartSurface.create` reject with an error naming the missing file.

## Spline series draw resampled data without a spline by default

`SplineLineRenderableSeries`, `SplineMountainRenderableSeries` and `SplineBandRenderableSeries` used to fit
the cubic spline to resampled data, adding `interpolationPoints` (default 10) vertices between every pair of
resampled points. Resampling reduces the data to about one or two points per pixel, so those extra vertices
land on the same pixels and cost time for nothing. A spline series now draws the resampled points as they
are, and only fits the spline when resampling did not reduce the data (a FIFO series with few points, for
example).

On noisy data the look changes: a spline through the min and max points of each bucket overshoots and fills
more pixels than the straight lines do, so the chart is less dense. Smooth data should look the same.

To keep the old look, set the new `interpolateWhenResampled` option:

```ts
// before: the spline was always fitted to the resampled points
const series = new SplineLineRenderableSeries(wasmContext, { dataSeries });

// after: opt in to keep it
const series = new SplineLineRenderableSeries(wasmContext, { dataSeries, interpolateWhenResampled: true });
// or: series.interpolateWhenResampled = true;
```

Visual-test baselines that include a spline series on data large enough to be resampled need the same
option, or a new baseline.

## Native Y vectors can now be Float32

A `TableDataSeries` can now [store numeric Y columns as 32-bit floats](/2d-charts/chart-types/data-series-api/data-series-api-overview/#storing-y-values-as-float32-in-a-tabledataseries). Because of this, `getNativeYValues()` and other methods that return a native Y vector are now typed `TNumericVector` (`SCRTDoubleVector | SCRTFloatVector`). Existing code still compiles, and series without a Float32 column behave exactly as before.

If your code reads a native vector's memory directly (`dataPtr()` with `HEAPF64`), check `isFloat32Vector()` first or use `vectorToArrayViewNumeric()`. The Float64 helpers `vectorToArrayViewF64`, `vectorToWritableArrayViewF64` and `copyToVectorF64` now throw if they are given a Float32 vector, instead of returning wrong values. See [Reading Y values that may be Float32](/2d-charts/chart-types/data-series-api/get-set-value-at-index/#reading-y-values-that-may-be-float32).

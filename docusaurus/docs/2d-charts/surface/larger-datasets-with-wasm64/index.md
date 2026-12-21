---
sidebar_position: 6
---

# Larger Datasets with 64-bit WebAssembly

SciChart.js runs its chart engine as a WebAssembly module. By default that module is a **32-bit (wasm32)** build, whose linear memory is hard-capped at **4 GiB** (≈ 4.29 GB) by the WebAssembly specification itself. For most applications that is far more than enough.

For applications that are not most applications, v6 adds an optional **64-bit (wasm64, also called Memory64)** build that raises the ceiling to **16 GiB** (≈ 17.18 GB). It is **opt-in** — `SciChartDefaults.useWasm64` defaults to `EUseWasm64.Never` — and SciChart always falls back to the wasm32 build when wasm64 cannot be used.

:::info
The only reason to enable wasm64 is that you are hitting, or expect to hit, the 4 GiB wasm32 heap limit. It is **not** a general performance option: the trade is roughly **10% of throughput for 4× the memory ceiling**. For workloads actually up against the 4 GiB wall that is an easy call, and for everything else it is a bad one. See [Disadvantages](#disadvantages) below.
:::

## What 64-bit WebAssembly gives you over 32-bit

A wasm32 module addresses its heap with 32-bit pointers. That is the whole story: 2<sup>32</sup> bytes is 4 GiB (4,294,967,296 bytes, ≈ 4.29 GB), and no amount of available system RAM changes it. Exceed it and allocation fails inside the engine.

The Memory64 proposal widens pointers to 64 bits, so the address space is no longer the binding constraint. In practice the limit becomes whatever the browser is willing to hand out, which today is **16 GiB** (≈ 17.18 GB). SciChart's wasm64 build is linked with `-sMAXIMUM_MEMORY=16GB` to match: Emscripten's `GB` suffix means 1024<sup>3</sup> bytes, so that flag is 16 GiB.

| | wasm32 (default) | wasm64 |
|---|---|---|
| Pointer width | 32-bit | 64-bit |
| Maximum heap | 4 GiB, ≈ 4.29 GB (spec limit) | 16 GiB, ≈ 17.18 GB (current browser limit) |
| Binary | `scichart.wasm` / `scichart-nosimd.wasm` | `scichart-64.wasm` |
| SIMD | SIMD and non-SIMD variants | SIMD only |
| Browser support | Universal | Chromium 133+, Firefox 134+; not Safari |
| Enabled by default | Yes | No |

## How much more data can you load?

With wasm64, the honest answer is "about four times as much", since the ceiling goes from 4 GiB (≈ 4.29 GB) to 16 GiB (≈ 17.18 GB). Turning that into a point count requires knowing how your data is stored.

:::info GiB, not GB
Both limits are binary units. 4 GiB is 2<sup>32</sup> = 4,294,967,296 bytes (**≈ 4.29 GB**), and 16 GiB is 2<sup>34</sup> = 17,179,869,184 bytes (**≈ 17.18 GB**). The numbers below divide those byte counts by the bytes per point, rounded.
:::

SciChart holds data series values in the wasm heap as **doubles, 8 bytes per value**, by default. So an `XyDataSeries` with double X and Y values costs **16 bytes per point**, and a series type with more values per point costs proportionally more:

| Series | Bytes per row (point) <abbr style={{cursor: "help"}} title="A row is one X value plus the values that go with it. For XyDataSeries, XyyDataSeries and OhlcDataSeries a row is one data point. For TableDataSeries a row holds one data point per Y column, so R rows and N Y columns hold R × N data points.">ⓘ</abbr> | Max points in 4 GiB (wasm32) | Max points in 16 GiB (wasm64) |
|---|---|---|---|
| `XyDataSeries` (X, Y) | 16 | 2<sup>28</sup>, ≈ 268 million | 2<sup>30</sup>, ≈ 1.07 billion |
| `XyyDataSeries` (X, Y1, Y2) | 24 | ≈ 179 million | ≈ 716 million |
| `OhlcDataSeries` (X, O, H, L, C) | 40 | ≈ 107 million | ≈ 429 million |
| `TableDataSeries` (1 Y-column, Float64) | 16 | 2<sup>28</sup>, ≈ 268 million | 2<sup>30</sup>, ≈ 1.07 billion |
| `TableDataSeries` (2 Y-columns, Float64) | 24 | ≈ 179 million rows, ≈ 358 million data points | ≈ 716 million rows, ≈ 1.43 billion data points |
| `TableDataSeries` (4 Y-columns, Float64) | 40 | ≈ 107 million rows, ≈ 429 million data points | ≈ 429 million rows, ≈ 1.72 billion data points |
| `TableDataSeries` (1 Y-column, Float32, v6.1) | 12 | ≈ 358 million | ≈ 1.43 billion |
| `TableDataSeries` (2 Y-columns, Float32, v6.1) | 16 | ≈ 268 million rows, ≈ 537 million data points | ≈ 1.07 billion rows, ≈ 2.15 billion data points |
| `TableDataSeries` (4 Y-columns, Float32, v6.1) | 24 | ≈ 179 million rows, ≈ 716 million data points | ≈ 716 million rows, ≈ 2.86 billion data points |

:::info
`TableDataSeries` stores one shared X column plus any number of named Y columns. Numeric columns are doubles by default, so with *N* numeric Y columns each row costs 8 × (*N* + 1) bytes, against 16 × *N* bytes for *N* separate `XyDataSeries` that each repeat the same X values. From v6.1, Y columns can also be stored as Float32, 4 bytes per value, so a row costs 8 + 4 × *N* bytes. X is always a double. A row holds one data point per Y column, so a table of *R* rows and *N* Y columns holds *R* × *N* data points. See [The TableDataSeries](/2d-charts/chart-types/data-series-api/table-data-series/#memory-and-float32-columns).
:::

:::tip
Pass `capacity` when you create a data series you will fill to a known size. Growing a series as you append reallocates and copies it, and while the copy is made the old and new buffers are both held, so the peak can be well above the final size. Reserving capacity up front keeps peak memory close to the data size.
:::

:::warning
Treat the numbers in these tables as upper bounds, not budgets. The same heap also holds the engine itself, textures, resampling and render buffers, and any transient copies made while you append data, so the practical ceiling is meaningfully lower than the arithmetic suggests. Measure your own workload rather than sizing to these numbers.
:::

If you are near the limit, it is worth checking first whether you need the data resident at all. [Performance Tips and Tricks](/2d-charts/performance-tips/performance-tips-and-tricks/) covers data-reduction options that often remove the need for a bigger heap entirely.

## Advantages of wasm64 {#advantages}

* **Four times the heap ceiling**, 4 GiB to 16 GiB, which is the entire point.
* **No API changes.** Data series, series types and every other API behave identically. You set one flag; nothing else in your code changes.
* **Automatic fallback.** With `EUseWasm64.Auto`, browsers that support Memory64 get the 64-bit engine and everything else transparently gets the 32-bit one. There is no need to branch in application code.
* **SIMD is included.** The wasm64 build is compiled with SIMD, so you are not trading vectorisation away for address space.

## Disadvantages of wasm64 {#disadvantages}

* **Slower per operation, by roughly 10%.** Our own testing measured under 10%, and some workloads showed no difference. Elsewhere, the Emscripten benchmarks under V8 [averaged about 10%](https://github.com/WebAssembly/memory64/issues/31), and [SpiderMonkey reports rare cases up to 2×](https://spidermonkey.dev/blog/2025/01/15/is-memory64-actually-worth-using.html). Most of the cost is bounds checks that wasm32 can skip. **Benchmark your own scenario**, and don't enable wasm64 for speed.
* **Narrower browser support.** Chromium 133+ and Firefox 134+ have it; Safari does not. Ensure you serve all the `*.wasm` binaries, so SciChart can detect what your browser supports and fall back.
* **An extra binary to deploy.** `scichart-64.wasm` is a separate, non-interchangeable file. It is **not** contained within `scichart.wasm`, and a missing one is the most common cause of a wasm64 load failure.

## How wasm64 interacts with SIMD

SciChart ships **one** wasm64 binary and it is built with SIMD. There is no non-SIMD wasm64 variant. That produces one rule worth internalising:

:::warning
**No SIMD means no wasm64.** If SIMD is not in effect, SciChart loads a wasm32 binary regardless of `useWasm64` — *including* `EUseWasm64.Always`. Setting `useWasmSimd = EUseWasmSimd.Never` together with `useWasm64 = EUseWasm64.Always` silently gives you the 32-bit engine and the 4 GiB limit.
:::

The full resolution, combining [`SciChartDefaults.useWasmSimd`](/2d-charts/surface/deploying-wasm/) and `SciChartDefaults.useWasm64`:

| `useWasmSimd` | `useWasm64` | Binary loaded |
|---|---|---|
| `Never` | anything, including `Always` | `scichart-nosimd.wasm` (wasm32, 4 GiB) |
| `Always` or `Auto` on a SIMD browser | `Never` (default) | `scichart.wasm` (wasm32, 4 GiB) |
| `Always` or `Auto` on a SIMD browser | `Auto` | `scichart-64.wasm` if Memory64 is supported, else `scichart.wasm` |
| `Always` or `Auto` on a SIMD browser | `Always` | `scichart-64.wasm`, or a load error if unsupported |
| `Auto` on a non-SIMD browser | anything | `scichart-nosimd.wasm` (wasm32, 4 GiB) |

`FeatureDetectionHelper.supportsWasm64()` reflects this: it returns `true` only when **both** Memory64 and SIMD are available. Memory64 support is a strict subset of SIMD support — Safari has SIMD but not Memory64 — so the two checks are never redundant.

```ts
import { FeatureDetectionHelper } from "scichart";

FeatureDetectionHelper.supportsWasmSIMD(); // SIMD alone
FeatureDetectionHelper.supportsWasm64();   // Memory64 AND SIMD
```

Both results are cached after the first call.

## Enabling 64-bit mode

Set `SciChartDefaults.useWasm64` **before creating any chart**, since the value is read when the engine loads:

```ts
import { SciChartDefaults, EUseWasm64, SciChartSurface } from "scichart";

// Use wasm64 where the browser supports it, wasm32 everywhere else
SciChartDefaults.useWasm64 = EUseWasm64.Auto;

const { sciChartSurface, wasmContext } = await SciChartSurface.create("scichart-div-id");
```

### The three `EUseWasm64` values

| Value | Behaviour | Use when |
|---|---|---|
| `EUseWasm64.Never` | Always wasm32. **The default.** | You are not near the 4 GiB limit. |
| `EUseWasm64.Auto` | wasm64 where Memory64 + SIMD are supported, wasm32 otherwise. | Recommended whenever you want wasm64 at all. |
| `EUseWasm64.Always` | wasm64 unconditionally, with no fallback. | You control the runtime (kiosk, Electron, a pinned browser) and know Memory64 + SIMD are present. |

:::warning
`EUseWasm64.Always` skips feature detection entirely. On a browser without Memory64 the chart fails to load rather than degrading — a deliberate trade, but only sound where you own the environment. Prefer `Auto` for anything served to the public internet.
:::

### Deploying the binaries

wasm64 needs `scichart-64.wasm` served alongside the standard binaries. The modular side modules follow the same suffix — `scichart-data-64.wasm` and `scichart-charting3d-64.wasm` — and a module's variant must match the core's, so do not mix them.

Copying the whole `_wasm` directory covers every variant at once and needs no updating when one is added:

```js
new CopyPlugin({
    patterns: [{ from: "node_modules/scichart/_wasm/", to: "" }]
});
```

The wasm64 build also has a JavaScript loader. Whether you need to serve it depends on how you load SciChart:

| How you load SciChart | The wasm64 loader | What to serve |
|---|---|---|
| npm package with a bundler (webpack, Vite, Rollup, esbuild…) | Bundled with your app like the rest of the library, as a separate chunk that loads only when wasm64 is used | Only the `.wasm` binaries |
| `index.min.js` / `index.min.mjs` from jsDelivr | `index-64.min.js` / `index-64.min.mjs`, next to the bundle on the CDN | Nothing extra: the bundle fetches it from jsDelivr |
| `index.min.js` / `index.min.mjs`, self-hosted | `index-64.min.js` / `index-64.min.mjs` | That file, **from the same folder as the bundle**, as well as the `.wasm` binaries |

The browser bundle fetches `index-64.min.js` (or `index-64.min.mjs` for `index.min.mjs`) from its own folder, and only when wasm64 is used. Both files are in the `scichart` npm package next to `index.min.js`. In 6.0.19 they were called `scichart.browser.wasm64.js` / `.mjs`: if you copied them under that name, copy `index-64.min.js` / `.mjs` instead. You can also include it yourself with a `<script>` tag after `index.min.js`. The bundle then uses that copy and doesn't fetch it again:

```html
<script src="scichart/index.min.js" crossorigin="anonymous"></script>
<script src="scichart/index-64.min.js" crossorigin="anonymous"></script>
```

If `index-64.min.js` can't be loaded, what happens depends on `useWasm64`:

* **`EUseWasm64.Auto`:** SciChart logs a warning and uses the 32-bit engine, so your charts still work, without wasm64.
* **`EUseWasm64.Always`:** creating a chart fails.

Both report the missing file:

:::warning
SciChart: could not load the wasm64 loader. With index.min.js, serve index-64.min.js beside it (.mjs for .mjs). With a bundler, deploy its wasm64 chunk.
:::

Serve the file, or set `SciChartDefaults.useWasm64 = EUseWasm64.Never` to use the 32-bit engine without the warning.

### Configuring URLs

`SciChartSurface.configure({ wasmUrl })` needs no wasm64-specific change: the `-64` variant is derived from it by inserting `-64` before the extension.

```ts
// scichart.wasm for wasm32, and scichart-64.wasm derived automatically for wasm64
SciChartSurface.configure({ wasmUrl: "/wasm/scichart.wasm" });
```

Override the derivation with `wasm64Url` when the 64-bit binary lives somewhere else:

```ts
SciChartSurface.configure({
    wasmUrl: "/wasm/scichart.wasm",
    wasm64Url: "https://my-cdn.example.com/scichart-64.wasm"
});
```

The equivalent knob for the non-SIMD fallback is `wasmNoSimdUrl`. See [Deploying Wasm (WebAssembly) with your app](/2d-charts/surface/deploying-wasm/) for the full picture.

### Preloading

`preloadWasm()` downloads and compiles the engine before the first chart is created, so that work is off the chart's startup time. It defaults to whichever variant your settings resolve to, so set `useWasm64` (and `SciChartSurface.configure()`, if you use it) first and it follows:

```ts
import { SciChartDefaults, EUseWasm64, preloadWasm } from "scichart";

SciChartDefaults.useWasm64 = EUseWasm64.Auto;
preloadWasm(); // starts downloading scichart-64.wasm or scichart.wasm, as resolved
```

Call it as early as you can, in your app's entry point rather than next to the chart, so the download runs while the rest of your app loads. You don't need to `await` it: the first `SciChartSurface.create()` or `createSingle()` picks up the same download, and later calls reuse the compiled module.

:::tip
Avoid a `<link rel="preload">` hint for the core when `useWasm64` is `Auto`: which file loads is only decided in the browser, and `preloadWasm()` makes that decision for you. See [Startup Time Optimizations](/2d-charts/performance-tips/performance-tips-and-tricks/#5-startup-time-optimizations) for more ways to shorten startup.
:::

## Verifying which engine loaded

`SciChartSurface.debugWasmWebGPU()` reports the resolved engine, including whether wasm64 is in use:

```ts
import { SciChartSurface, Logger } from "scichart";

Logger.enableLog = true; // also enables the one-line "WASM engine: ..." log

const { wasm64, simd, webGpu, details } = SciChartSurface.debugWasmWebGPU();
console.log(wasm64 ? "wasm64 (Memory64)" : "wasm32", "| SIMD:", simd);
```

Call it **after** setting `SciChartDefaults`, since it reports the decision those settings produce. With `Logger.enableLog = true` SciChart also logs which binary it selected, and re-logs if the answer changes between chart creations.

## Troubleshooting

If `scichart-64.wasm` can't be loaded, creating a chart fails, in `Auto` as well as `Always`, with:

:::warning
SciChart: could not load the wasm64 engine. Serve scichart-64.wasm beside scichart.wasm, from the same version, or set SciChartDefaults.useWasm64 = EUseWasm64.Never.
:::

The original error is logged to the console first.

By far the most common cause is a **404 on `scichart-64.wasm`**, because it was not added to the deployment copy step. Copying the whole `_wasm` directory, as above, avoids the problem permanently.

#### See Also

##### The SciChartSurface

* [Deploying Wasm (WebAssembly) with your app](/2d-charts/surface/deploying-wasm/)
* [WebGPU and WebGL Renderers](/2d-charts/surface/webgpu-and-webgl-renderers/)
* [SciChartSurface.create() vs. createSingle()](/2d-charts/surface/new-scichart-surface/)

##### Performance

* [Performance Tips and Tricks](/2d-charts/performance-tips/performance-tips-and-tricks/)
* [Memory Best Practices](/2d-charts/performance-tips/memory-best-practices/)

##### What's New

* [What's New in SciChart.js SDK v6.0](/whats-new/sdk-6.0/)

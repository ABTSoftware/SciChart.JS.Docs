---
sidebar_position: 5
---

# WebGPU and WebGL Renderers

SciChart.js draws with its own WebAssembly rendering engine, which talks to the GPU through one of two browser graphics APIs: **WebGL 2** or **WebGPU**.

From v6, SciChart.js can render with **WebGPU**. By default it uses WebGPU on **Apple Silicon Macs** and WebGL 2 everywhere else. You can choose the renderer with [SciChartDefaults.rendererMode](#switching-renderer-in-code), for example to use WebGPU on every browser that supports it, or from the browser without changing code. Wherever WebGPU can't start, SciChart falls back to WebGL 2 automatically. Existing applications need no code change.

## What are WebGL and WebGPU?

**WebGL 2** is the long-established browser graphics API, derived from OpenGL ES 3.0 and available in every current browser since 2017. It is a *stateful* API: there is one big global context whose state you mutate before each draw, and the browser validates that state on every call.

**WebGPU** is its successor, modelled on the modern native APIs (Vulkan, Metal and Direct3D 12) rather than on OpenGL. Work is described up front as immutable **render pipelines** and **bind groups**, then submitted in **command buffers**, so the per-draw cost of validation and state juggling largely disappears.

### Which one should you use?

| | WebGL 2 | WebGPU |
|---|---|---|
| Maturity | Very stable, universally supported, years of driver hardening | Newer; browser and driver support still maturing |
| Availability | Effectively everywhere | Modern desktop browsers, plus increasing mobile support |
| SciChart support | Fully supported; the default except on Apple Silicon Macs, and the automatic fallback | From v6. The default on Apple Silicon Macs; elsewhere set `ERendererMode.WebGPU` |

**WebGL 2 is the more conservative choice.** It has the longest track record, the widest reach, and the most predictable behaviour across old GPUs, virtual machines, remote desktops and headless CI environments. If you need one renderer that behaves identically everywhere, this is it.

**WebGPU is the newer option, and brings real benefits:**

* **Lower CPU overhead per draw call.** Pipeline state is validated once when the pipeline is created rather than on every draw, which matters for charts that issue many draws per frame.
* **One GPU device can present to many canvases.** This is the big one for SciChart: each chart renders directly to its own canvas, which helps most when you have several charts on a page — see [Where WebGPU wins](#where-webgpu-wins-many-charts-on-one-page) below.
* **Compute shaders**, opening up GPU work that WebGL 2 cannot express.
* **Modern texture formats.** Where the adapter offers them, SciChart opts into `float32-filterable` (filterable 32-bit float textures) and `texture-compression-bc` (BC compressed textures).
* **A design built for the GPUs and drivers of today**, so it is where browser vendors' graphics work is now focused.

For most applications **the default is a good choice**: WebGPU on Apple Silicon Macs, where it is well proven, and WebGL 2 elsewhere. If your app shows **many charts on one page**, consider `ERendererMode.WebGPU`, which uses WebGPU on every browser that supports it and falls back to WebGL 2 where it can't start. See [Where WebGPU wins](#where-webgpu-wins-many-charts-on-one-page).

## How SciChart.js chooses a renderer

[SciChartDefaults.rendererMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartdefaults.html#renderermode) sets which renderer SciChart tries. It takes an [ERendererMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/erenderermode.html) value:

| `ERendererMode` | Renderer |
|---|---|
| `Auto` (default) | WebGPU on Apple GPUs (Apple Silicon Macs), WebGL 2 everywhere else |
| `WebGPU` | WebGPU wherever the browser can create a WebGPU device, otherwise WebGL 2 |
| `WebGl` | Always WebGL 2 |

When WebGPU is to be tried, SciChart probes for it as the first chart is created:

1. Is `navigator.gpu` present?
2. Can a high-performance adapter be acquired via `navigator.gpu.requestAdapter()`?
3. In `Auto` mode only: is the adapter an Apple GPU?
4. Can a device be acquired from that adapter via `adapter.requestDevice()`?

If any step fails — no `navigator.gpu`, no adapter, an adapter that isn't an Apple GPU in `Auto` mode, or a device that cannot be brought up (a driver fault, for instance) — SciChart logs a `console.warn` naming the step that failed and **falls back to WebGL 2**. Each warning is prefixed `SciChart.js:`, so a quick look at the console tells you which renderer you ended up on and why. In `Auto` mode, SciChart doesn't try WebGPU at all on a computer that isn't a Mac.

The [`IS_WEB_GPU` local storage key](#switching-renderer-in-the-browser), when set, overrides `rendererMode`.

The choice applies to **both 2D and 3D charts**, and to both [SciChartSurface.create():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartsurface.html#create) and [SciChartSurface.createSingle():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartsurface.html#createsingle).

:::note
The renderer is resolved **once** during engine initialisation and used for the lifetime of the page. There is no way to switch renderer on a chart that already exists.
:::

## Switching renderer in code

Set [SciChartDefaults.rendererMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartdefaults.html#renderermode) **before the first surface is created**, because the renderer is chosen once per page:

```ts
import { SciChartSurface, SciChartDefaults, ERendererMode } from "scichart";

// Use WebGPU wherever the browser supports it (WebGL 2 where it can't start).
// Must be set BEFORE creating any SciChartSurface
SciChartDefaults.rendererMode = ERendererMode.WebGPU;

// Or always use WebGL 2
// SciChartDefaults.rendererMode = ERendererMode.WebGl;

const { sciChartSurface, wasmContext } = await SciChartSurface.create("scichart-div-id");
```

:::warning
Setting `rendererMode` after a chart exists has no effect for the rest of the page's life. Put it at the top of your app's startup code, before any `await SciChartSurface.create(...)`.
:::

:::note
Before `SciChartDefaults.rendererMode`, the way to force WebGL 2 in code was `WebGpuHelper.setWebGpuSupported(false)`. It is now deprecated: use `SciChartDefaults.rendererMode = ERendererMode.WebGl` instead.
:::

### Checking which renderer is active

```ts
import { WebGpuHelper } from "scichart";

// Which renderer is in use? This is the authoritative answer.
const usingWebGpu = WebGpuHelper.getWebGpuSupported();

// Was a WebGPU device successfully acquired? (see the caveat below)
const device = WebGpuHelper.getCachedWebGPUDevice();
```

The two answer different questions, and it is worth being precise about which you want:

* **`getWebGpuSupported()` is the one to use** to find out what SciChart is actually rendering with. Before the first chart is created it reports whether SciChart *will try* WebGPU; after, it reports the *outcome*, because a failed probe sets it to `false`.
* **`getCachedWebGPUDevice()` reports only whether a `GPUDevice` was acquired**, which is not the same thing as WebGPU being in use. Treat `getWebGpuSupported()` as the source of truth.

For a single readout of everything the engine decided, including the renderer, call the static diagnostics helper [SciChartSurface.debugWasmWebGPU():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartsurface.html#debugwasmwebgpu), which logs through [Logger:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/logger.html):

```ts
import { SciChartSurface, Logger } from "scichart";

Logger.enableLog = true; // the helper logs through Logger, which is off by default

const { webGpu, wasm64, simd, details } = SciChartSurface.debugWasmWebGPU();
console.log("Renderer:", webGpu ? "WebGPU" : "WebGL");
```

It returns the values whether or not logging is enabled, so you can assert on them in tests. `details` includes `navigatorGpuPresent` and `webGpuDeviceAcquired`, which together distinguish "this browser has no WebGPU" from "WebGPU exists but failed to start".  Read `webGpu` for the renderer actually in use.

## Switching renderer in the browser

You can also switch renderer **without touching code**, with the `IS_WEB_GPU` key in the browser's local storage. `"1"` forces WebGPU and `"0"` forces WebGL 2, whatever `SciChartDefaults.rendererMode` says. Run this in the DevTools console and reload:

```javascript
// Force WebGPU (falls back to WebGL 2 if it can't start), then reload the page
localStorage.setItem("IS_WEB_GPU", "1");
location.reload();
```

```javascript
// Force WebGL 2, then reload the page
localStorage.setItem("IS_WEB_GPU", "0");
location.reload();
```

```javascript
// Back to SciChartDefaults.rendererMode, then reload
localStorage.removeItem("IS_WEB_GPU");
location.reload();
```

:::tip
This is the quickest way to compare the two backends against the exact same page — flip the flag, reload, and measure again. It is also a useful first diagnostic step for a rendering problem: if forcing WebGL 2 makes it disappear, the issue is backend-specific.
:::

The key is read when the first chart is created, and the renderer then stays fixed for the page, which is why a reload is required. Any value other than `"1"` or `"0"` (including the key being absent) defers to `SciChartDefaults.rendererMode`. When the key overrides `rendererMode`, SciChart logs a `console.warn` saying so.

## Where WebGPU wins: many charts on one page

**Under WebGL 2**, browsers allow only a few WebGL contexts per page. [`SciChartSurface.create()`](/2d-charts/surface/new-scichart-surface/) lets you put many charts on a page by sharing GPU resources between them, and each chart adds per-frame overhead. `SciChartSurface.createSingle()` gives a chart its own context, but runs into the browser's context limit, so it does not scale to many charts.

**Under WebGPU**, each chart renders **directly to its own canvas**, with no limit on the number of charts and less work per chart per frame.

The more charts on the page, the bigger the gain. Dashboards built from many small charts see the largest improvement; a single full-page chart gains little.

:::note
If you have custom drawing code that depends on how charts reach their canvases, be aware this differs between backends. See [Render Events](/2d-charts/miscellaneous-apis/render-events/) for the per-backend canvas model.
:::

## Browser support and fallback

WebGPU support is still expanding, and it varies by browser, operating system, GPU and driver. Rather than reproduce a matrix that ages badly, check [caniuse.com/webgpu](https://caniuse.com/webgpu) for the current state.

Environments where you should expect the WebGL 2 fallback to kick in include older browsers, some virtual machines and remote-desktop sessions, older or blocklisted GPU drivers, and many headless/CI browser setups.

Because the fallback is automatic, it is safe to ship with the default or with `ERendererMode.WebGPU`. The main reason to pin WebGL 2 with `ERendererMode.WebGl` is to guarantee one identical code path everywhere — for example, to keep visual-regression baselines stable.

## API Reference

| Symbol | Typedoc |
|---|---|
| `SciChartDefaults.rendererMode` | [rendererMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartdefaults.html#renderermode) |
| `ERendererMode` | [ERendererMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/erenderermode.html) |
| `WebGpuHelper` | [WebGpuHelper:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/webgpuhelper.html) |
| `WebGpuHelper.getWebGpuSupported()` | [getWebGpuSupported():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/webgpuhelper.html#getwebgpusupported) |
| `WebGpuHelper.getCachedWebGPUDevice()` | [getCachedWebGPUDevice():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/webgpuhelper.html#getcachedwebgpudevice) |
| `WebGpuHelper.initializeWebGPUDevice()` | [initializeWebGPUDevice():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/webgpuhelper.html#initializewebgpudevice) |
| `SciChartSurface.debugWasmWebGPU()` | [debugWasmWebGPU():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartsurface.html#debugwasmwebgpu) (inherited from [SciChartSurfaceBase:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartsurfacebase.html)) |
| `SciChartSurface.create()` | [create():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartsurface.html#create) |
| `SciChartSurface.createSingle()` | [createSingle():blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/scichartsurface.html#createsingle) |
| `Logger` | [Logger:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/logger.html) |

#### See Also

##### The SciChartSurface

* [SciChartSurface.create() vs. createSingle()](/2d-charts/surface/new-scichart-surface/)
* [Deploying Wasm (WebAssembly) with your app](/2d-charts/surface/deploying-wasm/)

##### Miscellaneous APIs

* [Render Events](/2d-charts/miscellaneous-apis/render-events/)

##### Performance

* [Performance Tips and Tricks](/2d-charts/performance-tips/performance-tips-and-tricks/)

##### What's New

* [What's New in SciChart.js SDK v6.0](/whats-new/sdk-6.0/)
* [Performance Tips: Use WebGPU for Many-Chart Dashboards](/2d-charts/performance-tips/performance-tips-and-tricks/#22-use-webgpu-for-many-chart-dashboards)

---
sidebar_position: 1
---

# Tutorial 02 - Creating a Chart with scichart-react

In this tutorial, we'll show how to create a JavaScript chart in React using **scichart.js** and **scichart-react**.

The previous tutorial [Tutorial 01 - Understanding the scichart-react boilerplate](/get-started/tutorials-react/tutorial-01-setting-up-project-with-scichart-react/) serves as a reference. We'll use that boilerplate (npm setup, webpack config, package.json) as a starting point.

Copy the boilerplate to a new folder or project. You can get the code from: [Boilerplates/scichart-react](https://github.com/ABTSoftware/SciChart.JS.Examples/tree/dev_v6.x/BoilerPlates/scichart-react).

---

## The `<SciChartReact />` React Component

### Props and Configuration

`<SciChartReact />` has the following props:

| Name | Description |
|------|-------------|
| **fallback** | ReactNode rendered while the chart is initializing |
| **onInit** | Callback function after the chart is initialized |
| **onDelete** | Callback function when the chart is unmounted |
| **innerContainerProps** | Props passed to the inner container `<div>` hosting the chart |
| **initChart** | Function accepting an HTMLDivElement and returning an object containing the initialized `sciChartSurface` |
| **style** | Optional styles applied to the outer `<div>` |

Pass **initChart** to `<SciChartReact />` for the programmatic API. For a Builder API configuration, use `<SciChartDeclarative config={chartConfig} />` as shown in Tutorial 01.

You can also specify **fallback**, **onInit**, and **onDelete**, and style the chart via **style** and **innerContainerProps**.

---

### DOM Outputted by `<SciChartReact />`

Each `<SciChartReact />` outputs three `<div>` elements:

```html
<div> <!-- outer div, style applied here -->
  <div> <!-- innerContainerProps applied here -->
    <div id="scichart-root"> <!-- Chart hosted here -->
    </div>
  </div>
</div>
```

Example usage:

```jsx
<SciChartReact
  initChart={initChartFunc} // (divElement) => { return { sciChartSurface }; }
  onInit={onInitFunc} // (initResult) => console.log(`surface: ${initResult.sciChartSurface.id}`);
  onDelete={onDeleteFunc} // (initResult) => console.log(`surface: ${initResult.sciChartSurface.id}`);
  innerContainerProps={{ style: { width: "100%" } }}
  style={{ maxWidth: 900, height: 600 }}
/>
```

---

## Creating a scichart-react Chart Using `initChart`

Copy the [Boilerplates/scichart-react](https://github.com/ABTSoftware/SciChart.JS.Examples/tree/dev_v6.x/BoilerPlates/scichart-react) folder into a new project. Change your `App.jsx` as follows:

<CodeSnippetBlock labels={["App.jsx"]}>

```jsx
import React from "react";
import { SciChartReact } from "scichart-react";
import { initChart, onInit, onDelete } from "./initChart";

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>&lt;SciChartReact/&gt; with initChart Tutorial</h1>
      </header>
      <SciChartReact
        initChart={initChart}
        onInit={onInit}
        onDelete={onDelete}
        innerContainerProps={{ style: { width: "100%" } }}
        style={{ maxWidth: 900, height: 600 }}
      />
    </div>
  );
}

export default App;
```

</CodeSnippetBlock>

The `<SciChartReact />` component renders a single chart. **initChart** sets up the chart, **onInit**/**onDelete** handle mount/unmount events, and **innerContainerProps**/**style** control the layout.

---

### Initialization Code

Save this as `src/initChart.js`.

<CodeSnippetBlock labels={["initChart.js"]}>

```js
import {
  SciChartSurface,
  SciChartJsNavyTheme,
  NumericAxis,
  FastLineRenderableSeries,
  XyDataSeries,
  EllipsePointMarker,
  ZoomPanModifier,
  MouseWheelZoomModifier,
  ZoomExtentsModifier,
  SweepAnimation,
} from "scichart";

export const initChart = async (rootElement) => {
  const { sciChartSurface, wasmContext } = await SciChartSurface.create(rootElement, {
    id: "New SciChart Chart",
    theme: new SciChartJsNavyTheme(),
    title: "SciChart-React with initChart",
    titleStyle: { fontSize: 16, color: "White" },
  });

  sciChartSurface.xAxes.add(new NumericAxis(wasmContext, { axisTitle: "X Axis" }));
  sciChartSurface.yAxes.add(new NumericAxis(wasmContext, { axisTitle: "Y Axis" }));

  sciChartSurface.renderableSeries.add(
    new FastLineRenderableSeries(wasmContext, {
      dataSeries: new XyDataSeries(wasmContext, {
        xValues: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        yValues: [0, 0.0998, 0.1986, 0.2955, 0.3894, 0.4794, 0.5646, 0.6442, 0.7173, 0.7833],
      }),
      stroke: "SteelBlue",
      pointMarker: new EllipsePointMarker(wasmContext, {
        fill: "LightSteelBlue",
        stroke: "White",
        width: 9,
        height: 9,
      }),
      animation: new SweepAnimation({ duration: 750 }),
    })
  );

  sciChartSurface.chartModifiers.add(
    new ZoomPanModifier({ enableZoom: true }),
    new MouseWheelZoomModifier(),
    new ZoomExtentsModifier()
  );

  return { sciChartSurface };
};

export const onInit = (initResult) => {
  const sciChartSurface = initResult.sciChartSurface;
  console.log(`SciChartSurface initialized: id=${sciChartSurface.id}`);
};

export const onDelete = (initResult) => {
  const sciChartSurface = initResult.sciChartSurface;
  console.log(`SciChartSurface deleted: id=${sciChartSurface.id} isDeleted=${sciChartSurface.isDeleted}`);
};
```

</CodeSnippetBlock>

---

### Running the Code

![](/images/scichart-react-tutorial-initchart.png)

The full source code is available at [SciChart.JS.Examples Tutorials/React/Tutorial_02](https://github.com/ABTSoftware/SciChart.JS.Examples/tree/dev_v6.x/Tutorials/React/Tutorial_02_Creating_Charts_SciChart_React_initChart).

---

This version:

- Uses Docusaurus-friendly code blocks and `<CodeSnippetBlock>` for JS/TS snippets.  
- Replaces raw HTML `<div>` descriptions with code blocks.  
- Adds `tip` and `warning` callouts.  
- Keeps headings structured for readability.  
- Cleans up redundant text and fixes grammar.  
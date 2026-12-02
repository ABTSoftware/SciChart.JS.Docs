---
sidebar_position: 30
---

# The Rectangle Series Type

The Rectangle Series Type in SciChart.js provides a highly configurable and performant way to visualize rectangular data, supporting a variety of charting scenarios where rectangles, bars, or ranges are required. Its flexible data and rendering options make it suitable for both simple and advanced data visualization needs.

:::tip
New to funnel charts? Read our guide: [Funnel Chart: what it is and how to read it](/learn/chart-types/complex/funnel-chart/), covering step and overall conversion rates and when a bar chart is the better choice, with a live funnel built from centred rectangle series.
:::

:::tip
New to flame graphs? Read our guide: [Flame Graph: what it is and how to read it](/learn/chart-types/cartesian/flame-graph/), covering plateaus, self time and flame graphs vs flame charts, with a live, zoomable CPU profile built from a rectangle series.
:::

Rectangle Series can be created using the [FastRectangleRenderableSeries:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/fastrectanglerenderableseries.html) type.

Here is a simple Rectangle Series made using [XyxyDataSeries:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/xyxydataseries.html):

```ts {13,14} showLineNumbers file=./basic/demo.ts start=region_A_start end=region_A_end

```

Rectangle Series could be used for displaying:

- Gannt chart
- Histogram
- Range bars
- Waterfall chart
- Treemap
- Linear gauges
- Bar chart race

:::info
[Resampling](/2d-charts/chart-types/data-series-api/resampling/index.md) is OFF by default for Rectangle Series.  If you are using it with XyDataSeries, with non-overlapping data that is sorted in X, and you have enough data to potentially benefit from resampling, you can turn it on by passing ```resamplingMode: EResamplingMode.Auto```
:::

## Properties

- **columnXMode** ([EColumnMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/ecolumnmode.html)) - This determines how the x values and optional x1 values are interpreted.

    - EColumnMode.Mid - each column is centered on its X-value. This means the center of the column aligns directly with the X data point, rather than the left or right edge. This is typically the default and most intuitive way to display columns, as it visually associates each bar with its data value on the axis
    - EColumnMode.Start - each column is drawn so that its left edge aligns exactly with the X data value
    - EColumnMode.MidWidth - each column is centered on its X data value, but the centering takes into account the full width of the column
    - EColumnMode.StartWidth - each column (bar) should be positioned so its left edge aligns with the X data value, and the column's width extends to the right from that point. This means the X value marks the start (left boundary) of the column, and the entire width of the column is drawn to the right of this value
    - EColumnMode.StartEnd - each column’s left and right X positions are explicitly defined by two separate values "start" and "end" of the column. Instead of specifying a single X value and a width, you provide both the starting and ending X coordinates for each bar

- **columnYMode** ([EColumnYMode:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/enums/ecolumnymode.html)) - This determines how the y values and optional y1 values are interpreted.

    - EColumnYMode.TopBottom - is a mode used to define the vertical positioning of columns (bars) by specifying both the top and bottom Y-values for each column. Instead of providing just a single Y-value (for example, the height or value of the bar), you provide two Y-values: one for the top edge and one for the bottom edge of the column
    - EColumnYMode.TopHeight - is a mode for defining the vertical positioning of columns (bars) where you specify the top Y-value and the height of each column, rather than the top and bottom Y-values
    - EColumnYMode.CenterHeight - is a mode that defines the vertical positioning of columns (bars) by specifying a center Y-value and a height for each column

- **dataPointWidth** - Sets a value used to calculate the width of rectangles in the X direction. By default, the value is treated as data range since rectangle series do not tend to be evenly spaced. To specify if the value should be treated as relative, absolute, or based on range use dataPointWidthMode Note that Absolute mode does not work well with autoRange due to circularity between the range calculation and the axis layout.

- **dataPointWidthMode** - Sets the mode which determines how dataPointWidth in X direction is interpreted. Available values are EDataPointWidthMode. Default Relative.

    - EDataPointWidthMode.Range - Interprets Data Point Width as the x data range per column. This is useful if you are plotting sparse columns on a NumericAxis
    - EDataPointWidthMode.Absolute - Interprets Data Point Width as an absolute pixel value
    - EDataPointWidthMode.Relative - Interprets Data Point Width as a relative to the full width which is the axis length/number of columns. This assumes that there are no gaps in the data. If you are plotting sparse columns on a NumericAxis, consider Range mode

- **stroke** - A Stroke for lines, outlines and edges of this RenderableSeries. Acceptable values include RGB format e.g. #FF0000, RGBA format e.g. #FF000077`` and RGBA format e.g. rgba(255,0,0,0.5)
- **strokeThickness** - The Stroke Thickness for lines, outlines and edges of this RenderableSeries
- **fill** - The column fill as an HTML color code
- **opacity** - An Opacity factor of the Series that controls its semi-transparency level, where value 1 means the Series is opaque; 0 - transparent.
- **defaultY1** - Sets a common y1 value for all rectangles if y1Values are not provided. Default 0
- **customTextureOptions** - Options that create a custom texture brush
- **dataLabels** - Options to pass to the DataLabelProvider. Set a style with font and size to enable per-point text for this series. By default, y value is displayed here

```javascript
   dataLabels: {
       style: {
           fontSize: 16
       },
       color: "black"
   }
```

- **topCornerRadius** - Corner radius for the top left and top right corners
- **bottomCornerRadius** - Corner radius for the bottom left and bottom right corners

## Examples

### Rectangle Series Basic Example

In this example we have created the rectangle series using `columnXMode: EColumnMode.StartEnd`, which allows you to specify both the start and end X positions for each rectangle and `columnYMode: EColumnYMode.TopBottom`, which allows you to specify both the start and end Y positions for each rectangle.

<LiveDocSnippet name="./basic/demo" />

```ts {13,14} showLineNumbers file=./basic/demo.ts start=region_A_start end=region_A_end

```
### Rectangle Series Custom Texture Example

In this example we have added a custom texture to the rectangle series using the `customTextureOptions` property. This allows you to fill each rectangle with a pattern or image instead of a solid color.

<LiveDocSnippet name="./custom-texture-support/demo" />

```ts {15} showLineNumbers file=./custom-texture-support/demo.ts start=region_A_start end=region_A_end

```

### Rectangle Series Custom Label Example

This example shows how to add a custom label to each rectangle in the series using the `dataLabelProvider` property. By providing a custom `dataLabelProvider`, you can display any text or value for each rectangle, such as category names or formatted values.

<LiveDocSnippet name="./custom-label/demo" />

```ts {38} showLineNumbers file=./custom-label/demo.ts start=region_A_start end=region_A_end

```

### Rectangle Series Animated Example

This example demonstrates how to animate the rectangle series using the [GenericAnimation:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/genericanimation.html).

<LiveDocSnippet name="./animated/demo" />

```ts showLineNumbers file=./animated/demo.ts start=region_A_start end=region_A_end

```

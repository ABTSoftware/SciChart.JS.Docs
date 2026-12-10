---
sidebar_position: 1.5
---

# The TableDataSeries

A [TableDataSeries:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/tabledataseries.html) stores **one shared X column plus any number of named columns**. Numeric columns hold Y values, and string columns hold text. Use it when:

* **Many series share the same X values,** for example several sensors sampled at the same times. You store X once instead of once per series, and every line draws from the same data series.
* **You want to draw a table or data grid** with [FastTextRenderableSeries](/2d-charts/chart-types/fast-text-renderable-series/), mixing text and numbers in one data series.
* **You want to work in rows** (append, insert or remove a row as an object keyed by column name) as well as in columns.

`TableDataSeries` replaces `XyNDataSeries`, which is kept as a deprecated alias.

## Creating a TableDataSeries

The constructor accepts two shapes. Pass one or the other: passing both `columns` and `yValuesArray` throws.

| Shape | Options | X values | Use it for |
|---|---|---|---|
| **Columnar** | `xValues`, `yValuesArray` (or `arrayCount`), optional `valueNames` | Your data, for example times | Several numeric series sharing real X values. This is the shape `XyNDataSeries` had |
| **Tabular** | `columns`, optional `xValues` | The row index `0, 1, 2…` by default | Tables and grids, string columns, and the row API |

:::info Tabular X values are row positions
In the tabular shape X is the row index. Inserting or removing rows renumbers X to `0, 1, 2…`, even if you passed your own `xValues`. If your X values are real data, use the columnar shape.
:::

### Plotting several columns against one X

In the columnar shape, `valueNames` names the columns. The default names are `"y"`, `"y1"`, `"y2"`… Each [FastLineRenderableSeries](/2d-charts/chart-types/fast-line-renderable-series/) picks its column with `yArrayFilter`, which takes a column name or index:

<CodeSnippetBlock labels={["TS"]}>
    ```ts showLineNumbers file=./MultiColumnLines/demo.ts start=region_A_start end=region_A_end

    ```

</CodeSnippetBlock>

This results in the following output:

<LiveDocSnippet maxWidth={"100%"} name="./MultiColumnLines/demo" />

`yArrayFilter` works the same way on other renderable series that draw one Y column. If the name doesn't match a column, the series falls back to the unfiltered data rather than throwing, so check the spelling if a line draws the wrong column.

Renderable series that share a `TableDataSeries` also share its resampling: when several series draw it at the same size and range, it is resampled once for all of them.

### Drawing a table with string and numeric columns

In the tabular shape, each entry of `columns` has a `name` and `values`. String and numeric columns can be mixed:

<CodeSnippetBlock labels={["TS"]}>
    ```ts showLineNumbers file=./TextGrid/demo.ts start=region_A_start end=region_A_end

    ```

</CodeSnippetBlock>

To draw it, add one [FastTextRenderableSeries](/2d-charts/chart-types/fast-text-renderable-series/) per column. `dataLabels.textField` picks the column, and `defaultY` (or `yField`, a numeric column) positions it. Here the X axis is vertical, so the rows run down the chart:

<CodeSnippetBlock labels={["TS"]}>
    ```ts showLineNumbers file=./TextGrid/demo.ts start=region_B_start end=region_B_end

    ```

</CodeSnippetBlock>

This results in the following output:

<LiveDocSnippet maxWidth={"100%"} name="./TextGrid/demo" />

## ITableDataSeriesOptions Construction Options

Besides the options below, `TableDataSeries` accepts the [IBaseDataSeriesOptions:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/interfaces/ibasedataseriesoptions.html) common to all data series, such as `dataSeriesName`, `fifoCapacity`, `valueNames` and `containsNaN`.

| Option | Shape | Description |
|---|---|---|
| `columns` | Tabular | The columns, as [ITableColumn](#itablecolumn-column-options) objects. All columns must have the same length |
| `xValues` | Both | X values. In the tabular shape they default to the row index |
| `yValuesArray` | Columnar | One array of Y values per column |
| `valueDataTypes` | Columnar | From v6.1. Float64 or Float32 storage per Y array. See [Memory and Float32 columns](#memory-and-float32-columns) |
| `resamplingModes` | Both | A resampling mode per numeric column, in `valueNames` order. Default: `EResamplingMode.Auto` |

<details>
<summary>The ITableDataSeriesOptions interface, with its TSDoc</summary>

```ts
/**
 * Options to pass to the {@link TableDataSeries} constructor.
 * @remarks Two construction shapes are accepted. They are mutually exclusive and the constructor
 * THROWS if both `columns` and `yValuesArray` are supplied:
 * - **tabular**: pass {@link columns} (numeric and/or string), optionally with {@link xValues} as the
 *   row positions.
 * - **columnar (the shape the deprecated `XyNDataSeries` name took)**: pass {@link yValuesArray} and/or
 *   {@link arrayCount}, with {@link xValues}.
 */
interface ITableDataSeriesOptions extends IBaseDataSeriesOptions {
    /** The columns of tabular data. All columns must have the same length (the row count). */
    columns?: ITableColumn[];
    /** Row positions on the X axis. Default: generated integer i per row */
    xValues?: NumberArray;
    /**
     * The array of Y-value arrays to pre-populate the DataSeries with. An alternative to {@link columns}
     * for a numeric-only series; you must supply this or `arrayCount`.
     */
    yValuesArray?: TNumericArray[];
    /** Per-column resampling modes, in `valueNames` order. Default: {@link EResamplingMode.Auto} for every column. */
    resamplingModes?: EResamplingMode[];
    /**
     * For the columnar shape ({@link yValuesArray}): the storage element type of each Y array, in
     * `valueNames` order. Default: inferred per array, {@link ENumericDataType.Float32} for a
     * `Float32Array`, else {@link ENumericDataType.Float64}. With {@link columns}, set
     * {@link ITableColumn.dataType} instead.
     */
    valueDataTypes?: ENumericDataType[];
}
```

</details>

## ITableColumn Column Options

| Property | Description |
|---|---|
| `name` | The column name. Renderable series, the row API and the read methods address the column by it |
| `values` | The values: numbers for a numeric column, strings for a string column. They are copied into the data series |
| `type` | Optional. What the values mean, as an [EColumnType](#ecolumntype-column-types). It also sets the default text format, and lets you declare an empty string column |
| `dataType` | Optional, numeric columns only, from v6.1. Float64 (the default) or Float32 storage. See [Memory and Float32 columns](#memory-and-float32-columns) |

<details>
<summary>The ITableColumn interface, with its TSDoc</summary>

```ts
/** A named column of tabular data. String columns are dictionary-encoded into native storage; numeric columns are stored in WASM vectors. */
interface ITableColumn {
    /** The name of the column. Used to address the column via {@link BaseDataSeries.getYValuesByName} (numeric) or {@link BaseDataSeries.getTextAt}/{@link BaseDataSeries.getStringValuesCopy} (string). */
    name: string;
    /**
     * The column values. A numeric column is stored as a WASM vector; a string column is encoded into a
     * native dictionary-backed store (see {@link StringColumnStore}).
     * @remarks Numeric columns are copied into WASM and are not aliased. String-column arrays are also
     * copied on the way in (encoded into codes) — the passed array is not aliased and safe to mutate afterwards.
     */
    values: TNumericArray | string[];
    /**
     * What the values MEAN — see {@link EColumnType}. Optional; when given it also DECIDES the
     * column's {@link EColumnStorage} via {@link storageForColumnType}, rather than the storage being
     * inferred from `typeof values[0]`.
     * @remarks That is what lets a string column be declared with `values: []`. Inference cannot see a
     * type in an empty array, so without a declared type an empty string column would be created as a
     * numeric one and every later text write would be lost — the reason consumers used to seed a
     * throwaway first row.
     * @remarks Declaring a type whose storage disagrees with the values supplied THROWS at construction.
     */
    type?: EColumnType;
    /**
     * The storage element type of a numeric column - see {@link ENumericDataType}. Optional: a
     * `Float32Array` of values makes it {@link ENumericDataType.Float32}, anything else
     * {@link ENumericDataType.Float64}. Ignored for string columns.
     * @remarks A Float32 column takes half the memory and keeps about 7 significant digits. It is
     * resampled to Float64 for drawing, so it draws and hit-tests like a Float64 column. Row
     * positions (X) are always Float64.
     */
    dataType?: ENumericDataType;
}
```

</details>

### EColumnType Column Types

`type` declares what a column's values mean. Every column is still stored as numbers or as strings, and the type decides which. For numeric columns it also sets the default format of a `FastTextRenderableSeries` label. A `numericFormat` you set on the label provider always wins.

| `EColumnType` | Stored as | Default label format |
|---|---|---|
| `Integer` | Numbers | No decimal places |
| `Decimal` | Numbers | 2 decimal places |
| `Currency` | Numbers | 2 decimal places |
| `Date` | Numbers | A date, `DD/MM/YYYY` |
| `Boolean` | Numbers (zero is false) | No decimal places |
| `String` | Strings | The text as it is |
| `List` | Strings (a delimited list) | The text as it is |

Without a `type`, a column's storage is inferred from its values. Declare the type for an **empty string column**: there is no value to infer it from, so it would be created as a numeric column. `getColumnType(name)` and `getColumnStorage(name)` return a column's declared type and its storage.

## TableDataSeries Row Methods

The tabular shape has a row API. Rows can be objects keyed by column name, or batches with one array per column:

<CodeSnippetBlock labels={["TS"]}>
    ```ts showLineNumbers file=./RowApi/demo.ts start=region_A_start end=region_A_end

    ```

</CodeSnippetBlock>

This results in the following output:

<LiveDocSnippet maxWidth={"100%"} name="./RowApi/demo" />

| Method | What it does |
|---|---|
| `appendRow(row)`, `appendRows(rows)` | Append rows given as objects. Every column must be present |
| `appendRange(columns)` | Append rows given column-wise: column name → array of values |
| `insertRow(index, row)`, `insertRows(index, rows)`, `insertRange(index, columns)` | Insert at a row index from `0` to `count() - 1`. To add at the end, append |
| `removeRow(index)`, `removeRows(start, count)` | Remove rows. Aliases of `removeAt` and `removeRange` |
| `deleteRowAtPosition(position)` | Remove the row whose X equals `position`, keeping gaps in sparse data instead of renumbering |
| `setColumnValues(name, values)` | Replace a whole column in place. The row count must not change |
| `getColumnValues(name)` | A copy of a column's values |
| `getValueAtX(name, x)` | The value of a column at the row whose X equals `x`, or `undefined` |
| `getTextAt(name, index)`, `getStringValuesCopy(name)` | Read a string column, one cell or all of it |
| `getYValuesByName(name)` | The native vector of a numeric column |

In the columnar shape, add data with the numeric methods shared by all data series: `appendN`, `appendRangeN`, `insertN` and `insertRangeN`, which take X values and one array per column. On a series that also has string columns, they leave the new string cells empty.

Every change redraws the charts that use the data series. `fifoCapacity` works as on other data series, see [DataSeries Realtime Updates](/2d-charts/chart-types/data-series-api/realtime-updates/).

## Memory and Float32 columns

Because X is stored once, a `TableDataSeries` with *N* numeric Float64 columns uses 8 × (*N* + 1) bytes per row, against 16 × *N* bytes for *N* separate `XyDataSeries`. For the largest number of points you can store, see [Larger Datasets with 64-bit WebAssembly](/2d-charts/surface/larger-datasets-with-wasm64/#how-much-more-data-can-you-load).

From SciChart.js v6.1, a numeric Y column can also be stored as **32-bit floats**, which halves its memory. Pass a `Float32Array`, or set `dataType: ENumericDataType.Float32` on the column (`valueDataTypes` in the columnar shape). A Float32 value keeps about 7 significant digits, and X values are always Float64. See [Storing Y values as Float32 in a TableDataSeries](/2d-charts/chart-types/data-series-api/data-series-api-overview/#storing-y-values-as-float32-in-a-tabledataseries).

String columns are dictionary-encoded: each row stores a 4-byte code, and each distinct string is stored once.

## Serialization

A `TableDataSeries` serializes with the [JSON builder API](/2d-charts/builder-api/charts-serialization-deserialization/) in the shape it was created in. In the tabular shape the columns come back numeric columns first, then string columns, so address columns by name, not by position.

## See also

* [DataSeries API Overview](/2d-charts/chart-types/data-series-api/data-series-api-overview/)
* [FastTextRenderableSeries](/2d-charts/chart-types/fast-text-renderable-series/)
* [Larger Datasets with 64-bit WebAssembly](/2d-charts/surface/larger-datasets-with-wasm64/)
* [TableDataSeries TypeDoc:blue_book:](https://www.scichart.com/documentation/js/current/typedoc/classes/tabledataseries.html)

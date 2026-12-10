import * as SciChart from "scichart";

async function tableDataSeriesTextGrid(divElementId) {
    const {
        SciChartSurface,
        NumericAxis,
        FastTextRenderableSeries,
        TableDataSeries,
        TextAnnotation,
        EColumnType,
        EAxisAlignment,
        EHorizontalAnchorPoint,
        EVerticalTextPosition,
        NumberRange,
        SciChartJsNavyTheme
    } = SciChart;

    // or for npm import { SciChartSurface, ... } from "scichart"

    const { sciChartSurface, wasmContext } = await SciChartSurface.create(divElementId, {
        theme: new SciChartJsNavyTheme()
    });

    // #region_A_start
    // Tabular shape: a list of named columns. String and numeric columns can be mixed,
    // and X defaults to the row index 0, 1, 2...
    const table = new TableDataSeries(wasmContext, {
        columns: [
            { name: "symbol", values: ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META"] },
            { name: "price", values: [227.48, 431.2, 138.25, 207.89, 175.98, 589.34], type: EColumnType.Currency },
            {
                name: "volume",
                values: [41_230_115, 18_002_410, 205_118_002, 37_440_900, 22_115_670, 11_902_311],
                type: EColumnType.Integer
            },
            { name: "change", values: [1.25, -0.42, 3.1, 0.08, -1.7, 2.35], type: EColumnType.Decimal }
        ]
    });
    // #region_A_end
    // #region_B_start
    // Rows run down the page: the X axis (row index) is vertical, with row 0 at the top.
    // The Y axis spreads the columns across. A horizontal Y axis increases right to left, so flip it
    sciChartSurface.xAxes.add(
        new NumericAxis(wasmContext, {
            axisAlignment: EAxisAlignment.Left,
            visibleRange: new NumberRange(-1.5, 6),
            isVisible: false
        })
    );
    sciChartSurface.yAxes.add(
        new NumericAxis(wasmContext, {
            axisAlignment: EAxisAlignment.Top,
            flippedCoordinates: true,
            visibleRange: new NumberRange(0, 4),
            isVisible: false
        })
    );

    // One FastTextRenderableSeries per column. dataLabels.textField picks the column,
    // and defaultY places it across the chart
    const columnNames = ["symbol", "price", "volume", "change"];
    columnNames.forEach((name, i) => {
        sciChartSurface.renderableSeries.add(
            new FastTextRenderableSeries(wasmContext, {
                dataSeries: table,
                defaultY: i + 0.5,
                dataLabels: {
                    textField: name,
                    verticalTextPosition: EVerticalTextPosition.Center,
                    style: { fontFamily: "Arial", fontSize: 16 },
                    color: "#FFFFFF"
                }
            })
        );
        // Column headers
        sciChartSurface.annotations.add(
            new TextAnnotation({
                x1: -1,
                y1: i + 0.5,
                text: name,
                fontSize: 16,
                fontWeight: "bold",
                textColor: "#50C7E0",
                horizontalAnchorPoint: EHorizontalAnchorPoint.Center
            })
        );
    });
    // #region_B_end
}

tableDataSeriesTextGrid("scichart-root");

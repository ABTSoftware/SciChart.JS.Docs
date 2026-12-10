import * as SciChart from "scichart";

async function tableDataSeriesRowApi(divElementId) {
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
        ECoordinateMode,
        EVerticalAnchorPoint,
        NumberRange,
        SciChartJsNavyTheme
    } = SciChart;

    // or for npm import { SciChartSurface, ... } from "scichart"

    const { sciChartSurface, wasmContext } = await SciChartSurface.create(divElementId, {
        theme: new SciChartJsNavyTheme()
    });

    // #region_A_start
    const tasks = new TableDataSeries(wasmContext, {
        columns: [
            { name: "task", values: ["Design", "Build"] },
            // type is optional when there are values to infer it from, but required for an empty column
            { name: "owner", values: ["Ana", "Ben"], type: EColumnType.String },
            { name: "hours", values: [12, 30], type: EColumnType.Integer }
        ]
    });

    // Append one row, or several, as objects keyed by column name
    tasks.appendRow({ task: "Test", owner: "Cara", hours: 8 });
    tasks.appendRows([
        { task: "Document", owner: "Dev", hours: 6 },
        { task: "Release", owner: "Ana", hours: 2 }
    ]);

    // Or append column-wise: one array per column
    tasks.appendRange({ task: ["Support"], owner: ["Ben"], hours: [10] });

    // Insert at a row index, and remove rows. Row positions (X) are renumbered 0, 1, 2...
    tasks.insertRow(1, { task: "Review", owner: "Cara", hours: 4 });
    tasks.removeRow(0);

    // Replace a whole column in place. The row count must not change
    tasks.setColumnValues("hours", [5, 32, 9, 6, 2, 12]);

    // Read values back
    const owners = tasks.getColumnValues("owner"); // ["Cara", "Ben", "Cara", "Dev", "Ana", "Ben"]
    const hoursOfRow2 = tasks.getValueAtX("hours", 2); // 9
    const taskOfRow2 = tasks.getTextAt("task", 2); // "Test"
    // #region_A_end

    // Draw the table, as in the text grid example above
    sciChartSurface.xAxes.add(
        new NumericAxis(wasmContext, {
            axisAlignment: EAxisAlignment.Left,
            visibleRange: new NumberRange(-1.5, 7),
            isVisible: false
        })
    );
    sciChartSurface.yAxes.add(
        new NumericAxis(wasmContext, {
            axisAlignment: EAxisAlignment.Top,
            flippedCoordinates: true,
            visibleRange: new NumberRange(0, 3),
            isVisible: false
        })
    );
    ["task", "owner", "hours"].forEach((name, i) => {
        sciChartSurface.renderableSeries.add(
            new FastTextRenderableSeries(wasmContext, {
                dataSeries: tasks,
                defaultY: i + 0.5,
                dataLabels: {
                    textField: name,
                    verticalTextPosition: EVerticalTextPosition.Center,
                    style: { fontFamily: "Arial", fontSize: 16 },
                    color: "#FFFFFF"
                }
            })
        );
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
    sciChartSurface.annotations.add(
        new TextAnnotation({
            xCoordinateMode: ECoordinateMode.Relative,
            yCoordinateMode: ECoordinateMode.Relative,
            x1: 1,
            y1: 0.5,
            horizontalAnchorPoint: EHorizontalAnchorPoint.Center,
            verticalAnchorPoint: EVerticalAnchorPoint.Bottom,
            text: `owners: ${owners.join(", ")} | row 2: ${taskOfRow2}, ${hoursOfRow2} h`,
            fontSize: 14,
            textColor: "#F48420"
        })
    );
}

tableDataSeriesRowApi("scichart-root");

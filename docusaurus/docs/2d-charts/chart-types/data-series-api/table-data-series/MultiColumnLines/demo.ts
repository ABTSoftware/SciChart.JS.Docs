import * as SciChart from "scichart";

async function tableDataSeriesLines(divElementId) {
    const {
        SciChartSurface,
        NumericAxis,
        FastLineRenderableSeries,
        TableDataSeries,
        LegendModifier,
        ZoomPanModifier,
        MouseWheelZoomModifier,
        ZoomExtentsModifier,
        NumberRange,
        SciChartJsNavyTheme
    } = SciChart;

    // or for npm import { SciChartSurface, ... } from "scichart"

    const { sciChartSurface, wasmContext } = await SciChartSurface.create(divElementId, {
        theme: new SciChartJsNavyTheme(),
        title: "Three sensors, one TableDataSeries",
        titleStyle: { fontSize: 16 }
    });
    sciChartSurface.xAxes.add(new NumericAxis(wasmContext, { axisTitle: "Time (s)" }));
    sciChartSurface.yAxes.add(new NumericAxis(wasmContext, { growBy: new NumberRange(0.1, 0.1) }));

    // #region_A_start
    // One X array, shared by every column
    const xValues = [];
    const sensorA = [];
    const sensorB = [];
    const sensorC = [];
    for (let i = 0; i < 500; i++) {
        const t = i * 0.02;
        xValues.push(t);
        sensorA.push(Math.sin(t * 2));
        sensorB.push(0.6 * Math.sin(t * 3 + 1));
        sensorC.push(0.3 * Math.cos(t * 5));
    }

    // Columnar shape: real X values, plus one array of Y values per column.
    // valueNames names the columns (the default names are "y", "y1", "y2"...)
    const dataSeries = new TableDataSeries(wasmContext, {
        xValues,
        yValuesArray: [sensorA, sensorB, sensorC],
        valueNames: ["sensorA", "sensorB", "sensorC"]
    });

    // One renderable series per column. yArrayFilter picks the column, by name or by index
    const columns = [
        { name: "sensorA", stroke: "#50C7E0" },
        { name: "sensorB", stroke: "#F48420" },
        { name: "sensorC", stroke: "#C52E60" }
    ];
    for (const column of columns) {
        sciChartSurface.renderableSeries.add(
            new FastLineRenderableSeries(wasmContext, {
                dataSeries,
                yArrayFilter: column.name,
                seriesName: column.name,
                stroke: column.stroke,
                strokeThickness: 2
            })
        );
    }
    // #region_A_end

    sciChartSurface.chartModifiers.add(
        new LegendModifier(),
        new ZoomPanModifier(),
        new MouseWheelZoomModifier(),
        new ZoomExtentsModifier()
    );
}

tableDataSeriesLines("scichart-root");

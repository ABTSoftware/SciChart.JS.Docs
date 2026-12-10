---
sidebar_position: 400
sidebar_label: Wind Tunnel Testing
title: "Wind Tunnel Testing: How It Works and How to Read Airflow Data"
description: "What wind tunnel testing is, how a wind tunnel works, what it measures, and how to read streamlines, vortex cores and wake surveys, with an interactive 3D airflow example around a racing car."
keywords:
    [
        "wind tunnel testing",
        "wind tunnel",
        "wind tunnel test",
        "how does a wind tunnel work",
        "f1 wind tunnel",
        "car aerodynamics",
        "f1 aerodynamics",
        "aerodynamic testing",
        "flow visualization",
        "airflow visualization",
        "cfd visualization",
        "streamlines",
        "vortex core",
        "q criterion",
        "wake survey",
        "wind tunnel vs cfd"
    ]
image: /img/learn/wind-tunnel-testing-og.png
related: [motorsport-telemetry, 3d-surface-plot, heatmap, contour-plot]
datePublished: 2026-12-03
---

<head>
    <script type="application/ld+json">
        {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": "What is a wind tunnel?",
                    "acceptedAnswer": { "@type": "Answer", "text": "A wind tunnel is a duct in which a fan drives air past a fixed object, such as a car, aircraft, building or a scale model of one, at a steady, controlled speed. Because the object stays still, engineers can measure the forces on it, the pressures over its surface and the shape of the airflow around it far more precisely than on a moving vehicle." }
                },
                {
                    "@type": "Question",
                    "name": "How does a wind tunnel work?",
                    "acceptedAnswer": { "@type": "Answer", "text": "A fan moves the air. In a closed-circuit tunnel the air goes round a loop: turning vanes guide it round each corner, a honeycomb and fine screens straighten and smooth it, a contraction narrows the duct to speed it up, and it passes the model in the test section. A diffuser then widens the duct to slow the air before it returns to the fan." }
                },
                {
                    "@type": "Question",
                    "name": "What is wind tunnel testing for cars?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Wind tunnel testing for cars measures a car's drag, downforce or lift, and the balance of downforce between the front and rear axles, at controlled speeds and ride heights. Car tunnels have a rolling road, a belt under the car that moves at the air speed, and spin the wheels, so the air between the car and the ground behaves as it does on the road." }
                },
                {
                    "@type": "Question",
                    "name": "How much wind tunnel time do F1 teams get?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Under the FIA's 2026 regulations, a team with the full allowance gets 320 wind tunnel runs, 80 hours of wind-on time and 400 hours of tunnel occupancy in each of six testing periods a year, on a model no bigger than 60% scale and at no more than 50 m/s. The allowance slides with championship position, from 70% of it for the champions to 115% for tenth place." }
                },
                {
                    "@type": "Question",
                    "name": "Is CFD replacing wind tunnels?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Not entirely. CFD (computational fluid dynamics) simulates the airflow on a computer and shows the whole flow field, so it is used to explore many designs quickly. Wind tunnels measure real forces on a physical model, which is still how engineers check that a simulation can be trusted. Most aerodynamic programmes use both and compare the results." }
                },
                {
                    "@type": "Question",
                    "name": "How do I visualise airflow in JavaScript?",
                    "acceptedAnswer": { "@type": "Answer", "text": "Trace streamlines through the velocity field with a fixed-step integrator such as fourth-order Runge-Kutta, and draw them as 3D lines coloured by speed. Show vortex cores as an isosurface of the Q-criterion, computed on a grid and meshed with marching cubes or marching tetrahedra, and show the wake as a heatmap on a plane. With SciChart.js, draw the streamlines with PointLineRenderableSeries3D, the isosurface as a custom lit mesh in the 3D scene, and the wake plane with UniformHeatmapRenderableSeries." }
                }
            ]
        })}
    </script>
</head>

# Wind Tunnel Testing

## What is wind tunnel testing?

**Wind tunnel testing** is measuring how air flows around an object, such as a car, aircraft, building or cyclist, by holding the object, or a scale model of it, still in a tunnel and blowing air past it at a controlled speed. Sensors record the forces, the surface pressures and the shape of the flow, and engineers chart them to improve the design.

![A 3D chart in a dark navy theme of simulated airflow around a Formula 1 car model, seen from in front and to one side: streamlines are calm blue ahead of the car and turn orange and pink where the air is turbulent behind it, vortex cores trail from the front and rear wing tips, and a wake plane behind the car is outlined](/img/learn/wind-tunnel-testing-og.png)

*Simulated airflow around a racing car: streamlines coloured by turbulence, vortex cores from the wing tips, and the plane where the wake is surveyed. [Try the interactive version](#how-to-visualise-airflow-in-javascript-react-or-angular).*

:::tip Key takeaways
- A wind tunnel holds the model still and moves the air, so forces, pressures and flow can be measured precisely.
- It measures forces on a balance, pressures through taps on the model, and the wake with a rake of probes behind it.
- Streamlines show where the air goes, colour shows its speed, and vortex cores show where it spins.
- A wake plane of total pressure shows where the air has lost energy behind the car: the "dirty air" a following car drives into.
- Wind tunnels and CFD are used together: CFD explores many designs, the tunnel confirms the forces.
:::

The same methods apply far beyond racing. Aircraft makers test wings and whole aircraft, architects test tall buildings for wind loads, and cyclists and skiers test their positions and clothing. This guide uses a racing car as its example because cars add a complication aircraft don't have: the ground.

## How does a wind tunnel work?

A wind tunnel is a duct with a fan in it. Most large tunnels are **closed-circuit** (also called closed-return or Göttingen-type): the air goes round and round a loop, so the fan only has to make up for the energy the air loses on each lap. **Open-circuit** tunnels (Eiffel-type) draw air in from the room and blow it out again; they are simpler and cheaper, but noisier and more affected by the room's air.

![Plan view of a closed-circuit wind tunnel: a fan in the return leg drives the air round a loop; turning vanes guide it round the four corners; in the settling chamber a honeycomb and screens straighten it; the contraction speeds it up into the test section; the diffuser slows it down. Below, a side view of the test section: a car model on a rolling road that moves at the air speed, a strut from the roof to the force balance, pressure taps on the model, and a wake rake behind it](./closed-circuit-wind-tunnel.svg)

Follow the air round the loop:

- **Fan.** Usually in the return leg, far from the model, so its swirl and noise have time to die away.
- **Turning vanes.** Curved blades in each corner. Without them the air would separate from the outer wall and arrive at the model unevenly.
- **Settling chamber.** The widest part, where the air is slowest. A **honeycomb** of small cells straightens it, and fine **screens** break up larger eddies, so the air reaching the model is smooth.
- **Contraction.** The duct narrows, which speeds the air up and smooths it further. A contraction ratio (the settling chamber's area divided by the test section's) of 6 to 10 is enough for most small low-speed tunnels.
- **Test section.** The model sits here, held by a strut or sting connected to a **force balance**, with windows and cameras around it.
- **Diffuser.** The duct widens gradually after the test section, slowing the air and recovering pressure, so the fan uses less power.

Tunnels for cars add a **rolling road**: a belt under the model that moves at the same speed as the air, with the wheels spinning on it. On the road, the ground isn't moving relative to the air; in a tunnel with a fixed floor, a slow layer of air builds up on the floor and changes the flow under the car, which is where a modern racing car makes much of its downforce.

## What does a wind tunnel measure?

A wind tunnel test produces four kinds of data. Each needs a different chart.

| Measurement | How it is taken | What it tells you | Usual chart |
| --- | --- | --- | --- |
| Forces and moments | A **force balance** on the model's strut measures drag, lift or downforce, side force, and the moments about each axis | How much drag and downforce the shape makes, and the **aero balance**: the share of downforce on the front axle | Line charts of each force against speed, ride height or yaw angle |
| Surface pressure | **Pressure taps**: small holes in the model's surface, piped to pressure sensors | Where the surface is pushed or sucked, for example the suction under a wing | Pressure coefficient along a section, or a colour map on the surface |
| The wake | A **wake rake**: a comb of probes behind the model measuring **total pressure**, moved across a plane | Where the air has lost energy to drag, turbulence and vortices | A heatmap of total pressure across the plane |
| The flow itself | **Flow visualisation**: smoke, wool tufts, oil paint that streaks with the flow, or laser-based **PIV** (particle image velocimetry), which measures the velocity of tiny seeded particles | Where the air goes, where it separates from the surface, and where it spins | Streamlines, vector plots and isosurfaces |

Forces are usually reported as **coefficients**, which divide out the air speed and the model's size so different tests can be compared. The drag coefficient is the drag force divided by the **dynamic pressure** (½ × air density × speed²) and a reference area. The same works for downforce, side force and pressure: the **pressure coefficient** Cp is the local pressure minus the free-stream pressure, divided by the dynamic pressure.

### Worked example: a 60% model at 50 m/s

Formula 1's 2026 rules allow models up to 60% of full size and air speeds up to 50 m/s (180 km/h). How does that compare with the real car at 300 km/h (83.3 m/s)?

- **Dynamic pressure.** At sea level, with air density 1.225 kg/m³: ½ × 1.225 × 50² = 1,531 Pa in the tunnel, against ½ × 1.225 × 83.3² = 4,253 Pa on track.
- **Forces.** Force scales with dynamic pressure times area, and the model's area is 0.6² = 36% of the car's. So the model feels about 1,531 × 0.36 / 4,253 = 13% of the full car's forces at 300 km/h. Engineers compare coefficients, not forces.
- **Reynolds number.** The Reynolds number, Re = density × speed × length / viscosity, compares the air's momentum with its stickiness, and it sets how thick the slow layer on the surface is and where the flow separates. The model's Re is 0.6 × 50 / 83.3 = 36% of the car's. The coefficients only match if the flow behaves the same at both Reynolds numbers, which is one reason teams also check their results on track.

## How to read airflow visualisations

Whether it comes from a wind tunnel's PIV system or from a CFD simulation, airflow data is usually shown in three ways. The interactive example on this page shows all three.

**Streamlines** are lines that follow the air: at every point, a streamline points the way the air is moving. In a steady flow, a streamline is the path a puff of smoke would take.

- **Where they bend,** the body is pushing the air aside. Streamlines spread apart over the nose and squeeze together over the top and along the sides.
- **Colour shows speed.** Air speeds up where streamlines squeeze together and slows where they spread apart. On this page, green is the free-stream speed, orange and red are faster, and blue and purple are slower.
- **Where they spiral,** there's a **vortex**: air spinning around a line. Wing tips make vortices, because air leaks round the tip from the high-pressure side to the low-pressure side.
- **Where they wiggle and scatter,** the flow is **turbulent**: full of random eddies. Behind a car, that's the wake.
- One streamline tells you little. Look at the pattern, and remember that a seeded streamline only shows the air that passed through its seed point.

**Vortex cores** are shown as **isosurfaces**: surfaces through every point where a quantity has the same value, the 3D version of a contour line. The usual quantity for vortices is the **Q-criterion**, Q = ½(|Ω|² − |S|²), where Ω is the rate at which the air rotates and S the rate at which it is stretched. Where Q is positive, the air spins faster than it is stretched, so it's inside a vortex core. The threshold is a choice: a high value shows only the strongest cores, a low one shows more, and more noise.

- **Tubes trailing from wing tips** are tip vortices. Their size and how far they last show how strong they are.
- **On a racing car,** the wings make downforce, so they push air up rather than down. Each pair of tip vortices turns so that the air between them rises.

**Wake planes** are heatmaps across the tunnel at one distance behind the car. The usual quantity is the **total pressure coefficient** Cp0: 1 in undisturbed air, and lower where the air has lost energy to drag, turbulence or spinning. A wake rake measures it directly, and integrating the loss across the plane gives the drag that caused it.

- **The lowest values** are in the vortex cores and directly behind the wheels and the car.
- **Moving the plane back,** the wake spreads, rises and gradually recovers.

To describe a wake plane in one sentence, use this template:

> "At [distance] behind the car, total pressure is lowest at [Cp0] in [where], the wake is about [width] wide and [height] high, and [which vortices] are visible as [where]."

For the example's default view: "At 1 m behind the rear wing, total pressure is lowest at −0.15 in the rear wing's tip vortices, the wake is about 2.5 m wide and 1 m high, and the wheel wakes and front wing vortices show either side of it, near the ground."

## Wind tunnel testing for cars and Formula 1

A car's aerodynamics is a trade between **downforce**, which presses the tyres into the track for more grip in corners, and **drag**, which slows the car on the straights. A road car designer mostly wants low drag, for efficiency and range; a racing car designer wants as much downforce as possible for each unit of drag, and a stable **aero balance** between the front and rear axles.

Formula 1 limits aerodynamic testing to control costs. Under the FIA's 2026 operational regulations:

| Limit | Value |
| --- | --- |
| Model size | No more than 60% of full size |
| Air speed | No more than 50 m/s, measured relative to the model |
| Testing periods | Six a year; the allowance resets each period |
| Wind tunnel, per period (full allowance) | 320 runs, 80 hours of wind-on time, 400 hours of occupancy |
| CFD, per period (full allowance) | 2,000 new geometries, and a cap on computing time |
| Sliding scale | 70% of the allowance for the champions, rising by 5 percentage points per place to 115% for tenth place |

So the champion team gets 224 wind tunnel runs per period and the tenth-placed team 368.

The **wake** matters as much as the car's own downforce. A car following closely drives into the wake of the car in front, and its own wings and floor then make less downforce, which makes overtaking hard. Formula 1's 2022 rules were written to reduce the air thrown outwards from the car and to send the wake higher, so that a following car drives under the worst of it. The wake plane in the interactive example shows why: the energy lost by the car in front is concentrated in a few regions you can see.

## Wind tunnel vs CFD: when to use each

**CFD** (computational fluid dynamics) solves the equations of fluid flow on a computer, on a mesh of millions of cells around a digital model of the car. It doesn't replace the wind tunnel; the two answer different questions.

| | Wind tunnel | CFD | Track testing |
| --- | --- | --- | --- |
| What you get | Measured forces and pressures on a physical model; flow images where cameras can see | The whole flow field: velocity, pressure and turbulence everywhere | The real car's forces, from sensors and data logging |
| Best for | Confirming forces; testing many small changes on one model quickly | Understanding why the flow behaves as it does; exploring many shapes before building any | Checking that tunnel and CFD results hold on the real car |
| Limits | Scale model and lower Reynolds number; the walls and supports affect the flow; parts have to be made | Results depend on the mesh and the turbulence model, so they need checking against measurements | Weather, track and driver vary; few channels; expensive |
| How it's charted | Force and coefficient charts, pressure plots, wake heatmaps | Streamlines, slices and isosurfaces in 3D | [Lap traces and telemetry](/learn/applications/motorsport-telemetry/) |

Engineers call matching the three **correlation**. A team whose tunnel or CFD results don't correlate with the track can develop parts that look better in testing and are slower on the car.

## Common wind tunnel testing mistakes

Most wind tunnel errors come from a model or tunnel that doesn't behave like the real thing, or from charts that hide what the data says.

- **Ignoring the ground.** Testing a car over a fixed floor gives the wrong flow under it. Use a rolling road and spinning wheels, or at least a moving belt under the car.
- **Ignoring blockage.** A model that fills too much of the test section speeds up the air around it and inflates the forces. Keep the model's frontal area small compared with the test section, or correct for it.
- **Assuming a scale model behaves like the full car.** A smaller model at a lower speed has a lower Reynolds number, and the flow can separate in different places. Check against CFD at full scale or the track.
- **Comparing forces instead of coefficients.** Air density changes with temperature and pressure, so a force measured on a warm day isn't comparable with one on a cold day. Compare coefficients, corrected to the same conditions.
- **Picking an isosurface threshold to make a picture.** A low Q threshold fills the screen with noise; a high one hides weak vortices. State the threshold, and keep it the same when comparing designs.
- **Saturated colour scales.** If the colour scale stops at a value the data often exceeds, the strongest losses all look the same. Set the scale's range from the data, and show the colour key.
- **Reading one streamline.** A streamline only shows the air that passed one seed point. Seed many, upstream of the model and around the features you care about.

## How to visualise airflow in JavaScript, React or Angular

Airflow data is large: thousands of streamline segments, isosurfaces of tens of thousands of triangles, and wake planes of thousands of cells. SciChart.js draws all of them with WebGL, together with a 3D model of the car, and lets you turn and zoom the scene.

The flow in this example is **simulated, not measured or solved**: smooth flow around ellipsoids that stand in for the car's body and wheels, four vortices from the wing tips, a slow wake behind the car and wheels, and seeded random eddies for the turbulence. It shows how to chart flow data; for real data, load your CFD or PIV results in its place. Drag to orbit the 3D view, scroll to zoom and double-click to reset. To move through the scene, click the 3D view and use W, A, S and D or the arrow keys to move forwards, back and sideways, and Q and E to move down and up; hold Shift to move faster. Switch the streamline colours between speed and turbulence, show the vortex cores or the turbulent wake as a surface and change its threshold, and move the wake plane along the car. Hover over the wake plane to read the total pressure. The car model (about 8 MB) loads in the background.

<LiveDocSnippet maxWidth={'100%'} height={860} name="./Basic/demo" />

<LearnCta position="top" chart="airflow visualisation" demo="3d-model-chart" demoLabel="3D model chart" docs="/3d-charts/chart-types/lines-3d-chart/" docsLabel="SciChart.js 3D line chart documentation" />

Here is the code. The flow model, the streamline tracer and the isosurface are plain JavaScript; SciChart.js draws the streamlines, the vortex surfaces, the car and the wake plane.

<CodeSnippetBlock labels={["JavaScript", "React", "Angular"]}>
    ```ts showLineNumbers file=./Basic/demo.ts start=#region_A_start end=#region_A_end
    ```

    ```tsx
    import { SciChartReact } from "scichart-react";
    import {
        SciChart3DSurface,
        NumericAxis3D,
        NumberRange,
        Vector3,
        XyzDataSeries3D,
        PointLineRenderableSeries3D,
        BaseSceneEntity3D,
        ESceneEntityType,
        OrbitModifier3D,
        MouseWheelZoomModifier3D,
        ResetCamera3DModifier,
        SciChartJsNavyTheme,
        parseColorToUIntArgb
    } from "scichart";

    // Streamlines: arrays of points in metres, each with the air speed there (as a multiple of the free-stream speed)
    type FlowPoint = { x: number; y: number; z: number; speed: number };
    const streamlines: FlowPoint[][] = getYourStreamlines();
    // An isosurface (for example of the Q-criterion), as triangles: 3 vertices each, with a normal and a colour per vertex
    const isosurface: { positions: number[]; normals: number[]; colours: number[] } = getYourIsosurface();

    // Slow air blue, free stream green, fast air red
    const speedColour = (speed: number) => {
        const t = Math.min(Math.max((speed - 0.2) / 1.1, 0), 1);
        return parseColorToUIntArgb(`hsl(${Math.round(260 - 260 * t)}, 80%, 60%)`);
    };

    // Draws the isosurface's triangles itself: no built-in 3D series draws a surface of any shape
    class IsosurfaceMesh extends BaseSceneEntity3D<any> {
        public readonly type = ESceneEntityType.Custom;
        // The triangles as a native vertex list, built once and kept: rebuilding it every frame would make
        // turning the chart slow. Delete it and set it to null when the isosurface, the axes or worldDimensions change.
        private vertices: any = null;
        constructor(wasmContext: any) {
            super(wasmContext);
            this.setNativeEntity(wasmContext.SCRTSceneEntity.implement(this));
        }
        public override Render() {
            if (!this.isVisible || !this.currentRenderPassData) return;
            const wasm = this.webAssemblyContext;
            if (!this.vertices) {
                const { xCalc, yCalc, zCalc, worldDimensions } = this.currentRenderPassData;
                const { positions, normals, colours } = isosurface;
                this.vertices = new wasm.VectorLitMeshVertex();
                const vertex = new wasm.SCRTLitMeshVertex();
                vertex.u = vertex.v = vertex.selectionId = 0;
                for (let i = 0; i < positions.length; i += 3) {
                    // Vertices are in world coordinates, so map each point from data coordinates first
                    vertex.x = xCalc.getCoordinate(positions[i]) - worldDimensions.x / 2;
                    vertex.y = yCalc.getCoordinate(positions[i + 1]);
                    vertex.z = zCalc.getCoordinate(positions[i + 2]) - worldDimensions.z / 2;
                    vertex.nx = normals[i];
                    vertex.ny = normals[i + 1];
                    vertex.nz = normals[i + 2];
                    vertex.colorArgb = colours[i / 3];
                    this.vertices.push_back(vertex);
                }
                vertex.delete();
            }
            // Each frame, hand the kept list to the lit mesh renderer (the one ImmediateLitMeshContext uses)
            const params = new wasm.SCRTImmediateLitMeshDrawingParams();
            params.renderMode = wasm.eTSRRenderMode.TSR_RENDERMODE_TRIANGLES;
            params.useClipPlanes = false;
            params.SetVertices(this.vertices);
            const provider = new wasm.SCRTImmediateLitMeshDrawingProvider();
            provider.DrawLitMesh(params);
            provider.delete();
            params.delete();
        }
    }

    const initChart = async (rootElement: string | HTMLDivElement) => {
        const { sciChart3DSurface, wasmContext } = await SciChart3DSurface.create(rootElement, {
            theme: new SciChartJsNavyTheme(),
            worldDimensions: new Vector3(80, 40, 240), // the same scale on every axis: 4 m × 2 m × 12 m
            cameraOptions: { position: new Vector3(-100, 50, 60), target: new Vector3(0, 5, -30) }
        });
        sciChart3DSurface.xAxis = new NumericAxis3D(wasmContext, { axisTitle: "Across (m)", visibleRange: new NumberRange(-2, 2) });
        sciChart3DSurface.yAxis = new NumericAxis3D(wasmContext, { axisTitle: "Height (m)", visibleRange: new NumberRange(0, 2) });
        sciChart3DSurface.zAxis = new NumericAxis3D(wasmContext, { axisTitle: "Along (m)", visibleRange: new NumberRange(-4, 8) });

        // All the streamlines in one series: isLineStrip: false draws each pair of points as a separate segment,
        // and each point carries its own colour
        const xs: number[] = [];
        const ys: number[] = [];
        const zs: number[] = [];
        const metadata: { vertexColor: number }[] = [];
        for (const line of streamlines) {
            for (let i = 0; i < line.length - 1; i++) {
                for (const p of [line[i], line[i + 1]]) {
                    xs.push(p.x);
                    ys.push(p.y);
                    zs.push(p.z);
                    metadata.push({ vertexColor: speedColour(p.speed) });
                }
            }
        }
        const dataSeries = new XyzDataSeries3D(wasmContext, { xValues: xs, yValues: ys, zValues: zs, metadata });
        sciChart3DSurface.renderableSeries.add(new PointLineRenderableSeries3D(wasmContext, { dataSeries, isLineStrip: false, strokeThickness: 2 }));

        sciChart3DSurface.rootEntity.children.add(new IsosurfaceMesh(wasmContext));
        sciChart3DSurface.chartModifiers.add(new OrbitModifier3D(), new MouseWheelZoomModifier3D(), new ResetCamera3DModifier());
        return { sciChartSurface: sciChart3DSurface };
    };

    // SciChartReact creates the chart, sizes it and cleans it up
    export const AirflowChart = () => <SciChartReact initChart={initChart} style={{ width: "100%", height: 560 }} />;
    ```

    ```ts
    import { Component } from "@angular/core";
    import { ScichartAngularComponent } from "scichart-angular";
    import {
        SciChart3DSurface,
        NumericAxis3D,
        NumberRange,
        Vector3,
        XyzDataSeries3D,
        PointLineRenderableSeries3D,
        BaseSceneEntity3D,
        ESceneEntityType,
        OrbitModifier3D,
        MouseWheelZoomModifier3D,
        ResetCamera3DModifier,
        SciChartJsNavyTheme,
        parseColorToUIntArgb
    } from "scichart";

    // Streamlines: arrays of points in metres, each with the air speed there (as a multiple of the free-stream speed)
    type FlowPoint = { x: number; y: number; z: number; speed: number };
    const streamlines: FlowPoint[][] = getYourStreamlines();
    // An isosurface (for example of the Q-criterion), as triangles: 3 vertices each, with a normal and a colour per vertex
    const isosurface: { positions: number[]; normals: number[]; colours: number[] } = getYourIsosurface();

    // Slow air blue, free stream green, fast air red
    const speedColour = (speed: number) => {
        const t = Math.min(Math.max((speed - 0.2) / 1.1, 0), 1);
        return parseColorToUIntArgb(`hsl(${Math.round(260 - 260 * t)}, 80%, 60%)`);
    };

    // Draws the isosurface's triangles itself: no built-in 3D series draws a surface of any shape
    class IsosurfaceMesh extends BaseSceneEntity3D<any> {
        public readonly type = ESceneEntityType.Custom;
        // The triangles as a native vertex list, built once and kept: rebuilding it every frame would make
        // turning the chart slow. Delete it and set it to null when the isosurface, the axes or worldDimensions change.
        private vertices: any = null;
        constructor(wasmContext: any) {
            super(wasmContext);
            this.setNativeEntity(wasmContext.SCRTSceneEntity.implement(this));
        }
        public override Render() {
            if (!this.isVisible || !this.currentRenderPassData) return;
            const wasm = this.webAssemblyContext;
            if (!this.vertices) {
                const { xCalc, yCalc, zCalc, worldDimensions } = this.currentRenderPassData;
                const { positions, normals, colours } = isosurface;
                this.vertices = new wasm.VectorLitMeshVertex();
                const vertex = new wasm.SCRTLitMeshVertex();
                vertex.u = vertex.v = vertex.selectionId = 0;
                for (let i = 0; i < positions.length; i += 3) {
                    // Vertices are in world coordinates, so map each point from data coordinates first
                    vertex.x = xCalc.getCoordinate(positions[i]) - worldDimensions.x / 2;
                    vertex.y = yCalc.getCoordinate(positions[i + 1]);
                    vertex.z = zCalc.getCoordinate(positions[i + 2]) - worldDimensions.z / 2;
                    vertex.nx = normals[i];
                    vertex.ny = normals[i + 1];
                    vertex.nz = normals[i + 2];
                    vertex.colorArgb = colours[i / 3];
                    this.vertices.push_back(vertex);
                }
                vertex.delete();
            }
            // Each frame, hand the kept list to the lit mesh renderer (the one ImmediateLitMeshContext uses)
            const params = new wasm.SCRTImmediateLitMeshDrawingParams();
            params.renderMode = wasm.eTSRRenderMode.TSR_RENDERMODE_TRIANGLES;
            params.useClipPlanes = false;
            params.SetVertices(this.vertices);
            const provider = new wasm.SCRTImmediateLitMeshDrawingProvider();
            provider.DrawLitMesh(params);
            provider.delete();
            params.delete();
        }
    }

    @Component({
        selector: "app-airflow-chart",
        standalone: true,
        imports: [ScichartAngularComponent],
        // scichart-angular creates the chart, sizes it and cleans it up
        template: `<scichart-angular [initChart]="initChart" style="display: block; width: 100%; height: 560px"></scichart-angular>`
    })
    export class AirflowChartComponent {
        initChart = async (rootElement: string | HTMLDivElement) => {
            const { sciChart3DSurface, wasmContext } = await SciChart3DSurface.create(rootElement, {
                theme: new SciChartJsNavyTheme(),
                worldDimensions: new Vector3(80, 40, 240), // the same scale on every axis: 4 m × 2 m × 12 m
                cameraOptions: { position: new Vector3(-100, 50, 60), target: new Vector3(0, 5, -30) }
            });
            sciChart3DSurface.xAxis = new NumericAxis3D(wasmContext, { axisTitle: "Across (m)", visibleRange: new NumberRange(-2, 2) });
            sciChart3DSurface.yAxis = new NumericAxis3D(wasmContext, { axisTitle: "Height (m)", visibleRange: new NumberRange(0, 2) });
            sciChart3DSurface.zAxis = new NumericAxis3D(wasmContext, { axisTitle: "Along (m)", visibleRange: new NumberRange(-4, 8) });

            // All the streamlines in one series: isLineStrip: false draws each pair of points as a separate segment,
            // and each point carries its own colour
            const xs: number[] = [];
            const ys: number[] = [];
            const zs: number[] = [];
            const metadata: { vertexColor: number }[] = [];
            for (const line of streamlines) {
                for (let i = 0; i < line.length - 1; i++) {
                    for (const p of [line[i], line[i + 1]]) {
                        xs.push(p.x);
                        ys.push(p.y);
                        zs.push(p.z);
                        metadata.push({ vertexColor: speedColour(p.speed) });
                    }
                }
            }
            const dataSeries = new XyzDataSeries3D(wasmContext, { xValues: xs, yValues: ys, zValues: zs, metadata });
            sciChart3DSurface.renderableSeries.add(new PointLineRenderableSeries3D(wasmContext, { dataSeries, isLineStrip: false, strokeThickness: 2 }));

            sciChart3DSurface.rootEntity.children.add(new IsosurfaceMesh(wasmContext));
            sciChart3DSurface.chartModifiers.add(new OrbitModifier3D(), new MouseWheelZoomModifier3D(), new ResetCamera3DModifier());
            return { sciChartSurface: sciChart3DSurface };
        };
    }
    ```
</CodeSnippetBlock>

Key points:

- **Streamlines:** one `PointLineRenderableSeries3D` holds every streamline. With `isLineStrip: false` it draws each pair of points as a separate segment, so the lines don't join up, and a `vertexColor` in each point's metadata colours the line by speed or turbulence.
- **Vortex cores and the turbulent wake:** SciChart.js has no isosurface series, so a custom scene entity draws the triangles with the lit mesh renderer behind `ImmediateLitMeshContext`, in world coordinates. It builds the native vertex list once for each new surface and keeps it, so turning the chart stays smooth even with 95,000 triangles. The marching-tetrahedra code that builds the surfaces is plain JavaScript. A colour with an alpha below 255 makes the surface see-through.
- **The car:** a scene entity that loads a 3D model package in the background, placed so that one metre is the same length in the model and on the axes. `worldDimensions` keeps the axes at the same scale, so the car and the flow keep their true shapes.
- **Moving the camera from the keyboard:** SciChart.js has no free-look modifier, so a key handler on the chart's element moves `camera.position` and `camera.target` together, across the horizontal plane relative to the way the camera faces. `OrbitModifier3D` then turns the view about the new spot.
- **The wake plane:** a 2D `UniformHeatmapRenderableSeries` with a `HeatmapColorMap`, recomputed as the slider moves, and a `CursorModifier` tooltip that reads the value under the mouse.

**See it in the demo app:** [JavaScript 3D model chart](https://www.scichart.com/demo/javascript/3d-model-chart) · [React 3D model chart](https://www.scichart.com/demo/react/3d-model-chart) · [Angular 3D model chart](https://www.scichart.com/demo/angular/3d-model-chart). Related techniques: the [React immediate mesh 3D chart](https://www.scichart.com/demo/react/immediate-mesh-3d-chart) and the [React vector field](https://www.scichart.com/demo/react/vector-field), a 2D version of a flow field drawn with arrows.

**Go deeper:** [SciChart.js 3D line chart documentation](/3d-charts/chart-types/lines-3d-chart/), the [immediate mesh 3D](/3d-charts/chart-types/immediate-mesh-3d/) and [uniform heatmap](/2d-charts/chart-types/uniform-heatmap-renderable-series/uniform-heatmap-chart-type/) pages, and the learning center guides to the [3D surface plot](/learn/chart-types/3d/3d-surface-plot/), the [heatmap](/learn/chart-types/cartesian/heatmap/) and [motorsport telemetry](/learn/applications/motorsport-telemetry/). For more on how SciChart is used in this sector, see [SciChart for motorsport and automotive](https://www.scichart.com/why-scichart-best-for-motorsport-and-automotive/).

## Frequently asked questions

### What is a wind tunnel?

A wind tunnel is a duct in which a fan drives air past a fixed object, such as a car, aircraft, building or a scale model of one, at a steady, controlled speed. Because the object stays still, engineers can measure the forces on it, the pressures over its surface and the shape of the airflow around it far more precisely than on a moving vehicle.

### How does a wind tunnel work?

A fan moves the air. In a closed-circuit tunnel the air goes round a loop: turning vanes guide it round each corner, a honeycomb and fine screens straighten and smooth it, a contraction narrows the duct to speed it up, and it passes the model in the test section. A diffuser then widens the duct to slow the air before it returns to the fan.

### What is wind tunnel testing for cars?

Wind tunnel testing for cars measures a car's drag, downforce or lift, and the balance of downforce between the front and rear axles, at controlled speeds and ride heights. Car tunnels have a rolling road, a belt under the car that moves at the air speed, and spin the wheels, so the air between the car and the ground behaves as it does on the road.

### How much wind tunnel time do F1 teams get?

Under the FIA's 2026 regulations, a team with the full allowance gets 320 wind tunnel runs, 80 hours of wind-on time and 400 hours of tunnel occupancy in each of six testing periods a year, on a model no bigger than 60% scale and at no more than 50 m/s. The allowance slides with championship position, from 70% of it for the champions to 115% for tenth place.

### Is CFD replacing wind tunnels?

Not entirely. CFD (computational fluid dynamics) simulates the airflow on a computer and shows the whole flow field, so it is used to explore many designs quickly. Wind tunnels measure real forces on a physical model, which is still how engineers check that a simulation can be trusted. Most aerodynamic programmes use both and compare the results.

### How do I visualise airflow in JavaScript?

Trace streamlines through the velocity field with a fixed-step integrator such as fourth-order Runge-Kutta, and draw them as 3D lines coloured by speed. Show vortex cores as an isosurface of the Q-criterion, computed on a grid and meshed with marching cubes or marching tetrahedra, and show the wake as a heatmap on a plane. With SciChart.js, draw the streamlines with `PointLineRenderableSeries3D`, the isosurface as a custom lit mesh in the 3D scene, and the wake plane with `UniformHeatmapRenderableSeries`.

## Sources

- NASA Glenn Research Center, [Wind Tunnel Testing](https://www.grc.nasa.gov/www/k-12/airplane/tuntest.html). Force balances, pressure taps, total pressure rakes, drag from the wake's total pressure deficit, and flow visualisation methods.
- Barlow, J. B., Rae, W. H. and Pope, A. (1999), [Low-Speed Wind Tunnel Testing](https://www.wiley.com/en-us/Low+Speed+Wind+Tunnel+Testing%2C+3rd+Edition-p-9780471557746), 3rd edition. Wiley. Tunnel design (settling chamber, contraction, diffuser, turning vanes), blockage corrections and road vehicle testing.
- FIA (2025), [2026 Formula 1 Regulations, Section F: Operational Regulations](https://www.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_f_operational_-_iss_05_-_2025-12-10_1.pdf), Issue 05, Article F4. Aerodynamic testing restrictions: model scale, air speed, testing periods and allowances.
- Hunt, J. C. R., Wray, A. A. and Moin, P. (1988), [Eddies, streams, and convergence zones in turbulent flows](https://ntrs.nasa.gov/citations/19890015184). Center for Turbulence Research, Proceedings of the Summer Program 1988. The Q-criterion for finding vortex cores.
- Hughes, M. (2022), [Why F1's new floors should help enhance wheel-to-wheel action](https://www.formula1.com/en/latest/article.tech-tuesday-why-new-floors-should-help-enhance-f1s-wheel-to-wheel-action-in.6WEBVH3iEhZhBvgKxTYSij.html). Formula1.com. How the 2022 rules cut outwash and raised the wake.

<LearnCta position="bottom" chart="airflow visualisation" demo="3d-model-chart" demoLabel="3D model chart" docs="/3d-charts/chart-types/lines-3d-chart/" docsLabel="SciChart.js 3D line chart documentation" />

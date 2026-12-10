import * as SciChart from "scichart";

// The controls, the readout and the two charts each need an element. This splits the page's div into a control bar,
// a readout line, a 3D chart (with a loading message for the car model) and a 2D wake plane chart with colour keys;
// in your app, they can be elements in your HTML.
function createLayout(divElementId) {
    const root = document.getElementById(divElementId);
    const font = "font:14px system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;";
    root.style.cssText += "display:flex; flex-direction:column; background:#22365B; color:#ffffff;" + font;
    const bar = document.createElement("div");
    bar.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; gap:6px 18px; padding:6px 12px;";
    const slider = (id, label, min, max, step, value, width) =>
        `<label data-for="${id}">${label} <input data-id="${id}" type="range" min="${min}" max="${max}" step="${step}" ` +
        `value="${value}" style="vertical-align:middle; width:${width}px"> <output data-id="${id}"></output></label>`;
    const checkbox = (id, label) => `<label><input data-id="${id}" type="checkbox" checked> ${label}</label>`;
    bar.innerHTML =
        `<label>Colour streamlines by <select data-id="colour" style="font:inherit">` +
        `<option value="speed">Speed</option><option value="turbulence" selected>Turbulence</option></select></label>` +
        checkbox("streamlines", "Streamlines") +
        `<label>Surface <select data-id="surface" style="font:inherit">` +
        `<option value="vortex" selected>Vortex cores (Q-criterion)</option><option value="turbulence">Turbulent wake</option>` +
        `<option value="none">None</option></select></label>` +
        slider("level", "above", 0.8, 2.4, 0.05, 1.3, 100) +
        slider("plane", "Wake plane at z =", -2.5, 7.5, 0.1, 3, 120) +
        checkbox("car", "Car");
    const readout = document.createElement("div");
    readout.setAttribute("aria-live", "polite");
    readout.style.cssText = "padding:2px 12px 6px; color:#dfe7f5; font-size:13px; line-height:1.5;";
    const chart3dBox = document.createElement("div");
    chart3dBox.style.cssText = "flex:1; min-height:380px; position:relative; outline:none;";
    chart3dBox.tabIndex = 0; // so the chart can take the keyboard
    chart3dBox.setAttribute("aria-label", "3D airflow chart. Use W, A, S, D or the arrow keys to move the camera, Q and E to move it down and up.");
    const chart3dDiv = document.createElement("div");
    chart3dDiv.id = divElementId + "-3d"; // each chart's div needs its own id
    chart3dDiv.style.cssText = "position:absolute; inset:0;";
    const loading = document.createElement("div");
    loading.style.cssText =
        "position:absolute; left:12px; top:12px; padding:6px 10px; border-radius:6px; background:rgba(14,22,43,0.85); " +
        "font-size:13px; pointer-events:none;";
    const hint = document.createElement("div");
    hint.style.cssText =
        "position:absolute; right:12px; bottom:10px; padding:4px 8px; border-radius:6px; background:rgba(14,22,43,0.7); " +
        "font-size:12px; color:#dfe7f5; pointer-events:none;";
    hint.textContent = "Drag to orbit · scroll to zoom · click, then W A S D or arrow keys to move, Q / E down and up (Shift: faster)";
    chart3dBox.append(chart3dDiv, loading, hint);
    const bottom = document.createElement("div");
    bottom.style.cssText = "display:flex; flex-wrap:wrap; align-items:stretch;";
    const planeDiv = document.createElement("div");
    planeDiv.id = divElementId + "-plane";
    planeDiv.style.cssText = "flex:1 1 480px; height:250px;";
    const keys = document.createElement("div");
    keys.style.cssText =
        "flex:0 1 300px; display:grid; grid-template-columns:auto 1fr auto; align-content:center; align-items:center; " +
        "gap:6px 8px; padding:8px 12px; font-size:12px; color:#dfe7f5;";
    const key = (id) =>
        `<span data-id="${id}-label" style="grid-column:1 / 4"></span><span data-id="${id}-min"></span>` +
        `<span data-id="${id}-bar" style="height:10px; border-radius:5px"></span><span data-id="${id}-max"></span>`;
    keys.innerHTML = key("lines") + key("plane");
    bottom.append(planeDiv, keys);
    root.append(bar, readout, chart3dBox, bottom);
    const get = (selector) => root.querySelector(selector);
    return {
        chart3dBox,
        chart3dDiv,
        planeDiv,
        readout,
        loading,
        colourSelect: get('select[data-id="colour"]'),
        streamlinesCheckbox: get('input[data-id="streamlines"]'),
        surfaceSelect: get('select[data-id="surface"]'),
        carCheckbox: get('input[data-id="car"]'),
        levelInput: get('input[data-id="level"]'),
        levelOutput: get('output[data-id="level"]'),
        planeInput: get('input[data-id="plane"]'),
        planeOutput: get('output[data-id="plane"]'),
        key: (id, part) => get(`span[data-id="${id}-${part}"]`)
    };
}

async function windTunnelChart(divElementId) {
    const ui = createLayout(divElementId);

    // #region_A_start
    // Simulated airflow around a racing car: streamlines, vortex cores and a wake plane, charted with SciChart.js
    const {
        SciChart3DSurface,
        SciChartSurface,
        NumericAxis3D,
        NumericAxis,
        NumberRange,
        EAutoRange,
        Vector3,
        XyzDataSeries3D,
        PointLineRenderableSeries3D,
        UniformHeatmapDataSeries,
        UniformHeatmapRenderableSeries,
        HeatmapColorMap,
        BaseSceneEntity3D,
        ESceneEntityType,
        EMainLightMode,
        OrbitModifier3D,
        MouseWheelZoomModifier3D,
        ResetCamera3DModifier,
        CursorModifier,
        SciChartJsNavyTheme
    } = SciChart;
    // or, for npm, import { SciChart3DSurface, ... } from "scichart"

    // --- The simulated flow (plain JavaScript, no library needed) ---
    // Car coordinates in metres: x across the car, y up from the ground, z along the car, with the nose at about
    // z = -2.9 m and the rear wing at about z = 2 m. The air moves in +z, and every speed is a fraction of the
    // free-stream speed (1 = the speed of the air far from the car). It is a made-up flow, not a CFD solution:
    // smooth flow around ellipsoids standing in for the body and wheels, four vortices, a slow wake and
    // pseudo-random turbulence in the wake.

    // Ellipsoids: centre (x, y, z) and half-lengths (ax, ay, az), in metres
    const BODIES = [
        { x: 0, y: 0.48, z: -0.45, ax: 0.78, ay: 0.4, az: 2.45 }, // chassis, sidepods and engine cover
        { x: -0.83, y: 0.35, z: -1.86, ax: 0.2, ay: 0.36, az: 0.36 }, // front wheels
        { x: 0.83, y: 0.35, z: -1.86, ax: 0.2, ay: 0.36, az: 0.36 },
        { x: -0.83, y: 0.35, z: 1.41, ax: 0.22, ay: 0.36, az: 0.36 }, // rear wheels
        { x: 0.83, y: 0.35, z: 1.41, ax: 0.22, ay: 0.36, az: 0.36 }
    ];
    // Vortices: where each starts, how its core drifts per metre downstream (dx, dy), its strength (gamma, the
    // circulation: + turns anticlockwise seen from behind) and its core radius. Wings that make downforce turn the
    // air the opposite way to an aircraft wing, so each pair pushes the air between them upwards.
    const VORTICES = [
        { x: -0.56, y: 0.86, z: 1.9, dx: 0.03, dy: 0.07, gamma: 0.5, rc: 0.08, grow: 0.01 }, // rear wing tips
        { x: 0.56, y: 0.86, z: 1.9, dx: -0.03, dy: 0.07, gamma: -0.5, rc: 0.08, grow: 0.01 },
        { x: -1.0, y: 0.18, z: -2.7, dx: -0.05, dy: 0.02, gamma: 0.45, rc: 0.09, grow: 0.006 }, // front wing tips, outside the tyres
        { x: 1.0, y: 0.18, z: -2.7, dx: 0.05, dy: 0.02, gamma: -0.45, rc: 0.09, grow: 0.006 }
    ];
    const WAKES = [
        { x: 0, y: 0.45, z: 1.8, width: 0.7, height: 0.42, deficit: 0.5 }, // behind the rear wing and diffuser
        { x: -0.83, y: 0.32, z: -1.6, width: 0.22, height: 0.25, deficit: 0.3 }, // behind each wheel
        { x: 0.83, y: 0.32, z: -1.6, width: 0.22, height: 0.25, deficit: 0.3 },
        { x: -0.83, y: 0.32, z: 1.65, width: 0.24, height: 0.27, deficit: 0.35 },
        { x: 0.83, y: 0.32, z: 1.65, width: 0.24, height: 0.27, deficit: 0.35 }
    ];

    const smoothstep = (from, to, t) => {
        const s = Math.min(Math.max((t - from) / (to - from), 0), 1);
        return s * s * (3 - 2 * s);
    };

    // Seeded gradient noise, so the turbulence looks the same every time
    function createNoise(seed) {
        let state = seed;
        const random = () => {
            state = (state * 16807) % 2147483647;
            return (state - 1) / 2147483646;
        };
        const p = Array.from({ length: 256 }, (_, i) => i);
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [p[i], p[j]] = [p[j], p[i]];
        }
        const perm = new Uint8Array(512).map((_, i) => p[i & 255]);
        const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
        const lerp = (a, b, t) => a + t * (b - a);
        const grad = (hash, x, y, z) => {
            const h = hash & 15;
            const u = h < 8 ? x : y;
            const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
            return (h & 1 ? -u : u) + (h & 2 ? -v : v);
        };
        return (x, y, z) => {
            const fx = Math.floor(x);
            const fy = Math.floor(y);
            const fz = Math.floor(z);
            const X = fx & 255;
            const Y = fy & 255;
            const Z = fz & 255;
            x -= fx;
            y -= fy;
            z -= fz;
            const u = fade(x);
            const v = fade(y);
            const w = fade(z);
            const A = perm[X] + Y;
            const AA = perm[A] + Z;
            const AB = perm[A + 1] + Z;
            const B = perm[X + 1] + Y;
            const BA = perm[B] + Z;
            const BB = perm[B + 1] + Z;
            return lerp(
                lerp(lerp(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u), lerp(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u), v),
                lerp(
                    lerp(grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1), u),
                    lerp(grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1), u),
                    v
                ),
                w
            );
        };
    }
    const noise = [createNoise(11), createNoise(23), createNoise(37)];
    const EDDY_SIZE = 0.3; // metres

    // The flow at one point: velocity (u, v, w), turbulent kinetic energy k (per unit free-stream speed squared),
    // the loss of total pressure, and whether the point is inside the car
    function flowAt(x, y, z, withTurbulence) {
        let u = 0;
        let v = 0;
        let w = 1; // the free stream
        let inside = false;
        // Smooth flow around each ellipsoid, and around its mirror image under the ground, so no air flows through
        // the ground. Each ellipsoid is a doublet (the flow around a sphere), stretched to the ellipsoid's shape.
        for (const b of BODIES) {
            for (const mirror of [1, -1]) {
                const px = (x - b.x) / b.ax;
                const py = (y - mirror * b.y) / b.ay;
                const pz = (z - b.z) / b.az;
                const r2 = px * px + py * py + pz * pz;
                if (mirror === 1 && r2 < 1) inside = true;
                const r5 = r2 * r2 * Math.sqrt(r2);
                const strength = 0.5 / b.az;
                u += b.ax * strength * (-3 * pz * px) / r5;
                v += b.ay * strength * (-3 * pz * py) / r5;
                w += b.az * strength * (r2 - 3 * pz * pz) / r5;
            }
        }
        // Vortices: a Lamb-Oseen core (solid-body rotation in the middle, swirl falling as 1/r outside), with an
        // opposite-turning image under the ground
        let core = 0;
        for (const vx of VORTICES) {
            const s = z - vx.z;
            if (s < -0.3) continue;
            const along = Math.max(s, 0);
            const on = smoothstep(-0.3, 0.2, s);
            const cx = vx.x + vx.dx * along;
            const cy = vx.y + vx.dy * along;
            const rc = vx.rc + vx.grow * along;
            const gamma = (vx.gamma * on) / (1 + 0.03 * along);
            for (const mirror of [1, -1]) {
                const rx = x - cx;
                const ry = y - mirror * cy;
                const r2 = Math.max(rx * rx + ry * ry, 1e-9);
                const f = ((mirror * gamma) / (2 * Math.PI)) * (1 - Math.exp(-r2 / (rc * rc))) / r2;
                u -= ry * f;
                v += rx * f;
            }
            const r2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
            core = Math.max(core, Math.exp(-r2 / (4 * rc * rc)) * Math.abs(gamma / vx.gamma) * on);
        }
        // Wakes: slower air behind the car and its wheels, spreading, rising and recovering downstream
        let deficit = 0;
        for (const wk of WAKES) {
            const s = z - wk.z;
            if (s < -0.3) continue;
            const along = Math.max(s, 0);
            const width = wk.width + 0.12 * along;
            const height = wk.height + 0.08 * along;
            const cy = wk.y + 0.06 * along;
            const dx = (x - wk.x) / width;
            const dy = (y - cy) / height;
            deficit += ((smoothstep(-0.3, 0.4, s) * wk.deficit) / (1 + 0.3 * along)) * Math.exp(-dx * dx - dy * dy);
        }
        deficit = Math.min(deficit, 0.85);
        w *= 1 - deficit;
        const k = 0.35 * deficit * deficit + 0.05 * core;
        // Turbulence: eddies from the curl of three noise fields (so they swirl rather than pull air in or push
        // it out), as strong as the turbulent kinetic energy says
        if (withTurbulence && k > 1e-4) {
            const h = 0.05;
            const q = (n, dx, dy, dz) => noise[n](x / EDDY_SIZE + dx, y / EDDY_SIZE + dy, z / EDDY_SIZE + dz);
            const d = (n, axis) => (q(n, axis === 0 ? h : 0, axis === 1 ? h : 0, axis === 2 ? h : 0) - q(n, axis === 0 ? -h : 0, axis === 1 ? -h : 0, axis === 2 ? -h : 0)) / (2 * h);
            const amplitude = 0.4 * Math.sqrt(2 * k);
            u += amplitude * (d(2, 1) - d(1, 2));
            v += amplitude * (d(0, 2) - d(2, 0));
            w += amplitude * (d(1, 0) - d(0, 1));
        }
        const loss = Math.min(2 * deficit - deficit * deficit + 2 * k + 0.6 * core, 1.4);
        return { u, v, w, k, loss, inside };
    }

    // --- The domain: the wind tunnel's test section, in metres ---
    const X_RANGE = [-2, 2];
    const Y_RANGE = [0, 2];
    const Z_RANGE = [-4, 8];

    // --- Streamlines: follow the air from seed points with fourth-order Runge-Kutta steps ---
    function traceStreamline(x, y, z) {
        const points = [];
        const step = 0.03; // metres along the streamline
        const direction = (px, py, pz) => {
            const f = flowAt(px, py, pz, true);
            const speed = Math.hypot(f.u, f.v, f.w);
            return f.inside || speed < 0.02 ? null : [f.u / speed, f.v / speed, f.w / speed, speed, f.k];
        };
        for (let i = 0; i < 900; i++) {
            const a = direction(x, y, z);
            if (!a) break;
            if (i % 2 === 0) points.push({ x, y, z, speed: a[3], k: a[4] });
            const b = direction(x + (a[0] * step) / 2, y + (a[1] * step) / 2, z + (a[2] * step) / 2);
            if (!b) break;
            const c = direction(x + (b[0] * step) / 2, y + (b[1] * step) / 2, z + (b[2] * step) / 2);
            if (!c) break;
            const d = direction(x + c[0] * step, y + c[1] * step, z + c[2] * step);
            if (!d) break;
            x += (step * (a[0] + 2 * b[0] + 2 * c[0] + d[0])) / 6;
            y += (step * (a[1] + 2 * b[1] + 2 * c[1] + d[1])) / 6;
            z += (step * (a[2] + 2 * b[2] + 2 * c[2] + d[2])) / 6;
            if (x < X_RANGE[0] || x > X_RANGE[1] || y < 0.005 || y > Y_RANGE[1] || z > Z_RANGE[1]) break;
        }
        return points;
    }
    const seeds = [];
    // A rake of seeds upstream of the car, like smoke probes in a wind tunnel
    for (let x = -1.35; x <= 1.36; x += 0.15) {
        for (const y of [0.06, 0.18, 0.32, 0.48, 0.66, 0.86, 1.1]) seeds.push([x, y, Z_RANGE[0] + 0.1]);
    }
    // Rings of seeds around each vortex as it forms, so the streamlines show it spiralling
    for (const vx of VORTICES) {
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * 2 * Math.PI;
            seeds.push([vx.x + 0.7 * vx.rc * Math.cos(angle), vx.y + 0.7 * vx.rc * Math.sin(angle), vx.z + 0.05]);
        }
    }
    const streamlines = seeds.map(([x, y, z]) => traceStreamline(x, y, z)).filter((line) => line.length > 1);

    // --- Surfaces: two fields on a grid, and their isosurfaces by marching tetrahedra ---
    // Q-criterion, Q = ½(|rotation|² − |strain|²) of the velocity gradient: positive where the air spins faster than
    // it is stretched, which is how CFD engineers find vortex cores. It is taken from the mean flow (without the
    // turbulent eddies), as a steady CFD solution would give it.
    // Turbulence intensity: the typical random swing in speed, as a fraction of the free-stream speed.
    const GRID_STEP = 0.05;
    const grid = { x0: -1.8, y0: 0, z0: -3, nx: 73, ny: 37, nz: 221 };
    const nodes = grid.nx * grid.ny * grid.nz;
    const index = (i, j, l) => (l * grid.ny + j) * grid.nx + i;
    const gu = new Float32Array(nodes);
    const gv = new Float32Array(nodes);
    const gw = new Float32Array(nodes);
    const gSpeed = new Float32Array(nodes);
    const gTurbulence = new Float32Array(nodes);
    const gInside = new Uint8Array(nodes);
    for (let l = 0; l < grid.nz; l++) {
        for (let j = 0; j < grid.ny; j++) {
            for (let i = 0; i < grid.nx; i++) {
                const f = flowAt(grid.x0 + i * GRID_STEP, grid.y0 + j * GRID_STEP, grid.z0 + l * GRID_STEP, false);
                const n = index(i, j, l);
                gu[n] = f.u;
                gv[n] = f.v;
                gw[n] = f.w;
                gSpeed[n] = Math.hypot(f.u, f.v, f.w);
                gTurbulence[n] = f.inside ? 0 : Math.sqrt((2 * f.k) / 3);
                gInside[n] = f.inside ? 1 : 0;
            }
        }
    }
    const gQ = new Float32Array(nodes).fill(-1);
    for (let l = 1; l < grid.nz - 1; l++) {
        for (let j = 1; j < grid.ny - 1; j++) {
            for (let i = 1; i < grid.nx - 1; i++) {
                const n = index(i, j, l);
                if (gInside[n]) continue;
                // The velocity gradient J[a][b] = d(velocity a)/d(direction b), by central differences
                const g = (a, d) => (a[n + d] - a[n - d]) / (2 * GRID_STEP);
                const steps = [1, grid.nx, grid.nx * grid.ny];
                const J = [gu, gv, gw].map((component) => steps.map((d) => g(component, d)));
                gQ[n] = -0.5 * (J[0][0] ** 2 + J[1][1] ** 2 + J[2][2] ** 2) - (J[0][1] * J[1][0] + J[0][2] * J[2][0] + J[1][2] * J[2][1]);
            }
        }
    }

    // Marching tetrahedra: split each grid cell into six tetrahedra and cut each one where the field crosses the threshold
    const CORNERS = [
        [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
        [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]
    ];
    const TETRAHEDRA = [
        [0, 1, 3, 7], [0, 3, 2, 7], [0, 2, 6, 7],
        [0, 6, 4, 7], [0, 4, 5, 7], [0, 5, 1, 7]
    ];
    function buildIsosurface(field, threshold) {
        const positions = [];
        const normals = [];
        const speeds = [];
        const corner = [];
        // A vertex where the edge from corner a to corner b crosses the threshold: its position, its normal (from the
        // field's gradient, pointing outwards) and the air speed there
        const emit = (a, b) => {
            const t = (threshold - a.q) / (b.q - a.q);
            positions.push(a.x + t * (b.x - a.x), a.y + t * (b.y - a.y), a.z + t * (b.z - a.z));
            const gradient = [0, 1, 2].map((axis) => a.grad[axis] + t * (b.grad[axis] - a.grad[axis]));
            const length = Math.hypot(...gradient) || 1;
            normals.push(-gradient[0] / length, -gradient[1] / length, -gradient[2] / length);
            speeds.push(a.speed + t * (b.speed - a.speed));
        };
        const gradientAt = (i, j, l) => {
            const n = index(i, j, l);
            const d = (step, ok) => (ok ? (field[n + step] - field[n - step]) / (2 * GRID_STEP) : 0);
            return [d(1, i > 0 && i < grid.nx - 1), d(grid.nx, j > 0 && j < grid.ny - 1), d(grid.nx * grid.ny, l > 0 && l < grid.nz - 1)];
        };
        for (let l = 0; l < grid.nz - 1; l++) {
            for (let j = 0; j < grid.ny - 1; j++) {
                for (let i = 0; i < grid.nx - 1; i++) {
                    // Skip cells that are wholly above or below the threshold
                    let above = 0;
                    for (let c = 0; c < 8; c++) if (field[index(i + CORNERS[c][0], j + CORNERS[c][1], l + CORNERS[c][2])] > threshold) above++;
                    if (above === 0 || above === 8) continue;
                    for (let c = 0; c < 8; c++) {
                        const [ci, cj, cl] = [i + CORNERS[c][0], j + CORNERS[c][1], l + CORNERS[c][2]];
                        const n = index(ci, cj, cl);
                        corner[c] = {
                            x: grid.x0 + ci * GRID_STEP,
                            y: grid.y0 + cj * GRID_STEP,
                            z: grid.z0 + cl * GRID_STEP,
                            q: field[n],
                            speed: gSpeed[n],
                            grad: gradientAt(ci, cj, cl)
                        };
                    }
                    for (const tet of TETRAHEDRA) {
                        const ins = tet.filter((c) => corner[c].q > threshold).map((c) => corner[c]);
                        const outs = tet.filter((c) => corner[c].q <= threshold).map((c) => corner[c]);
                        if (ins.length === 1 || ins.length === 3) {
                            // One corner on its own: one triangle round it
                            const [lone, others] = ins.length === 1 ? [ins[0], outs] : [outs[0], ins];
                            for (const other of others) emit(lone, other);
                        } else if (ins.length === 2) {
                            // Two and two: a quad, as two triangles
                            emit(ins[0], outs[0]);
                            emit(ins[0], outs[1]);
                            emit(ins[1], outs[1]);
                            emit(ins[0], outs[0]);
                            emit(ins[1], outs[1]);
                            emit(ins[1], outs[0]);
                        }
                    }
                }
            }
        }
        return { positions, normals, speeds };
    }

    // --- Colours ---
    const lerpColour = (stops, t) => {
        const x = Math.min(Math.max(t, 0), 1) * (stops.length - 1);
        const i = Math.min(Math.floor(x), stops.length - 2);
        const f = x - i;
        return stops[i].map((c, n) => Math.round(c + f * (stops[i + 1][n] - c)));
    };
    const argb = ([r, g, b], alpha = 255) => ((alpha << 24) | (r << 16) | (g << 8) | b) >>> 0;
    // Speed, as a fraction of the free stream: slow air purple and blue, free stream green, fast air orange and red
    const SPEED_STOPS = [[120, 80, 220], [50, 120, 245], [40, 200, 230], [120, 220, 110], [250, 220, 70], [250, 110, 60]];
    const SPEED_RANGE = [0.2, 1.3];
    const speedColour = (speed) => lerpColour(SPEED_STOPS, (speed - SPEED_RANGE[0]) / (SPEED_RANGE[1] - SPEED_RANGE[0]));
    // Turbulence intensity, the typical size of the random swings in speed: calm air grey, turbulent air orange to yellow
    const TURBULENCE_STOPS = [[90, 110, 150], [120, 120, 200], [230, 90, 160], [250, 150, 60], [255, 240, 120]];
    const TURBULENCE_MAX = 0.25;
    const turbulenceColour = (k) => lerpColour(TURBULENCE_STOPS, Math.sqrt((2 * k) / 3) / TURBULENCE_MAX);

    // --- The 3D chart ---
    const MODEL_SCALE = 0.3;
    const WORLD_PER_METRE = 76.5 * MODEL_SCALE; // the car model is 153 units wide at scale 1, and the car is 2 m wide
    const span = (range) => range[1] - range[0];
    const { sciChart3DSurface, wasmContext } = await SciChart3DSurface.create(ui.chart3dDiv, {
        theme: new SciChartJsNavyTheme(),
        // One metre is the same length along every axis, so the car and the air keep their true shape
        worldDimensions: new Vector3(span(X_RANGE) * WORLD_PER_METRE, span(Y_RANGE) * WORLD_PER_METRE, span(Z_RANGE) * WORLD_PER_METRE),
        cameraOptions: { position: new Vector3(108, 55, -113), target: new Vector3(-14, -8, 18) },
        lighting: { ambientLight: 0.3, lightMode: EMainLightMode.GlobalSpace, lightDirection: new Vector3(-1, -1, -1) },
        xyAxisPlane: { isVisible: false },
        zyAxisPlane: { isVisible: false }
    });
    const axis = (title, range) =>
        new NumericAxis3D(wasmContext, { axisTitle: title, visibleRange: new NumberRange(range[0], range[1]), autoRange: EAutoRange.Never });
    sciChart3DSurface.xAxis = axis("Across the car (m)", X_RANGE);
    sciChart3DSurface.yAxis = axis("Height (m)", Y_RANGE);
    sciChart3DSurface.zAxis = axis("Along the car (m)", Z_RANGE);
    sciChart3DSurface.chartModifiers.add(new OrbitModifier3D(), new MouseWheelZoomModifier3D(), new ResetCamera3DModifier());

    // Keyboard: move the camera across the scene without turning it. W / S or up / down move forwards and back, and
    // A / D or left / right move sideways, all in the horizontal plane; Q / E move down and up; Shift moves faster.
    // The camera and its target move together, so orbiting afterwards turns about the new spot.
    const MOVES = {
        w: [0, 1, 0], arrowup: [0, 1, 0], s: [0, -1, 0], arrowdown: [0, -1, 0],
        a: [-1, 0, 0], arrowleft: [-1, 0, 0], d: [1, 0, 0], arrowright: [1, 0, 0],
        q: [0, 0, -1], e: [0, 0, 1]
    };
    const heldKeys = new Set();
    let fast = false;
    let lastFrame = 0;
    const moveCamera = (time) => {
        if (heldKeys.size === 0) {
            lastFrame = 0;
            return;
        }
        const seconds = lastFrame ? Math.min((time - lastFrame) / 1000, 0.1) : 0;
        lastFrame = time;
        const camera = sciChart3DSurface.camera;
        const { position, target } = camera;
        // Forward is the way the camera looks, flattened onto the horizontal plane; right is at 90 degrees to it
        const length = Math.hypot(target.x - position.x, target.z - position.z) || 1;
        const forwardX = (target.x - position.x) / length;
        const forwardZ = (target.z - position.z) / length;
        let side = 0;
        let ahead = 0;
        let up = 0;
        for (const key in MOVES) {
            if (!heldKeys.has(key)) continue;
            side += MOVES[key][0];
            ahead += MOVES[key][1];
            up += MOVES[key][2];
        }
        const step = (fast ? 360 : 120) * seconds; // world units per second
        const dx = (ahead * forwardX + side * forwardZ) * step;
        const dy = up * step;
        const dz = (ahead * forwardZ - side * forwardX) * step;
        camera.position = new Vector3(position.x + dx, position.y + dy, position.z + dz);
        camera.target = new Vector3(target.x + dx, target.y + dy, target.z + dz);
        requestAnimationFrame(moveCamera);
    };
    ui.chart3dBox.addEventListener("pointerdown", () => ui.chart3dBox.focus({ preventScroll: true }));
    ui.chart3dBox.addEventListener("keydown", (event) => {
        const key = event.key.toLowerCase();
        fast = event.shiftKey;
        if (!MOVES[key] || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault(); // stop the arrow keys scrolling the page
        if (heldKeys.size === 0) requestAnimationFrame(moveCamera);
        heldKeys.add(key);
    });
    ui.chart3dBox.addEventListener("keyup", (event) => {
        fast = event.shiftKey;
        heldKeys.delete(event.key.toLowerCase());
    });
    ui.chart3dBox.addEventListener("blur", () => heldKeys.clear());

    // Streamlines: one PointLineRenderableSeries3D for all of them. isLineStrip: false draws each pair of points as
    // a separate segment, so the streamlines don't join up, and every point carries its own colour.
    const streamlineData = new XyzDataSeries3D(wasmContext);
    const streamlineSeries = new PointLineRenderableSeries3D(wasmContext, {
        dataSeries: streamlineData,
        isLineStrip: false,
        strokeThickness: 2
    });
    sciChart3DSurface.renderableSeries.add(streamlineSeries);
    function colourStreamlines(mode) {
        const xs = [];
        const ys = [];
        const zs = [];
        const metadata = [];
        for (const line of streamlines) {
            for (let i = 0; i < line.length - 1; i++) {
                for (const p of [line[i], line[i + 1]]) {
                    xs.push(p.x);
                    ys.push(p.y);
                    zs.push(p.z);
                    metadata.push({ vertexColor: argb(mode === "speed" ? speedColour(p.speed) : turbulenceColour(p.k)) });
                }
            }
        }
        streamlineData.clear();
        streamlineData.appendRange(xs, ys, zs, metadata);
    }

    // The wake plane's outline in the 3D chart
    const planeOutlineData = new XyzDataSeries3D(wasmContext);
    const planeOutline = new PointLineRenderableSeries3D(wasmContext, {
        dataSeries: planeOutlineData,
        stroke: "#FFFFFF",
        strokeThickness: 2,
        opacity: 0.8
    });
    sciChart3DSurface.renderableSeries.add(planeOutline);

    // Vortex cores and the turbulent wake: SciChart.js has no isosurface series, so this scene entity draws the
    // triangles itself with the lit mesh drawing provider that ImmediateLitMeshContext uses. Vertices are in world
    // coordinates, so each point is mapped from metres first.
    let isosurface = null;
    class IsosurfaceMesh extends BaseSceneEntity3D<any> {
        type = ESceneEntityType.Custom;
        // The triangles in world coordinates, as a native vertex list. Building it costs one call into
        // WebAssembly per vertex attribute, so it is built once for each new isosurface and kept: every frame
        // (for example while the chart is turned) only hands the finished list to the renderer.
        vertices = null;
        builtFor = null;
        builtMapping = "";
        constructor(context) {
            super(context);
            this.setNativeEntity(context.SCRTSceneEntity.implement(this));
        }
        Render() {
            if (!this.isVisible || !this.currentRenderPassData || !isosurface || isosurface.positions.length === 0) return;
            const wasm = this.webAssemblyContext;
            const { xCalc, yCalc, zCalc, worldDimensions } = this.currentRenderPassData;
            // The axes are linear, so two points give the mapping from metres to world coordinates for each axis
            const linear = (calc, offset) => {
                const at0 = calc.getCoordinate(0) - offset;
                return [calc.getCoordinate(1) - offset - at0, at0];
            };
            const [ax, bx] = linear(xCalc, worldDimensions.x / 2);
            const [ay, by] = linear(yCalc, 0);
            const [az, bz] = linear(zCalc, worldDimensions.z / 2);
            const mapping = [ax, bx, ay, by, az, bz].join();
            if (this.builtFor !== isosurface || this.builtMapping !== mapping) {
                this.vertices?.delete();
                const { positions, normals, colours } = isosurface;
                this.vertices = new wasm.VectorLitMeshVertex();
                this.vertices.reserve(positions.length / 3);
                const vertex = new wasm.SCRTLitMeshVertex();
                vertex.u = 0;
                vertex.v = 0;
                vertex.selectionId = 0;
                for (let i = 0; i < positions.length; i += 3) {
                    vertex.x = ax * positions[i] + bx;
                    vertex.y = ay * positions[i + 1] + by;
                    vertex.z = az * positions[i + 2] + bz;
                    vertex.nx = normals[i];
                    vertex.ny = normals[i + 1];
                    vertex.nz = normals[i + 2];
                    vertex.colorArgb = colours[i / 3];
                    this.vertices.push_back(vertex);
                }
                vertex.delete();
                this.builtFor = isosurface;
                this.builtMapping = mapping;
            }
            // Draw the kept list. This does what ImmediateLitMeshContext does, without rebuilding the list each frame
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
    const isosurfaceMesh = new IsosurfaceMesh(wasmContext);
    sciChart3DSurface.rootEntity.children.add(isosurfaceMesh);

    // The car: a 3D model scene entity. The model is downloaded in the background (about 8 MB), and the scene
    // redraws when it arrives. It is placed so that its own origin is at (0, 0, 0) in car coordinates.
    class CarModel extends BaseSceneEntity3D<any> {
        type = ESceneEntityType.SCRTSceneEntity;
        constructor(context) {
            super(context);
            const model = new context.SCRTCADModelSceneEntity("AstonMartin/aston.glb.twi", "https://stagingdemo.scichart.com/fileshare/F1CarAssets");
            model.SetModelScale(MODEL_SCALE);
            // The world's origin is the middle of the domain, so move the car back by the domain's offset
            model.SetPosition(new context.TSRVector3(0, 0, -((Z_RANGE[0] + Z_RANGE[1]) / 2) * WORLD_PER_METRE));
            this.setNativeEntity(model);
        }
        get isLoaded() {
            // The model reports its parts once it has arrived
            try {
                return JSON.parse(this.nativeEntity.GetNodeHierarchyJson()).nodes.length > 0;
            } catch {
                return false;
            }
        }
    }
    const car = new CarModel(wasmContext);
    sciChart3DSurface.rootEntity.children.add(car);
    ui.loading.textContent = "Loading the car model (about 8 MB)…";
    const started = Date.now();
    const waitForCar = setInterval(() => {
        if (car.isLoaded) {
            clearInterval(waitForCar);
            ui.loading.style.display = "none";
            sciChart3DSurface.invalidateElement();
        } else if (Date.now() - started > 60000) {
            clearInterval(waitForCar);
            ui.loading.textContent = "The car model didn't load. The airflow is still shown.";
        }
    }, 200);

    // --- The wake plane: total pressure across the tunnel at one distance along the car ---
    // The total pressure coefficient Cp0 is 1 in undisturbed air. Lower values mean the air has lost energy, to
    // turbulence, to a slower wake or to spinning in a vortex; it is what a wake rake measures in a wind tunnel.
    const PLANE_STEP = 0.025;
    const planeCols = Math.round(span(X_RANGE) / PLANE_STEP) + 1;
    const planeRows = Math.round(1.6 / PLANE_STEP) + 1;
    const { sciChartSurface: planeSurface, wasmContext: planeContext } = await SciChartSurface.create(ui.planeDiv, {
        theme: new SciChartJsNavyTheme(),
        title: "Wake plane, seen from behind",
        titleStyle: { fontSize: 14 }
    });
    planeSurface.xAxes.add(new NumericAxis(planeContext, { axisTitle: "Across the car (m)", visibleRange: new NumberRange(X_RANGE[0], X_RANGE[1]), autoRange: EAutoRange.Never }));
    planeSurface.yAxes.add(new NumericAxis(planeContext, { axisTitle: "Height (m)", visibleRange: new NumberRange(0, 1.6), autoRange: EAutoRange.Never }));
    const CP0_STOPS = [[253, 231, 37], [248, 118, 92], [181, 54, 122], [81, 18, 124], [13, 10, 41]];
    const CP0_RANGE = [-0.2, 1];
    const planeColorMap = new HeatmapColorMap({
        minimum: CP0_RANGE[0],
        maximum: CP0_RANGE[1],
        gradientStops: CP0_STOPS.map((c, i) => ({ offset: i / (CP0_STOPS.length - 1), color: `rgb(${c.join(",")})` }))
    });
    const planeData = new UniformHeatmapDataSeries(planeContext, {
        xStart: X_RANGE[0] - PLANE_STEP / 2,
        xStep: PLANE_STEP,
        yStart: -PLANE_STEP / 2,
        yStep: PLANE_STEP,
        zValues: [[0]]
    });
    planeSurface.renderableSeries.add(new UniformHeatmapRenderableSeries(planeContext, { dataSeries: planeData, colorMap: planeColorMap }));
    planeSurface.chartModifiers.add(
        new CursorModifier({
            showTooltip: true,
            showAxisLabels: false,
            tooltipDataTemplate: (seriesInfos) =>
                seriesInfos
                    .filter((info) => info.isHit)
                    .map((info) => {
                        const row = Math.round(info.yValue / PLANE_STEP);
                        const col = Math.round((info.xValue - X_RANGE[0]) / PLANE_STEP);
                        const cp0 = planeValues[row]?.[col];
                        return `x ${info.xValue.toFixed(2)} m, height ${info.yValue.toFixed(2)} m: Cp0 ${Number.isFinite(cp0) ? cp0.toFixed(2) : "inside the car"}`;
                    })
        })
    );

    let planeValues = [];
    function updatePlane(z) {
        const zValues = [];
        let lowest = { cp0: Infinity, x: 0, y: 0 };
        for (let row = 0; row < planeRows; row++) {
            const y = row * PLANE_STEP;
            const values = [];
            for (let col = 0; col < planeCols; col++) {
                const x = X_RANGE[0] + col * PLANE_STEP;
                const f = flowAt(x, y, z, false);
                const cp0 = f.inside ? NaN : 1 - f.loss;
                values.push(cp0);
                if (cp0 < lowest.cp0) lowest = { cp0, x, y };
            }
            zValues.push(values);
        }
        planeData.setZValues(zValues);
        planeValues = zValues;
        planeOutlineData.clear();
        planeOutlineData.appendRange([X_RANGE[0], X_RANGE[1], X_RANGE[1], X_RANGE[0], X_RANGE[0]], [0, 0, 1.6, 1.6, 0], [z, z, z, z, z]);
        return lowest;
    }

    // --- The controls ---
    // Each surface's field, and its slider: Q on a log scale, turbulence intensity in per cent
    const SURFACES = {
        vortex: {
            field: gQ,
            slider: { min: 0.8, max: 2.4, step: 0.05, value: 1.3 },
            threshold: (value) => Math.pow(10, value),
            format: (threshold) => (threshold < 10 ? threshold.toFixed(1) : threshold.toFixed(0)),
            // Coloured by the air speed through the core
            colour: (speed) => argb(speedColour(speed)),
            describe: (text) => `vortex cores, where Q is above ${text}`
        },
        turbulence: {
            field: gTurbulence,
            slider: { min: 0.1, max: 0.4, step: 0.01, value: 0.2 },
            // One see-through colour, so the car and streamlines show through the wake
            colour: () => argb([250, 150, 60], 110),
            threshold: (value) => value,
            format: (threshold) => `${Math.round(threshold * 100)}%`,
            describe: (text) => `the turbulent wake, where turbulence intensity is above ${text}`
        }
    };
    function updateIsosurface() {
        const surface = SURFACES[ui.surfaceSelect.value];
        ui.levelInput.disabled = !surface;
        if (surface) {
            const threshold = surface.threshold(Number(ui.levelInput.value));
            ui.levelOutput.textContent = surface.format(threshold);
            isosurface = buildIsosurface(surface.field, threshold);
            isosurface.colours = isosurface.speeds.map(surface.colour);
        } else {
            isosurface = null;
            ui.levelOutput.textContent = "";
        }
        sciChart3DSurface.invalidateElement();
    }
    function updateReadout(z, lowest) {
        const where = z < -2.9 ? "in front of the car" : z <= 2 ? "alongside the car" : `${(z - 2).toFixed(1)} m behind the rear wing`;
        ui.readout.textContent =
            `Wake plane ${where}: lowest total pressure Cp0 = ${lowest.cp0.toFixed(2)}, ` +
            `at ${lowest.x.toFixed(2)} m across and ${lowest.y.toFixed(2)} m above the ground. ` +
            `Surface: ${SURFACES[ui.surfaceSelect.value]?.describe(ui.levelOutput.textContent) ?? "none"}.`;
    }
    function onPlaneChanged() {
        const z = Number(ui.planeInput.value);
        ui.planeOutput.textContent = `${z.toFixed(1)} m`;
        updateReadout(z, updatePlane(z));
    }
    const setKey = (id, stops, min, max) => {
        ui.key(id, "min").textContent = min;
        ui.key(id, "max").textContent = max;
        ui.key(id, "bar").style.background = `linear-gradient(to right, ${stops.map((c) => `rgb(${c.join(",")})`).join(", ")})`;
    };
    function onColourChanged() {
        const mode = ui.colourSelect.value;
        colourStreamlines(mode);
        ui.key("lines", "label").textContent =
            mode === "speed" ? "Streamlines: air speed, as a multiple of the free-stream speed" : "Streamlines: turbulence intensity";
        if (mode === "speed") setKey("lines", SPEED_STOPS, `${SPEED_RANGE[0]}×`, `${SPEED_RANGE[1]}×`);
        else setKey("lines", TURBULENCE_STOPS, "0%", `${TURBULENCE_MAX * 100}%`);
    }
    ui.key("plane", "label").textContent = "Wake plane: total pressure coefficient Cp0 (1 = undisturbed air)";
    setKey("plane", CP0_STOPS, CP0_RANGE[0].toFixed(1), CP0_RANGE[1].toFixed(1));
    ui.colourSelect.addEventListener("change", onColourChanged);
    ui.streamlinesCheckbox.addEventListener("change", () => (streamlineSeries.isVisible = ui.streamlinesCheckbox.checked));
    ui.surfaceSelect.addEventListener("change", () => {
        const surface = SURFACES[ui.surfaceSelect.value];
        if (surface) Object.assign(ui.levelInput, surface.slider);
        updateIsosurface();
        onPlaneChanged();
    });
    ui.carCheckbox.addEventListener("change", () => {
        car.isVisible = ui.carCheckbox.checked;
        sciChart3DSurface.invalidateElement();
    });
    ui.levelInput.addEventListener("input", () => {
        updateIsosurface();
        onPlaneChanged();
    });
    ui.planeInput.addEventListener("input", onPlaneChanged);
    onColourChanged();
    updateIsosurface();
    onPlaneChanged();
    // #region_A_end
}

windTunnelChart("scichart-root");

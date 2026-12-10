import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright";

const docsUrl = process.env.SCICHART_DOCS_URL ?? "http://localhost:3000/documentation/js/current/";
const extendedLinePage = "scichart-extensions/scichart-financial-tools/annotation-types/trend-line-annotations/extended-line-annotation/";

test("ExtendedLineAnnotation previews use WASM from the loaded SciChart release", async () => {
    const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
    try {
        const page = await browser.newPage();
        const wasmErrors = [];
        const recordWasmError = message => {
            if (/could not load scichart webassembly module|webassembly module is from a different version/i.test(message)) {
                wasmErrors.push(message);
            }
        };
        page.on("console", message => recordWasmError(message.text()));
        page.on("pageerror", error => recordWasmError(error.message));

        await page.goto(new URL(extendedLinePage, docsUrl).href, { waitUntil: "domcontentloaded" });
        const previews = page.locator("article iframe[srcdoc]");
        await Promise.all([0, 1].map(async index => {
            const preview = previews.nth(index).contentFrame();
            const annotationGrip = preview.locator("#scichart-root_Adorner circle").first();
            await annotationGrip.waitFor({ timeout: 15_000 });
            const { wasmUrls, version } = await annotationGrip.evaluate(async () => ({
                wasmUrls: performance.getEntriesByType("resource")
                    .map(entry => entry.name)
                    .filter(url => /\/scichart(?:-nosimd)?\.wasm$/.test(url)),
                version: (await import("scichart")).libraryVersion
            }));
            assert.ok(wasmUrls.length, `Preview ${index + 1} must load WASM`);
            for (const url of wasmUrls) {
                assert.ok(url.includes(`/npm/scichart@${version}/_wasm/`), `Preview ${index + 1} loaded ${url} with SciChart ${version}`);
            }
        }));
        assert.deepEqual(wasmErrors, []);
    } finally {
        await browser.close();
    }
});

---
sidebar_position: 135
sidebar_label: Logic Analyzer
title: "Logic Analyzer: What It Is & How to Read One (Interactive Example)"
description: "What a logic analyzer is, how it samples digital signals, how to read its timing display and decode SPI, I2C and UART, and how it differs from an oscilloscope."
keywords:
    [
        "logic analyzer",
        "logic analyser",
        "what is a logic analyzer",
        "what does a logic analyzer do",
        "how does a logic analyzer work",
        "how to use a logic analyzer",
        "logic analyzer vs oscilloscope",
        "oscilloscope vs logic analyzer",
        "logic analyzer software",
        "usb logic analyzer",
        "digital logic analyzer",
        "protocol decoder",
        "spi decoding",
        "i2c decoding",
        "uart decoding",
        "timing diagram"
    ]
image: /img/learn/logic-analyzer-og.png
related: [oscilloscope, nyquist-and-aliasing, downsampling, big-data-visualization]
datePublished: 2026-12-11
---

<head>
    <script type="application/ld+json">
        {JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": "What is a logic analyzer used for?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "A logic analyzer is used to debug digital circuits and firmware. It records many digital signals at once, such as a microcontroller's SPI, I2C and UART buses, chip selects, interrupts and GPIO pins, and decodes the buses into bytes, addresses and text. Engineers use it to find protocol errors, wrong data, timing problems between signals, missed interrupts and glitches."
                        }
                    },
                    {
                        "@type": "Question",
                        "name": "How does a logic analyzer work?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "A logic analyzer compares the voltage on each channel to a threshold, turning it into a 1 or a 0, and stores a sample of every channel on each tick of a sample clock. In timing mode it uses its own fast clock; in state mode it samples on the circuit's own clock. A trigger on a pattern, edge or protocol event decides which part of the signal is kept in memory, and software then draws the channels against time and decodes the buses."
                        }
                    },
                    {
                        "@type": "Question",
                        "name": "What is the difference between a logic analyzer and an oscilloscope?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "An oscilloscope measures the actual voltage of a few channels, usually two or four, so it shows the shape of a signal: its levels, edges, noise and ringing. A logic analyzer records many digital channels, often 16 or more, as ones and zeros against a threshold, triggers on bit patterns and decodes buses such as I2C, SPI and UART. Use a logic analyzer for what a digital system is doing, and an oscilloscope for signal quality."
                        }
                    },
                    {
                        "@type": "Question",
                        "name": "How do you use a logic analyzer?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "Connect the analyzer's ground to the circuit's ground, clip a probe lead to each signal and name the channels. Set the threshold for the logic family, a sample rate several times the fastest signal, and a capture length that covers the event. Set a trigger, run the capture, add a protocol decoder to each bus, then zoom in and use timing markers to measure and read the decoded data."
                        }
                    },
                    {
                        "@type": "Question",
                        "name": "What sample rate does a logic analyzer need?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "More than twice the frequency of the fastest signal just to see it, and in practice several samples per period to time it. Every edge is uncertain by up to one sample period, so four samples per clock period time edges to within a quarter of a period. At 10 million samples per second, a 1 MHz SPI clock gets 10 samples per period and a 115,200 baud UART gets about 87 samples per bit."
                        }
                    },
                    {
                        "@type": "Question",
                        "name": "How do I build a logic analyzer display in JavaScript?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": "Store the capture in one table, with the sample times once and a column of 0s and 1s per channel, and draw each channel as a stepped (digital) line in its own lane on a shared time axis. With SciChart.js, use a TableDataSeries, one FastLineRenderableSeries per channel with yArrayFilter and lineType: ELineType.Digital, Y axes stacked with LeftAlignedOuterVerticallyStackedAxisLayoutStrategy, and zoom and pan modifiers in the X direction. The chart code is the same in React, with scichart-react, and in Angular, with scichart-angular."
                        }
                    }
                ]
            })}
    </script>
</head>

# Logic Analyzer

## What is a logic analyzer?

A **logic analyzer** (also spelled logic analyser) is an instrument that records many digital signals at once and shows them as ones and zeros against a shared time axis. It compares each channel to a threshold voltage, stores millions of samples, and decodes buses such as SPI, I2C and UART, so you can see what a digital circuit is doing.

![A logic analyzer display in a dark navy theme: sixteen channels stacked one above another against a shared time axis in microseconds. IRQ and the SPI chip select, clock and data lines are at the top, then I2C clock and data, UART transmit and receive, a PWM output, two quadrature encoder lines and four firmware state lines, each drawn as a stepped line between 0 and 1, with timing markers A and B near the left](/img/learn/logic-analyzer-og.png)

*Sixteen channels of a simulated microcontroller board captured at 10 million samples per second: a sensor's interrupt and SPI reads, an I2C temperature read, a line of UART text, a PWM output, a motor encoder and four firmware state pins. [Try the interactive version](#how-to-build-a-logic-analyzer-display-in-javascript-react-or-angular).*

:::tip Key takeaways
- A logic analyzer turns each wire into a 0 or a 1 by comparing it to a threshold, then records every channel on the same sample clock.
- Read the display from top to bottom at one moment in time, and from left to right to follow a sequence of events.
- Protocol decoders turn the edges on a bus into bytes, addresses and text, so you read 0xA8 instead of counting pulses.
- The sample rate sets how finely edges are timed, and the memory depth divided by the sample rate sets how long one capture lasts.
- Use a logic analyzer for timing and data across many digital lines, and an oscilloscope for the shape of one or two signals.
:::

Firmware and hardware engineers use logic analyzers to debug communication between chips, check the timing of interrupts and chip selects, find glitches and race conditions, and confirm that a device sends the bytes it should.

## How does a logic analyzer work?

A logic analyzer has four parts: probes, comparators, sample memory and a trigger.

- Probes and threshold. A probe lead connects to each signal and to ground. A comparator on each channel decides whether the voltage is above the **threshold**, a 1, or below it, a 0. The threshold is set to suit the logic family, for example around half the supply on 3.3 V logic.
- Sampling. In **timing mode** (asynchronous sampling) the analyzer samples every channel on its own fast clock, so the display shows when each edge happened, to within one sample. In **state mode** (synchronous sampling) it samples only on an edge of the circuit's own clock, recording the value of a bus each time the circuit itself reads it.
- Memory depth. Each sample of every channel goes into memory. The memory depth, in samples per channel, divided by the sample rate is how long one capture lasts.
- Trigger. The trigger decides which part of the signal ends up in memory. A logic analyzer can trigger on a pattern across channels (CS# low and IRQ high), on an edge, on a sequence of events, or, with a protocol trigger, on a particular byte or address. Memory keeps samples from before the trigger as well as after it, so you see what led up to the event.

Bench logic analyzers have dozens to hundreds of channels, and systems for large designs have thousands. USB logic analyzers, which stream or upload their samples to software on a computer, commonly have 8 or 16. A **mixed-signal oscilloscope** (MSO) adds 8 or 16 logic channels to an oscilloscope.

## How to read a logic analyzer display

Each channel is a lane, with its name on the left and time running left to right. A high line is a 1 and a low line is a 0. A vertical line through all the lanes is one moment, so you can read the state of every channel at that instant. The diagram below is one SPI transaction from the demo on this page, drawn as a logic analyzer shows it.

![A logic analyzer timing diagram of one SPI transaction. Four lanes: CS#, SCLK, MOSI and MISO. CS# goes low to start the transaction and high to end it. SCLK makes 16 pulses, one per microsecond. Orange dots mark where MOSI and MISO are sampled, on each rising edge of SCLK. The bits above each data lane read 1010 1000 0000 0000 on MOSI and 0000 0000 1101 1100 on MISO, and boxes underneath decode them to the bytes 0xA8 and 0x00 on MOSI, and 0x00 and 0xDC on MISO. Markers A and B on two neighbouring rising edges are 1 µs apart, so the clock runs at 1 MHz](./logic-analyzer-spi-reading.svg)

- The transaction. CS# (chip select, active low, hence the #) goes low to start the transaction and high to end it. Nothing on the other SPI lines means anything while CS# is high.
- Sampling. Each rising edge of SCLK is the moment the chip reads the data lines. The orange dots mark them. In this SPI mode (mode 0), data changes on the falling edge and is read on the rising edge, so it is always stable when read.
- Bits and bytes. Reading MOSI at the eight dots, most significant bit first, gives 1010 1000, which is 0xA8. The decoder row does this for every byte.
- Timing. Markers A and B sit on two neighbouring rising edges. The time between them, 1 µs, is one clock period, so the clock runs at 1 ÷ 1 µs = 1 MHz.

To describe a capture, give the channels, the event and the timing: "With a 1 MHz SPI clock, CS# goes low 2.5 µs before the first rising clock edge; the controller sends 0xA8 (read register 0x28) and the sensor answers 0x00, 0xDC, 0x00, 0x0F."

## How to use a logic analyzer, step by step

1. Connect the analyzer's ground lead to the circuit's ground first. Without a shared ground the comparators can't tell a 1 from a 0.
2. Clip one probe lead to each signal you want to see, and note which channel is which. Name the channels in the software (CS#, SCLK, MOSI…).
3. Set the threshold for the logic family, for example 1.65 V for 3.3 V logic, or pick the family from a list.
4. Set the sample rate to several samples per period of the fastest signal (see the next section), and the memory depth or capture length to cover the event.
5. Set a trigger: an edge on a chip select, a pattern, or a protocol trigger such as "I2C address 0x48". Leave some memory for samples before the trigger.
6. Run the capture, then add a protocol decoder to each bus, choosing its type, its pins and settings such as the SPI mode or the UART baud rate.
7. Zoom into the event, place timing markers on edges to measure delays and frequencies, and read the decoded data.

## Protocol decoding: SPI, I2C and UART

A **protocol decoder** reads the 1s and 0s of a bus the way the receiving chip would, and writes the result over the waveform. The three serial buses most often decoded on microcontroller boards are SPI, I2C and UART.

| | SPI | I2C | UART |
| --- | --- | --- | --- |
| Wires | Clock (SCLK), data out (MOSI), data in (MISO), chip select (CS#) per device | Clock (SCL) and data (SDA), shared by every device | One data line each way (TX and RX), no clock |
| How a frame starts | CS# goes low | START: SDA falls while SCL is high | A start bit: the idle-high line goes low for one bit time |
| When a bit is read | On one clock edge, set by the SPI mode (rising edge in mode 0) | While SCL is high; SDA may change only while SCL is low | In the middle of each bit time, counted from the start bit |
| Bit order | Usually most significant bit first | Most significant bit first, then an acknowledge bit | Least significant bit first, then a stop bit |
| Addressing | One chip select line per device | A 7-bit address and a read or write bit at the start of each frame | Point to point, no address |
| Common speeds | 1 MHz to tens of MHz | 100 kbit/s (standard mode), 400 kbit/s (fast mode), 1 Mbit/s (fast-mode plus) | 9,600 and 115,200 baud are common |
| What the decoder needs from you | The four pins, the mode and the bit order | The two pins | The pin, the baud rate, data bits, parity and stop bits |

SPI's data lines are also named COPI and CIPO (controller out, peripheral in, and the reverse) or SDO and SDI. A UART decoder can't find the clock in the signal, so a wrong baud rate gives wrong characters, not an error.

## What sample rate does a logic analyzer need?

The sample rate decides how precisely you see edges. A logic analyzer in timing mode only knows that an edge happened somewhere between two samples, so every edge time is uncertain by up to one sample period. To see a signal at all, take more than two samples per period of the fastest signal; to measure its timing, take several. With four samples per period, each high or low half of a clock holds at least two samples, and edge times are known to within a quarter of a period.

A worked example with the capture on this page, sampled at 10 MS/s (one sample every 100 ns):

| Signal | Rate | Samples per period or bit |
| --- | --- | --- |
| SPI clock | 1 MHz (1 µs period) | 10 per clock period |
| I2C clock | 100 kHz (10 µs period) | 100 per clock period |
| UART | 115,200 baud (8.68 µs a bit) | 86.8 per bit |
| PWM | 20 kHz (50 µs period) | 500 per period |

At 10 MS/s an SPI clock of 10 MHz would get only one sample per period, and the analyzer would draw an irregular, wrong clock. Raising the rate to 50 MS/s gives five samples per period.

Memory depth sets the capture length: 10 million samples per channel at 10 MS/s is 1 second. Doubling the sample rate halves the time a capture covers, so at high rates a trigger on the event, or just before it, decides whether the event is in memory at all.

## Logic analyzer vs oscilloscope

An [oscilloscope](/learn/applications/oscilloscope/) measures the voltage of a few channels, so it shows the shape of a signal: its levels, rise times, overshoot, ringing and noise. A logic analyzer records many channels as 1s and 0s and decodes them.

| | Logic analyzer | Oscilloscope |
| --- | --- | --- |
| Shows | 1s and 0s against time, and decoded data | Voltage against time |
| Channels | 8 to hundreds | Usually 2 or 4 |
| Vertical detail | One bit: above or below the threshold | The voltage, to 8 to 12 bits or more |
| Triggers on | Patterns across channels, sequences, bus addresses and data | Edges, pulse widths, runts, levels |
| Use it to find | Wrong data, protocol errors, timing between many lines, firmware state | Slow or ringing edges, wrong voltage levels, noise, crosstalk |

When a decoded byte is wrong but the timing looks right, look at the same signal on an oscilloscope: a slow edge or ringing that crosses the threshold twice shows up on a logic analyzer only as an extra, very short pulse.

## Logic analyzer software

Most logic analyzers today are a small USB box and software on a computer, and even bench instruments save captures for analysis on a PC. The software does most of the work. It typically handles:

- Naming and grouping channels, and showing a bus as one lane of hex values.
- Protocol decoders for SPI, I2C, UART, CAN, USB, JTAG and many more, often with the option of writing your own.
- Triggers, timing markers, and measurements such as frequency, duty cycle and pulse width.
- Search: jump to every frame with a given address, every glitch shorter than a set time, or every error.
- Export to CSV or a binary format for analysis in other tools.

The display is the demanding part. One capture can hold hundreds of millions of samples across all channels, and an engineer zooms from the whole capture down to single samples and back many times a minute. Drawing every sample would be far too slow, so analyzer software keeps the minimum and maximum of each pixel's worth of samples, a form of [downsampling](/learn/big-data/downsampling/) that never hides a pulse, however short.

## Common logic analyzer mistakes

- **No shared ground.** Probe leads without the ground connected pick up noise and read random 1s and 0s. Connect at least one ground lead, close to the signals you're measuring.
- **Reading an aliased clock as real.** At fewer than two samples per period, a fast clock can draw as a slower, regular square wave, which looks plausible. If a measured frequency is lower than you expect, raise the sample rate and measure again.
- **Wrong threshold.** A 1.8 V signal read with a 3.3 V logic threshold never reaches a 1. Check the threshold against the logic family before trusting a capture.
- **Wrong decoder settings.** A UART at the wrong baud rate, or SPI in the wrong mode or bit order, decodes to plausible but wrong bytes. Confirm the settings by measuring one bit time or one clock period with the markers.
- **Capture too short.** The event you're after happens after the memory fills. Trigger on it, or on something just before it, instead of capturing from the moment you press Run.

## How to build a logic analyzer display in JavaScript, React or Angular

SciChart.js draws charts with WebGL and WebGPU, so a display of millions of samples per channel stays smooth to zoom and pan. The demo below loads a 16-channel capture of a simulated microcontroller board at 10 MS/s into one `TableDataSeries`, and draws each channel as a digital line in a lane of its own.

Choose **Samples per channel** to load 1, 4 or 10 million samples per channel (up to 160 million points); the status line shows how long the capture took to make and load. Press **SPI read**, **I2C read** or **UART line** to zoom to a transaction, with markers **A** and **B** placed one clock period or one bit apart, and **Whole capture** to see all of it. Move the mouse over the chart: each lane shows its channel's level at the cursor, and the line above the chart decodes the SPI bytes, the I2C address and data, and the UART text at that moment, reading them back from the chart's data. Drag the markers onto edges to measure, drag the chart to pan, use the mouse wheel to zoom in time, and double-click to show the whole capture.

<LiveDocSnippet maxWidth={'100%'} height={760} name="./Basic/demo" />

<LearnCta position="top" chart="logic analyzer display" demo="digital-line-chart" demoLabel="digital line chart" docs="/2d-charts/chart-types/fast-line-digital-renderable-series/" docsLabel="SciChart.js digital line chart documentation" />

Here is the code for this logic analyzer. The signal generator, the protocol decoders and the HTML controls are plain JavaScript; SciChart.js stores the capture, draws the lanes, and handles the cursor, the markers, zooming and panning.

<CodeSnippetBlock labels={["JavaScript", "React", "Angular"]}>
    ```ts showLineNumbers file=./Basic/demo.ts start=#region_A_start end=#region_A_end
    ```

    ```tsx
    import { SciChartReact } from "scichart-react";
    import {
        SciChartSurface,
        NumericAxis,
        NumberRange,
        EAutoRange,
        EAxisAlignment,
        ELineType,
        EXyDirection,
        FastLineRenderableSeries,
        TableDataSeries,
        LeftAlignedOuterVerticallyStackedAxisLayoutStrategy,
        ZoomPanModifier,
        MouseWheelZoomModifier,
        ZoomExtentsModifier,
        SciChartJsNavyTheme
    } from "scichart";

    const initChart = async (rootElement: string | HTMLDivElement) => {
        const { sciChartSurface, wasmContext } = await SciChartSurface.create(rootElement, {
            theme: new SciChartJsNavyTheme()
        });
        // One lane per channel: the Y axes are stacked one above another
        sciChartSurface.layoutManager.leftOuterAxesLayoutStrategy = new LeftAlignedOuterVerticallyStackedAxisLayoutStrategy();
        sciChartSurface.xAxes.add(new NumericAxis(wasmContext, { axisTitle: "Time (µs)" }));

        // names: one per channel; times: Float64Array; levels: one Float64Array of 0s and 1s per channel
        const { names, times, levels } = await getYourCaptureData();
        // One table holds the whole capture: the times once, and a column for each channel
        const capture = new TableDataSeries(wasmContext, {
            xValues: times,
            yValuesArray: levels,
            valueNames: names,
            dataIsSortedInX: true,
            dataEvenlySpacedInX: true,
            containsNaN: false
        });
        names.forEach((name: string, index: number) => {
            const yAxis = new NumericAxis(wasmContext, {
                id: `lane${index}`,
                axisAlignment: EAxisAlignment.Left,
                axisTitle: name,
                autoRange: EAutoRange.Never,
                visibleRange: new NumberRange(-0.2, 1.2),
                drawLabels: false,
                drawMajorGridLines: false,
                drawMinorGridLines: false,
                drawMajorBands: false
            });
            sciChartSurface.yAxes.add(yAxis);
            // Each line draws one column of the table as a digital (stepped) line
            sciChartSurface.renderableSeries.add(
                new FastLineRenderableSeries(wasmContext, {
                    dataSeries: capture,
                    yArrayFilter: index,
                    yAxisId: yAxis.id,
                    stroke: "#50C7E0",
                    lineType: ELineType.Digital
                })
            );
        });
        // Zoom and pan in time only
        sciChartSurface.chartModifiers.add(
            new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
            new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
            new ZoomExtentsModifier({ xyDirection: EXyDirection.XDirection })
        );
        return { sciChartSurface };
    };

    // SciChartReact creates the chart, sizes it and cleans it up
    export const LogicAnalyzer = () => <SciChartReact initChart={initChart} style={{ width: "100%", height: 640 }} />;
    ```

    ```ts
    import { Component } from "@angular/core";
    import { ScichartAngularComponent } from "scichart-angular";
    import {
        SciChartSurface,
        NumericAxis,
        NumberRange,
        EAutoRange,
        EAxisAlignment,
        ELineType,
        EXyDirection,
        FastLineRenderableSeries,
        TableDataSeries,
        LeftAlignedOuterVerticallyStackedAxisLayoutStrategy,
        ZoomPanModifier,
        MouseWheelZoomModifier,
        ZoomExtentsModifier,
        SciChartJsNavyTheme
    } from "scichart";

    const initChart = async (rootElement: string | HTMLDivElement) => {
        const { sciChartSurface, wasmContext } = await SciChartSurface.create(rootElement, {
            theme: new SciChartJsNavyTheme()
        });
        // One lane per channel: the Y axes are stacked one above another
        sciChartSurface.layoutManager.leftOuterAxesLayoutStrategy = new LeftAlignedOuterVerticallyStackedAxisLayoutStrategy();
        sciChartSurface.xAxes.add(new NumericAxis(wasmContext, { axisTitle: "Time (µs)" }));

        // names: one per channel; times: Float64Array; levels: one Float64Array of 0s and 1s per channel
        const { names, times, levels } = await getYourCaptureData();
        // One table holds the whole capture: the times once, and a column for each channel
        const capture = new TableDataSeries(wasmContext, {
            xValues: times,
            yValuesArray: levels,
            valueNames: names,
            dataIsSortedInX: true,
            dataEvenlySpacedInX: true,
            containsNaN: false
        });
        names.forEach((name: string, index: number) => {
            const yAxis = new NumericAxis(wasmContext, {
                id: `lane${index}`,
                axisAlignment: EAxisAlignment.Left,
                axisTitle: name,
                autoRange: EAutoRange.Never,
                visibleRange: new NumberRange(-0.2, 1.2),
                drawLabels: false,
                drawMajorGridLines: false,
                drawMinorGridLines: false,
                drawMajorBands: false
            });
            sciChartSurface.yAxes.add(yAxis);
            // Each line draws one column of the table as a digital (stepped) line
            sciChartSurface.renderableSeries.add(
                new FastLineRenderableSeries(wasmContext, {
                    dataSeries: capture,
                    yArrayFilter: index,
                    yAxisId: yAxis.id,
                    stroke: "#50C7E0",
                    lineType: ELineType.Digital
                })
            );
        });
        // Zoom and pan in time only
        sciChartSurface.chartModifiers.add(
            new ZoomPanModifier({ xyDirection: EXyDirection.XDirection }),
            new MouseWheelZoomModifier({ xyDirection: EXyDirection.XDirection }),
            new ZoomExtentsModifier({ xyDirection: EXyDirection.XDirection })
        );
        return { sciChartSurface };
    };

    @Component({
        selector: "app-logic-analyzer",
        standalone: true,
        imports: [ScichartAngularComponent],
        // scichart-angular creates the chart, sizes it and cleans it up
        template: `<scichart-angular [initChart]="initChart" style="display: block; width: 100%; height: 640px"></scichart-angular>`
    })
    export class LogicAnalyzerComponent {
        initChart = initChart;
    }
    ```
</CodeSnippetBlock>

Key points:

- One `TableDataSeries` holds the whole capture: the sample times once, and one numeric column per channel. Every `FastLineRenderableSeries` points at the same table and picks its channel with `yArrayFilter`, so the times are stored once, not 16 times. The demo appends the capture in blocks of 500,000 rows with `appendRangeN`, so only one block is ever held in JavaScript memory.
- `lineType: ELineType.Digital` draws each channel as a stepped line, holding each level until the next sample, as a logic analyzer does.
- `LeftAlignedOuterVerticallyStackedAxisLayoutStrategy` stacks the Y axes, one lane per channel, down the left of the chart. Each lane's fixed visible range leaves room above the high level for the channel's name, a `NativeTextAnnotation`.
- Zoomed out, SciChart.js resamples each line to the pixels on screen, keeping every pulse visible, so the whole capture draws as fast as a short one. The cursor and decoders read samples back from the table with `getNativeYValues(channel)`, and the markers are editable `VerticalLineAnnotation`s.

This demo stays under 10 million samples per channel so it loads quickly in any browser. With the optional [64-bit WebAssembly build](/2d-charts/surface/larger-datasets-with-wasm64/), SciChart.js holds up to a billion data points in one page, enough for long, deep captures.

**See it in the demo app:** [JavaScript digital line chart](https://www.scichart.com/demo/javascript/digital-line-chart) · [React digital line chart](https://www.scichart.com/demo/react/digital-line-chart) · [Angular digital line chart](https://www.scichart.com/demo/angular/digital-line-chart). Related techniques: [React vertically stacked axes](https://www.scichart.com/demo/react/vertically-stacked-axes), [React chart with one million points](https://www.scichart.com/demo/react/chart-performance-load-one-million-points) and [React vertical slice modifier](https://www.scichart.com/demo/react/chart-vertical-slice-modifier).

**Go deeper:** [SciChart.js digital line chart documentation](/2d-charts/chart-types/fast-line-digital-renderable-series/), the [DataSeries API overview](/2d-charts/chart-types/data-series-api/data-series-api-overview/) (including `TableDataSeries`), [vertically stacked axes](/2d-charts/axis-api/multi-axis-and-layout/vertically-stacked-axis-layout/), [resampling](/2d-charts/chart-types/data-series-api/resampling/), the [vertical line annotation](/2d-charts/annotations-api/vertical-line-annotation/), and the learning center guides to the [oscilloscope](/learn/applications/oscilloscope/), [Nyquist and aliasing](/learn/applications/signal-processing/nyquist-and-aliasing/) and [big data visualization](/learn/big-data/big-data-visualization/). For the industries, see SciChart for [design, emulation and test](https://www.scichart.com/design-emulation-test/) and for [instrumentation](https://www.scichart.com/best-instrumentation-engineering-software/), and a [logic analyzer built with SciChart WPF](https://www.scichart.com/case-studies/digital-logic-analyzer-app-for-big-data-visualization-from-electronical-sensors/) for terabyte-sized semiconductor captures.

## Frequently asked questions

### What is a logic analyzer used for?

A logic analyzer is used to debug digital circuits and firmware. It records many digital signals at once, such as a microcontroller's SPI, I2C and UART buses, chip selects, interrupts and GPIO pins, and decodes the buses into bytes, addresses and text. Engineers use it to find protocol errors, wrong data, timing problems between signals, missed interrupts and glitches.

### How does a logic analyzer work?

A logic analyzer compares the voltage on each channel to a threshold, turning it into a 1 or a 0, and stores a sample of every channel on each tick of a sample clock. In timing mode it uses its own fast clock; in state mode it samples on the circuit's own clock. A trigger on a pattern, edge or protocol event decides which part of the signal is kept in memory, and software then draws the channels against time and decodes the buses.

### What is the difference between a logic analyzer and an oscilloscope?

An oscilloscope measures the actual voltage of a few channels, usually two or four, so it shows the shape of a signal: its levels, edges, noise and ringing. A logic analyzer records many digital channels, often 16 or more, as ones and zeros against a threshold, triggers on bit patterns and decodes buses such as I2C, SPI and UART. Use a logic analyzer for what a digital system is doing, and an oscilloscope for signal quality.

### How do you use a logic analyzer?

Connect the analyzer's ground to the circuit's ground, clip a probe lead to each signal and name the channels. Set the threshold for the logic family, a sample rate several times the fastest signal, and a capture length that covers the event. Set a trigger, run the capture, add a protocol decoder to each bus, then zoom in and use timing markers to measure and read the decoded data.

### What sample rate does a logic analyzer need?

More than twice the frequency of the fastest signal just to see it, and in practice several samples per period to time it. Every edge is uncertain by up to one sample period, so four samples per clock period time edges to within a quarter of a period. At 10 million samples per second, a 1 MHz SPI clock gets 10 samples per period and a 115,200 baud UART gets about 87 samples per bit.

### How do I build a logic analyzer display in JavaScript?

Store the capture in one table, with the sample times once and a column of 0s and 1s per channel, and draw each channel as a stepped (digital) line in its own lane on a shared time axis. With SciChart.js, use a `TableDataSeries`, one `FastLineRenderableSeries` per channel with `yArrayFilter` and `lineType: ELineType.Digital`, Y axes stacked with `LeftAlignedOuterVerticallyStackedAxisLayoutStrategy`, and zoom and pan modifiers in the X direction. The chart code is the same in React, with `scichart-react`, and in Angular, with `scichart-angular`.

## Sources

- Tektronix (2003), [XYZs of Logic Analyzers](https://web.mit.edu/6.111/www/s2007/handouts/LA.pdf), primer 52W-14266-1 (course copy hosted by MIT 6.111). Probes and thresholds, timing (asynchronous) and state (synchronous) acquisition, memory depth, and triggering.
- NXP Semiconductors, [UM10204 I2C-bus specification and user manual](https://www.nxp.com/docs/en/user-guide/UM10204.pdf). START and STOP conditions, when SDA may change, 7-bit addresses, acknowledge bits and the standard, fast and fast-mode plus bit rates.
- Dhaker, P., [Introduction to SPI Interface](https://www.analog.com/en/resources/analog-dialogue/articles/introduction-to-spi-interface.html), Analog Dialogue, Analog Devices (2018). SPI's four signals, chip select, and the clock polarity and phase modes.
- Peña, E. and Legaspi, M. G., [UART: A Hardware Communication Protocol](https://www.analog.com/en/resources/analog-dialogue/articles/uart-a-hardware-communication-protocol.html), Analog Dialogue, Analog Devices (2020). UART framing: the idle level, start bit, data bits sent least significant first, parity and stop bits, and baud rate.

<LearnCta position="bottom" chart="logic analyzer display" demo="digital-line-chart" demoLabel="digital line chart" docs="/2d-charts/chart-types/fast-line-digital-renderable-series/" docsLabel="SciChart.js digital line chart documentation" />

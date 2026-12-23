/**
 * descriptions.test.ts
 *
 * What a screen reader is told about the spectrum: the kind of spectrum for every source type, and
 * the comparison and reference strips.
 */

import { describe, expect, it } from "vitest";
import { type ElementId, TUBE_ELEMENTS } from "../../src/line-spectra/model/AtomicLines.js";
import { LineSpectraModel } from "../../src/line-spectra/model/LineSpectraModel.js";
import { SourceType } from "../../src/line-spectra/model/SourceType.js";
import { cursorValueText } from "../../src/line-spectra/view/cursorValueText.js";
import { createLineSpectraDetailsProperty } from "../../src/line-spectra/view/LineSpectraScreenSummaryContent.js";

const gas = (id: ElementId) => TUBE_ELEMENTS.find((element) => element.id === id) ?? null;

describe("Line Spectra summary", () => {
  const detailsFor = (sourceType: SourceType): string => {
    const model = new LineSpectraModel();
    model.sourceTypeProperty.value = sourceType;
    return createLineSpectraDetailsProperty(model).value;
  };

  it.each([
    ["discharge tube", SourceType.DISCHARGE_TUBE, "656.3"],
    ["flame test", SourceType.FLAME_TEST, "670.8"],
  ])("names the brightest line of a %s", (_name, sourceType, line) => {
    expect(detailsFor(sourceType)).toContain(`has bright lines; the brightest is at ${line} nanometres`);
  });

  it.each([
    ["white light through hydrogen", SourceType.ABSORPTION, "656.3"],
    ["the Sun", SourceType.SUN, "393.3"],
  ])("names the darkest line of %s", (_name, sourceType, line) => {
    const details = detailsFor(sourceType);
    expect(details).toContain(`continuous, crossed by dark lines; the darkest is at ${line} nanometres`);
    expect(details).not.toContain("bright");
  });

  it("says a light bulb has no lines", () => {
    const details = detailsFor(SourceType.LIGHT_BULB);
    expect(details).toContain("continuous, with no lines");
    expect(details).not.toContain("brightest");
  });

  it("does not name the mystery gas", () => {
    const model = new LineSpectraModel();
    model.sourceTypeProperty.value = SourceType.MYSTERY;
    const details = createLineSpectraDetailsProperty(model).value;
    expect(details).toContain("the mystery tube");
    expect(details.toLowerCase()).not.toContain(model.mystery.answerProperty.value[0]?.id);
  });

  it("lists the strongest lines of the reference and comparison gases while they are shown", () => {
    const model = new LineSpectraModel();
    const detailsProperty = createLineSpectraDetailsProperty(model);
    expect(detailsProperty.value).not.toContain("reference");
    model.referenceElementProperty.value = gas("sodium");
    expect(detailsProperty.value).toContain(
      "The reference, Sodium, has its strongest lines at 589.0, 589.6 nanometres.",
    );

    model.showEmissionComparisonProperty.value = true;
    expect(detailsProperty.value).not.toContain("emission of the same gas");
    model.sourceTypeProperty.value = SourceType.ABSORPTION;
    expect(detailsProperty.value).toContain("The emission of the same gas has its strongest lines at 410.2, 434.1");
  });
});

describe("Line Spectra cursor value", () => {
  it("adds the reference and comparison intensities while they are shown", () => {
    const model = new LineSpectraModel();
    expect(cursorValueText(model, 656.25)).toBe("656.3 nanometres, intensity 100 percent");
    model.referenceElementProperty.value = gas("neon");
    expect(cursorValueText(model, 640.25)).toMatch(/intensity 0 percent; reference Neon, intensity \d\d+ percent$/);
    model.referenceElementProperty.value = null;
    model.sourceTypeProperty.value = SourceType.ABSORPTION;
    model.showEmissionComparisonProperty.value = true;
    expect(cursorValueText(model, 656.25)).toBe(
      "656.3 nanometres, intensity 10 percent; emission of the same gas, intensity 100 percent",
    );
  });
});

describe("LineSpectraModel", () => {
  it("resets every control and the mystery score", () => {
    const model = new LineSpectraModel();
    model.sourceTypeProperty.value = SourceType.MYSTERY;
    model.referenceElementProperty.value = gas("neon");
    model.showEmissionComparisonProperty.value = true;
    model.cursorWavelengthProperty.value = 700;
    model.bulbTemperatureProperty.value = 3000;
    model.mystery.guessProperties.get("neon")?.set(true);
    model.mystery.check();
    model.reset();
    expect(model.sourceTypeProperty.value).toBe(SourceType.DISCHARGE_TUBE);
    expect(model.referenceElementProperty.value).toBeNull();
    expect(model.showEmissionComparisonProperty.value).toBe(false);
    expect(model.cursorWavelengthProperty.value).toBe(589);
    expect(model.bulbTemperatureProperty.value).toBe(2800);
    expect(model.mystery.attemptCountProperty.value).toBe(0);
    expect(model.mystery.feedbackProperty.value).toBe("none");
    expect(model.mystery.hasGuess()).toBe(false);
  });
});

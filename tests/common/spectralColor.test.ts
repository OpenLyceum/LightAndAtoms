/**
 * spectralColor.test.ts
 *
 * Glow colours computed from the line data, and the limits of the visible band.
 */

import { describe, expect, it } from "vitest";
import { emissionSpectrum, flatSpectrum, SPECTRUM_WAVELENGTHS } from "../../src/common/model/SpectrumSynthesis.js";
import { isVisible, perceivedColor } from "../../src/common/view/spectralColor.js";
import { TUBE_ELEMENTS } from "../../src/line-spectra/model/AtomicLines.js";

const glow = (id: string) =>
  perceivedColor(
    SPECTRUM_WAVELENGTHS,
    emissionSpectrum(TUBE_ELEMENTS.find((element) => element.id === id)?.features ?? []),
  );

describe("perceivedColor", () => {
  it("makes equal-energy light nearly white", () => {
    const white = perceivedColor(SPECTRUM_WAVELENGTHS, flatSpectrum());
    expect(Math.min(white.red, white.green, white.blue)).toBeGreaterThan(240);
  });

  it("makes neon orange-red and sodium yellow-orange", () => {
    const neon = glow("neon");
    expect(neon.red).toBe(255);
    expect(neon.green).toBeLessThan(120);
    expect(neon.blue).toBeLessThan(40);
    const sodium = glow("sodium");
    expect(sodium.red).toBe(255);
    expect(sodium.green).toBeGreaterThan(120);
    expect(sodium.blue).toBeLessThan(40);
  });

  it("makes argon lavender: blue strongest, then red, with some green", () => {
    const argon = glow("argon");
    expect(argon.blue).toBe(255);
    expect(argon.red).toBeGreaterThan(150);
    expect(argon.red).toBeLessThan(230);
    expect(argon.green).toBeGreaterThan(80);
    expect(argon.green).toBeLessThan(argon.red);
  });
});

describe("isVisible", () => {
  it("ends the visible band where the named region ends, at 750 nm", () => {
    expect(isVisible(379)).toBe(false);
    expect(isVisible(380)).toBe(true);
    expect(isVisible(749)).toBe(true);
    expect(isVisible(760)).toBe(false);
  });
});

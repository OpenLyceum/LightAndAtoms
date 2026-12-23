/**
 * formatNumber.test.ts
 *
 * Significant figures, scientific notation and readable wavelength units.
 */

import { describe, expect, it } from "vitest";
import {
  fitsFixedNotation,
  readableLength,
  toScientificMarkup,
  toScientificParts,
  toSignificantFigures,
} from "../../src/common/model/formatNumber.js";
import {
  formatLineWavelengthPlain,
  formatNumberMarkup,
  formatWavelength,
} from "../../src/common/view/formatReadouts.js";

describe("formatNumber", () => {
  it("writes scientific notation with a true minus sign", () => {
    expect(toScientificMarkup(5.996e14)).toBe("6.00 × 10<sup>14</sup>");
    expect(toScientificMarkup(3.973e-19)).toBe("3.97 × 10<sup>−19</sup>");
    expect(toScientificMarkup(-2.179e-18)).toBe("−2.18 × 10<sup>−18</sup>");
  });

  it("carries a mantissa that rounds up to 10", () => {
    expect(toScientificParts(9.996e3, 3)).toEqual({ mantissa: "1.00", exponent: 4 });
  });

  it("rounds to significant figures in fixed notation", () => {
    expect(toSignificantFigures(656.47, 3)).toBe("656");
    expect(toSignificantFigures(0.012345, 3)).toBe("0.0123");
    expect(toSignificantFigures(12.2449, 3)).toBe("12.2");
  });

  it("keeps three figures when rounding gains a digit", () => {
    expect(toSignificantFigures(9.996, 3)).toBe("10.0");
    expect(toSignificantFigures(99.96, 3)).toBe("100");
    expect(fitsFixedNotation(999.4, 3)).toBe(true);
    expect(fitsFixedNotation(999.6, 3)).toBe(false);
  });

  it("switches to scientific notation or a larger unit at 1000", () => {
    expect(formatNumberMarkup(1196, 3)).toBe("1.20 × 10<sup>3</sup>");
    expect(formatNumberMarkup(999.6, 3)).toBe("1.00 × 10<sup>3</sup>");
    expect(formatNumberMarkup(999.4, 3)).toBe("999");
    expect(formatNumberMarkup(344, 2)).toBe("3.4 × 10<sup>2</sup>");
    expect(formatWavelength(999.7e-9)).toBe("1.00 µm");
    expect(formatWavelength(999.4e-9)).toBe("999 nm");
    expect(formatLineWavelengthPlain(1094e-9)).toBe("1.09 micrometre");
    expect(formatLineWavelengthPlain(656.5e-9)).toMatch(/^65[67] nanometre$/);
  });

  it("picks a readable wavelength unit", () => {
    expect(readableLength(500e-9)).toMatchObject({ unit: "nm" });
    expect(readableLength(500e-9).value).toBeCloseTo(500, 9);
    expect(readableLength(0.122)).toMatchObject({ unit: "cm" });
    expect(readableLength(9.3e-6)).toMatchObject({ unit: "µm" });
    expect(readableLength(9.32e-13)).toMatchObject({ unit: "pm" });
    expect(readableLength(300)).toMatchObject({ unit: "m" });
    expect(readableLength(1e-6)).toMatchObject({ unit: "µm", value: 1 });
  });
});

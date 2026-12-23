/**
 * descriptions.test.ts
 *
 * The Hydrogen Atom summary paragraph: mode, level and the number of recorded lines.
 */

import { describe, expect, it } from "vitest";
import { HydrogenAtomModel } from "../../src/hydrogen-atom/model/HydrogenAtomModel.js";
import { HydrogenMode } from "../../src/hydrogen-atom/model/HydrogenMode.js";
import { createHydrogenAtomDetailsProperty } from "../../src/hydrogen-atom/view/HydrogenAtomScreenSummaryContent.js";

describe("Hydrogen Atom summary", () => {
  it("names the mode and counts lines with the right plural", () => {
    const model = new HydrogenAtomModel();
    const detailsProperty = createHydrogenAtomDetailsProperty(model);
    expect(detailsProperty.value).toMatch(/^Emission mode\..*No lines recorded\.$/);
    model.moveElectronTo(3);
    model.moveElectronTo(2);
    expect(detailsProperty.value).toMatch(/level 2.* 1 line recorded\.$/);
    model.moveElectronTo(1);
    expect(detailsProperty.value).toMatch(/level 1.* 2 lines recorded\.$/);
    model.modeProperty.value = HydrogenMode.ABSORPTION;
    expect(detailsProperty.value).toMatch(/^Absorption mode\./);
  });
});

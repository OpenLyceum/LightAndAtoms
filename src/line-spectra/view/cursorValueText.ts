/**
 * cursorValueText.ts
 *
 * The spoken value of the Line Spectra cursor: its wavelength, the intensity of the source there,
 * and the intensity in the comparison and reference strips when they are shown, so the strips can
 * be compared without seeing them.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { roundSymmetric, toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { type SampledSpectrum, sampleAt } from "../../common/model/SpectrumSynthesis.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { LineSpectraModel } from "../model/LineSpectraModel.js";
import { elementNameProperty } from "./elementNames.js";

/** The cursor's spoken value at wavelength `nm`. */
export function cursorValueText(model: LineSpectraModel, nm: number): string {
  const a11y = StringManager.getInstance().getLineSpectraA11yStrings();
  const percent = (spectrum: SampledSpectrum): number => roundSymmetric(100 * sampleAt(spectrum, nm));

  const parts = [
    StringUtils.fillIn(a11y.cursorValueStringProperty.value, {
      value: toFixed(nm, 1),
      intensity: percent(model.spectrumProperty.value),
    }),
  ];
  if (model.comparisonVisibleProperty.value) {
    parts.push(
      StringUtils.fillIn(a11y.cursorComparisonStringProperty.value, {
        intensity: percent(model.comparisonSpectrumProperty.value),
      }),
    );
  }
  const reference = model.referenceElementProperty.value;
  const referenceSpectrum = model.referenceSpectrumProperty.value;
  if (reference && referenceSpectrum) {
    parts.push(
      StringUtils.fillIn(a11y.cursorReferenceStringProperty.value, {
        gas: elementNameProperty(reference.id).value,
        intensity: percent(referenceSpectrum),
      }),
    );
  }
  return parts.join("; ");
}

/** Everything {@link cursorValueText} reads besides the cursor's wavelength. */
export function cursorValueDependencies(model: LineSpectraModel): TReadOnlyProperty<unknown>[] {
  const a11y = StringManager.getInstance().getLineSpectraA11yStrings();
  return [
    a11y.cursorValueStringProperty,
    a11y.cursorComparisonStringProperty,
    a11y.cursorReferenceStringProperty,
    ...Object.values(StringManager.getInstance().getLineSpectraStrings().elements),
    model.spectrumProperty,
    model.comparisonVisibleProperty,
    model.comparisonSpectrumProperty,
    model.referenceSpectrumProperty,
  ];
}

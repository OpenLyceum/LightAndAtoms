/**
 * LineSpectraScreenSummaryContent.ts
 *
 * The accessible screen summary for the Line Spectra screen. Its current-details paragraph is live:
 * the source, what kind of spectrum it gives (bright lines, dark lines or continuous) and its main
 * line, the cursor's wavelength and intensity, and the strongest lines of any comparison or reference
 * strip. The mystery tube is described without naming its gas.
 */

import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { roundSymmetric, toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { brightestWavelength, darkestWavelength, sampleAt } from "../../common/model/SpectrumSynthesis.js";
import { StringManager } from "../../i18n/StringManager.js";
import { strongestLines } from "../model/AtomicLines.js";
import type { LineSpectraModel } from "../model/LineSpectraModel.js";
import { SourceType } from "../model/SourceType.js";
import { elementNameProperty } from "./elementNames.js";

/** Wavelengths as a spoken list, nm. */
function wavelengthList(wavelengths: readonly number[]): string {
  return wavelengths.map((nm) => toFixed(nm, 1)).join(", ");
}

/**
 * The live current-details paragraph; it lives as long as the screen and is never disposed.
 * @internal Exported for unit tests; not part of the application API.
 */
export function createLineSpectraDetailsProperty(model: LineSpectraModel): TReadOnlyProperty<string> {
  const strings = StringManager.getInstance().getLineSpectraStrings();
  const a11y = StringManager.getInstance().getLineSpectraA11yStrings();

  const sourceName = (): string => {
    const sourceType = model.sourceTypeProperty.value;
    const sources = strings.sources;
    if (sourceType === SourceType.DISCHARGE_TUBE || sourceType === SourceType.ABSORPTION) {
      const source =
        sourceType === SourceType.DISCHARGE_TUBE
          ? sources.dischargeTubeStringProperty
          : sources.absorptionStringProperty;
      return `${source.value}, ${elementNameProperty(model.tubeElementProperty.value.id).value}`;
    } else if (sourceType === SourceType.FLAME_TEST) {
      return `${sources.flameTestStringProperty.value}, ${elementNameProperty(model.flameElementProperty.value.id).value}`;
    } else if (sourceType === SourceType.LIGHT_BULB) {
      return `${sources.lightBulbStringProperty.value}, ${model.bulbTemperatureProperty.value} K`;
    } else if (sourceType === SourceType.SUN) {
      return sources.sunStringProperty.value;
    }
    return a11y.mysterySourceStringProperty.value;
  };

  /** What kind of spectrum the source gives, and its most noticeable line. */
  const describeSpectrum = (): string => {
    const sourceType = model.sourceTypeProperty.value;
    const spectrum = model.spectrumProperty.value;
    if (sourceType === SourceType.LIGHT_BULB) {
      return a11y.continuousStringProperty.value;
    } else if (sourceType === SourceType.ABSORPTION || sourceType === SourceType.SUN) {
      return StringUtils.fillIn(a11y.darkLinesStringProperty.value, {
        wavelength: toFixed(darkestWavelength(spectrum), 1),
      });
    }
    return StringUtils.fillIn(a11y.brightLinesStringProperty.value, {
      wavelength: toFixed(brightestWavelength(spectrum), 1),
    });
  };

  return DerivedProperty.deriveAny(
    [
      model.sourceTypeProperty,
      model.tubeElementProperty,
      model.flameElementProperty,
      model.bulbTemperatureProperty,
      model.spectrumProperty,
      model.cursorWavelengthProperty,
      model.comparisonVisibleProperty,
      model.referenceElementProperty,
      a11y.currentDetailsStringProperty,
      a11y.brightLinesStringProperty,
      a11y.darkLinesStringProperty,
      a11y.continuousStringProperty,
      a11y.comparisonLinesStringProperty,
      a11y.referenceLinesStringProperty,
      a11y.mysterySourceStringProperty,
      ...Object.values(strings.sources),
      ...Object.values(strings.elements),
    ],
    () => {
      const cursor = model.cursorWavelengthProperty.value;
      const sentences = [
        StringUtils.fillIn(a11y.currentDetailsStringProperty.value, {
          source: sourceName(),
          spectrum: describeSpectrum(),
          cursor: toFixed(cursor, 1),
          intensity: roundSymmetric(100 * sampleAt(model.spectrumProperty.value, cursor)),
        }),
      ];
      if (model.comparisonVisibleProperty.value) {
        sentences.push(
          StringUtils.fillIn(a11y.comparisonLinesStringProperty.value, {
            lines: wavelengthList(strongestLines(model.tubeElementProperty.value)),
          }),
        );
      }
      const reference = model.referenceElementProperty.value;
      if (reference) {
        sentences.push(
          StringUtils.fillIn(a11y.referenceLinesStringProperty.value, {
            gas: elementNameProperty(reference.id).value,
            lines: wavelengthList(strongestLines(reference)),
          }),
        );
      }
      return sentences.join(" ");
    },
  );
}

export class LineSpectraScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: LineSpectraModel) {
    const a11y = StringManager.getInstance().getLineSpectraA11yStrings();
    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: createLineSpectraDetailsProperty(model),
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}

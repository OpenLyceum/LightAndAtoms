/**
 * HydrogenAtomScreenSummaryContent.ts
 *
 * The accessible screen summary for the Hydrogen Atom screen. Its current-details paragraph is live:
 * the mode, the electron's level and energy (or that the atom is ionised) and how many lines are recorded.
 */

import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { levelEnergy } from "../../common/model/Bohr.js";
import { toSignificantFigures } from "../../common/model/formatNumber.js";
import { joulesToElectronvolts } from "../../common/model/PhotonUtils.js";
import { formatNumberPlain, UNIT_STRING_DEPENDENCIES, valueWithUnit } from "../../common/view/formatReadouts.js";
import { StringManager } from "../../i18n/StringManager.js";
import { EnergyUnit } from "../model/EnergyUnit.js";
import type { HydrogenAtomModel } from "../model/HydrogenAtomModel.js";
import { HydrogenMode } from "../model/HydrogenMode.js";

/**
 * The live current-details paragraph; it lives as long as the screen and is never disposed.
 * @internal Exported for unit tests; not part of the application API.
 */
export function createHydrogenAtomDetailsProperty(model: HydrogenAtomModel): TReadOnlyProperty<string> {
  const a11y = StringManager.getInstance().getHydrogenAtomA11yStrings();
  const units = StringManager.getInstance().getUnitStrings();

  // The ObservableArray's own length Property tracks the recorded-line count.
  const lineCountProperty = model.recordedLines.lengthProperty;

  return DerivedProperty.deriveAny(
    [
      model.modeProperty,
      model.levelProperty,
      model.ionizedProperty,
      model.energyUnitProperty,
      lineCountProperty,
      a11y.currentDetailsStringProperty,
      a11y.currentDetailsIonizedStringProperty,
      a11y.emissionModeStringProperty,
      a11y.absorptionModeStringProperty,
      a11y.noLinesStringProperty,
      a11y.oneLineStringProperty,
      a11y.manyLinesStringProperty,
      units.electronvoltsStringProperty,
      ...UNIT_STRING_DEPENDENCIES,
    ],
    () => {
      const mode = (
        model.modeProperty.value === HydrogenMode.EMISSION
          ? a11y.emissionModeStringProperty
          : a11y.absorptionModeStringProperty
      ).value;
      const count = lineCountProperty.value;
      const lines =
        count === 0
          ? a11y.noLinesStringProperty.value
          : count === 1
            ? a11y.oneLineStringProperty.value
            : StringUtils.fillIn(a11y.manyLinesStringProperty.value, { lines: count });
      if (model.ionizedProperty.value) {
        return StringUtils.fillIn(a11y.currentDetailsIonizedStringProperty.value, { mode, lines });
      }
      const n = model.levelProperty.value;
      const energy = levelEnergy(n);
      const energyText =
        model.energyUnitProperty.value === EnergyUnit.JOULES
          ? valueWithUnit(formatNumberPlain(energy), units.joulesStringProperty.value)
          : valueWithUnit(
              toSignificantFigures(joulesToElectronvolts(energy), 3),
              units.electronvoltsStringProperty.value,
            );
      return StringUtils.fillIn(a11y.currentDetailsStringProperty.value, { mode, n, energy: energyText, lines });
    },
  );
}

export class HydrogenAtomScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: HydrogenAtomModel) {
    const a11y = StringManager.getInstance().getHydrogenAtomA11yStrings();
    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: createHydrogenAtomDetailsProperty(model),
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}

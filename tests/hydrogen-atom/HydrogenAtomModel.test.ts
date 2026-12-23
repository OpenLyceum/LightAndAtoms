/**
 * HydrogenAtomModel.test.ts
 *
 * Emission and absorption by the Bohr atom, driven through the model's public API.
 */

import { describe, expect, it } from "vitest";
import { transitionWavelength } from "../../src/common/model/Bohr.js";
import { type AtomEvent, HydrogenAtomModel } from "../../src/hydrogen-atom/model/HydrogenAtomModel.js";
import { HydrogenMode } from "../../src/hydrogen-atom/model/HydrogenMode.js";
import { PhotonRegion } from "../../src/hydrogen-atom/model/PhotonRegion.js";

/** Steps the model until no photons are in flight (or a time limit passes). */
function runUntilQuiet(model: HydrogenAtomModel, maxTime = 5): void {
  for (let t = 0; t < maxTime && model.photons.length > 0; t += 1 / 60) {
    model.step(1 / 60);
  }
}

describe("HydrogenAtomModel", () => {
  it("emits a 656 nm Balmer photon on 3 → 2 and records the line", () => {
    const model = new HydrogenAtomModel();
    model.autoRelaxProperty.value = false;
    model.moveElectronTo(3);
    expect(model.levelProperty.value).toBe(3);
    model.moveElectronTo(2);
    expect(model.levelProperty.value).toBe(2);
    expect(model.recordedLines.length).toBe(1);
    expect((model.recordedLines[0]?.wavelength ?? 0) * 1e9).toBeCloseTo(656.5, 0);
    expect(model.photons.length).toBe(1);
  });

  it("does not let the student lift the electron in absorption mode", () => {
    const model = new HydrogenAtomModel();
    model.modeProperty.value = HydrogenMode.ABSORPTION;
    model.moveElectronTo(3);
    expect(model.levelProperty.value).toBe(1);
  });

  it("absorbs a Lyman-α photon and passes a visible one", () => {
    const model = new HydrogenAtomModel();
    model.modeProperty.value = HydrogenMode.ABSORPTION;
    model.autoRelaxProperty.value = false;

    model.photonRegionProperty.value = PhotonRegion.VISIBLE;
    model.firePhoton();
    runUntilQuiet(model);
    expect(model.levelProperty.value).toBe(1);
    expect(model.recordedLines.length).toBe(0);

    model.photonRegionProperty.value = PhotonRegion.ULTRAVIOLET;
    model.ultravioletWavelengthProperty.value = 121.6;
    model.firePhoton();
    runUntilQuiet(model);
    expect(model.levelProperty.value).toBe(2);
    expect(model.recordedLines.length).toBe(1);
  });

  it("ionises with a photon beyond the Lyman limit and recaptures", () => {
    const model = new HydrogenAtomModel();
    model.modeProperty.value = HydrogenMode.ABSORPTION;
    model.photonRegionProperty.value = PhotonRegion.ULTRAVIOLET;
    model.ultravioletWavelengthProperty.value = 90;
    model.firePhoton();
    runUntilQuiet(model);
    expect(model.ionizedProperty.value).toBe(true);
    model.recaptureElectron();
    expect(model.ionizedProperty.value).toBe(false);
    expect(model.levelProperty.value).toBe(1);
  });

  it("relaxes on its own to a lower level", () => {
    const model = new HydrogenAtomModel();
    model.autoRelaxProperty.value = true;
    model.moveElectronTo(4);
    for (let t = 0; t < 10; t += 0.1) {
      model.step(0.1);
    }
    expect(model.levelProperty.value).toBe(1);
    expect(model.recordedLines.length).toBeGreaterThan(0);
  });

  it("waits for the student in emission mode, however long the pause between drops", () => {
    const model = new HydrogenAtomModel();
    model.moveElectronTo(3);
    for (let t = 0; t < 10; t += 0.1) {
      model.step(0.1);
    }
    expect(model.levelProperty.value).toBe(3);
    model.moveElectronTo(2);
    expect(model.recordedLines.map((line) => [line.upper, line.lower])).toEqual([[3, 2]]);
  });

  it.each([2, 3, 4, 5, 6])("absorbs and re-emits a steady 1 → %i stream without ionising", (upper) => {
    for (const dt of [1 / 120, 1 / 60, 1 / 30, 1 / 11]) {
      const model = new HydrogenAtomModel();
      model.modeProperty.value = HydrogenMode.ABSORPTION;
      model.photonRegionProperty.value = PhotonRegion.ULTRAVIOLET;
      model.ultravioletWavelengthProperty.value = transitionWavelength(1, upper) * 1e9;
      const kinds: AtomEvent["kind"][] = [];
      model.atomEventEmitter.addListener((event) => kinds.push(event.kind));
      model.lampOnProperty.value = true;
      for (let t = 0; t < 30; t += dt) {
        model.step(dt);
      }
      // Photons still on their way when the stream stops must not ionise the atom either.
      model.lampOnProperty.value = false;
      runUntilQuiet(model);
      expect(kinds).not.toContain("ionized");
      expect(kinds).not.toContain("passedThrough");
      expect(kinds.filter((kind) => kind === "absorbed").length).toBeGreaterThan(30);
      expect(kinds.filter((kind) => kind === "emitted").length).toBeGreaterThan(30);
      expect(model.recordedLines.length).toBe(1);
    }
  });

  it("reports a photon that meets an ionised atom", () => {
    const model = new HydrogenAtomModel();
    model.modeProperty.value = HydrogenMode.ABSORPTION;
    model.ionizedProperty.value = true;
    const kinds: AtomEvent["kind"][] = [];
    model.atomEventEmitter.addListener((event) => kinds.push(event.kind));
    model.firePhoton();
    runUntilQuiet(model);
    expect(kinds).toEqual(["passedIonized"]);
  });

  it("holds photons still while paused", () => {
    const model = new HydrogenAtomModel();
    model.modeProperty.value = HydrogenMode.ABSORPTION;
    model.firePhoton();
    model.timer.isPlayingProperty.value = false;
    const x = model.photons[0]?.position.x;
    model.step(0.1);
    expect(model.photons[0]?.position.x).toBe(x);
  });

  it("resets everything from absorption mode", () => {
    const model = new HydrogenAtomModel();
    model.modeProperty.value = HydrogenMode.ABSORPTION;
    model.photonRegionProperty.value = PhotonRegion.ULTRAVIOLET;
    model.lampOnProperty.value = true;
    model.showEquationsProperty.value = true;
    for (let t = 0; t < 3; t += 1 / 60) {
      model.step(1 / 60);
    }
    model.timer.isPlayingProperty.value = false;
    model.reset();
    expect(model.modeProperty.value).toBe(HydrogenMode.EMISSION);
    expect(model.photonRegionProperty.value).toBe(PhotonRegion.VISIBLE);
    expect(model.autoRelaxProperty.value).toBe(false);
    expect(model.lampOnProperty.value).toBe(false);
    expect(model.showEquationsProperty.value).toBe(false);
    expect(model.timer.isPlayingProperty.value).toBe(true);
    expect(model.levelProperty.value).toBe(1);
    expect(model.photons.length).toBe(0);
    expect(model.recordedLines.length).toBe(0);
    expect(model.lastTransitionProperty.value).toBeNull();
  });

  it("starts a fresh experiment when the mode changes", () => {
    const model = new HydrogenAtomModel();
    model.autoRelaxProperty.value = false;
    model.moveElectronTo(3);
    model.moveElectronTo(1);
    model.modeProperty.value = HydrogenMode.ABSORPTION;
    expect(model.recordedLines.length).toBe(0);
    expect(model.photons.length).toBe(0);
  });
});

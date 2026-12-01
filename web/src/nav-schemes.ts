// SPDX-License-Identifier: AGPL-3.0-only
// Mouse control schemes emulating the navigation of popular CAD tools.
// A scheme maps pointer-button chords (a `buttons` bitmask + exact modifier
// state) to orbit / pan / drag-zoom; the viewer re-resolves the mapping at
// every button press/release, which is what makes chorded schemes (CATIA,
// FreeCAD: middle held, then a second button) fall out naturally.

import type { DictKey } from "./i18n/en.ts";

export type NavAction = "orbit" | "pan" | "zoom";

/** Pointer `buttons` bitmask values (MouseEvent.buttons). */
export const LMB = 1;
export const RMB = 2;
export const MMB = 4;

export interface NavBinding {
  /** Exact `buttons` bitmask this binding fires on (chords OR the bits, e.g. MMB | LMB). */
  buttons: number;
  /** Modifier state is matched exactly; omitted = must not be pressed. */
  shift?: boolean;
  ctrl?: boolean;
  alt?: boolean;
  action: NavAction;
}

export interface ControlScheme {
  id: string;
  label: string;
  bindings: NavBinding[];
  /** Scroll up zooms OUT — the SolidWorks / Autodesk-desktop / NX default. */
  wheelZoomsOut?: boolean;
  /** CATIA: while MMB is held, a quick CLICK of a second button (instead of
   *  holding it, which orbits) flips the rest of the middle-drag to zoom. */
  catiaZoomTick?: boolean;
  /** i18n key for the short "how to move" line shown in the bottom bar. */
  hintKey: DictKey;
}

/** Key of a scheme's bottom-bar hint (`hintKey`), for `t()` at the call site. Unknown ids fall
 *  back to the first scheme — the same fallback `applyNavScheme` uses for stale storage. */
export function navHintKey(id: string): DictKey {
  const s = SCHEMES.find((x) => x.id === id) ?? SCHEMES[0]!;
  return s.hintKey;
}

// Button/modifier assignments verified against each tool's official docs
// (Onshape/Dassault/Autodesk help pages, Prusa knowledge base, Tinkercad
// shortcut card, Blender manual, SketchUp quick-reference card, ...).
export const SCHEMES: ControlScheme[] = [
  {
    id: "cnckitchen",
    label: "CNC Kitchen",
    hintKey: "nav.hint.cnckitchen",
    bindings: [
      { buttons: LMB, action: "orbit" },
      { buttons: RMB, action: "pan" },
    ],
  },
  {
    id: "fusion",
    label: "Autodesk Fusion",
    wheelZoomsOut: true,
    hintKey: "nav.hint.fusion",
    bindings: [
      { buttons: MMB, shift: true, action: "orbit" },
      { buttons: MMB, action: "pan" },
      { buttons: MMB, shift: true, ctrl: true, action: "zoom" },
    ],
  },
  {
    id: "inventor",
    label: "Autodesk Inventor",
    wheelZoomsOut: true,
    hintKey: "nav.hint.inventor",
    bindings: [
      { buttons: MMB, shift: true, action: "orbit" },
      { buttons: MMB, action: "pan" },
    ],
  },
  {
    id: "bambu",
    label: "Bambu Studio / Orca / Prusa",
    hintKey: "nav.hint.bambu",
    bindings: [
      { buttons: LMB, action: "orbit" },
      { buttons: RMB, action: "pan" },
      { buttons: MMB, action: "pan" },
    ],
  },
  {
    id: "blender",
    label: "Blender",
    hintKey: "nav.hint.blender",
    bindings: [
      { buttons: MMB, action: "orbit" },
      { buttons: MMB, shift: true, action: "pan" },
      { buttons: MMB, ctrl: true, action: "zoom" },
    ],
  },
  {
    id: "catia",
    label: "CATIA",
    catiaZoomTick: true,
    hintKey: "nav.hint.catia",
    bindings: [
      { buttons: MMB, action: "pan" },
      { buttons: MMB | LMB, action: "orbit" },
      { buttons: MMB | RMB, action: "orbit" },
      { buttons: MMB, ctrl: true, action: "zoom" },
    ],
  },
  {
    id: "freecad",
    label: "FreeCAD",
    hintKey: "nav.hint.freecad",
    bindings: [
      { buttons: MMB, action: "pan" },
      { buttons: MMB | LMB, action: "orbit" },
      { buttons: MMB | RMB, action: "orbit" },
    ],
  },
  {
    id: "nx",
    label: "Siemens NX",
    wheelZoomsOut: true,
    hintKey: "nav.hint.nx",
    bindings: [
      { buttons: MMB, action: "orbit" },
      { buttons: MMB, shift: true, action: "pan" },
      { buttons: MMB | RMB, action: "pan" },
      { buttons: MMB, ctrl: true, action: "zoom" },
      { buttons: MMB | LMB, action: "zoom" },
    ],
  },
  {
    id: "onshape",
    label: "Onshape",
    hintKey: "nav.hint.onshape",
    bindings: [
      { buttons: RMB, action: "orbit" },
      { buttons: MMB, action: "pan" },
      { buttons: RMB, ctrl: true, action: "pan" },
    ],
  },
  {
    id: "rhino",
    label: "Rhino",
    hintKey: "nav.hint.rhino",
    bindings: [
      { buttons: RMB, action: "orbit" },
      { buttons: RMB, shift: true, action: "pan" },
      { buttons: RMB, ctrl: true, action: "zoom" },
      { buttons: MMB, action: "pan" },
    ],
  },
  {
    id: "sketchup",
    label: "SketchUp",
    hintKey: "nav.hint.sketchup",
    bindings: [
      { buttons: MMB, action: "orbit" },
      { buttons: MMB, shift: true, action: "pan" },
    ],
  },
  {
    id: "solidedge",
    label: "Solid Edge",
    hintKey: "nav.hint.solidedge",
    bindings: [
      { buttons: MMB, action: "orbit" },
      { buttons: MMB, shift: true, action: "pan" },
      { buttons: MMB, alt: true, action: "zoom" },
    ],
  },
  {
    id: "solidworks",
    label: "SolidWorks",
    wheelZoomsOut: true,
    hintKey: "nav.hint.solidworks",
    bindings: [
      { buttons: MMB, action: "orbit" },
      { buttons: MMB, ctrl: true, action: "pan" },
      { buttons: MMB, shift: true, action: "zoom" },
    ],
  },
  {
    id: "tinkercad",
    label: "Tinkercad",
    hintKey: "nav.hint.tinkercad",
    bindings: [
      { buttons: RMB, action: "orbit" },
      { buttons: LMB, ctrl: true, action: "orbit" },
      { buttons: MMB, action: "pan" },
      { buttons: RMB, shift: true, action: "pan" },
    ],
  },
];

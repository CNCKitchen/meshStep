// SPDX-License-Identifier: AGPL-3.0-only
import "./styles.css";
import * as THREE from "three";
import { readSTL, writeBinarySTL, isBinarySTL, parseStepHeader, autoTessellation, type PartNode } from "../../src/index.ts";
import { Viewer, BASE_COLOR, type CameraView } from "./viewer.ts";
import { SCHEMES, navHintKey } from "./nav-schemes.ts";
import { initI18n, t, msg, setLang, getLang, LANG_NAMES, type Lang, type DictKey } from "./i18n/index.ts";
import { ReferenceSurface, type DeviationResult } from "./deviation.ts";
import {
  autoSmooth,
  buildIndexedGeometry,
  buildSoupGeometry,
  boundaryEdges,
  creaseEdges,
  dropSolidSegments,
  featureEdges,
  splitByTriColor,
  triCount,
  diverging,
  type EdgeSet,
  type RawMesh,
} from "./mesh-utils.ts";
import { buildExplode, type ExplodeAxis, type ExplodeInfo, type ExplodeStyle } from "./explode.ts";
import type { ConvertResult, WorkerOut } from "./worker.ts";

// ---- DOM helpers ----
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} missing`);
  return el as T;
};

const stepFile = $<HTMLInputElement>("stepFile");
const stepName = $("stepName");
const refFile = $<HTMLInputElement>("refFile");
const refName = $("refName");
const convertBtn = $<HTMLButtonElement>("convertBtn");
const exportBtn = $<HTMLButtonElement>("exportBtn");
const statusEl = $("status");
const overlay = $("overlay");
const overlayText = $("overlayText");
const progressBar = $("progressBar");
const progressFill = $("progressFill");
const stopBtn = $<HTMLButtonElement>("stopBtn");

const tSmooth = $<HTMLInputElement>("tSmooth");
const tColors = $<HTMLInputElement>("tColors");
const tColorsLabel = $("tColorsLabel");
const tEdges = $<HTMLInputElement>("tEdges");
const tFeature = $<HTMLInputElement>("tFeature");
const tFeatureLabel = $("tFeatureLabel");
const creaseField = $("creaseField");
const creaseAngle = $<HTMLInputElement>("creaseAngle");
const styleBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("#styleSeg .seg-btn"));
const viewsBtn = $<HTMLButtonElement>("viewsBtn");
const viewsMenu = $("viewsMenu");
const sectionBtn = $<HTMLButtonElement>("sectionBtn");
const sectionRow = $("sectionRow");
const measureBtn = $<HTMLButtonElement>("measureBtn");
const measureRow = $("measureRow");
const explodeBtn = $<HTMLButtonElement>("explodeBtn");
const explodeRow = $("explodeRow");
const explodeRange = $<HTMLInputElement>("explodeRange");
const explodeStyleSel = $<HTMLSelectElement>("explodeStyle");
const explodeAxisSeg = $("explodeAxisSeg");
const explodeCollapse = $<HTMLButtonElement>("explodeCollapse");
const mDist = $<HTMLButtonElement>("mDist");
const mEdge = $<HTMLButtonElement>("mEdge");
const mClear = $<HTMLButtonElement>("mClear");
const projBtn = $<HTMLButtonElement>("projBtn");
const tRef = $<HTMLInputElement>("tRef");
const tDev = $<HTMLInputElement>("tDev");
const devRange = $<HTMLInputElement>("devRange");
const rangeField = $("rangeField");
const autoRange = $<HTMLButtonElement>("autoRange");
const legend = $("legend");
const legNeg = $("legNeg");
const legPos = $("legPos");
const legMeta = $("legMeta");
const partsPanel = $("partsPanel");
const partsTree = $("partsTree");
const partsShowAll = $<HTMLButtonElement>("partsShowAll");
const partsHideAll = $<HTMLButtonElement>("partsHideAll");
const autoNote = $("autoNote");
const surfaceDeviationEl = $<HTMLInputElement>("surfaceDeviation");
const maxEdgeEl = $<HTMLInputElement>("maxEdge");
const isotropicEl = $<HTMLInputElement>("isotropic");
// The growth rate only means something in the isotropic mode: show it with the toggle.
isotropicEl.addEventListener("change", () => { $<HTMLElement>("growthField").hidden = !isotropicEl.checked; });

// info panel
const infoPanel = $("infoPanel");
const watertight = $("watertight");
const iSystem = $("iSystem");
const iSchema = $("iSchema");
const iUnits = $("iUnits");
const iDims = $("iDims");
const iBodies = $("iBodies");
const iFaces = $("iFaces");
const iTris = $("iTris");
const iEdgesRow = $("iEdgesRow");
const iEdges = $("iEdges");
const iDate = $("iDate");

// ---- store funnel (mirrors bumpmesh) ----
const storeCta = $("store-cta-wrapper");
if (localStorage.getItem("meshstep.cta.dismissed") === "1") storeCta.hidden = true;
$<HTMLButtonElement>("store-cta-dismiss").addEventListener("click", () => {
  storeCta.hidden = true;
  localStorage.setItem("meshstep.cta.dismissed", "1");
});

const sponsorOverlay = $("sponsor-overlay");
const sponsorDontShow = $<HTMLInputElement>("sponsor-dontshow");
// Shows once per page session on the first conversion — unless the user opted out for good.
let sponsorShown = localStorage.getItem("meshstep.sponsor.dismissed") === "1";
$<HTMLButtonElement>("sponsor-close").addEventListener("click", () => {
  sponsorOverlay.hidden = true;
  if (sponsorDontShow.checked) localStorage.setItem("meshstep.sponsor.dismissed", "1");
});
function maybeShowSponsor(): void {
  if (sponsorShown) return;
  sponsorShown = true;
  sponsorOverlay.hidden = false;
}

// ---- theme ----
// The inline head script already set data-theme (no flash); here we sync the 3D scene + button.
const themeToggle = $<HTMLButtonElement>("themeToggle");
function applyTheme(mode: "light" | "dark"): void {
  document.documentElement.dataset.theme = mode;
  viewer.setTheme(mode);
  themeToggle.textContent = mode === "light" ? "☾" : "☀";
  localStorage.setItem("meshstep.theme", mode);
}
themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
});

// ---- state ----
const viewer = new Viewer($("viewport"));
applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
// Boot the i18n layer: pick the language (browser locales -> localStorage override),
// set <html lang>, retranslate the static DOM and meta tags. Must run before anything else
// reads a translated string, so the picker + every static label are already localized.
initI18n();
let stepText: string | null = null;
let stepBaseName = "mesh";
let worker: Worker | null = null;

let mesh: RawMesh | null = null;
let isMeshModel = false; // model came from an STL/3MF (no B-rep: crease edges, no CAD faces)
let geo: THREE.BufferGeometry | null = null;
let openSolidsSet = new Set<number>();
let solidOfTri: Uint32Array | null = null; // per-triangle body id (context-menu part info)
let defectEdges: EdgeSet | null = null; // open-edge segments, sheet bodies excluded
let defectSolids = new Set<number>(); // bodies with unexpected open edges — marked in the parts tree
// Kept so a language switch can rebuild the imperatively-rendered panels in place.
let structureRoot: PartNode | null = null;
let lastGeom: { res: ConvertResult; edges: number } | null = null;
let meshKind: "step" | "stl" | "3mf" = "step";
let fileColorsShown = false; // whether the last model rendered its STEP/3MF face colors
// Pre-smooth display state, kept so the crease-angle field can re-run the auto-smooth split
// live (applySmoothing) without a full re-convert.
let displayMeshBase: RawMesh | null = null; // post color-split, pre autoSmooth
let faceColorsBase: Float32Array | null = null; // colors matching displayMeshBase's vertices
let featEdges: EdgeSet | null = null; // current feature/crease overlay segments
let measureData: ConvertResult["measure"] | null = null;
let explodeInfo: ExplodeInfo | null = null; // per-model explode offsets (all styles)
let explodeStyle: ExplodeStyle = "hierarchical"; // session preference, survives model loads
let explodeAxis: ExplodeAxis = "auto"; // stack direction for the "axis" style
let layoutAxis: ExplodeAxis = "z"; // flat-lay plane normal ("up"); no auto — z is the ground plane

let reference: ReferenceSurface | null = null;
let dev: DeviationResult | null = null;
let manualRange: number | null = null; // null => auto

// ---- input: STEP ----
// Size-adaptive tessellation defaults: a fast worker pre-pass estimates the model's bbox
// diagonal on load and scales surface deviation / max edge to it — unless the user already
// touched those fields for this file (their numbers win).
let tessEdited = false;
surfaceDeviationEl.addEventListener("input", () => { tessEdited = true; autoNote.hidden = true; });
maxEdgeEl.addEventListener("input", () => { tessEdited = true; autoNote.hidden = true; });

function applyAutoDefaults(diag: number): void {
  if (tessEdited) return;
  const d = autoTessellation(diag);
  surfaceDeviationEl.value = String(d.surfaceDeviation);
  maxEdgeEl.value = String(d.maxEdge);
  autoNote.textContent = t("note.auto", { mm: fmtLen(diag) });
  autoNote.hidden = false;
}

stepFile.addEventListener("change", () => {
  const f = stepFile.files?.[0];
  if (!f) return;
  stepFile.value = ""; // so re-picking the same file fires change again (the name lives in #stepName)
  void loadModelFile(f);
});

/** Load a model file (STEP / STL / 3MF) — shared by the file picker and drag & drop. */
async function loadModelFile(f: File): Promise<void> {
  stepName.textContent = f.name;
  tessEdited = false;
  autoConvertPending = false;
  autoNote.hidden = true;
  setStatus("");
  worker?.terminate();
  worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (ev: MessageEvent<WorkerOut>) => onWorkerMessage(ev.data);
  worker.onerror = (e) => {
    hideOverlay();
    setStatus(msg("status.workerError", { msg: e.message }), true);
  };

  const meshExt = /\.stl$/i.test(f.name) ? "stl" : /\.3mf$/i.test(f.name) ? "3mf" : null;
  if (meshExt) {
    // STL / 3MF is already a mesh — no Convert step; the worker parses + welds and the result
    // flows through the same applyResult path as a STEP conversion.
    stepText = null;
    convertBtn.disabled = true;
    stepBaseName = f.name.replace(/\.(stl|3mf)$/i, "") || "mesh";
    const buf = await f.arrayBuffer();
    // Before postMessage — the transfer detaches buf.
    showMeshHeaderInfo(meshExt === "3mf"
      ? "3MF"
      : isBinarySTL(new Uint8Array(buf)) ? "STL · binary" : "STL · ASCII");
    showOverlay(t(meshExt === "3mf" ? "stage.reading3mf" : "stage.readingStl"));
    maybeShowSponsor();
    worker.postMessage({ type: meshExt === "3mf" ? "load3mf" : "loadStl", buffer: buf, name: stepBaseName }, [buf]);
    return;
  }

  stepText = await f.text();
  stepBaseName = f.name.replace(/\.(step|stp)$/i, "") || "mesh";
  convertBtn.disabled = false;
  showHeaderInfo(stepText);
  // Size pre-pass, then convert automatically once the size-adaptive defaults are in the
  // fields (the "size" reply triggers it). A Convert click before the estimate lands starts
  // right away with the current field values.
  autoConvertPending = true;
  showOverlay(t("stage.readingFile"));
  worker.postMessage({ type: "measure", stepText });
}

// ---- input: drag & drop ----
// Dropping a model anywhere on the page loads it exactly like the file picker. dragenter/leave
// fire per element as the cursor crosses children, so a depth counter distinguishes a real
// window exit from element-to-element moves (the overlay itself is pointer-events: none).
const dropZone = $("dropZone");
let dragDepth = 0;

function isFileDrag(e: DragEvent): boolean {
  return !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");
}

window.addEventListener("dragenter", (e) => {
  if (!isFileDrag(e)) return;
  e.preventDefault();
  dragDepth++;
  dropZone.hidden = false;
});
window.addEventListener("dragover", (e) => {
  if (!isFileDrag(e)) return;
  e.preventDefault(); // required, or the browser navigates to the file on drop
  if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
});
window.addEventListener("dragleave", (e) => {
  if (!isFileDrag(e)) return;
  if (--dragDepth <= 0) { dragDepth = 0; dropZone.hidden = true; }
});
window.addEventListener("drop", (e) => {
  if (!isFileDrag(e)) return;
  e.preventDefault();
  dragDepth = 0;
  dropZone.hidden = true;
  const files = Array.from(e.dataTransfer?.files ?? []);
  const f = files.find((x) => /\.(step|stp|stl|3mf)$/i.test(x.name));
  if (!f) {
    setStatus(t("status.unsupported"), true);
    return;
  }
  void loadModelFile(f);
});

// ---- input: reference STL ----
refFile.addEventListener("change", async () => {
  const f = refFile.files?.[0];
  if (!f) return;
  refFile.value = ""; // same-file re-pick must fire change (name lives in #refName)
  try {
    const buf = await f.arrayBuffer();
    const soup = readSTL(buf);
    const geoRef = buildSoupGeometry(soup.positions);
    reference?.dispose();
    reference = new ReferenceSurface(geoRef);
    refName.textContent = t("ref.name", { name: f.name, n: soup.triangleCount.toLocaleString() });
    viewer.setReference(geoRef);
    tRef.disabled = false;
    tDev.disabled = false;
    recomputeDeviation();
  } catch (err) {
    refName.textContent = t("status.stlFailed");
    console.error(err);
  }
});

// ---- convert ----
// Conversion starts automatically when a STEP file is picked (once the size pre-pass has
// filled in the adaptive defaults); the button re-converts with edited refinement settings.
let autoConvertPending = false;

convertBtn.addEventListener("click", startConvert);

function startConvert(): void {
  if (!stepText) return;
  autoConvertPending = false;
  const opts = {
    surfaceDeviation: num("surfaceDeviation", 0.01),
    normalDeviation: num("normalDeviation", 15),
    maxEdge: num("maxEdge", 1),
    remesh: false,
    isotropic: isotropicEl.checked,
    growthRate: num("growthRate", 1.5),
    mappedFillets: $<HTMLInputElement>("mappedFillets").checked,
    mergeTolerance: num("mergeTolerance", 0),
  };
  showOverlay(t("stage.starting"));
  maybeShowSponsor();
  convertBtn.disabled = true;

  worker?.terminate();
  worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (ev: MessageEvent<WorkerOut>) => onWorkerMessage(ev.data);
  worker.onerror = (e) => {
    hideOverlay();
    convertBtn.disabled = false;
    setStatus(msg("status.workerError", { msg: e.message }), true);
  };
  worker.postMessage({ type: "convert", stepText, opts });
}

// Abort a running import/tessellation — everything heavy runs in the worker, so terminate()
// stops it instantly. The last displayed model stays; for a STEP file the Convert button
// re-enables so the user can pick coarser refinement settings and try again.
stopBtn.addEventListener("click", () => {
  worker?.terminate();
  worker = null;
  autoConvertPending = false;
  hideOverlay();
  convertBtn.disabled = !stepText;
  setStatus(stepText ? t("status.stopped") : t("status.importStopped"));
});

function onWorkerMessage(msg: WorkerOut): void {
  if (msg.type === "size") {
    if (msg.estimate) applyAutoDefaults(msg.estimate.diag);
    if (autoConvertPending) startConvert();
    return;
  }
  if (msg.type === "progress") {
    // The worker posts an i18n key (optionally with a pct for the progress-bar text).
    overlayText.textContent = msg.stage.startsWith("stage.")
      ? t(msg.stage as DictKey, msg.pct !== undefined ? { pct: msg.pct } : undefined)
      : msg.stage;
    // No fraction => the stage's duration is unknown; keep the last bar state rather than
    // flashing it away (parse has no bar yet, finalize arrives pinned at 100%).
    if (msg.fraction !== undefined) {
      progressBar.hidden = false;
      progressFill.style.width = `${(msg.fraction * 100).toFixed(1)}%`;
    }
    return;
  }
  if (msg.type === "error") {
    hideOverlay();
    convertBtn.disabled = !stepText; // an STL load has no Convert step to re-enable
    setStatus(msg.key
      ? t(msg.key as DictKey)
      : msg.message.split("\n")[0] ?? t("status.failed"), true);
    console.error(msg.message);
    return;
  }
  try {
    applyResult(msg);
  } catch (err) {
    // Without this, a display-path failure (e.g. out of memory on a huge mesh) leaves the
    // overlay stuck on "Finalizing…" forever with no message.
    hideOverlay();
    convertBtn.disabled = !stepText;
    setStatus(String(err), true);
    console.error(err);
  }
}

function applyResult(res: ConvertResult): void {
  mesh = res.mesh;

  // STEP face colors: per-triangle palette index -> per-vertex color attribute, splitting welded
  // vertices on color borders so colors don't bleed across faces. The raw mesh stays untouched
  // for export and edge extraction; only the display geometry gets the extra border vertices.
  let faceColors: Float32Array | null = null;
  let displayMesh: RawMesh = mesh;
  const hasFileColors = !!res.colors;
  if (res.colors) {
    const { palette, faceColor } = res.colors;
    const colorOfTri = new Int32Array(res.mesh.faceOfTri.length);
    for (let t = 0; t < colorOfTri.length; t++) colorOfTri[t] = faceColor.get(res.mesh.faceOfTri[t]!) ?? -1;
    // COLOUR_RGB values are sRGB; vertex colors feed the shader in the linear working space.
    const c = new THREE.Color();
    const linear = palette.map(([r, g, b]): [number, number, number] => {
      c.setRGB(r, g, b, THREE.SRGBColorSpace);
      return [c.r, c.g, c.b];
    });
    c.set(BASE_COLOR); // hex is converted like the material's base color, so unstyled faces match
    const split = splitByTriColor(mesh, colorOfTri, linear, [c.r, c.g, c.b]);
    displayMesh = split.mesh;
    faceColors = split.colors;
  } else {
    // No colors in the file (STL, or a colorless STEP): offer random per-body colors instead so
    // assembly parts are easy to tell apart. Same display path, palette from golden-ratio hues.
    const sot = res.mesh.solidOfTri;
    const paletteOfSolid = new Map<number, number>();
    for (let t = 0; t < sot.length; t++) {
      if (!paletteOfSolid.has(sot[t]!)) paletteOfSolid.set(sot[t]!, paletteOfSolid.size);
    }
    if (paletteOfSolid.size > 1) {
      const c = new THREE.Color();
      const palette: [number, number, number][] = [];
      for (let i = 0; i < paletteOfSolid.size; i++) {
        c.setHSL((0.08 + i * 0.61803398875) % 1, 0.55, 0.55, THREE.SRGBColorSpace);
        palette.push([c.r, c.g, c.b]);
      }
      const colorOfTri = new Int32Array(sot.length);
      for (let t = 0; t < sot.length; t++) colorOfTri[t] = paletteOfSolid.get(sot[t]!)!;
      c.set(BASE_COLOR);
      const split = splitByTriColor(mesh, colorOfTri, palette, [c.r, c.g, c.b]);
      displayMesh = split.mesh;
      faceColors = split.colors;
    }
  }
  fileColorsShown = !!faceColors;
  tColorsLabel.textContent = hasFileColors
    ? t(res.kind === "3mf" ? "tgl.colors.3mf" : "tgl.colors")
    : t("tgl.randomColors");
  tColors.disabled = !faceColors;
  tColors.checked = hasFileColors && !!faceColors; // file colors show by default; random is opt-in
  sectionBtn.disabled = false; // there is a solid to cut now
  displayMeshBase = displayMesh;
  faceColorsBase = faceColors;

  // Exploded view: hierarchical (part-tree) offsets with mate-axis directions. Built up front so
  // the edge extractors below can tag every overlay segment with its placed instance. Its
  // instanceOfTri is concrete for every model kind (synthesized from solidOfTri for STL/3MF).
  explodeInfo = buildExplode({
    structure: res.structure,
    mesh,
    solidOfTri: res.mesh.solidOfTri,
    faceOfTri: res.mesh.faceOfTri,
    instances: res.instances,
    instanceOfTri: res.instanceOfTri,
    measure: res.measure,
  });
  resetExplodeUi();
  explodeBtn.disabled = explodeInfo.leafCount < 2;
  explodeBtn.title = t(explodeInfo.leafCount < 2
    ? "vp.explode.needsAssembly"
    : "vp.explode.title");

  // Open-edge (defect) overlay: a sheet body's boundary is open BY DESIGN — drop those solids'
  // segments so the red highlight and the counters only report unexpected openings. The
  // authoritative count comes from the import diagnostics (same exclusion, core-side).
  openSolidsSet = new Set(res.openSolids);
  const openEdges = res.diagnostics.openEdges;
  const b = dropSolidSegments(boundaryEdges(mesh, res.mesh.solidOfTri, explodeInfo.instanceOfTri), openSolidsSet);
  // Bodies with defect segments get flagged in the parts tree (sheet bodies already dropped).
  defectSolids = new Set();
  for (let s = 0; s < b.count; s++) defectSolids.add(b.solidOfSeg[s]!);
  // An STL/3MF has no CAD faces — "surface boundaries" become crease edges above the angle
  // threshold (dihedral between adjacent triangles), re-detectable live via the angle field.
  isMeshModel = res.kind !== "step";
  tFeatureLabel.textContent = t(isMeshModel ? "tgl.featureMesh" : "tgl.featureCad");
  updateCreaseField();
  const feat = isMeshModel
    ? creaseEdges(mesh, res.mesh.solidOfTri, num("creaseAngle", 20), explodeInfo.instanceOfTri)
    : featureEdges(mesh, res.mesh.faceOfTri, res.mesh.solidOfTri, explodeInfo.instanceOfTri);
  solidOfTri = res.mesh.solidOfTri;
  defectEdges = b;
  featEdges = feat;
  measureData = res.measure;
  hiddenParts = new Set(); // applySmoothing re-applies this set; the old model's ids must not leak
  closeMenus(); // a stale context menu would act on the previous model's ids

  applySmoothing(num("creaseAngle", 20));
  measureBtn.disabled = false;
  viewer.fit();
  structureRoot = res.structure;
  meshKind = res.kind;
  buildPartsPanel(res.structure);

  showGeometryInfo(res, openEdges);

  hideOverlay();
  convertBtn.disabled = !stepText; // stays disabled for a loaded STL (nothing to convert)
  exportBtn.disabled = false;
  setStatus(t(res.kind === "step" ? "status.done" : "status.loaded", { n: triCount(mesh).toLocaleString() }));
}

/**
 * Auto-smooth pass: split display vertices at crease edges and bake crease-aware normals, so
 * the smooth/flat toggle is a pure material flag with zero per-frame cost. Under flat shading
 * the extra vertices are invisible (same positions, same triangle order). Runs on the
 * post-color-split mesh, remapping the color attribute through `src`; the raw `mesh` stays
 * untouched for export and edge extraction. Called at load and again on crease-angle edits —
 * setMesh replaces the buffers, so it restores everything derived from them (colors, measure
 * data, hidden parts, deviation coloring). Placed measurement markers are cleared: they
 * reference the old buffers.
 */
function applySmoothing(angleDeg: number): void {
  if (!displayMeshBase || !defectEdges || !featEdges || !solidOfTri) return;
  resetExplodeUi(); // setMesh replaces the buffers the explode offsets were applied to
  const sm = autoSmooth(displayMeshBase, Math.min(179, Math.max(1, angleDeg)));
  let colors: Float32Array | null = null;
  if (faceColorsBase) {
    colors = new Float32Array(sm.src.length * 3);
    for (let i = 0; i < sm.src.length; i++) {
      const s = sm.src[i]! * 3;
      colors[i * 3] = faceColorsBase[s]!; colors[i * 3 + 1] = faceColorsBase[s + 1]!; colors[i * 3 + 2] = faceColorsBase[s + 2]!;
    }
  }
  geo = buildIndexedGeometry(sm.mesh, sm.normals);
  viewer.setMesh(geo, defectEdges, featEdges, colors, solidOfTri);
  // After setMesh (which resets the per-model explode state). The wrapper reads the live style
  // selection, so the dropdown swaps offset functions without touching the viewer's state.
  explodeInfo?.setHiddenSolids(hiddenParts);
  viewer.setExplode(explodeInfo && {
    instanceOfTri: explodeInfo.instanceOfTri,
    offsetsAt: (f: number) => explodeInfo!.offsetsAt(f, explodeStyle, explodeStyle === "layout" ? layoutAxis : explodeAxis),
  });
  viewer.setShowColors(tColors.checked); // the flag persists across loads; match the checkbox
  // After setMesh (which clears measurements). Distance measuring works on bare surface points
  // even when the payload has no analytic edges (AP242 tessellated bodies).
  viewer.setMeasureData(measureData);
  viewer.setHiddenSolids(hiddenParts);
  recomputeDeviation(); // deviation colors are per-vertex of the freshly split geometry
}

// ---- parts tree ----
// Hidden state lives in one Set of solid ids; checkbox checked/indeterminate states are derived
// from it after every change, so parent and child boxes can never disagree with the viewer.
let hiddenParts = new Set<number>();
let allPartSolids: number[] = [];
/** One parts-tree row. `kids` are its child rows once built (lazily, on first expand); `open`
 *  expands it (building the children if needed) — null for rows without children. */
interface PartRowRec {
  cb: HTMLInputElement;
  row: HTMLElement;
  solids: number[];
  kids: PartRowRec[] | null;
  open: (() => void) | null;
}
const partRows: PartRowRec[] = []; // every built row, for the checkbox sync
let topPartRows: PartRowRec[] = []; // the tree's first level, where a reveal starts

// Right-click lookup: body id -> display label + owning part. The context menu acts on ONE
// body — the same granularity as the tree's finest rows (a multi-body part lists each body
// as its own row, so right-clicking one must not drag its siblings along). `label` mirrors
// the tree's row naming.
interface SolidInfo { label: string; partName: string; occurrences: number }
let solidInfo = new Map<number, SolidInfo>();

function indexSolidInfo(n: PartNode, occ: number): void {
  const o = occ * n.occurrences;
  // A leaf part with a single body is named after the part; a body sharing its node with
  // siblings (or subassemblies) goes by its own name, like its tree row.
  const soleLeafBody = n.children.length === 0 && n.bodies.length === 1;
  for (const [i, b] of n.bodies.entries()) {
    const label = soleLeafBody
      ? n.name || b.name || "(unnamed part)"
      : b.name || (n.bodies.length > 1 ? `Body ${i + 1}` : "Body");
    solidInfo.set(b.id, { label, partName: n.name, occurrences: o });
  }
  for (const c of n.children) indexSolidInfo(c, o);
}

/** Collapse wrapper levels (a product whose rep only points at one sub-product carries no
 * geometry of its own): keep the outermost name, multiply occurrence counts. */
function mergeChains(n: PartNode): PartNode {
  let name = n.name;
  let occurrences = n.occurrences;
  let cur = n;
  while (cur.bodies.length === 0 && cur.children.length === 1) {
    cur = cur.children[0]!;
    occurrences *= cur.occurrences;
    if (!name) name = cur.name;
  }
  return { name, occurrences, bodies: cur.bodies, children: cur.children.map(mergeChains) };
}

function subtreeSolids(n: PartNode, out: number[] = []): number[] {
  for (const b of n.bodies) out.push(b.id);
  for (const c of n.children) subtreeSolids(c, out);
  return out;
}

function applyHiddenParts(): void {
  viewer.setHiddenSolids(hiddenParts);
  // The exploded arrangement is built from the visible parts only (a flat lay packs just what
  // is shown): re-arrange, cross-blending like a style switch when currently exploded.
  if (explodeInfo?.setHiddenSolids(hiddenParts)) viewer.restyleExplode();
  for (const r of partRows) {
    const hidden = r.solids.reduce((s, id) => s + (hiddenParts.has(id) ? 1 : 0), 0);
    r.cb.checked = hidden === 0;
    r.cb.indeterminate = hidden > 0 && hidden < r.solids.length;
    r.row.classList.toggle("off", hidden === r.solids.length && r.solids.length > 0);
  }
}

function partRow(
  label: string, meta: string, solids: number[], depth: number,
  children: ((into: PartRowRec[]) => HTMLElement[]) | null, siblings: PartRowRec[],
): HTMLElement {
  const row = document.createElement("div");
  row.className = "part-row";
  row.style.paddingLeft = `${depth * 14}px`;

  const caret = document.createElement("span");
  caret.className = "part-caret" + (children ? "" : " empty");
  caret.textContent = "▶";

  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = true;

  const name = document.createElement("span");
  name.className = "part-name";
  name.textContent = label;
  name.title = label;

  const metaEl = document.createElement("span");
  metaEl.className = "part-meta";
  metaEl.textContent = meta;

  if (solids.some((id) => defectSolids.has(id))) {
    row.classList.add("leaky");
    name.title = msg("part.openEdgesTitle", { label });
  }

  row.append(caret, cb, name, metaEl);
  const rec: PartRowRec = { cb, row, solids, kids: null, open: null };
  partRows.push(rec);
  siblings.push(rec);

  cb.addEventListener("change", () => {
    for (const id of solids) cb.checked ? hiddenParts.delete(id) : hiddenParts.add(id);
    applyHiddenParts();
  });
  row.addEventListener("mouseenter", () => viewer.setHighlightSolids(new Set(solids)));
  row.addEventListener("mouseleave", () => viewer.setHighlightSolids(null));

  const wrap = document.createElement("div");
  wrap.appendChild(row);
  if (children) {
    // Children are built lazily on first expand (a PCB's copper layer alone is ~700 bodies).
    let box: HTMLElement | null = null;
    const build = (): HTMLElement => {
      const b = document.createElement("div");
      rec.kids = [];
      for (const el of children(rec.kids)) b.appendChild(el);
      wrap.appendChild(b);
      applyHiddenParts(); // sync the freshly created checkboxes
      return b;
    };
    caret.addEventListener("click", () => {
      if (!box) box = build();
      else box.hidden = !box.hidden;
      caret.textContent = box.hidden ? "▶" : "▼";
    });
    rec.open = () => {
      if (!box) box = build();
      box.hidden = false;
      caret.textContent = "▼";
    };
  }
  return wrap;
}

function nodeRows(n: PartNode, depth: number, into: PartRowRec[]): HTMLElement[] {
  const rows: HTMLElement[] = [];
  // "sheet" tags a surface body (open by design) so a boundary-edged part reads as intended.
  const sheetTag = (ids: number[]): string =>
    ids.length > 0 && ids.every((id) => openSolidsSet.has(id)) ? "sheet" : "";
  for (const child of n.children) {
    const solids = subtreeSolids(child);
    const meta = [
      child.occurrences > 1 ? `×${child.occurrences}` : "",
      child.bodies.length > 1 ? `${child.bodies.length} bodies` : "",
      sheetTag(solids),
    ].filter(Boolean).join(" · ");
    const expandable = child.children.length > 0 || child.bodies.length > 1;
    rows.push(partRow(child.name || "(unnamed)", meta, solids, depth,
      expandable ? (kids) => nodeRows(child, depth + 1, kids) : null, into));
  }
  if (n.children.length > 0 && n.bodies.length === 1) {
    // A single own body next to subassemblies still deserves a row of its own.
    const b = n.bodies[0]!;
    rows.push(partRow(b.name || "Body", sheetTag([b.id]), [b.id], depth, null, into));
  } else if (n.bodies.length > 1 || (n.children.length === 0 && n.bodies.length > 0)) {
    for (const [i, b] of n.bodies.entries()) {
      rows.push(partRow(b.name || `Body ${i + 1}`, sheetTag([b.id]), [b.id], depth, null, into));
    }
  }
  return rows;
}

function buildPartsPanel(root: PartNode): void {
  hiddenParts = new Set();
  partRows.length = 0;
  topPartRows = [];
  partsTree.textContent = "";
  const merged = mergeChains(root);
  allPartSolids = subtreeSolids(merged);
  solidInfo = new Map();
  indexSolidInfo(merged, 1); // the context menu needs the lookup even for single-part files
  const show = merged.children.length > 0 || merged.bodies.length > 1;
  partsPanel.hidden = !show;
  if (!show) return;
  for (const el of nodeRows(merged, 0, topPartRows)) partsTree.appendChild(el);
}

/** Expand the parts tree down to the deepest row holding this body, scroll it into view and
 *  flash it. A multiply-placed part has one row per body (instances share it), so there is
 *  exactly one place to go. */
let revealSeq = 0; // the latest reveal owns the viewport highlight
function revealInPartsTree(solidId: number): void {
  let target: PartRowRec | null = null;
  let level: PartRowRec[] | null = topPartRows;
  while (level) {
    const hit: PartRowRec | undefined = level.find((r) => r.solids.includes(solidId));
    if (!hit) break;
    target = hit;
    if (!hit.open) break;
    hit.open();
    level = hit.kids;
  }
  if (!target) return;
  const row = target.row;
  row.scrollIntoView({ block: "center", behavior: "smooth" });
  row.classList.remove("located");
  void row.offsetWidth; // restart the flash when the same row is revealed twice in a row
  row.classList.add("located");
  // Mark the part in the viewport for as long as its row flashes, so the two read as one.
  viewer.setHighlightSolids(new Set([solidId]));
  const seq = ++revealSeq;
  row.addEventListener("animationend", () => {
    row.classList.remove("located");
    if (seq === revealSeq) viewer.setHighlightSolids(null);
  }, { once: true });
}

partsShowAll.addEventListener("click", () => {
  hiddenParts.clear();
  applyHiddenParts();
});
partsHideAll.addEventListener("click", () => {
  hiddenParts = new Set(allPartSolids);
  applyHiddenParts();
});

// ---- viewport context menu ----
// Right-click (no drag) on the model: menu for the part under the cursor; on empty space:
// viewport-level actions. Both popups are rebuilt per open, fixed-positioned at the cursor.
const ctxMenu = $("ctxMenu");
const partPop = $("partPop");

function closeMenus(): void {
  ctxMenu.hidden = true;
  partPop.hidden = true;
  viewsMenu.hidden = true;
  viewer.setHighlightSolids(null);
}

function menuItem(label: string, action: () => void, enabled = true): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ctx-item";
  b.textContent = label;
  b.disabled = !enabled;
  b.addEventListener("click", () => {
    closeMenus();
    action();
  });
  return b;
}

/** Show a fixed-position popup at (x, y), nudged to stay inside the window. */
function placeAt(el: HTMLElement, x: number, y: number): void {
  el.hidden = false;
  el.style.left = "0px"; // reset so offsetWidth/Height measure the natural size
  el.style.top = "0px";
  el.style.left = `${Math.max(4, Math.min(x, window.innerWidth - el.offsetWidth - 8))}px`;
  el.style.top = `${Math.max(4, Math.min(y, window.innerHeight - el.offsetHeight - 8))}px`;
}

viewer.onContextMenu = (solidId, x, y) => {
  closeMenus();
  if (!mesh) return;
  // Everything the click ray passes through, front to back (hidden parts included): the menu
  // can be retargeted onto an interior part without hiding the externals first. If only
  // hidden parts sit under the cursor, the front-most of those becomes the target.
  const rayIds = viewer.pickSolidsThrough(x, y);
  openCtxMenu(solidId ?? rayIds[0] ?? null, rayIds, x, y);
};

/** Build (or rebuild, when retargeting via the ray list) the viewport context menu. */
function openCtxMenu(targetId: number | null, rayIds: number[], x: number, y: number): void {
  ctxMenu.textContent = "";
  const info = targetId == null ? undefined : solidInfo.get(targetId);
  if (info && targetId != null) {
    const id = targetId;
    const title = document.createElement("div");
    title.className = "ctx-title";
    title.textContent = info.label;
    ctxMenu.appendChild(title);
    viewer.setHighlightSolids(new Set([id])); // flash what the menu will act on
    const others = allPartSolids.filter((s) => s !== id);
    ctxMenu.append(
      menuItem(t("ctx.isolate"), () => {
        hiddenParts = new Set(others);
        applyHiddenParts();
      }, others.length > 0),
      menuItem(t("ctx.hide"), () => {
        hiddenParts.add(id);
        applyHiddenParts();
      }),
      menuItem(t("ctx.zoom"), () => viewer.fitSolids(new Set([id]))),
      menuItem(t("ctx.showInTree"), () => revealInPartsTree(id), !partsPanel.hidden),
      menuItem(t("ctx.info"), () => showPartInfo(info, id, x, y)),
    );
    const sep = document.createElement("div");
    sep.className = "ctx-sep";
    ctxMenu.appendChild(sep);
    if (rayIds.length > 1) {
      const sub = document.createElement("div");
      sub.className = "ctx-subtitle";
      sub.textContent = t("ctx.underCursor");
      ctxMenu.appendChild(sub);
      const list = document.createElement("div");
      list.className = "ctx-ray";
      for (const rid of rayIds) {
        const rInfo = solidInfo.get(rid);
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ctx-item ctx-ray-item" + (rid === id ? " current" : "");
        const dot = document.createElement("span");
        dot.className = "ctx-ray-dot";
        dot.textContent = rid === id ? "●" : "○";
        const name = document.createElement("span");
        name.className = "ctx-ray-name";
        name.textContent = rInfo?.label ?? msg("part.body", { n: rid });
        name.title = name.textContent;
        b.append(dot, name);
        if (hiddenParts.has(rid)) {
          const tag = document.createElement("span");
          tag.className = "ctx-ray-tag";
          tag.textContent = t("ctx.hidden");
          b.appendChild(tag);
        }
        // Retarget the open menu: title + actions rebuild for the picked part.
        b.addEventListener("click", () => openCtxMenu(rid, rayIds, x, y));
        b.addEventListener("mouseenter", () => viewer.setHighlightSolids(new Set([rid])));
        b.addEventListener("mouseleave", () => viewer.setHighlightSolids(new Set([id])));
        list.appendChild(b);
      }
      ctxMenu.appendChild(list);
      const sep2 = document.createElement("div");
      sep2.className = "ctx-sep";
      ctxMenu.appendChild(sep2);
    }
  }
  ctxMenu.append(
    menuItem(t("ctx.showAll"), () => {
      hiddenParts.clear();
      applyHiddenParts();
    }, hiddenParts.size > 0),
    menuItem(t("ctx.fit"), () => viewer.fit()),
  );
  placeAt(ctxMenu, x, y);
}

function showPartInfo(info: SolidInfo, solidId: number, x: number, y: number): void {
  if (!mesh || !solidOfTri) return;
  const ids = new Set([solidId]);
  viewer.setHighlightSolids(ids); // keep the part marked while the popup is up
  // Triangles, bbox, surface area and signed volume (divergence theorem — only meaningful
  // for a closed mesh) of the body. Instances share solid ids, so everything covers ALL
  // occurrences of a multiply-placed part (labelled accordingly below).
  let tris = 0;
  let area = 0;
  let vol6 = 0; // 6 × signed volume
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const idx = mesh.indices, pos = mesh.positions;
  const p = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let t = 0; t < solidOfTri.length; t++) {
    if (!ids.has(solidOfTri[t]!)) continue;
    tris++;
    for (let e = 0; e < 3; e++) {
      const v = idx[t * 3 + e]! * 3;
      const px = pos[v]!, py = pos[v + 1]!, pz = pos[v + 2]!;
      p[e * 3] = px; p[e * 3 + 1] = py; p[e * 3 + 2] = pz;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;
    }
    // cross(b - a, c - a): 2 × area vector; a · (b × c): 6 × signed tet volume from the origin
    const abx = p[3]! - p[0]!, aby = p[4]! - p[1]!, abz = p[5]! - p[2]!;
    const acx = p[6]! - p[0]!, acy = p[7]! - p[1]!, acz = p[8]! - p[2]!;
    const cx = aby * acz - abz * acy;
    const cy = abz * acx - abx * acz;
    const cz = abx * acy - aby * acx;
    area += Math.sqrt(cx * cx + cy * cy + cz * cz) / 2;
    vol6 += p[0]! * (p[4]! * p[8]! - p[5]! * p[7]!)
          - p[1]! * (p[3]! * p[8]! - p[5]! * p[6]!)
          + p[2]! * (p[3]! * p[7]! - p[4]! * p[6]!);
  }
  let open = 0;
  if (defectEdges) {
    for (let s = 0; s < defectEdges.count; s++) if (ids.has(defectEdges.solidOfSeg[s]!)) open++;
  }
  const isSheet = openSolidsSet.has(solidId);

  partPop.textContent = "";
  const title = document.createElement("div");
  title.className = "ctx-title";
  title.textContent = info.label;
  title.title = title.textContent;
  partPop.appendChild(title);
  const dl = document.createElement("dl");
  dl.className = "info";
  const row = (dt: string, dd: string): void => {
    const div = document.createElement("div");
    const dtEl = document.createElement("dt");
    dtEl.textContent = dt;
    const ddEl = document.createElement("dd");
    ddEl.textContent = dd;
    div.append(dtEl, ddEl);
    dl.appendChild(div);
  };
  if (info.partName && info.partName !== info.label) row(t("pi.part"), info.partName);
  if (info.occurrences > 1) row(t("pi.instances"), `×${info.occurrences}`);
  row(t("pi.triangles"), tris.toLocaleString());
  if (tris > 0) {
    row(t(info.occurrences > 1 ? "pi.extentAll" : "pi.size"),
      `${fmtLen(maxX - minX)} × ${fmtLen(maxY - minY)} × ${fmtLen(maxZ - minZ)} mm`);
    // Volume needs a closed surface — an open or sheet body would give a bogus number.
    if (!isSheet && open === 0) row(t(info.occurrences > 1 ? "pi.volumeAll" : "pi.volume"), fmtVol(Math.abs(vol6) / 6));
    row(t(info.occurrences > 1 ? "pi.areaAll" : "pi.area"), fmtArea(area));
  }
  row(t("pi.type"), isSheet ? t("pi.typeSheet")
    : open === 0 ? t("pi.typeSolid")
    : msg("pi.typeOpen", { n: open.toLocaleString() }));
  partPop.appendChild(dl);
  placeAt(partPop, x, y);
}

document.addEventListener("pointerdown", (ev) => {
  if (ctxMenu.hidden && partPop.hidden && viewsMenu.hidden) return;
  const t = ev.target as Node;
  // The Views button toggles its own menu on click — closing here too would reopen it.
  if (ctxMenu.contains(t) || partPop.contains(t) || viewsMenu.contains(t) || t === viewsBtn) return;
  closeMenus();
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") closeMenus();
});
// Zooming under an open menu would leave it hovering over the wrong spot.
document.addEventListener("wheel", () => {
  if (!ctxMenu.hidden || !partPop.hidden || !viewsMenu.hidden) closeMenus();
}, { capture: true, passive: true });

// ---- export ----
exportBtn.addEventListener("click", () => {
  if (!mesh) return;
  const stl = writeBinarySTL(mesh);
  const blob = new Blob([stl.buffer as ArrayBuffer], { type: "model/stl" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${stepBaseName}.stl`;
  a.click();
  URL.revokeObjectURL(url);
});

// ---- deviation ----
function recomputeDeviation(): void {
  if (!reference || !geo) {
    dev = null;
    legend.hidden = true;
    return;
  }
  // Deviation reads the live position buffer — exploded coordinates would color-code garbage.
  // setExplodeOn collapses synchronously (animate: false), so the read below is safe.
  setExplodeOn(false, false);
  dev = reference.deviationFor(geo, null);
  recolorDeviation();
}

function recolorDeviation(): void {
  if (!dev) return;
  const clamp = manualRange ?? Math.max(dev.maxAbs, 1e-9);
  viewer.setDeviationColors(colorize(dev.signed, clamp));
  updateLegend(clamp);
}

function colorize(signed: Float32Array, clamp: number): Float32Array {
  const out = new Float32Array(signed.length * 3);
  for (let i = 0; i < signed.length; i++) {
    const [r, g, b] = diverging(signed[i]!, clamp);
    out[i * 3] = r;
    out[i * 3 + 1] = g;
    out[i * 3 + 2] = b;
  }
  return out;
}

function updateLegend(clamp: number): void {
  if (!tDev.checked) {
    legend.hidden = true;
    return;
  }
  legend.hidden = false;
  legNeg.textContent = `-${clamp.toFixed(3)}`;
  legPos.textContent = `+${clamp.toFixed(3)}`;
  if (manualRange == null) devRange.value = clamp.toFixed(3);
  legMeta.textContent = dev ? msg("leg.maxRms", { max: dev.maxAbs.toFixed(4), rms: dev.rms.toFixed(4) }) : "";
}

// ---- toggles ----
// The crease-angle field lives under the Smooth-shading toggle: for STEP it only matters while
// smoothing is on, so it follows that checkbox; for STL/3MF it also drives the feature-edge
// overlay and stays visible whenever a model is loaded.
function updateCreaseField(): void {
  creaseField.hidden = !mesh || (!isMeshModel && !tSmooth.checked);
}

// Crease-angle re-detection: re-runs the auto-smooth split (every model kind) and, for STL/3MF,
// re-extracts the feature-edge overlay too. O(triangles) per change, so debounce lightly.
let creaseTimer: ReturnType<typeof setTimeout> | undefined;
creaseAngle.addEventListener("input", () => {
  clearTimeout(creaseTimer);
  creaseTimer = setTimeout(() => {
    if (!mesh || !solidOfTri) return;
    const deg = Math.min(179, Math.max(1, num("creaseAngle", 20)));
    if (isMeshModel) featEdges = creaseEdges(mesh, solidOfTri, deg, explodeInfo?.instanceOfTri); // applySmoothing pushes it via setMesh
    applySmoothing(deg);
  }, 250);
});

tSmooth.addEventListener("change", () => {
  viewer.setSmoothShading(tSmooth.checked);
  updateCreaseField();
});
tColors.addEventListener("change", () => viewer.setShowColors(tColors.checked));
tEdges.addEventListener("change", () => viewer.setOpenEdges(tEdges.checked));
tFeature.addEventListener("change", () => viewer.setFeatureEdges(tFeature.checked));

// The watertightness warning doubles as a shortcut to SEE the problem it reports.
watertight.addEventListener("click", () => {
  if (!watertight.classList.contains("warn")) return;
  tEdges.checked = !tEdges.checked;
  viewer.setOpenEdges(tEdges.checked);
});

// ---- render style (segmented) ----
// One mutually exclusive style instead of independent transparent/wireframe/edges-only
// checkboxes — the combinations were meaningless and needed patching up anyway.
type RenderStyle = "shaded" | "transparent" | "wireframe" | "edges";
function setRenderStyle(style: RenderStyle): void {
  viewer.setTransparent(style === "transparent");
  viewer.setWireframe(style === "wireframe");
  viewer.setSurfacesVisible(style !== "edges");
  // A pure edge view is meaningless without the CAD boundaries — turn them on.
  if (style === "edges" && !tFeature.checked) {
    tFeature.checked = true;
    viewer.setFeatureEdges(true);
  }
  for (const b of styleBtns) b.classList.toggle("active", b.dataset.style === style);
}
for (const b of styleBtns) {
  b.addEventListener("click", () => setRenderStyle(b.dataset.style as RenderStyle));
}

// ---- viewport toolbar: section tool ----
let sectionOn = false;
function setSectionOn(on: boolean): void {
  if (sectionOn === on) return;
  sectionOn = on;
  sectionBtn.classList.toggle("active", on);
  viewer.setSection(on);
  sectionRow.hidden = !on;
  if (on) setExplodeOn(false); // a plane cutting exploded parts would report a lie
}
sectionBtn.addEventListener("click", () => setSectionOn(!sectionOn));
$<HTMLButtonElement>("secX").addEventListener("click", () => viewer.setSectionAxis("x"));
$<HTMLButtonElement>("secY").addEventListener("click", () => viewer.setSectionAxis("y"));
$<HTMLButtonElement>("secZ").addEventListener("click", () => viewer.setSectionAxis("z"));
$<HTMLButtonElement>("secFlip").addEventListener("click", () => viewer.flipSection());

// ---- viewport toolbar: measure tool ----
let measureOn = false;
function setMeasureOn(on: boolean): void {
  measureOn = on;
  measureBtn.classList.toggle("active", on);
  viewer.setMeasure(on);
  measureRow.hidden = !on;
  if (on) setExplodeOn(false); // measuring exploded coordinates would report a lie
}
measureBtn.addEventListener("click", () => setMeasureOn(!measureOn));
viewer.onMeasureExit = () => setMeasureOn(false); // ESC in the viewport leaves the mode
function setMeasureMode(mode: "distance" | "edge"): void {
  viewer.setMeasureMode(mode);
  mDist.classList.toggle("active", mode === "distance");
  mEdge.classList.toggle("active", mode === "edge");
}
mDist.addEventListener("click", () => setMeasureMode("distance"));
mEdge.addEventListener("click", () => setMeasureMode("edge"));
mClear.addEventListener("click", () => viewer.clearMeasurements());

// ---- viewport toolbar: exploded view ----
// A mode like Measure/Section, mutually exclusive with both (they read true geometry; explode
// deliberately moves it). Entering applies the slider's last value (animated); leaving animates
// back together. The slider itself keeps its value across mode exits, so re-entry restores it.
let explodeOn = false;
function setExplodeOn(on: boolean, animate = true): void {
  if (explodeOn === on) return;
  explodeOn = on;
  explodeBtn.classList.toggle("active", on);
  explodeRow.hidden = !on;
  if (on) {
    if (measureOn) setMeasureOn(false);
    if (sectionOn) setSectionOn(false);
    // Flat lay is a "show me every part" view — entering it partially laid out (stale slider)
    // reads as broken, so it always opens fully exploded. Any style entering at 0 would be an
    // invisible no-op mode, so that also snaps to full.
    if (explodeStyle === "layout" || !(parseFloat(explodeRange.value) > 0)) explodeRange.value = "1";
    syncExplodeCollapseBtn();
    viewer.setExplodeFactor(parseFloat(explodeRange.value) || 0, animate);
  } else {
    viewer.setExplodeFactor(0, animate);
  }
}
/** Model (re)load: drop the mode without touching the viewer (setMesh already reset it). */
function resetExplodeUi(): void {
  explodeOn = false;
  explodeBtn.classList.remove("active");
  explodeRow.hidden = true;
}
explodeBtn.addEventListener("click", () => setExplodeOn(!explodeOn));
explodeRange.addEventListener("input", () => {
  if (explodeOn) viewer.setExplodeFactor(parseFloat(explodeRange.value) || 0);
  syncExplodeCollapseBtn();
});
/** The Collapse/Explode toggle mirrors the slider: exploded => offer Collapse, and vice versa. */
function syncExplodeCollapseBtn(): void {
  const exploded = parseFloat(explodeRange.value) > 0;
  explodeCollapse.textContent = t(exploded ? "vp.collapse" : "vp.explodeBtn");
  explodeCollapse.title = t(exploded
    ? "vp.explodeTitleCollapsed"
    : "vp.explodeTitleAssembled");
}
// Style dropdown + axis picker. Switching while exploded cross-blends between the two
// arrangements (restyleExplode); collapsed, the next explode simply uses the new style.
// The axis segment is shared by two styles with independent selections: Stacked (direction to
// stack along, incl. Auto) and Flat lay (plane normal / "up" — Auto is hidden, z is default).
const axisTips: Record<string, Record<string, string>> = {
  axis: {
    auto: "Stack along the dominant assembly direction",
    x: "Stack along X", y: "Stack along Y", z: "Stack along Z",
  },
  layout: {
    x: "Lay out on the YZ plane (X up)", y: "Lay out on the XZ plane (Y up)", z: "Lay out on the XY plane (Z up)",
  },
};
function syncExplodeAxisSeg(): void {
  explodeAxisSeg.hidden = explodeStyle !== "axis" && explodeStyle !== "layout";
  if (explodeAxisSeg.hidden) return;
  const current = explodeStyle === "layout" ? layoutAxis : explodeAxis;
  for (const b of explodeAxisSeg.querySelectorAll<HTMLButtonElement>("[data-axis]")) {
    b.hidden = explodeStyle === "layout" && b.dataset.axis === "auto";
    b.classList.toggle("active", b.dataset.axis === current);
    b.title = axisTips[explodeStyle]?.[b.dataset.axis!] ?? b.title;
  }
}
explodeStyleSel.addEventListener("change", () => {
  explodeStyle = explodeStyleSel.value as ExplodeStyle;
  syncExplodeAxisSeg();
  viewer.restyleExplode();
  // Flat lay never shows up half-done: switching to it mid-session rides the style
  // cross-blend up to the full grid.
  if (explodeOn && explodeStyle === "layout" && parseFloat(explodeRange.value) < 1) {
    explodeRange.value = "1";
    viewer.setExplodeFactor(1, true);
    syncExplodeCollapseBtn();
  }
});
for (const b of explodeAxisSeg.querySelectorAll<HTMLButtonElement>("[data-axis]")) {
  b.addEventListener("click", () => {
    if (explodeStyle === "layout") layoutAxis = b.dataset.axis as ExplodeAxis;
    else explodeAxis = b.dataset.axis as ExplodeAxis;
    for (const x of explodeAxisSeg.querySelectorAll<HTMLButtonElement>("[data-axis]")) {
      x.classList.toggle("active", x === b);
    }
    viewer.restyleExplode();
  });
}
explodeCollapse.addEventListener("click", () => {
  const explodeTo = parseFloat(explodeRange.value) > 0 ? 0 : 1;
  explodeRange.value = String(explodeTo);
  viewer.setExplodeFactor(explodeTo, true);
  syncExplodeCollapseBtn();
});

// ---- viewport toolbar: camera ----
let orthoOn = true; // CAD-style orthographic by default; the button shows the CURRENT mode
viewer.setProjection(true);
projBtn.addEventListener("click", () => {
  orthoOn = !orthoOn;
  viewer.setProjection(orthoOn);
  projBtn.textContent = t(orthoOn ? "vp.ortho" : "vp.persp");
});
viewsBtn.addEventListener("click", () => {
  viewsMenu.hidden = !viewsMenu.hidden;
});
for (const b of viewsMenu.querySelectorAll<HTMLButtonElement>("[data-view]")) {
  b.addEventListener("click", () => {
    viewsMenu.hidden = true;
    viewer.setCameraView(b.dataset.view as CameraView);
  });
}
tRef.addEventListener("change", () => viewer.setReferenceVisible(tRef.checked));
tDev.addEventListener("change", () => {
  viewer.setDeviation(tDev.checked);
  rangeField.hidden = !tDev.checked;
  if (tDev.checked && !dev) recomputeDeviation();
  legend.hidden = !tDev.checked;
  if (tDev.checked) recolorDeviation();
});
devRange.addEventListener("input", () => {
  const v = parseFloat(devRange.value);
  manualRange = isFinite(v) && v > 0 ? v : null;
  recolorDeviation();
});
autoRange.addEventListener("click", () => {
  manualRange = null;
  recolorDeviation();
});

$<HTMLButtonElement>("fitBtn").addEventListener("click", () => viewer.fit());

// ---- mouse control scheme (bottom bar) ----
// Emulates the pan/orbit/zoom buttons of common CAD tools; persisted per browser.
const navSchemeSel = $<HTMLSelectElement>("navScheme");
const navHint = $("navHint");
for (const s of SCHEMES) {
  const o = document.createElement("option");
  o.value = s.id;
  o.textContent = s.label;
  navSchemeSel.appendChild(o);
}
function applyNavScheme(id: string | null): void {
  const s = SCHEMES.find((x) => x.id === id) ?? SCHEMES[0]!;
  navSchemeSel.value = s.id;
  viewer.setNavScheme(s);
  navHint.textContent = t(navHintKey(s.id)) + " · " + t("nav.partMenu");
}
const langSelect = $<HTMLSelectElement>("langSelect");
for (const [id, name] of Object.entries(LANG_NAMES)) {
  const o = document.createElement("option");
  o.value = id;
  o.textContent = name;
  langSelect.appendChild(o);
}
langSelect.value = getLang();
langSelect.addEventListener("change", () => {
  setLang(langSelect.value as Lang);
  // applyDom() already retranslated the tagged markup; these were built by this module.
  if (structureRoot) buildPartsPanel(structureRoot);
  if (lastGeom) showGeometryInfo(lastGeom.res, lastGeom.edges);
  if (mesh) {
    tColorsLabel.textContent = fileColorsShown
      ? t(meshKind === "3mf" ? "tgl.colors.3mf" : "tgl.colors")
      : t("tgl.randomColors");
    tFeatureLabel.textContent = t(isMeshModel ? "tgl.featureMesh" : "tgl.featureCad");
    syncExplodeCollapseBtn();
  }
  applyNavScheme(navSchemeSel.value || null);
});
applyNavScheme(localStorage.getItem("meshstep.navscheme"));
navSchemeSel.addEventListener("change", () => {
  applyNavScheme(navSchemeSel.value);
  localStorage.setItem("meshstep.navscheme", navSchemeSel.value);
});

// ---- file info panel ----
// Header fields render on file load (no tessellation needed); geometry fields fill in on Convert.
function showHeaderInfo(text: string): void {
  const h = parseStepHeader(text);
  infoPanel.hidden = false;
  iSystem.textContent = h.originatingSystem ?? h.preprocessor ?? "—";
  iSchema.textContent = h.schemaLabel ?? h.schema ?? "—";
  iDate.textContent = fmtDate(h.timeStamp);
  // reset geometry fields until this file is converted
  iUnits.textContent = "—";
  iDims.textContent = "—";
  iBodies.textContent = "—";
  iFaces.textContent = "—";
  iTris.textContent = "—";
  iEdgesRow.hidden = true;
  watertight.hidden = true;
}

/** File-info fields available on an STL/3MF pick (format only — geometry fills in on load). */
function showMeshHeaderInfo(format: string): void {
  infoPanel.hidden = false;
  iSystem.textContent = "—";
  iSchema.textContent = format;
  iDate.textContent = "—";
  iUnits.textContent = "—";
  iDims.textContent = "—";
  iBodies.textContent = "—";
  iFaces.textContent = "—";
  iTris.textContent = "—";
  iEdgesRow.hidden = true;
  watertight.hidden = true;
}

function showGeometryInfo(res: ConvertResult, edges: number): void {
  lastGeom = { res, edges };
  infoPanel.hidden = false;
  iUnits.textContent = res.units || "—";
  iDims.textContent = res.bbox ? fmtDims(res.bbox) : "—";
  const sheets = res.openSolids.length;
  iBodies.textContent = sheets > 0
    ? `${res.stats.solids.toLocaleString()} (${msg("part.bodies", { n: sheets.toLocaleString() })})`
    : res.stats.solids.toLocaleString();
  iFaces.textContent = res.kind === "step" ? res.stats.facesTotal.toLocaleString() : "—"; // an STL/3MF has no CAD faces
  iTris.textContent = triCount(res.mesh).toLocaleString();
  iEdgesRow.hidden = edges === 0;
  iEdges.textContent = edges.toLocaleString();
  watertight.hidden = false;
  if (edges === 0 && sheets === 0) {
    watertight.textContent = t("wt.printReady");
    watertight.className = "badge ok";
    watertight.title = "";
  } else if (edges === 0) {
    // Sheet bodies (OPEN_SHELL surface models) have boundary edges by design — with none
    // unexpected, the conversion is clean, it just isn't a solid.
    watertight.textContent = msg("wt.clean", { n: sheets.toLocaleString() });
    watertight.className = "badge ok";
    watertight.title = t("wt.sheetNote");
  } else {
    watertight.textContent = msg("wt.openEdges", { n: edges.toLocaleString() });
    watertight.className = "badge warn";
    watertight.title = (sheets > 0 ? msg("wt.sheetExcluded", { n: sheets }) : "")
      + t("wt.clickHint");
  }
}

function fmtLen(v: number): string {
  const a = Math.abs(v);
  const s = a >= 100 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3);
  return s.replace(/\.?0+$/, "");
}
function fmtDims(b: [number, number, number, number, number, number]): string {
  return `${fmtLen(b[3] - b[0])} × ${fmtLen(b[4] - b[1])} × ${fmtLen(b[5] - b[2])} mm`;
}
/** mm³, switching to cm³ from 1000 mm³ up (the natural unit for printable parts). */
function fmtVol(v: number): string {
  return v >= 1000
    ? msg("fmt.cm3", { v: (v / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 }) })
    : msg("fmt.mm3", { v: v.toLocaleString(undefined, { maximumFractionDigits: 2 }) });
}
/** mm², switching to cm² from 1000 mm² up. */
function fmtArea(a: number): string {
  return a >= 1000
    ? msg("fmt.cm2", { v: (a / 100).toLocaleString(undefined, { maximumFractionDigits: 2 }) })
    : msg("fmt.mm2", { v: a.toLocaleString(undefined, { maximumFractionDigits: 2 }) });
}
function fmtDate(ts: string | undefined): string {
  if (!ts) return "—";
  const d = new Date(ts);
  return isNaN(d.getTime()) ? ts : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

// ---- small utils ----
function num(id: string, fallback: number): number {
  const v = parseFloat($<HTMLInputElement>(id).value);
  return isFinite(v) ? v : fallback;
}
function setStatus(text: string, error = false): void {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", error);
}
function showOverlay(text: string): void {
  overlayText.textContent = text;
  progressBar.hidden = true;
  progressFill.style.width = "0%";
  overlay.hidden = false;
}
function hideOverlay(): void {
  overlay.hidden = true;
}

// SPDX-License-Identifier: AGPL-3.0-only
// English copy — the source of truth for every key.
// `zh-CN.ts` must export a full `Dict` with the same keys; a unit test enforces that.
//
// Placeholders are single-brace, ASCII, and interpolated by `t()`: {n} {name} {pct} {kind}
// {mm} {deg} {count}. Keep the same placeholder set in every translation (checked in
// i18n.test.ts). Unit symbols that follow a number stay literal in the string: "0.01 mm".

export const en = {
  // ---- page shell (index.html, <head> + <body> static markup) ----
  "app.title": "Free STEP Viewer & STL Converter — Online, No Upload | meshStep",
  "app.desc":
    "Free online STEP viewer and STEP-to-STL converter. Open .step / .stp CAD files right in your browser — 100% local, nothing uploaded — inspect the geometry, highlight surface boundaries, check for conversion problems, and export a watertight STL mesh. Also views STL and 3MF mesh files.",
  "app.keywords":
    "step viewer, stp viewer, step file viewer, step to stl, step to stl converter, convert step to stl, online step viewer, free step viewer, view step file, open stp file, cad viewer, iso 10303",
  "app.ogTitle": "Free STEP Viewer & STL Converter — Online, No Upload",
  "app.ogDesc":
    "View .step / .stp CAD files and convert them to watertight STL — in your browser, 100% local, nothing uploaded. Surface boundaries, file stats, watertight check.",
  "app.brand": "STEP Viewer & Converter",
  "app.tagline": "free · online · 100% local",

  // ---- chrome ----
  "ui.theme": "Toggle light / dark mode",
  "ui.filePick": "Choose STEP / STL / 3MF file…",
  "ui.fileNone": "No file loaded",
  "ui.refPick": "Choose reference STL…",
  "ui.refNone": "No reference",

  // ---- sidebar panels ----
  "panel.input": "1 · Input",
  "panel.convert": "2 · Convert to mesh",
  "panel.appearance": "3 · Appearance",
  "panel.refDev": "4 · Reference STL & deviation",
  "panel.info": "File info",
  "panel.parts": "Parts",

  "btn.convert": "Convert",
  "btn.convert.title":
    "Conversion starts automatically — use this to re-convert after changing the refinement settings",
  "btn.export": "Export STL…",
  "btn.stop": "Stop",
  "btn.stop.title":
    "Abort the import — e.g. to pick coarser refinement settings for a big file",
  "btn.auto": "auto",

  "adv.summary": "Refinement settings",
  "field.surfaceDeviation": "Surface deviation",
  "field.normalDeviation": "Normal deviation",
  "field.maxEdge": "Max edge length",
  "field.mergeTolerance": "Merge edges shorter than",
  "field.mergeTolerance.title":
    "Geometry clean-up: an edge shorter than this collapses to a point, so a small step or offset between faces no longer forces tiny triangles there. The surface moves by up to this distance at such a spot. 0 = off.",
  "field.growthRate": "Growth rate",
  "tgl.isotropic": "Isotropic mesh (equilateral triangles)",
  "tgl.isotropic.title":
    "Near-equilateral triangles in the style of an FE pre-processor: edges are seeded evenly, triangle size grows smoothly away from fine features. Costs triangles on small fillets.",
  "tgl.mappedFillets": "Mapped mesh on fillets (better prints)",
  "tgl.mappedFillets.title":
    "Mesh fillets and other single-curved four-sided faces as a grid of near-square cells along and across the fillet (a mapped mesh). Free triangles tilt irregularly there, which shows as small wobbles on 3D prints.",
  "note.auto": "auto for ~{mm} mm model",

  // ---- file info ----
  "info.system": "CAD program",
  "info.schema": "Schema",
  "info.units": "Units",
  "info.dims": "Dimensions",
  "info.bodies": "Bodies",
  "info.faces": "Faces",
  "info.tris": "Triangles",
  "info.edges": "Open edges",
  "info.date": "Exported",

  "wt.printReady": "✓ Watertight · print-ready",
  "wt.clean": "✓ Clean · {n} sheet bodies",
  "wt.openEdges": "⚠ {n} unexpected open edges",
  "wt.sheetNote":
    "Surface (sheet) bodies are open by design; their boundary edges are not defects. No unexpected open edges found.",
  "wt.clickHint":
    "Click to highlight the open edges in the viewport.",
  "wt.sheetExcluded":
    "Sheet-body boundaries ({n} bodies) are excluded from this count. ",

  // ---- appearance ----
  "style.shaded": "Shaded",
  "style.shaded.title": "Opaque shaded surfaces",
  "style.transparent": "Transparent",
  "style.transparent.title": "See-through surfaces",
  "style.wireframe": "Mesh",
  "style.wireframe.title": "Show the triangle mesh",
  "style.edges": "Edges",
  "style.edges.title": "Hide surfaces, show only the CAD edges",
  "style.legend": "Render style",
  "tgl.smooth": "Smooth shading",
  "field.creaseAngle": "Crease angle threshold",
  "field.creaseAngle.title":
    "Edges whose faces meet at more than this angle stay sharp under smooth shading; for STL/3MF it also sets which edges count as feature edges.",
  "tgl.colors": "Model colors (from STEP)",
  "tgl.colors.3mf": "Model colors (from 3MF)",
  "tgl.randomColors": "Random colors (per part)",
  "tgl.featureCad": "Surface boundaries (CAD faces)",
  "tgl.featureMesh": "Feature edges (by angle)",
  "tgl.openEdges": "Highlight open edges",

  // ---- parts ----
  "parts.hint": "Hover to highlight · uncheck to hide",
  "parts.showAll": "Show all",
  "parts.hideAll": "Hide all",
  "part.body": "Body",
  "part.bodies": "{n} bodies",
  "part.sheet": "sheet",
  "part.unnamed": "(unnamed)",
  "part.unnamedCap": "(unnamed part)",
  "part.openEdgesTitle": "{label} — has open edges",

  // ---- context menu / part info ----
  "ctx.isolate": "Isolate part",
  "ctx.hide": "Hide part",
  "ctx.zoom": "Zoom to part",
  "ctx.showInTree": "Show in parts tree",
  "ctx.info": "Part info…",
  "ctx.underCursor": "Under cursor · front to back",
  "ctx.hidden": "hidden",
  "ctx.showAll": "Show all parts",
  "ctx.fit": "Fit view",

  "pi.part": "Part",
  "pi.instances": "Instances",
  "pi.triangles": "Triangles",
  "pi.extentAll": "Extent (all)",
  "pi.size": "Size",
  "pi.volumeAll": "Volume (all)",
  "pi.volume": "Volume",
  "pi.areaAll": "Area (all)",
  "pi.area": "Surface area",
  "pi.type": "Type",
  "pi.typeSheet": "sheet body (open by design)",
  "pi.typeSolid": "solid · watertight",
  "pi.typeOpen": "solid · {n} open edges",

  // ---- deviation / reference ----
  "tgl.refOverlay": "Overlay reference",
  "tgl.deviation": "Color by deviation",
  "field.devRange": "Color range ±",
  "leg.maxRms": "max |dev| {max} · rms {rms} mm",

  // ---- viewport toolbar ----
  "vp.fit": "Fit",
  "vp.fit.title": "Frame the visible parts (F)",
  "vp.views": "Views",
  "vp.views.title": "Standard views (keys 1–6)",
  "vp.iso": "Isometric",
  "vp.top": "Top",
  "vp.bottom": "Bottom",
  "vp.front": "Front",
  "vp.back": "Back",
  "vp.left": "Left",
  "vp.right": "Right",
  "vp.proj.title": "Toggle perspective / orthographic",
  "vp.ortho": "Ortho",
  "vp.persp": "Persp",
  "vp.section": "Section",
  "vp.section.title": "Cut the model with a plane (load a model first)",
  "vp.measure": "Measure",
  "vp.measure.title": "Measure distances, hole Ø, edge lengths (load a model first)",
  "vp.explode": "Explode",
  "vp.explode.title": "Exploded view (load an assembly first)",
  "vp.explode.needsAssembly": "Exploded view (needs an assembly with several parts)",
  "vp.explodeTitleAssembled": "Animate the assembly apart",
  "vp.explodeTitleCollapsed": "Animate the assembly back together",
  "vp.collapse": "Collapse",
  "vp.explodeBtn": "Explode",

  // ---- section tool row ----
  "sec.x": "Section perpendicular to X",
  "sec.y": "Section perpendicular to Y",
  "sec.z": "Section perpendicular to Z",
  "sec.flip": "Keep the other half",

  // ---- measure tool row ----
  "meas.dist": "Distance",
  "meas.dist.title":
    "Point-to-point distance (snaps to vertices, hole centers, edges)",
  "meas.edge": "Edge",
  "meas.edge.title": "Click an edge: length, hole Ø, arc radius",
  "meas.clear": "Clear",
  "meas.clear.title": "Remove all measurements",
  "meas.arc": "R {r} · {deg}",
  "meas.ellipse": "⌀ {w} × {h}",
  "meas.line": "L {l}",
  "meas.lineApprox": "L ≈ {l}",

  // ---- explode styles / axes ----
  "explode.style.hierarchical": "Grouped",
  "explode.style.radial": "Radial",
  "explode.style.axis": "Stacked",
  "explode.style.peel": "Peel",
  "explode.style.layout": "Flat lay",
  "explode.style.title": "How the parts move apart",
  "explode.axis.auto": "Auto",
  "explode.axis.x": "X",
  "explode.axis.y": "Y",
  "explode.axis.z": "Z",
  "explode.axis.auto.title": "Stack along the dominant assembly direction",
  "explode.axis.x.title": "Stack along X",
  "explode.axis.y.title": "Stack along Y",
  "explode.axis.z.title": "Stack along Z",
  "explode.axisLayout.x.title": "Lay out on the YZ plane (X up)",
  "explode.axisLayout.y.title": "Lay out on the XZ plane (Y up)",
  "explode.axisLayout.z.title": "Lay out on the XY plane (Z up)",
  "explode.range.title": "Explosion distance",
  "explode.slider": "Explosion distance",

  // ---- CTA / sponsor ----
  "cta.text":
    "Free & 100% local — nothing leaves your browser. Support it?",
  "cta.shop": "Shop CNCKitchen.STORE",
  "cta.orTip": "or tip via",
  "cta.dismiss": "Dismiss",
  "sponsor.title": "Thanks for using the meshStep STEP Viewer by CNC Kitchen!",
  "sponsor.body":
    "This viewer is completely free and runs entirely in your browser — your files never get uploaded. While your file is being tessellated, why not check out the store that helps us keep making cool stuff for you?",
  "sponsor.store": "🛒 Visit CNCKitchen.STORE",
  "sponsor.paypal": "💙 Send a tip on PayPal",
  "sponsor.kofi": "☕ Send a tip on Ko-fi",
  "sponsor.dontShow": "Don't show this again",
  "sponsor.close": "Close & continue",

  // ---- drop zone / overlay ----
  "drop.title": "Drop your model to open it",
  "overlay.working": "Working…",

  // ---- footer ----
  "footer.about":
    "A free online {stepViewer} and {stepToStl}. Open {extStep} and {extStp} CAD files (ISO-10303 / AP203 / AP214 / AP242) directly in your browser — nothing is uploaded — inspect the geometry, highlight surface boundaries, check watertightness, and export a watertight STL mesh.",
  "footer.aboutViewer": "STEP viewer",
  "footer.aboutConv": "STEP-to-STL converter",
  "footer.store": "Store",
  "footer.donate": "Donate",
  "footer.source": "Source (meshStep)",
  "footer.builtWith": "Built with {lib} by {author}.",

  // ---- nav scheme hints (labels are CAD brand names: never translated) ----
  "nav.hint.cnckitchen": "left-drag orbit · right-drag pan · scroll zoom",
  "nav.hint.fusion": "Shift+middle orbit · middle pan · scroll zoom (up = out)",
  "nav.hint.inventor": "Shift+middle orbit · middle pan · scroll zoom (up = out)",
  "nav.hint.bambu": "left-drag orbit · right-drag pan · scroll zoom",
  "nav.hint.blender": "middle orbit · Shift+middle pan · scroll zoom",
  "nav.hint.catia":
    "middle pan · middle+hold left/right orbit · middle+click left/right then drag zoom",
  "nav.hint.freecad": "middle pan · middle+left orbit · scroll zoom",
  "nav.hint.nx": "middle orbit · Shift+middle pan · Ctrl+middle zoom · scroll (up = out)",
  "nav.hint.onshape": "right-drag orbit · middle pan · scroll zoom",
  "nav.hint.rhino": "right-drag orbit · Shift+right pan · Ctrl+right zoom",
  "nav.hint.sketchup": "middle orbit · Shift+middle pan · scroll zoom",
  "nav.hint.solidedge": "middle orbit · Shift+middle pan · Alt+middle zoom",
  "nav.hint.solidworks":
    "middle orbit · Ctrl+middle pan · Shift+middle zoom · scroll (up = out)",
  "nav.hint.tinkercad": "right-drag orbit · middle pan · scroll zoom",
  "nav.controls": "Controls",
  "nav.partMenu": "right-click for part menu",
  "nav.scheme.title":
    "Mouse control scheme — emulate the navigation of your CAD tool",

  // ---- runtime: progress stages (fired by worker.ts) ----
  "stage.starting": "Starting…",
  "stage.readingFile": "Reading file…",
  "stage.readingStl": "Reading STL…",
  "stage.reading3mf": "Reading 3MF…",
  "stage.parsing": "Parsing…",
  "stage.indexing": "Indexing mesh…",
  "stage.finalizing": "Finalizing…",
  "stage.tessellating": "Tessellating… {pct}%",

  // ---- runtime: status line ----
  "status.done": "Done · {n} tris",
  "status.loaded": "Loaded · {n} tris",
  "status.stopped": "Stopped — adjust the refinement settings and press Convert",
  "status.importStopped": "Import stopped",
  "status.failed": "Conversion failed",
  "status.workerError": "Worker error: {msg}",
  "status.unsupported": "Unsupported file — drop a .step, .stp, .stl or .3mf file",
  "status.stlFailed": "Failed to read STL",
  "ref.name": "{name}  ·  {n} tris",

  // ---- format / errors ----
  "fmt.mm": "{v} mm",
  "fmt.cm2": "{v} cm²",
  "fmt.mm2": "{v} mm²",
  "fmt.cm3": "{v} cm³",
  "fmt.mm3": "{v} mm³",
  "err.stlEmpty": "No triangles found — not a valid STL file?",
  "err.3mfEmpty": "No mesh objects found — not a valid 3MF file?",
} as const;

export type DictKey = keyof typeof en;
export type Dict = Record<DictKey, string>;

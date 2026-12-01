// SPDX-License-Identifier: AGPL-3.0-only
// 简体中文文案。键集合与 `en.ts` 完全一致，由 i18n.test.ts 强制校验。
//
// 术语约定（全站统一，勿随句子改掉）：
//   watertight 水密 · sheet body 曲面体 · solid 实体 · body 体
//   feature edge 特征边 · crease angle 折痕角 · surface boundary 曲面边界
//   surface deviation 曲面偏差 · normal deviation 法向偏差 · max edge 最大边长
//   isotropic 各向同性 · growth rate 生长率 · merge tolerance 合并容差
//   section 剖切 · measure 测量 · explode / exploded view 爆开 / 爆开视图
//   parts tree 部件树 · part 部件 · deviation 偏差 · open edge 开放边
//   tessellating 三角化 · refinement 细分参数
//
// 不翻译的：CAD 品牌名（Fusion / SolidWorks / CATIA …）、组合键名（Shift / Ctrl / Alt）、
// 工程符号（Ø / R / L / ΔX）、单位（mm / cm³）、文件扩展名。

import type { Dict } from "./en.ts";

export const zhCN: Dict = {
  // ---- 页面骨架 ----
  "app.title": "免费在线 STEP 查看器 & STL 转换器 — 纯本地、不上传 | meshStep",
  "app.desc":
    "免费在线 STEP 查看器与 STEP 转 STL 转换器。直接在浏览器里打开 .step / .stp CAD 文件——100% 本地运行，不上传任何文件——查看几何体、高亮曲面边界、检查转换问题，并导出水密（封闭）的 STL 网格。同时支持查看 STL 与 3MF 网格文件。",
  "app.keywords":
    "step 查看器, stp 查看器, step 文件查看, step 转 stl, step 转 stl 转换器, 在线 step 查看器, 免费 step 查看器, 打开 stp 文件, cad 查看器, iso 10303",
  "app.ogTitle": "免费在线 STEP 查看器 & STL 转换器 — 纯本地、不上传",
  "app.ogDesc":
    "在浏览器里查看 .step / .stp CAD 文件并转换为水密的 STL——100% 本地运行，不上传任何文件。支持曲面边界高亮、文件信息与水密性检查。",
  "app.brand": "STEP 查看器 & 转换器",
  "app.tagline": "免费 · 在线 · 100% 本地",

  // ---- 界面通用 ----
  "ui.theme": "切换浅色 / 深色模式",
  "ui.filePick": "选择 STEP / STL / 3MF 文件…",
  "ui.fileNone": "尚未载入文件",
  "ui.refPick": "选择参考 STL…",
  "ui.refNone": "未选择参考文件",

  // ---- 侧栏面板 ----
  "panel.input": "1 · 输入",
  "panel.convert": "2 · 转换为网格",
  "panel.appearance": "3 · 外观",
  "panel.refDev": "4 · 参考 STL 与偏差",
  "panel.info": "文件信息",
  "panel.parts": "部件",

  "btn.convert": "转换",
  "btn.convert.title": "选好文件会自动开始转换——如需重新转换，请先修改细分参数再点此按钮",
  "btn.export": "导出 STL…",
  "btn.stop": "停止",
  "btn.stop.title": "中止本次导入——例如文件较大时改用更粗的细分参数",
  "btn.auto": "自动",

  "adv.summary": "细分参数",
  "field.surfaceDeviation": "曲面偏差",
  "field.normalDeviation": "法向偏差",
  "field.maxEdge": "最大边长",
  "field.mergeTolerance": "合并短于此长度的边",
  "field.mergeTolerance.title":
    "几何清理：短于该值的边会收缩为一个点，两个面之间的细小台阶或偏移因此不再被迫生成微小的三角形。该处的曲面最多会移动这个距离。0 = 关闭。",
  "field.growthRate": "生长率",
  "tgl.isotropic": "各向同性网格（等边三角形）",
  "tgl.isotropic.title":
    "仿照有限元前处理器的准等边三角形：边界均匀布点，三角形尺寸从细节处平滑过渡到稀疏区域。圆角等小特征上会多花一些三角形。",
  "tgl.mappedFillets": "圆角上使用映射网格（打印效果更好）",
  "tgl.mappedFillets.title":
    "将圆角等单曲面四边域沿圆角走向和横向铺成近似方格的映射网格。自由三角形在这些位置倾斜不规则，3D 打印时表现为细小的波纹。",
  "note.auto": "已按约 {mm} mm 的模型尺寸自动取值",

  // ---- 文件信息 ----
  "info.system": "CAD 软件",
  "info.schema": "数据协议",
  "info.units": "单位",
  "info.dims": "尺寸",
  "info.bodies": "体数",
  "info.faces": "面数",
  "info.tris": "三角面",
  "info.edges": "开放边",
  "info.date": "导出时间",

  "wt.printReady": "✓ 水密 · 可直接打印",
  "wt.clean": "✓ 干净 · {n} 个曲面体",
  "wt.openEdges": "⚠ {n} 条非预期开放边",
  "wt.sheetNote":
    "曲面（薄壳）体本身就是开放的，其边界边不是缺陷。未找到非预期的开放边。",
  "wt.clickHint": "点击可在视口中高亮这些开放边。",
  "wt.sheetExcluded": "曲面体边界（{n} 个体）不计入此数。",

  // ---- 外观 ----
  "style.shaded": "着色",
  "style.shaded.title": "不透明着色曲面",
  "style.transparent": "半透明",
  "style.transparent.title": "可透视的曲面",
  "style.wireframe": "网格",
  "style.wireframe.title": "显示三角网格",
  "style.edges": "边线",
  "style.edges.title": "隐藏曲面，只显示 CAD 边",
  "style.legend": "渲染样式",
  "tgl.smooth": "平滑着色",
  "field.creaseAngle": "折痕角阈值",
  "field.creaseAngle.title":
    "相邻面夹角超过该阈值的边在平滑着色下保持锐利；对 STL / 3MF 还决定哪些边算作特征边。",
  "tgl.colors": "模型颜色（来自 STEP）",
  "tgl.colors.3mf": "模型颜色（来自 3MF）",
  "tgl.randomColors": "随机配色（按部件）",
  "tgl.featureCad": "曲面边界（CAD 面）",
  "tgl.featureMesh": "特征边（按角度）",
  "tgl.openEdges": "高亮开放边",

  // ---- 部件 ----
  "parts.hint": "悬停高亮 · 取消勾选即隐藏",
  "parts.showAll": "全部显示",
  "parts.hideAll": "全部隐藏",
  "part.body": "体",
  "part.bodies": "{n} 个体",
  "part.sheet": "曲面体",
  "part.unnamed": "（未命名）",
  "part.unnamedCap": "（未命名部件）",
  "part.openEdgesTitle": "{label} — 存在开放边",

  // ---- 右键菜单 / 部件信息 ----
  "ctx.isolate": "只显示此部件",
  "ctx.hide": "隐藏部件",
  "ctx.zoom": "缩放到部件",
  "ctx.showInTree": "在部件树中定位",
  "ctx.info": "部件信息…",
  "ctx.underCursor": "光标之下 · 由前到后",
  "ctx.hidden": "已隐藏",
  "ctx.showAll": "显示全部部件",
  "ctx.fit": "适配视图",

  "pi.part": "所属部件",
  "pi.instances": "实例数",
  "pi.triangles": "三角面",
  "pi.extentAll": "外形尺寸（全部）",
  "pi.size": "外形尺寸",
  "pi.volumeAll": "体积（全部）",
  "pi.volume": "体积",
  "pi.areaAll": "表面积（全部）",
  "pi.area": "表面积",
  "pi.type": "类型",
  "pi.typeSheet": "曲面体（本身开放）",
  "pi.typeSolid": "实体 · 水密",
  "pi.typeOpen": "实体 · {n} 条开放边",

  // ---- 参考 STL / 偏差 ----
  "tgl.refOverlay": "叠加显示参考件",
  "tgl.deviation": "按偏差着色",
  "field.devRange": "色标范围 ±",
  "leg.maxRms": "最大偏差 {max} · RMS {rms} mm",

  // ---- 视口工具栏 ----
  "vp.fit": "适配",
  "vp.fit.title": "框住可见部件（F）",
  "vp.views": "视图",
  "vp.views.title": "标准视图（快捷键 1–6）",
  "vp.iso": "等轴测",
  "vp.top": "顶视",
  "vp.bottom": "底视",
  "vp.front": "前视",
  "vp.back": "后视",
  "vp.left": "左视",
  "vp.right": "右视",
  "vp.proj.title": "切换透视 / 正交投影",
  "vp.ortho": "正交",
  "vp.persp": "透视",
  "vp.section": "剖切",
  "vp.section.title": "用剖切面切开模型（请先载入模型）",
  "vp.measure": "测量",
  "vp.measure.title": "量距离、孔径 Ø、边长（请先载入模型）",
  "vp.explode": "爆开",
  "vp.explode.title": "爆开视图（请先载入装配体）",
  "vp.explode.needsAssembly": "爆开视图（需要含多个部件的装配体）",
  "vp.explodeTitleAssembled": "把装配体炸开（动画）",
  "vp.explodeTitleCollapsed": "把装配体合拢（动画）",
  "vp.collapse": "合拢",
  "vp.explodeBtn": "爆开",

  // ---- 剖切 ----
  "sec.x": "沿 X 方向剖切",
  "sec.y": "沿 Y 方向剖切",
  "sec.z": "沿 Z 方向剖切",
  "sec.flip": "保留另一半",

  // ---- 测量 ----
  "meas.dist": "距离",
  "meas.dist.title": "点到点距离（吸附顶点、孔中心与边）",
  "meas.edge": "边",
  "meas.edge.title": "点击一条边：长度、孔径 Ø、圆弧半径",
  "meas.clear": "清除",
  "meas.clear.title": "移除所有测量标注",
  "meas.arc": "R {r} · {deg}",
  "meas.ellipse": "⌀ {w} × {h}",
  "meas.line": "L {l}",
  "meas.lineApprox": "L ≈ {l}",

  // ---- 爆开样式 / 轴向 ----
  "explode.style.hierarchical": "分组",
  "explode.style.radial": "径向",
  "explode.style.axis": "堆叠",
  "explode.style.peel": "剥离",
  "explode.style.layout": "平铺",
  "explode.style.title": "部件的分离方式",
  "explode.axis.auto": "自动",
  "explode.axis.x": "X",
  "explode.axis.y": "Y",
  "explode.axis.z": "Z",
  "explode.axis.auto.title": "沿装配的主方向堆叠",
  "explode.axis.x.title": "沿 X 轴堆叠",
  "explode.axis.y.title": "沿 Y 轴堆叠",
  "explode.axis.z.title": "沿 Z 轴堆叠",
  "explode.axisLayout.x.title": "在 YZ 平面上铺开（X 朝上）",
  "explode.axisLayout.y.title": "在 XZ 平面上铺开（Y 朝上）",
  "explode.axisLayout.z.title": "在 XY 平面上铺开（Z 朝上）",
  "explode.range.title": "爆开距离",
  "explode.slider": "爆开距离",

  // ---- 赞助位的行动号召（CTA） ----
  "cta.text": "免费且 100% 本地运行——文件不会离开你的浏览器。愿意支持一下吗？",
  "cta.shop": "前往 CNCKitchen.STORE",
  "cta.orTip": "或通过以下方式打赏",
  "cta.dismiss": "关闭",
  "sponsor.title": "感谢使用 CNC Kitchen 的 meshStep STEP 查看器！",
  "sponsor.body":
    "本查看器完全免费，全部在你的浏览器里运行——文件不会被上传。趁文件正在三角化的空档，不妨逛逛商店，它支持我们继续为你做这些好玩的东西。",
  "sponsor.store": "🛒 访问 CNCKitchen.STORE",
  "sponsor.paypal": "💙 通过 PayPal 打赏",
  "sponsor.kofi": "☕ 通过 Ko-fi 打赏",
  "sponsor.dontShow": "不再显示",
  "sponsor.close": "关闭并继续",

  // ---- 拖拽区 / 遮罩 ----
  "drop.title": "松开鼠标即可打开模型",
  "overlay.working": "处理中…",

  // ---- 页脚 ----
  "footer.about":
    "免费的在线 {stepViewer} 与 {stepToStl}。直接在浏览器中打开 {extStep} 和 {extStp} CAD 文件（ISO-10303 / AP203 / AP214 / AP242）——不会上传任何内容——查看几何体、高亮曲面边界、检查水密性，并导出水密的 STL 网格。",
  "footer.aboutViewer": "STEP 查看器",
  "footer.aboutConv": "STEP 转 STL 转换器",
  "footer.store": "商店",
  "footer.donate": "打赏",
  "footer.source": "源码（meshStep）",
  "footer.builtWith": "由 {author} 基于 {lib} 构建。",

  // ---- 鼠标方案提示（方案名为 CAD 品牌名，不翻译） ----
  "nav.hint.cnckitchen": "左键拖动旋转 · 右键拖动平移 · 滚轮缩放",
  "nav.hint.fusion": "Shift+中键旋转 · 中键平移 · 滚轮缩放（向上 = 拉远）",
  "nav.hint.inventor": "Shift+中键旋转 · 中键平移 · 滚轮缩放（向上 = 拉远）",
  "nav.hint.bambu": "左键拖动旋转 · 右键拖动平移 · 滚轮缩放",
  "nav.hint.blender": "中键旋转 · Shift+中键平移 · 滚轮缩放",
  "nav.hint.catia":
    "中键平移 · 中键加按住左/右键旋转 · 中键点一下左/右键再拖动缩放",
  "nav.hint.freecad": "中键平移 · 中键+左键旋转 · 滚轮缩放",
  "nav.hint.nx": "中键旋转 · Shift+中键平移 · Ctrl+中键缩放 · 滚轮（向上 = 拉远）",
  "nav.hint.onshape": "右键拖动旋转 · 中键平移 · 滚轮缩放",
  "nav.hint.rhino": "右键拖动旋转 · Shift+右键平移 · Ctrl+右键缩放",
  "nav.hint.sketchup": "中键旋转 · Shift+中键平移 · 滚轮缩放",
  "nav.hint.solidedge": "中键旋转 · Shift+中键平移 · Alt+中键缩放",
  "nav.hint.solidworks":
    "中键旋转 · Ctrl+中键平移 · Shift+中键缩放 · 滚轮（向上 = 拉远）",
  "nav.hint.tinkercad": "右键拖动旋转 · 中键平移 · 滚轮缩放",
  "nav.controls": "操作方式",
  "nav.partMenu": "右键打开部件菜单",
  "nav.scheme.title": "鼠标操作方案——模拟你所用 CAD 工具的操作习惯",

  // ---- 运行时：进度阶段 ----
  "stage.starting": "正在启动…",
  "stage.readingFile": "正在读取文件…",
  "stage.readingStl": "正在读取 STL…",
  "stage.reading3mf": "正在读取 3MF…",
  "stage.parsing": "正在解析…",
  "stage.indexing": "正在建立网格索引…",
  "stage.finalizing": "正在收尾…",
  "stage.tessellating": "正在三角化… {pct}%",

  // ---- 运行时：状态行 ----
  "status.done": "完成 · {n} 个三角面",
  "status.loaded": "已载入 · {n} 个三角面",
  "status.stopped": "已停止——请调整细分参数后点击「转换」",
  "status.importStopped": "导入已停止",
  "status.failed": "转换失败",
  "status.workerError": "后台线程出错：{msg}",
  "status.unsupported": "不支持的文件——请拖入 .step、.stp、.stl 或 .3mf 文件",
  "status.stlFailed": "STL 读取失败",
  "ref.name": "{name}  ·  {n} 个三角面",

  // ---- 格式化 / 错误 ----
  "fmt.mm": "{v} mm",
  "fmt.cm2": "{v} cm²",
  "fmt.mm2": "{v} mm²",
  "fmt.cm3": "{v} cm³",
  "fmt.mm3": "{v} mm³",
  "err.stlEmpty": "没有找到任何三角面——这不是有效的 STL 文件吧？",
  "err.3mfEmpty": "没有找到任何网格对象——这不是有效的 3MF 文件吧？",
};

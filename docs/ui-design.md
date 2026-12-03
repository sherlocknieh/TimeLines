---
title: UI 设计规范
description: 界面元素的绘制、对齐、尺寸、色彩与状态反馈约束，以及交付前的验收方式。
audience: [developer, agent]
---

# UI 设计规范

适用于 `web/src/styles/views.css` 与 `web/src/views/` 下的组件。规范与源码冲突时以源码为准，并立即修正本文件。

## 形状用图形，不用字形

- 加号、减号、圆点、箭头、勾叉属于图形，只用 CSS 形状（背景、`border`）或内联 SVG 绘制。
- 不写 `content: "−"`、`"+"`、`"×"`、`"✓"` 这类文本字形：字形按基线排布，垂直位置由字体度量决定，换平台或回退字体就会偏。
- 文字只用于标题、数字、单位与正文，不用符号或 emoji 冒充图标。

## 居中只认盒子

- 几何居中用 `position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%)`。
- `display: grid; place-items: center` 只适合纯文本；含图形的容器按上一条处理。
- 不用 `line-height`、`padding-top` 或负 `margin` 垫位置。
- 图形中心与容器中心的误差控制在 0.5px 内，超出即视为未居中。

## 尺寸与像素

- 尺寸与描边取整数 CSS px，描边 1–1.5px；圆形控件用 `border-radius: 50%`。
- 小控件（≤16px）靠边框、颜色与阴影保证可见性，不靠放大字号。
- 需要光学修正时用整数 px 偏移，并在声明旁注明原因。
- 图形元素不参与文本排版，`font-*` 属性不作用于它。

## 颜色只走语义变量

- 组件样式不写色号，一律取 `views.css` 的 `--paper`、`--surface`、`--ink`、`--line`、`--gold`、`--lane-1…4`。
- hover、focus、disabled 由这些变量叠加透明度得到，不新造颜色。
- 新增主题只补一组同名变量，组件不动。

## 状态与可达性

- 可点击元素用 `<button type="button">`；名称放 `aria-label`，展开态用 `aria-expanded`。
- 每个交互元素至少具备 hover 与 focus-visible 两种可见反馈，焦点环不遮挡内容。
- 纯装饰图形设 `pointer-events: none`，不进入可访问名称。

## 反例

- `content: "−"` 配 `place-items: center`：居中的是 11px 行盒，字形墨迹挂在基线之上，实测下沉约 0.5px，且随字体漂移。
- 用 `font-size` 缩放图标：字号只影响文字，不是图形尺寸。
- 用 `line-height` 让符号居中：负半行距会把基线推出内容区。

## 验证

- 改 UI 后打开 `/TimeLines/`，在 1x 与 2x 缩放下截图，量上、下、左、右四项留白是否对称。
- 居中判定：截取元素，统计墨迹首末行与首末列，中心与元素中心误差 ≤0.5px。
- 覆盖全部配色主题与展开、收起两种状态，控制台无报错。
- 提交前跑 `pnpm typecheck` 与 `pnpm build`。

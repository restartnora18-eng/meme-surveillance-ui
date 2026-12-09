"use strict";

window.overviewNetwork = (() => {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const numberFormat = new Intl.NumberFormat("zh-CN");
  const catOutline = [
    "M 189 131 C 190 122 193 118 193 111 L 196 94",
    "Q 197 87 202 91 L 216 103 Q 227 102 234 103 L 258 102",
    "L 274 90 Q 278 86 279 94 L 282 117 C 283 123 287 125 288 133",
    "L 288 140 C 292 146 293 151 291 156 C 292 166 285 175 277 180",
    "C 265 187 255 189 244 191 C 234 193 222 190 212 188",
    "C 197 184 184 175 184 162 C 181 154 185 147 187 142 Z",
  ].join(" ");
  const nodes = [
    { key: "discovery", label: "新币发现", x: 196, y: 3, width: 84, height: 48,
      color: "#19ef6e", fill: "#052618", edge: "#176b40", port: [238, 52], tether: [238, 93] },
    { key: "smartMoney", label: "Smart Money", x: 52, y: 40, width: 91, height: 47,
      color: "#27e87a", fill: "#061c11", edge: "#123b29", port: [143, 78], tether: [192, 113] },
    { key: "creator", label: "Creator", x: 329, y: 39, width: 88, height: 47,
      color: "#efe5f7", fill: "#16101f", edge: "#402b58", pulse: "#ab84eb", port: [332, 78], tether: [284, 112] },
    { key: "token", label: "Token", x: 29, y: 124, width: 88, height: 46,
      color: "#efe7ff", fill: "#141022", edge: "#3a3057", pulse: "#a1b6ff", port: [117, 147], tether: [182, 147] },
    { key: "wallet", label: "钱包", x: 356, y: 123, width: 88, height: 47,
      color: "#29ecf1", fill: "#061b1f", edge: "#16484e", port: [356, 147], tether: [294, 147] },
    { key: "market", label: "行情数据", x: 94, y: 207, width: 84, height: 47,
      color: "#b9e6ff", fill: "#0b1823", edge: "#2a465b", pulse: "#66d6ff", port: [162, 209], tether: [196, 177] },
    { key: "research", label: "策略研究", x: 297, y: 207, width: 85, height: 47,
      color: "#fae397", fill: "#171507", edge: "#554721", pulse: "#ffdf43", port: [314, 208], tether: [281, 177] },
  ];
  let diagramSequence = 0;

  function element(tag, properties = {}, content) {
    const item = document.createElementNS(svgNamespace, tag);
    for (const [name, value] of Object.entries(properties)) item.setAttribute(name, String(value));
    if (content !== undefined) item.textContent = content;
    return item;
  }

  function glowFilter(id, blurAmount) {
    const filter = element("filter", { id, x: "-75%", y: "-75%", width: "250%", height: "250%" });
    filter.append(element("feGaussianBlur", { stdDeviation: blurAmount }));
    return filter;
  }

  function mount(host, { counts = {}, onSelect } = {}) {
    if (!host) return;
    const focused = document.activeElement?.getAttribute("data-network-key");
    const filterId = `network-glow-${++diagramSequence}`;
    const blur = `url(#${filterId})`;
    const light = `url(#${filterId}-light)`;
    const svg = element("svg", {
      viewBox: "0 0 474 260", width: "100%", height: "100%", role: "group",
      "aria-label": "Meme 研究模块关系示意图", style: "display:block",
    });
    const definitions = element("defs");
    definitions.append(glowFilter(filterId, 4), glowFilter(`${filterId}-light`, 8));
    svg.append(definitions, element("style", {}, `
      .network-node[role="button"] { cursor:pointer }
      .network-node:focus-visible { outline:none }
      .network-node:hover rect, .network-node:focus-visible rect {
        stroke:currentColor; stroke-width:1.35;
      }
    `));

    const orbits = element("g", { "aria-hidden": true, fill: "none" });
    for (const [radiusX, radiusY, opacity] of [[145, 113, 0.48], [120, 99, 0.7], [94, 78, 0.42], [70, 60, 0.35]]) {
      orbits.append(element("ellipse", {
        cx: 238, cy: 145, rx: radiusX, ry: radiusY,
        stroke: "#193537", "stroke-width": 0.7, "stroke-dasharray": "1.2 4.8", opacity,
      }));
    }
    svg.append(orbits);

    const spokes = element("g", { "aria-hidden": true });
    for (const node of nodes) {
      const [x1, y1] = node.port;
      const [x2, y2] = node.tether;
      const color = node.pulse || node.color;
      spokes.append(element("line", { x1, y1, x2, y2, stroke: color,
        "stroke-width": 0.75, "stroke-dasharray": "1.4 3.2", opacity: 0.35 }));
      spokes.append(element("line", { x1, y1, x2, y2, stroke: color,
        "stroke-width": 1.6, filter: blur, opacity: 0.3 }));
    }
    svg.append(spokes);

    const cat = element("g", { "aria-hidden": true });
    cat.append(
      element("path", { d: catOutline, fill: "#152020", "fill-opacity": 0.24,
        stroke: "#f0fff9", "stroke-width": 9, opacity: 0.19, filter: light }),
      element("path", { d: catOutline, fill: "none", stroke: "#fbfff8", "stroke-width": 2.5,
        opacity: 0.54, filter: blur }),
      element("path", { d: catOutline, fill: "#0b1111", "fill-opacity": 0.45,
        stroke: "#f1f5f2", "stroke-width": 1.6, "stroke-linejoin": "round" }),
    );
    const title = element("text", { x: 238, y: 143, fill: "#f4f6f4", "font-size": 14,
      "font-weight": 540, "text-anchor": "middle" });
    title.append(element("tspan", { x: 238 }, "Meme"), element("tspan", { x: 238, dy: 18 }, "生态"));
    cat.append(title);
    svg.append(cat);

    for (const node of nodes) {
      const center = node.x + node.width / 2;
      const count = Number.isInteger(counts[node.key]) && counts[node.key] >= 0
        ? numberFormat.format(counts[node.key]) : "—";
      const clickable = typeof onSelect === "function";
      const group = element("g", {
        class: "network-node", color: node.color, "data-network-key": node.key,
        role: clickable ? "button" : "group",
        "aria-label": `${node.label}，${count === "—" ? "暂无统计" : count}`,
        ...(clickable ? { tabindex: 0 } : {}),
      });
      const label = element("text", { x: center, y: node.y + 19, fill: node.color,
        "font-size": 12.1, "font-weight": 560, "text-anchor": "middle", "aria-hidden": true });
      label.append(element("tspan", { x: center }, node.label),
        element("tspan", { x: center, dy: 17 }, `(${count})`));
      group.append(element("rect", {
        x: node.x, y: node.y, width: node.width, height: node.height,
        rx: 21, fill: node.fill, stroke: node.edge, "stroke-width": 1,
      }), label);

      const [cx, cy] = node.port;
      const pulse = node.pulse || node.color;
      group.append(element("circle", { cx, cy, r: 6, fill: pulse, opacity: 0.61, filter: blur }),
        element("circle", { cx, cy, r: 2.6, fill: pulse }));
      if (clickable) {
        group.addEventListener("click", () => onSelect(node.key));
        group.addEventListener("keydown", event => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onSelect(node.key);
        });
      }
      svg.append(group);
    }
    host.replaceChildren(svg);
    if (focused && nodes.some(node => node.key === focused)) {
      svg.querySelector(`[data-network-key="${focused}"]`)?.focus();
    }
  }

  return { mount };
})();

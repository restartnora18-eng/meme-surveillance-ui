"use strict";

window.equityChart = (() => {
  const canvas = document.getElementById("equityChart");
  const caption = document.getElementById("equityCaption");
  const dateFormat = new Intl.DateTimeFormat("zh-CN", {
    month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
  const amountFormat = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 });
  let observations = [];

  function draw() {
    if (canvas.hidden) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 160 || height < 48) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ink = canvas.getContext("2d");
    ink.scale(ratio, ratio);
    ink.font = "10px system-ui, sans-serif";

    const marks = observations.filter(point => Number.isFinite(point.equity));
    const minEquity = Math.min(...marks.map(point => point.equity));
    const maxEquity = Math.max(...marks.map(point => point.equity));
    const padding = Math.max((maxEquity - minEquity) * 0.12, Math.abs(maxEquity) * 0.001, 0.01);
    const low = minEquity - padding;
    const high = maxEquity + padding;
    const first = observations[0].time;
    const last = observations.at(-1).time;
    const margin = { left: 70, right: 14, top: 12, bottom: 22 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const x = time => margin.left + (first === last ? 0.5 : (time - first) / (last - first)) * plotWidth;
    const y = amount => margin.top + ((high - amount) / (high - low)) * plotHeight;

    ink.strokeStyle = "#30384a";
    ink.fillStyle = "#a1abc0";
    ink.textAlign = "right";
    ink.textBaseline = "middle";
    for (let step = 0; step <= 3; step += 1) {
      const amount = high - step * (high - low) / 3;
      const lineY = y(amount);
      ink.beginPath();
      ink.moveTo(margin.left, lineY);
      ink.lineTo(width - margin.right, lineY);
      ink.stroke();
      ink.fillText(amountFormat.format(amount), margin.left - 6, lineY, margin.left - 10);
    }

    ink.textBaseline = "bottom";
    if (first === last) {
      ink.textAlign = "center";
      ink.fillText(dateFormat.format(first), x(first), height - 3);
    } else {
      ink.textAlign = "left";
      ink.fillText(dateFormat.format(first), 8, height - 3);
      ink.textAlign = "right";
      ink.fillText(dateFormat.format(last), width - 8, height - 3);
    }

    ink.strokeStyle = ink.fillStyle = "#42d6a0";
    ink.lineWidth = 1.6;
    ink.beginPath();
    let connected = false;
    for (const point of observations) {
      if (!Number.isFinite(point.equity)) {
        connected = false;
        continue;
      }
      if (connected) ink.lineTo(x(point.time), y(point.equity));
      else ink.moveTo(x(point.time), y(point.equity));
      connected = true;
    }
    ink.stroke();

    for (const [index, point] of observations.entries()) {
      if (!Number.isFinite(point.equity)) continue;
      const isolated = !Number.isFinite(observations[index - 1]?.equity) &&
        !Number.isFinite(observations[index + 1]?.equity);
      if (marks.length > 50 && !isolated) continue;
      ink.beginPath();
      ink.arc(x(point.time), y(point.equity), 2.5, 0, Math.PI * 2);
      ink.fill();
    }
  }

  function render(history, range) {
    const from = range === "all" ? -Infinity : Date.now() - Number(range) * 86_400_000;
    observations = (Array.isArray(history) ? history : [])
      .filter(point => Number.isFinite(point?.time) && point.time >= from)
      .sort((a, b) => a.time - b.time);
    const marks = observations.filter(point => Number.isFinite(point.equity));
    const latest = marks.at(-1);
    canvas.hidden = marks.length === 0;
    if (!latest) {
      caption.textContent = observations.length ? "该区间缺少可用估值" : "该区间暂无账户快照";
      return;
    }
    const gaps = observations.length - marks.length;
    const summary = marks.length === 1 ? "仅 1 个估值观测点" : `${marks.length} 个估值观测点`;
    caption.textContent = `${summary} · 最近一次 ${amountFormat.format(latest.equity)}` +
      (gaps ? ` · ${gaps} 个估值缺口` : "");
    draw();
  }

  if ("ResizeObserver" in window) new ResizeObserver(draw).observe(canvas);
  return { render };
})();

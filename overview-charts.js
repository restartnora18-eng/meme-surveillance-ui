"use strict";

window.overviewCharts = (() => {
  const colors = {
    grid: "#0a0e11", gridSoft: "#080b0e", axis: "#98a2a3",
    green: "#0fff7a", red: "#ff6061", yellow: "#ebd454", purple: "#c26ce4",
  };
  const mounted = new WeakMap();
  const finite = Number.isFinite;
  const amountFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
  const volumeFormat = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

  function numberLabel(value) {
    if (value !== 0 && Math.abs(value) < 0.000001) return value.toExponential(2);
    if (Math.abs(value) >= 1) return amountFormat.format(value);
    return value.toFixed(6);
  }

  function clockLabel(time, showDate) {
    const date = new Date(time);
    const two = part => String(part).padStart(2, "0");
    return showDate
      ? `${two(date.getMonth() + 1)}-${two(date.getDate())}`
      : `${two(date.getHours())}:${two(date.getMinutes())}`;
  }

  function timeline(rows, validValues) {
    const unique = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (Number.isSafeInteger(row?.time) && row.time >= 0 && row.time <= 8.64e15) {
        unique.set(row.time, validValues(row));
      }
    }
    return Array.from(unique.values()).sort((a, b) => a.time - b.time);
  }

  function readCandle(row) {
    const { time, open, high, low, close, volume } = row;
    if (![open, high, low, close].every(value => finite(value) && value > 0) ||
        high < Math.max(open, close) || low > Math.min(open, close)) {
      return { time, close: null };
    }
    return { time, open, high, low, close, volume: finite(volume) && volume >= 0 ? volume : null };
  }

  function extent(values) {
    let min = Infinity;
    let max = -Infinity;
    for (const value of values) {
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    return [min, max];
  }

  function bounds(low, high, scaleHint, floor = -Infinity) {
    const pad = Math.max((high - low) * 0.09, Math.abs(high) * 0.001, scaleHint);
    return { min: Math.max(floor, low - pad), max: high + pad };
  }

  function line(ink, x1, y1, x2, y2) {
    ink.beginPath();
    ink.moveTo(x1, y1);
    ink.lineTo(x2, y2);
    ink.stroke();
  }

  function drawGrid(ink, { left, top, right, bottom }, rows, columns) {
    ink.lineWidth = 1;
    ink.strokeStyle = colors.gridSoft;
    for (let index = 0; index <= columns; index++) {
      const x = Math.floor(left + (right - left) * index / columns) + 0.5;
      line(ink, x, top, x, bottom);
    }
    ink.strokeStyle = colors.grid;
    for (let index = 0; index <= rows; index++) {
      const y = Math.floor(top + (bottom - top) * index / rows) + 0.5;
      line(ink, left, y, right, y);
    }
  }

  function drawValueAxis(ink, { left, top, right, bottom }, range, ticks, side, format) {
    ink.fillStyle = colors.axis;
    ink.textAlign = side === "right" ? "left" : "right";
    ink.textBaseline = "middle";
    for (let i = 0; i <= ticks; i++) {
      const label = format(range.max - (range.max - range.min) * i / ticks);
      ink.fillText(label, side === "right" ? right + 10 : left - 8, top + (bottom - top) * i / ticks);
    }
  }

  function drawTimeAxis(ink, { left, right, bottom }, first, last, count) {
    const showDate = last - first >= 86_400_000;
    ink.fillStyle = colors.axis;
    ink.textBaseline = "top";
    if (first === last) {
      ink.textAlign = "center";
      ink.fillText(clockLabel(first, showDate), (left + right) / 2, bottom + 7);
      return;
    }
    for (let i = 0; i <= count; i++) {
      ink.textAlign = i === 0 ? "left" : i === count ? "right" : "center";
      ink.fillText(clockLabel(first + (last - first) * i / count, showDate),
        left + (right - left) * i / count, bottom + 7);
    }
  }

  function averageSeries(rows, period, periodMs) {
    let total = 0;
    let start = 0;
    return rows.map((row, index) => {
      if (row.close === null) {
        total = 0;
        start = index + 1;
        return null;
      }
      if (index > 0 && periodMs && row.time - rows[index - 1].time > periodMs) {
        total = 0;
        start = index;
      }
      total += row.close;
      if (index - start + 1 > period) total -= rows[start++].close;
      return index - start + 1 === period ? total / period : null;
    });
  }

  function drawMovingAverage(ink, rows, series, x, y, color, periodMs) {
    ink.strokeStyle = color;
    ink.lineWidth = 1.25;
    ink.beginPath();
    for (let index = 0; index < series.length; index++) {
      const value = series[index];
      if (value === null) continue;
      const row = rows[index];
      const canConnect = index > 0 && series[index - 1] !== null &&
        (!periodMs || row.time - rows[index - 1].time <= periodMs);
      if (canConnect) ink.lineTo(x(row.time), y(value));
      else ink.moveTo(x(row.time), y(value));
    }
    ink.stroke();
  }

  function legend(ink, color, label, x, y) {
    ink.fillStyle = color;
    ink.fillRect(x, y - 3, 6, 6);
    ink.textAlign = "left";
    ink.textBaseline = "middle";
    ink.fillText(label, x + 10, y);
  }

  function market(ink, width, height, rows, periodMs) {
    const priceGrid = { left: 13, top: 22, right: width - 71, bottom: height * 0.69 };
    const fullGrid = { ...priceGrid, bottom: height - 24 };
    const volumesTop = priceGrid.bottom + 11;
    const xTicks = width < 430 ? 3 : 4;
    const yTicks = height < 185 ? 4 : 5;
    const valid = rows.filter(row => row.close !== null);
    drawGrid(ink, priceGrid, yTicks, xTicks);
    drawGrid(ink, { ...fullGrid, top: volumesTop }, 1, xTicks);
    if (!valid.length) {
      legend(ink, colors.yellow, "MA(6) —", priceGrid.left, 15);
      legend(ink, colors.purple, "MA(50) —", priceGrid.left, 33);
      ink.fillStyle = colors.axis;
      ink.textBaseline = "top";
      ink.fillText("Vol —", priceGrid.left, volumesTop + 5);
      return;
    }

    const first = rows[0].time;
    const last = rows.at(-1).time;
    const [low, high] = extent(valid.flatMap(row => [row.low, row.high]));
    const range = bounds(low, high, Number.MIN_VALUE, 0);
    const padding = 5;
    const x = time => priceGrid.left + padding + (first === last ? 0.5 : (time - first) / (last - first)) *
      (priceGrid.right - priceGrid.left - 2 * padding);
    const y = price => priceGrid.top + (range.max - price) / (range.max - range.min) *
      (priceGrid.bottom - priceGrid.top);

    drawValueAxis(ink, priceGrid, range, yTicks, "right", numberLabel);
    drawTimeAxis(ink, fullGrid, first, last, xTicks);
    const volumes = valid.filter(row => row.volume !== null).map(row => row.volume);
    const [, maxVolume] = extent(volumes);
    const slotWidth = (priceGrid.right - priceGrid.left) / Math.max(rows.length, 1);
    const barWidth = Math.min(9, Math.max(1, slotWidth * 0.72));
    const latest = valid.at(-1);
    const volumeBaseline = fullGrid.bottom;
    for (const row of valid) {
      const color = row.close >= row.open ? colors.green : colors.red;
      const xx = x(row.time);
      ink.strokeStyle = ink.fillStyle = color;
      line(ink, xx, y(row.high), xx, y(row.low));
      ink.fillRect(xx - barWidth / 2, y(Math.max(row.open, row.close)), barWidth,
        Math.max(1, Math.abs(y(row.close) - y(row.open))));
      if (row.volume !== null && maxVolume > 0) {
        const volumeHeight = row.volume / maxVolume * Math.max(0, volumeBaseline - volumesTop - 7);
        ink.globalAlpha = 0.55;
        ink.fillRect(xx - barWidth / 2, volumeBaseline - volumeHeight, barWidth, volumeHeight);
        ink.globalAlpha = 1;
      }
    }

    const average6 = averageSeries(rows, 6, periodMs);
    const average50 = averageSeries(rows, 50, periodMs);
    drawMovingAverage(ink, rows, average50, x, y, colors.purple, periodMs);
    drawMovingAverage(ink, rows, average6, x, y, colors.yellow, periodMs);
    legend(ink, colors.yellow, `MA(6) ${average6.at(-1) === null ? "—" : numberLabel(average6.at(-1))}`,
      priceGrid.left, 15);
    legend(ink, colors.purple, `MA(50) ${average50.at(-1) === null ? "—" : numberLabel(average50.at(-1))}`,
      priceGrid.left, 33);

    ink.fillStyle = colors.axis;
    ink.textAlign = "left";
    ink.textBaseline = "top";
    ink.fillText(`Vol ${latest.volume === null ? "—" : volumeFormat.format(latest.volume)}`,
      priceGrid.left, volumesTop + 3);
    if (volumes.length) ink.fillText("0", fullGrid.right + 10, fullGrid.bottom - 8);

    const label = numberLabel(latest.close);
    const labelY = y(latest.close);
    ink.fillStyle = latest.close >= latest.open ? "#087c47" : "#a13c35";
    const labelWidth = Math.min(65, ink.measureText(label).width + 10);
    ink.fillRect(priceGrid.right + 5, labelY - 8, labelWidth, 16);
    ink.fillStyle = "#effbf4";
    ink.textBaseline = "middle";
    ink.fillText(label, priceGrid.right + 10, labelY, labelWidth - 9);
  }

  function equity(ink, width, height, rows) {
    const grid = { left: width < 340 ? 53 : 67, top: 17, right: width - 16, bottom: height - 30 };
    const xTicks = width < 340 ? 3 : 6;
    const yTicks = height < 170 ? 4 : 6;
    drawGrid(ink, grid, yTicks, xTicks);
    const marks = rows.filter(row => row.equity !== null);
    if (!marks.length) return;

    const first = rows[0].time;
    const last = rows.at(-1).time;
    const range = bounds(...extent(marks.map(row => row.equity)), 0.01);
    const x = time => grid.left + (first === last ? 0.5 : (time - first) / (last - first)) * (grid.right - grid.left);
    const y = value => grid.top + (range.max - value) / (range.max - range.min) * (grid.bottom - grid.top);

    drawValueAxis(ink, grid, range, yTicks, "left", amountFormat.format);
    drawTimeAxis(ink, grid, first, last, xTicks);

    const segments = [];
    let points = [];
    for (const row of rows) {
      if (row.equity !== null) points.push(row);
      else if (points.length) {
        segments.push(points);
        points = [];
      }
    }
    if (points.length) segments.push(points);

    ink.lineWidth = 1.5;
    for (const segment of segments) {
      const firstPoint = segment[0];
      const lastPoint = segment.at(-1);
      if (segment.length > 1) {
        ink.beginPath();
        ink.moveTo(x(firstPoint.time), grid.bottom);
        for (const point of segment) ink.lineTo(x(point.time), y(point.equity));
        ink.lineTo(x(lastPoint.time), grid.bottom);
        ink.closePath();
        ink.fillStyle = "rgba(11, 211, 111, .10)";
        ink.fill();

        ink.strokeStyle = colors.green;
        ink.beginPath();
        ink.moveTo(x(firstPoint.time), y(firstPoint.equity));
        for (const point of segment.slice(1)) ink.lineTo(x(point.time), y(point.equity));
        ink.stroke();
      }
      if (segment.length === 1 || lastPoint === marks.at(-1)) {
        ink.shadowColor = colors.green;
        ink.shadowBlur = 8;
        ink.fillStyle = colors.green;
        ink.beginPath();
        ink.arc(x(lastPoint.time), y(lastPoint.equity), 2.8, 0, 2 * Math.PI);
        ink.fill();
        ink.shadowBlur = 0;
      }
    }
  }

  function mount(host) {
    if (mounted.has(host)) return mounted.get(host);
    host.classList.add("overview-chart");
    const canvas = document.createElement("canvas");
    const status = document.createElement("div");
    status.className = "overview-chart-status";
    canvas.setAttribute("role", "img");
    host.replaceChildren(canvas, status);

    const chart = { paint: null, status, canvas };
    chart.repaint = () => {
      if (!chart.paint) return;
      const { width, height } = host.getBoundingClientRect();
      if (width < 150 || height < 85) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const ink = canvas.getContext("2d");
      if (!ink) return;
      ink.setTransform(ratio, 0, 0, ratio, 0, 0);
      ink.font = "11px Inter, system-ui, sans-serif";
      chart.paint(ink, width, height);
    };
    const observer = new ResizeObserver(chart.repaint);
    observer.observe(host);
    mounted.set(host, chart);
    return chart;
  }

  function update(host, paint, label, statusText, kind = "empty") {
    if (!host) return;
    const chart = mount(host);
    chart.canvas.setAttribute("aria-label", label);
    chart.status.textContent = statusText;
    chart.status.dataset.kind = kind;
    chart.status.hidden = !statusText;
    chart.paint = paint;
    chart.repaint();
  }

  // Candle time is epoch milliseconds. OHLC requires finite positive prices;
  // volume is optional. Use an explicit empty candle or periodMs to show a gap.
  function drawMarket(host, candles, { periodMs, emptyText = "该周期暂无 K 线数据" } = {}) {
    const rows = timeline(candles, readCandle);
    const count = rows.filter(row => row.close !== null).length;
    const label = count ? `代币 K 线、均线及成交量，${count} 根 K 线` : emptyText;
    update(host, (ink, width, height) => market(ink, width, height, rows, periodMs), label, count ? "" : emptyText);
  }

  // Snapshots contain epoch millisecond time and equity in USDC. A null
  // equity records a missing mark and breaks the plotted line.
  function drawEquity(host, snapshots, { emptyText = "该区间暂无账户快照" } = {}) {
    const rows = timeline(snapshots, row => ({ time: row.time, equity: finite(row.equity) ? row.equity : null }));
    const count = rows.filter(row => row.equity !== null).length;
    const missing = rows.length - count;
    const noValues = rows.length ? "该区间缺少可用估值" : emptyText;
    const notes = [count === 1 ? "仅 1 个估值观测点" : "", missing ? `${missing} 个估值缺口` : ""];
    const label = count ? `模拟盘总资产，${count} 个估值观测点` : noValues;
    update(host, (ink, width, height) => equity(ink, width, height, rows), label,
      count ? notes.filter(Boolean).join(" · ") : noValues, count ? "note" : "empty");
  }

  return { drawMarket, drawEquity };
})();

"use strict";

// Synthetic UI-only examples. These values do not represent chain activity.
window.memeDemoData = Object.freeze({
  label: "SYNTHETIC DEMO · 非真实链上数据",
  candles(periodMs, now = Date.now()) {
    const base = 100;
    const steps = [0, 1.8, -0.7, 2.4, 1.1, -1.5, 0.9, 2.1, -0.4, 1.3, -0.8, 1.7];
    let close = base;
    return steps.map((delta, index) => {
      const open = close;
      close = Math.max(1, open + delta);
      const time = now - (steps.length - index - 1) * periodMs;
      return {
        time, open, close,
        high: Math.max(open, close) + 0.8,
        low: Math.min(open, close) - 0.8,
        volume: 1200 + index * 175,
      };
    });
  },
  equity(now = Date.now()) {
    return [0, 1, 2, 3, 4, 5].map((step, index) => ({
      time: now - (5 - step) * 3_600_000,
      equity: [10000, 10035, 10018, 10062, 10049, 10088][index],
    }));
  },
});

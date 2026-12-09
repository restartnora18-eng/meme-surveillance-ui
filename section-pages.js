"use strict";

(() => {
  const routes = [
    ["index.html", "总览", "M3 11 12 3l9 8M6 10v10h12V10m-8 10v-6h4v6"],
    ["discovery.html", "新币发现", "M12 3 21 8v8l-9 5-9-5V8zm0 5v8m-4-4h8"],
    ["token.html", "Token 分析", "M12 3 21 8v8l-9 5-9-5V8zm0 5 3 2v4l-3 2-3-2v-4z"],
    ["creator.html", "Creator 分析", "M12 3 21 8v8l-9 5-9-5V8zm-4 13c2-5 4-7 8-8m-5 7 4 1"],
    ["wallets.html", "钱包分析", "M4 5h16v14H4zm16 6h-6v4h6m-4-2h.01"],
    ["market.html", "行情数据", "M4 19v-7m5 7V8m6 11V5m5 14V9"],
    ["opportunities.html", "机会与模拟盘", "M4 20h16m-15-2v-5m5 5V7m4 11V9m5 5V4"],
    ["research.html", "研究实验室", "M9 4h6m-5 0v6l-5 8 2 2h10l2-2-5-8V4M8 14h8"],
    ["backtesting.html", "策略回测", "M4 4h16v16H4zm4 8 3 3 5-7"],
    ["data.html", "数据管理", "M4 6h16v14H4zm0 5h16M8 4v4m8-4v4"],
    ["settings.html", "系统设置", "M9 3h6l1 4 4 1v8l-4 1-1 4H9l-1-4-4-1V8l4-1zm3 5v.01m-3 4h6m-3 4v.01"],
  ];

  function routeIcon(pathData) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "ico");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", pathData);
    svg.append(path);
    return svg;
  }

  function setupNavigation() {
    const nav = document.querySelector("[data-section-nav]");
    if (!nav) return;
    const active = document.body.dataset.section;
    for (const [url, label, path] of routes) {
      const link = document.createElement("a");
      link.href = url;
      if (url === active) link.setAttribute("aria-current", "page");
      link.append(routeIcon(path), label);
      nav.append(link);
    }
  }

  function setupSwitchers() {
    for (const group of document.querySelectorAll("[data-section-switcher]")) {
      const buttons = [...group.querySelectorAll("[data-section-view]")];
      for (const button of buttons) {
        const id = button.dataset.sectionView;
        if (!document.getElementById(id)) continue;
        button.addEventListener("click", () => {
          for (const control of buttons) {
            const active = control === button;
            control.setAttribute("aria-pressed", String(active));
            const view = document.getElementById(control.dataset.sectionView);
            if (view) view.hidden = !active;
          }
        });
      }
    }
  }

  function setupActions() {
    for (const button of document.querySelectorAll("[data-section-action]")) {
      button.addEventListener("click", () => {
        const status = document.getElementById(button.dataset.sectionAction);
        if (status) status.textContent = button.dataset.sectionMessage;
      });
    }
    const density = document.querySelector("[data-section-density]");
    if (density) {
      density.addEventListener("change", () => {
        document.body.classList.toggle("section-comfortable", density.value === "comfortable");
        document.getElementById("settings-status").textContent = "已应用当前页面的显示密度。";
      });
    }
  }

  setupNavigation();
  setupSwitchers();
  setupActions();
})();

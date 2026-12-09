"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const svgNamespace = "http://www.w3.org/2000/svg";
  const charts = window.overviewCharts;
  const network = window.overviewNetwork;
  const demoData = window.memeDemoData;
  const periods = { "1m": 60_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000 };
  const empty = "—";
  const discoveryUrl = "./discovery.html";
  const paths = {
    discovery: discoveryUrl,
    smartMoney: "./wallets.html",
    creator: "./creator.html",
    token: "./token.html",
    wallet: "./wallets.html",
    market: "./market.html",
    research: "./research.html",
  };
  const clockFormat = new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "short",
    timeStyle: "medium",
  });

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function icon(name, color) {
    const svg = document.createElementNS(svgNamespace, "svg");
    svg.setAttribute("class", "ico " + color);
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(svgNamespace, "use");
    use.setAttribute("href", "#i-" + name);
    svg.append(use);
    return svg;
  }

  function renderMetrics() {
    const cards = [
      ["新发现 Token", "rocket", "spring"],
      ["监控 Token", "layers", "green"],
      ["跟踪钱包", "wallet", "cyan"],
      ["高潜力项目", "bolt", "amber"],
      ["模拟盘总资产", "activity", "green"],
      ["累计收益", "target", "green"],
      ["胜率", "trophy", "spring"],
      ["最大回撤", "drawdown", "spring"],
    ];
    byId("overviewMetrics").replaceChildren(...cards.map(([title, name, color]) => {
      const card = element("article", null, "ov-metric");
      const amount = element("div", null, "metric-amount");
      amount.append(element("strong", empty, "muted"));
      card.append(
        icon(name, color),
        element("h2", title, "metric-title"),
        element("span", null, "metric-value-dot " + color),
        amount,
      );
      return card;
    }));
    byId("paperMetrics").replaceChildren(...["总资产", "今日盈亏", "收益率", "最大回撤"].map(title => {
      const item = element("div");
      item.append(element("dt", title), element("dd", empty, "muted"));
      return item;
    }));
  }

  function tableEmpty(id, columns, title, details, url) {
    const row = element("tr", null, "empty-row");
    const cell = element("td");
    cell.colSpan = columns;
    cell.append(element("span", title));
    if (url) {
      const link = element("a", details);
      link.href = url;
      cell.append(link);
    } else {
      cell.append(details);
    }
    row.append(cell);
    byId(id).replaceChildren(row);
  }

  function renderRange() {
    const range = document.querySelector("[data-range][aria-pressed='true']").textContent;
    charts.drawEquity(byId("paperChart"), demoData.equity(), { emptyText: range + " 区间暂无模拟盘估值" });
    byId("liveFeed").replaceChildren(element("span", demoData.label + " · 动态数据源未接入", "feed-empty"));
  }

  function renderCandles() {
    const selector = byId("marketInterval");
    charts.drawMarket(byId("marketChart"), demoData.candles(periods[selector.value]), {
      periodMs: periods[selector.value],
      emptyText: selector.value + " 周期 OHLCV 数据待接入",
    });
    byId("marketPair").textContent = " · " + demoData.label;
  }

  function mountNetwork(host) {
    network.mount(host, {
      onSelect: key => {
        if (Object.hasOwn(paths, key)) window.location.assign(paths[key]);
      },
    });
  }

  for (const button of document.querySelectorAll("[data-range]")) {
    button.addEventListener("click", () => {
      for (const option of document.querySelectorAll("[data-range]")) {
        option.setAttribute("aria-pressed", String(option === button));
      }
      renderRange();
    });
  }

  byId("expandNetwork").addEventListener("click", () => {
    const plot = element("div", null, "dialog-network");
    byId("dialogTitle").textContent = "研究网络图";
    byId("dialogBody").replaceChildren(plot, element("p", "点击节点打开对应研究页面。", "muted"));
    const dialog = byId("overviewDialog");
    dialog.classList.add("network-dialog");
    dialog.showModal();
    mountNetwork(plot);
  });

  function updateClock() {
    const now = new Date();
    byId("statusClock").textContent = clockFormat.format(now);
    byId("statusClock").dateTime = now.toISOString();
  }

  byId("marketInterval").addEventListener("change", renderCandles);
  renderMetrics();
  renderRange();
  renderCandles();
  mountNetwork(byId("networkPlot"));
  tableEmpty("signalsRows", 4, "策略信号待接入", "信号将按时间与代币显示");
  tableEmpty("rankingRows", 6, "暂无已评分项目", "打开机会与模拟盘 →", "./opportunities.html");
  tableEmpty("walletRows", 5, "钱包行为待接入", "打开钱包分析 →", "./wallets.html");
  updateClock();
  setInterval(updateClock, 1000);
})();

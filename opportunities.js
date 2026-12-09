"use strict";

const byId = id => document.getElementById(id);
const paperAccount = window.paperAccount;
const tradeTables = {
  open: {
    columns: ["代币名称", "买入均价", "当前价格", "持仓数量", "买入成本", "当前市值", "未实现盈亏", "收益率", "最近买入时间"],
    order: ["盈亏从高到低", "盈亏从低到高", "最近买入优先"],
    empty: "暂无模拟持仓",
  },
  closed: {
    columns: ["代币名称", "买入价格", "卖出价格", "买入数量", "成交成本", "卖出所得", "已实现盈亏", "收益率", "交易时间"],
    order: ["最近成交优先", "最早成交优先", "盈亏从高到低", "盈亏从低到高"],
    empty: "暂无已完成的模拟交易",
  },
};
let tradeView = "open";

function createCell(tag, text) {
  const cell = document.createElement(tag);
  cell.textContent = text;
  return cell;
}

function renderEmpty(id, columns, label) {
  const row = document.createElement("tr");
  const cell = createCell("td", label);
  cell.className = "op-empty";
  cell.colSpan = columns;
  row.append(cell);
  byId(id).replaceChildren(row);
}

function renderPotential() {
  const search = byId("potentialSearch").value.trim();
  byId("potentialStatus").textContent = "待接入";
  byId("potentialCount").textContent = search ? "暂无匹配" : "暂无记录";
  renderEmpty("potentialRows", 7, search ? "暂无可供筛选的代币" : "潜力币数据待接入");
}

function renderWallets() {
  const sorted = byId("walletSort").selectedIndex !== 0;
  renderEmpty("walletRows", 5, sorted ? "暂无可供排序的钱包活动" : "聪明钱包行为数据待接入");
}

function selectTradeView(view) {
  tradeView = view;
  const config = tradeTables[view];
  byId("openPositions").setAttribute("aria-pressed", String(view === "open"));
  byId("closedTrades").setAttribute("aria-pressed", String(view === "closed"));
  byId("pnlSort").replaceChildren(...config.order.map(label => new Option(label)));
  const row = document.createElement("tr");
  for (const label of config.columns) {
    const cell = createCell("th", label);
    cell.scope = "col";
    row.append(cell);
  }
  byId("pnlHead").replaceChildren(row);
  renderTrades();
}

function renderTrades() {
  const config = tradeTables[tradeView];
  renderEmpty("pnlRows", config.columns.length, config.empty);
}

function renderPaper() {
  const account = paperAccount.load();
  const values = paperAccount.value(account);
  const metrics = [
    ["初始资金", account.initial],
    ["当前账户总资产", values.equity],
    ["可用余额", account.balance],
    ["已实现盈亏", account.realized],
    ["未实现盈亏", values.unrealized],
    ["累计收益率", values.returnRate],
  ];
  byId("accountMetrics").replaceChildren(...metrics.map(([label, value]) => {
    const item = document.createElement("div");
    item.append(createCell("dt", label), createCell("dd", value ?? "—"));
    return item;
  }));
  window.equityChart.render(account.equityHistory, byId("equityRange").value);
}

byId("potentialSearch").addEventListener("input", renderPotential);
byId("potentialSort").addEventListener("change", renderPotential);
byId("walletSort").addEventListener("change", renderWallets);
byId("equityRange").addEventListener("change", renderPaper);
byId("pnlSort").addEventListener("change", renderTrades);
byId("openPositions").addEventListener("click", () => selectTradeView("open"));
byId("closedTrades").addEventListener("click", () => selectTradeView("closed"));
byId("resetFilters").addEventListener("click", () => {
  byId("potentialSearch").value = "";
  byId("potentialSort").selectedIndex = 0;
  byId("walletSort").selectedIndex = 0;
  byId("equityRange").selectedIndex = 0;
  renderPotential();
  renderWallets();
  renderPaper();
  selectTradeView("open");
});

renderPotential();
renderWallets();
renderPaper();
selectTradeView("open");

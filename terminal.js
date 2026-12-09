"use strict";

const discoveryFilters = document.getElementById("discoveryFilters");
const discoveryMessage = document.getElementById("discoveryEmpty");
const discoveryCount = document.getElementById("resultCount");

function showDiscoveryState(filterApplied) {
  discoveryCount.textContent = filterApplied ? "所选条件暂无记录" : "暂无记录";
  discoveryMessage.textContent = filterApplied
    ? "数据源待接入，暂无可供筛选的代币。"
    : "新币发现数据待接入。";
}

discoveryFilters.addEventListener("submit", event => event.preventDefault());
discoveryFilters.addEventListener("input", () => {
  const search = document.getElementById("search").value.trim();
  const status = document.getElementById("filter").value;
  const order = document.getElementById("sort").selectedIndex;
  showDiscoveryState(Boolean(search || status || order));
});
discoveryFilters.addEventListener("reset", () => showDiscoveryState(false));

"use strict";

const rangeButtons = document.querySelectorAll(".time-filter button");
const rangeState = document.getElementById("rangeState");

for (const button of rangeButtons) {
  button.addEventListener("click", () => {
    for (const choice of rangeButtons) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
    rangeState.textContent = `${button.textContent} · 暂无观测序列`;
  });
}

"use strict";

window.paperAccount = {
  load() {
    return {
      initial: null,
      balance: null,
      positions: {},
      fills: [],
      realized: null,
      closed: null,
      wins: null,
      equityHistory: [],
    };
  },

  value() {
    return { equity: null, unrealized: null, returnRate: null, positions: [], unpriced: null };
  },

  closedTrades() {
    return [];
  },
};

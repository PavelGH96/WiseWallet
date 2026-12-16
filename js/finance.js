/* Чистые расчёты. Входные суммы в рублях, промежуточные расчёты и результаты в копейках. */
(function (root) {
  "use strict";
  const cents = n => Math.round((Number(n) || 0) * 100);
  const day = date => Date.parse(date + "T00:00:00Z") / 86400000;
  const plus = (date, n) => new Date((day(date) + n) * 86400000).toISOString().slice(0,10);
  const sum = (rows, get) => rows.reduce((a, r) => a + get(r), 0);

  function outlook({today, balance, events, spent, reserve, until, purchase = 0}) {
    const days = Math.max(1, day(until) - day(today));
    const cash = cents(balance) - cents(purchase);
    let running = cash, low = cash, gap = cash < 0 ? {date:today, name:"Текущий остаток", after:cash} : null;
    // Бюджет на день считаем по доступным деньгам до ближайшего дохода.
    // Уже сделанные сегодня покупки вычитаются один раз из дневной доли.
    const used = cents(spent), floor = cents(reserve);
    let pool = cash - floor;
    const rows = [...events].sort((a,b) => a.date.localeCompare(b.date) || a.amount - b.amount).map(e => {
      running += cents(e.amount);
      const row = {...e, change:cents(e.amount), after:running};
      if (!gap && running < 0) gap = row;
      if (e.date < until) pool = Math.min(pool, running - floor);
      low = Math.min(low, running);
      return row;
    });
    const limit = Math.max(0, Math.floor((pool + used) / days));
    return {days, until, cash, pool, limit, used, left:Math.max(0,limit-used), low, gap, rows};
  }
  const api = {cents, day, plus, sum, outlook};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.WalletFinance = api;
})(globalThis);

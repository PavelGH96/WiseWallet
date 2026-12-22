/* Индекс действует только во время одного расчёта. Не хранится между правками. */
function ledgerIndex(transactions, from, through) {
  const categories = new Map(), loans = new Map(), legacy = new Map(), changes = new Map();
  const add = (map, key, value) => map.set(key, (map.get(key)||0) + value);
  for (const t of transactions) {
    const ym = t.date.slice(0,7);
    if (ym > through) continue;
    const when = ym < from ? from : ym;
    if (!changes.has(when)) changes.set(when, new Map());
    add(changes.get(when), t.accountId, t.type==="income"?+t.amount:-t.amount);
    if (ym < from || t.transfer) continue;
    add(categories, ym+t.type+t.categoryId, +t.amount);
    if (t.categoryId==="c_credit") add(t.creditId ? loans : legacy, ym+(t.creditId||t.note), +t.amount);
  }
  return {
    category:(r,ym)=>categories.get(ym+r.type+r.categoryId)||0,
    loan:(c,ym)=>(loans.get(ym+c.id)||0)+(legacy.get(ym+c.name)||0),
    monthEnd(ym,accounts) {
      const date=ym+"-"+ww316DimOf(ym);
      let total=0;
      for (const a of accounts) {
        if (!accVisibleFor(a,ym)) continue;
        total+=WalletReview.adjustment(a.id,date);
        if (!a.balance0From || a.balance0From<=date) total+=+a.balance0||0;
        for (const [month,values] of changes) if (month<=ym) total+=values.get(a.id)||0;
      }
      return total;
    }
  };
}

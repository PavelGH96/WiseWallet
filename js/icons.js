"use strict";
// Только заранее определённые SVG. Значения из пользовательских данных — ключи, не разметка.
const wwiSvg = (d) => `<svg class="wwi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const WWI = {
  bank: wwiSvg('<path d="M3.5 9L12 4.5 20.5 9"/><path d="M4.5 9.5h15"/><path d="M6.5 10v6.5M10.2 10v6.5M13.8 10v6.5M17.5 10v6.5"/><path d="M4 19.5h16"/>'),
  calendar: wwiSvg('<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17"/><path d="M8 3.5v3M16 3.5v3"/>'),
  wallet: wwiSvg('<rect x="3.2" y="6.5" width="17.6" height="12.5" rx="2.2"/><path d="M15.6 12.8h5.2"/><circle cx="17.3" cy="12.8" r="1"/>'),
  inbox: wwiSvg('<path d="M5.6 5.2h12.8l2.1 8.3v4a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-4z"/><path d="M3.5 13.5h4l1.5 3h6l1.5-3h4"/>'),
  lock: wwiSvg('<rect x="4.5" y="10.5" width="15" height="9.5" rx="2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>'),
  unlock: wwiSvg('<rect x="4.5" y="10.5" width="15" height="9.5" rx="2"/><path d="M8 10.5V7.8a4 4 0 0 1 7.6-1.7"/>'),
  eye: wwiSvg('<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  pencil: wwiSvg('<path d="M14.8 5.2l4 4"/><path d="M4.5 19.5l1-4.2 9.6-9.6a1.6 1.6 0 0 1 2.3 0l1.9 1.9a1.6 1.6 0 0 1 0 2.3l-9.6 9.6z"/>'),
  trash: wwiSvg('<path d="M4.5 6.8h15"/><path d="M9.5 6.8V5.2a1.4 1.4 0 0 1 1.4-1.4h2.2a1.4 1.4 0 0 1 1.4 1.4v1.6"/><path d="M6.5 6.8l.9 12a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5l.9-12"/><path d="M10.4 10.5v6M13.6 10.5v6"/>'),
  link: wwiSvg('<path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1.2 1.2"/><path d="M13.5 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1.2-1.2"/>'),
  chart: wwiSvg('<path d="M4 20h16"/><rect x="5.5" y="11" width="3.4" height="6.5" rx=".8"/><rect x="10.3" y="7" width="3.4" height="10.5" rx=".8"/><rect x="15.1" y="13.5" width="3.4" height="4" rx=".8"/>'),
  calculator: wwiSvg('<rect x="5" y="3.5" width="14" height="17" rx="2"/><rect x="7.8" y="6.3" width="8.4" height="3.2" rx=".7"/><path d="M8.2 13h.01M12 13h.01M15.8 13h.01M8.2 16.6h.01M12 16.6h.01M15.8 16.6h.01"/>'),
  bulb: wwiSvg('<path d="M9.2 17.5h5.6"/><path d="M10 20.3h4"/><path d="M12 3.5a5.6 5.6 0 0 1 3.4 10.1c-.6.5-.9 1.1-.9 1.8H9.5c0-.7-.3-1.3-.9-1.8A5.6 5.6 0 0 1 12 3.5z"/>'),
  folder: wwiSvg('<path d="M3.5 7.2a2 2 0 0 1 2-2h3.4l2 2.4h7.6a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>'),
  trophy: wwiSvg('<path d="M8 4.5h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.6a2.4 2.4 0 0 0 2.4 4"/><path d="M16 6h2.4a2.4 2.4 0 0 1-2.4 4"/><path d="M12 13.5v3.2"/><path d="M9 19.8h6"/>'),
  target: wwiSvg('<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.1"/>'),
  check: wwiSvg('<circle cx="12" cy="12" r="8.2"/><path d="M8.6 12.3l2.4 2.4 4.4-4.8"/>'),
  doc: wwiSvg('<path d="M6 3.5h8.5L18.5 8v12.5H6z"/><path d="M14 3.6V8h4.4"/><path d="M8.8 12.5h6.4M8.8 15.8h4.4"/>'),
  clipboard: wwiSvg('<rect x="5.5" y="5" width="13" height="15.5" rx="2"/><rect x="9" y="3" width="6" height="3.4" rx="1.1"/><path d="M9 11h6M9 14.6h4"/>'),
  bolt: wwiSvg('<path d="M13 2.5L5.5 13H11l-1 8.5L18.5 11H13z"/>'),
  pin: wwiSvg('<path d="M12 16.5V21"/><path d="M8.5 3.5h7l-.9 6 2.6 3.2a1 1 0 0 1-.8 1.6H7.6a1 1 0 0 1-.8-1.6l2.6-3.2z"/>'),
};
const ww28Svg = wwiSvg;
const WW28_ICONS = {
  ...WWI,
  cart: ww28Svg('<circle cx="9.5" cy="19.5" r="1.2"/><circle cx="17" cy="19.5" r="1.2"/><path d="M3 4h2l2.5 11.5h10L20.5 8H6.2"/>'),
  house: ww28Svg('<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/>'),
  fuel: ww28Svg('<path d="M5 20V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14"/><path d="M4 20h10"/><path d="M13 10h2a2 2 0 0 1 2 2v4.5a1.5 1.5 0 0 0 3 0V10.5L17.5 8"/><path d="M7.5 8h3"/>'),
  box: ww28Svg('<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5"/><path d="M12 12v9"/>'),
  globe: ww28Svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.4 2.3 3.7 5.2 3.7 8.5s-1.3 6.2-3.7 8.5c-2.4-2.3-3.7-5.2-3.7-8.5s1.3-6.2 3.7-8.5z"/>'),
  phone: ww28Svg('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>'),
  food: ww28Svg('<path d="M6 3v5a2 2 0 0 0 4 0V3"/><path d="M8 10v11"/><path d="M17 3c-1.3 1.9-2 4.4-2 7h2v11"/>'),
  car: ww28Svg('<path d="M5.5 12l1.4-4.3A2 2 0 0 1 8.8 6.3h6.4a2 2 0 0 1 1.9 1.4L18.5 12"/><rect x="4" y="12" width="16" height="5.5" rx="1.5"/><path d="M7.2 14.8h.01M16.8 14.8h.01"/><path d="M5.5 17.5V19M18.5 17.5V19"/>'),
  pill: ww28Svg('<rect x="3.2" y="8.8" width="17.6" height="6.4" rx="3.2" transform="rotate(-45 12 12)"/><path d="M8.6 15.4l6.8-6.8"/>'),
  heart: ww28Svg('<path d="M12 20s-7-4.4-8.4-8.8C2.7 8.1 4.3 5.2 7.3 5.2c1.9 0 3.5 1 4.7 2.9 1.2-1.9 2.8-2.9 4.7-2.9 3 0 4.6 2.9 3.7 6C19 15.6 12 20 12 20z"/>'),
  bank: ww28Svg('<path d="M3.5 9L12 4.5 20.5 9"/><path d="M4.5 9.5h15"/><path d="M6.5 10v6.5M10.2 10v6.5M13.8 10v6.5M17.5 10v6.5"/><path d="M4 19.5h16"/>'),
  pin: ww28Svg('<path d="M12 16.5V21"/><path d="M8.5 3.5h7l-.9 6 2.6 3.2a1 1 0 0 1-.8 1.6H7.6a1 1 0 0 1-.8-1.6l2.6-3.2z"/>'),
  transfer: ww28Svg('<path d="M6.5 8.5H18l-3-3"/><path d="M17.5 15.5H6l3 3"/>'),
  briefcase: ww28Svg('<rect x="3.6" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3.5 12.5h17"/>'),
  banknote: ww28Svg('<rect x="3" y="6.5" width="18" height="11" rx="1.8"/><circle cx="12" cy="12" r="2.6"/><path d="M6.2 9.5h.01M17.8 14.5h.01"/>'),
  receipt: ww28Svg('<path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 12h6"/>'),
  bolt: ww28Svg('<path d="M13 2.5L5.5 13H11l-1 8.5L18.5 11H13z"/>'),
  gift: ww28Svg('<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M4 10h16M12 10v10"/><path d="M12 10c-4 0-5.5-1.5-5.5-3S8 4.5 9.5 5 12 8 12 10zm0 0c4 0 5.5-1.5 5.5-3S16 4.5 14.5 5 12 8 12 10z"/>'),
  /* v4.21: футболка и гаечный ключ. Раньше у категорий «Одежда» и «Дом и
     ремонт» векторных значков не было, и ww28Icon возвращал сам эмодзи —
     цветной, объёмный, рядом с линейными иконками он бросался в глаза. */
  /* v4.22: чашка — чтобы «Кафе и рестораны» отличались от «Обедов»/еды.
     Раньше ☕ вело на food (вилка с ножом), и обе категории выглядели
     одинаково. */
  cup: ww28Svg('<path d="M4 8h13v5.5a4.5 4.5 0 01-4.5 4.5h-4A4.5 4.5 0 014 13.5z"/><path d="M17 9.5h1.6a2.4 2.4 0 010 4.8H17"/><path d="M6.5 3.2c-.7.9-.7 1.7 0 2.6M10 3.2c-.7.9-.7 1.7 0 2.6M13.5 3.2c-.7.9-.7 1.7 0 2.6"/>'),
  shirt: ww28Svg('<path d="M8.5 3.5L12 6l3.5-2.5L20 6l-1.5 4-2 -0.8V20.5h-9V9.2l-2 .8L4 6z"/>'),
  tool: ww28Svg('<path d="M14.7 6.3a3.9 3.9 0 015.1 5.1l-1.6-1.6-2 .4-.4-2z"/><path d="M15.3 10.9L5.6 20.6a1.9 1.9 0 01-2.7-2.7l9.7-9.7"/>'),
  card: ww28Svg('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 9.5h18"/><path d="M6.5 14.5h4"/>'),
};
const WW28_EMOJI = { "🛒": "cart", "🛍": "cart", "🏠": "house", "🏡": "house", "⛽": "fuel", "📦": "box", "🌐": "globe", "🌍": "globe", "🌎": "globe", "📱": "phone", "☎": "phone", "📞": "phone", "🍱": "food", "🍽": "food", "🍔": "food", "🍕": "food", "☕": "cup", "🍵": "cup", "🥗": "food", "🚗": "car", "🚙": "car", "🚕": "car", "🚘": "car", "💊": "pill", "🏥": "pill", "❤": "heart", "💛": "heart", "🧡": "heart", "💚": "heart", "💙": "heart", "💜": "heart", "💖": "heart", "💕": "heart", "🏛": "bank", "🏦": "bank", "📌": "pin", "📍": "pin", "🔄": "transfer", "🔁": "transfer", "💱": "transfer", "💼": "briefcase", "💵": "banknote", "💰": "banknote", "💸": "banknote", "🪙": "banknote", "🧾": "receipt", "📄": "receipt", "⚡": "bolt", "💡": "bolt", "🎁": "gift", "💳": "card", "👕": "shirt", "👔": "shirt", "🧥": "shirt", "👗": "shirt", "👖": "shirt", "🔧": "tool", "🛠": "tool", "🔨": "tool" };
const WW28_BY_NAME = [[/зарплат|заработ/, "briefcase"], [/бензин|топлив|азс/, "fuel"], [/коммунал|жкх|кварт/, "house"], [/интернет/, "globe"], [/связ|телефон|мобил/, "phone"], [/кафе|ресторан|кофе/, "cup"], [/обед|еда|продукт|питан/, "food"], [/авто|машин|такси/, "car"], [/здоров|аптек|лекарств|медиц/, "pill"], [/кредит|банк|ипотек/, "bank"], [/перевод/, "transfer"], [/бытов/, "receipt"], [/покупк|магазин/, "cart"], [/кладов|склад/, "box"], [/доход/, "banknote"], [/подар|развлеч|досуг/, "gift"], [/одежд|обув|гардероб/, "shirt"], [/ремонт|инструмент|дом и/, "tool"], [/проч/, "pin"]];
function ww28AccIcon(a) {
  if (a.type === "cash") return WW28_ICONS.banknote;
  const n = (a.name || "").toLowerCase();
  if (/карт|card|visa|виза|мир/.test(n)) return WW28_ICONS.card;
  if (/налич|cash|кэш|кеш/.test(n)) return WW28_ICONS.banknote;
  if (/сбер|банк|bank|счет|счёт|вклад/.test(n)) return WW28_ICONS.bank;
  return a.type === "card" ? WW28_ICONS.card : WWI.wallet;
}
// Additional outlines from Lucide v0.468.0 (see lucide-LICENSE.txt).
Object.assign(WW28_ICONS, {
  userround: wwiSvg('<circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" />'),
  user: wwiSvg('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />'),
  users: wwiSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />'),
  palette: wwiSvg('<circle cx="13.5" cy="6.5" r=".5" fill="currentColor" /><circle cx="17.5" cy="10.5" r=".5" fill="currentColor" /><circle cx="8.5" cy="7.5" r=".5" fill="currentColor" /><circle cx="6.5" cy="12.5" r=".5" fill="currentColor" /><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />'),
  bell: wwiSvg('<path d="M10.268 21a2 2 0 0 0 3.464 0" /><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />'),
  tag: wwiSvg('<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" /><circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />'),
  archive: wwiSvg('<rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="M10 12h4" />'),
  radio: wwiSvg('<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" /><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" /><circle cx="12" cy="12" r="2" /><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" /><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19" />'),
  key: wwiSvg('<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4" /><path d="m21 2-9.6 9.6" /><circle cx="7.5" cy="15.5" r="5.5" />'),
  flag: wwiSvg('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" x2="4" y1="22" y2="15" />'),
  history: wwiSvg('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" />'),
  camera: wwiSvg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" />'),
  keyboard: wwiSvg('<path d="M10 8h.01" /><path d="M12 12h.01" /><path d="M14 8h.01" /><path d="M16 12h.01" /><path d="M18 8h.01" /><path d="M6 8h.01" /><path d="M7 16h10" /><path d="M8 12h.01" /><rect width="20" height="16" x="2" y="4" rx="2" />'),
  search: wwiSvg('<circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />'),
  printer: wwiSvg('<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" /><rect x="6" y="14" width="12" height="8" rx="1" />'),
  mic: wwiSvg('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" x2="12" y1="19" y2="22" />'),
  laptop: wwiSvg('<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16" />'),
  bus: wwiSvg('<path d="M8 6v6" /><path d="M15 6v6" /><path d="M2 12h19.6" /><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" /><circle cx="7" cy="18" r="2" /><path d="M9 18h5" /><circle cx="16" cy="18" r="2" />'),
  tv: wwiSvg('<rect width="20" height="15" x="2" y="7" rx="2" ry="2" /><polyline points="17 2 12 7 7 2" />'),
  sun: wwiSvg('<circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />'),
  pawprint: wwiSvg('<circle cx="11" cy="4" r="2" /><circle cx="18" cy="8" r="2" /><circle cx="20" cy="16" r="2" /><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z" />'),
  plane: wwiSvg('<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />'),
  graduationcap: wwiSvg('<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" /><path d="M22 10v6" /><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />'),
  eyeoff: wwiSvg('<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" />'),
  refreshcw: wwiSvg('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" />'),
  save: wwiSvg('<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" /><path d="M7 3v4a1 1 0 0 0 1 1h7" />'),
  arrowdownup: wwiSvg('<path d="m3 16 4 4 4-4" /><path d="M7 20V4" /><path d="m21 8-4-4-4 4" /><path d="M17 4v16" />'),
  settings: wwiSvg('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" />'),
  trianglealert: wwiSvg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" />'),
  undo2: wwiSvg('<path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />'),
  redo2: wwiSvg('<path d="m15 14 5-5-5-5" /><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13" />'),
  scanface: wwiSvg('<path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" /><path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><path d="M9 9h.01" /><path d="M15 9h.01" />'),
  dices: wwiSvg('<rect width="12" height="12" x="2" y="10" rx="2" ry="2" /><path d="m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6" /><path d="M6 18h.01" /><path d="M10 14h.01" /><path d="M15 6h.01" /><path d="M18 9h.01" />'),
  list: wwiSvg('<path d="M3 12h.01" /><path d="M3 18h.01" /><path d="M3 6h.01" /><path d="M8 12h13" /><path d="M8 18h13" /><path d="M8 6h13" />'),
  layoutgrid: wwiSvg('<rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />'),
  pinoff: wwiSvg('<path d="M12 17v5" /><path d="M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89" /><path d="m2 2 20 20" /><path d="M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11" />'),
  brush: wwiSvg('<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08" /><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z" />'),
  mail: wwiSvg('<rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />'),
  plus: wwiSvg('<path d="M5 12h14" /><path d="M12 5v14" />'),
  x: wwiSvg('<path d="M18 6 6 18" /><path d="m6 6 12 12" />'),
  menu: wwiSvg('<line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" />'),
  film: wwiSvg('<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M7 3v18" /><path d="M3 7.5h4" /><path d="M3 12h18" /><path d="M3 16.5h4" /><path d="M17 3v18" /><path d="M17 7.5h4" /><path d="M17 16.5h4" />'),
});

Object.assign(WW28_EMOJI, {
  "✦":"bolt", "🎬":"gift", "💻":"laptop", "🚌":"bus", "📺":"tv", "🏖":"sun", "🎨":"palette",
  "🏷":"tag", "🔔":"bell", "💾":"save", "🔒":"lock", "👤":"user", "🗄":"archive",
  "📡":"radio", "↕":"arrowdownup", "🧰":"tool", "⚙":"settings", "🔑":"key",
  "👥":"users", "👩":"user", "🎯":"target", "🏁":"flag", "✅":"check", "📝":"doc",
  "🗒":"doc", "👛":"wallet", "🔗":"link", "🔴":"trianglealert", "📉":"chart",
  "⚠":"trianglealert", "🕘":"history", "📅":"calendar", "🙋":"user", "👪":"users",
  "🩺":"pill", "🎓":"graduationcap", "🐶":"pawprint", "✈":"plane", "🎉":"trophy",
  "🎤":"mic", "📷":"camera", "⌨":"keyboard", "↩":"undo2", "↪":"redo2", "⌕":"search",
  "☑":"check", "🔐":"lock", "👁":"eye", "🙈":"eyeoff", "📄":"doc", "📊":"chart",
  "📋":"clipboard", "🆔":"scanface", "🎲":"dices", "📲":"phone", "🗑":"trash", "✎":"pencil",
  "🖨":"printer", "🧹":"brush", "📨":"mail", "👋":"inbox", "☰":"list", "▦":"layoutgrid"
});
function ww28Icon(ic, name) {
  const key = String(ic || "").replace(/[\uFE0F\uFE0E\u20E3]/g, "").trim();
  if (Object.prototype.hasOwnProperty.call(WW28_EMOJI, key)) return WW28_ICONS[WW28_EMOJI[key]];
  const text = String(name || "").toLowerCase();
  const match = WW28_BY_NAME.find(([pattern]) => pattern.test(text));
  return match ? WW28_ICONS[match[1]] : WW28_ICONS.pin;
}

const wwChoices = {
  "📌":"Прочее", "🛒":"Покупки", "🏠":"Дом", "🍽":"Еда", "☕":"Кафе", "👕":"Одежда",
  "🎁":"Подарки и развлечения", "💊":"Здоровье", "❤":"Забота", "🚗":"Авто", "⛽":"Топливо",
  "🚌":"Транспорт", "✈":"Путешествия", "🏖":"Отдых", "🐶":"Питомцы", "🎓":"Учёба",
  "🔧":"Ремонт", "📦":"Хранение", "⚡":"Энергия", "🌐":"Интернет", "📱":"Телефон",
  "📺":"Подписки", "💻":"Компьютер", "💼":"Работа", "💵":"Деньги", "💳":"Карта",
  "🏦":"Банк", "👛":"Кошелёк", "🧾":"Счета", "🔄":"Перевод", "🎯":"Цель", "👪":"Семья"
};
function wwIconPicker(id, value, name) {
  return `<details class="ww-picker">
    <summary aria-label="Выбрать иконку">${ww28Icon(value, name)}</summary>
    <input type="hidden" id="${id}" value="${esc(value)}">
    <div>${Object.entries(wwChoices).map(([token,label]) =>
      `<button type="button" data-ww-choice="${token}" title="${label}" aria-label="${label}">${ww28Icon(token)}</button>`
    ).join("")}</div>
  </details>`;
}
function wwChooseIcon(input, token) {
  const picker = input.closest(".ww-picker");
  input.value = token;
  picker.querySelector("summary").innerHTML = ww28Icon(token);
  picker.open = false;
}
document.addEventListener("click", event => {
  const choice = event.target.closest("[data-ww-choice]");
  if (!choice) return;
  const picker = choice.closest(".ww-picker");
  wwChooseIcon(picker.querySelector("input"), choice.dataset.wwChoice);
  picker.querySelector("summary").focus();
});

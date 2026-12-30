// Todaylist: виджет для iPhone (приложение Scriptable).
// Имя скрипта в Scriptable должно быть ровно: PlanDnya
const fm = FileManager.local(), file = fm.joinPath(fm.documentsDirectory(), "plan-dnya.json");
let note = "";
const sent = args.queryParameters && args.queryParameters.plan;
if (sent) {
  try {
    const text = Data.fromBase64String(sent).toRawString();
    if (JSON.parse(text).v !== 1) throw new Error("v");
    fm.writeString(file, text);
    note = "План отправлен в виджет.";
  } catch (e) { note = "Не получилось прочитать план. Отправь его из приложения ещё раз."; }
}
let P = null;
try { if (fm.fileExists(file)) P = JSON.parse(fm.readString(file)); } catch (e) {}

const now = new Date(), two = n => String(n).padStart(2, "0");
const key = d => d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
const hm = m => two(Math.floor(m / 60) % 24) + ":" + two(m % 60);
const at = m => new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, m);
const min = now.getHours() * 60 + now.getMinutes();
const list = P && P.d[key(now)] ? P.d[key(now)].map(x => ({ t: P.t[x[0]], s: x[1], e: x[1] + x[2] })) : [];
const old = P && !P.d[key(now)];
const cur = list.filter(x => x.s <= min && x.e > min).pop(), next = list.filter(x => x.s > min);
const head = !P ? "План не загружен" : old ? "План устарел" : cur ? cur.t : next.length ? "Свободно" : "На сегодня всё";
const sub = !P || old ? "Отправь его из приложения" : cur ? "до " + hm(cur.e) : next.length ? "до " + hm(next[0].s) : "";

const sun = P && P.sun ? P.sun : [480, 1020], day = min >= sun[0] && min < sun[1];
const ink = new Color(day ? "#12314f" : "#f1f0ff"), mut = new Color(day ? "#3f5d78" : "#c3c1e4"), orb = new Color(day ? "#e8a200" : "#e9e8ff");
const fam = config.widgetFamily || "medium", lock = fam.startsWith("accessory");
const w = new ListWidget();
function text(box, s, size, color, bold, lines) {
  const t = box.addText(s);
  t.font = bold ? Font.semiboldSystemFont(size) : Font.systemFont(size);
  if (!lock) t.textColor = color;
  t.lineLimit = lines || 1;
  return t;
}
function rows(box, arr) {
  for (const x of arr) {
    const r = box.addStack(); r.centerAlignContent(); r.spacing = 8;
    text(r, hm(x.s), 13, mut, true); text(r, x.t, 14, ink); r.addSpacer();
    box.addSpacer(6);
  }
}
if (fam === "accessoryInline") text(w, cur ? cur.t + " " + sub : next[0] ? hm(next[0].s) + " " + next[0].t : head, 13);
else if (fam === "accessoryCircular") {
  const t = text(w, next[0] ? hm(next[0].s) : cur ? hm(cur.e) : "–", 15, ink, true); t.centerAlignText(); t.minimumScaleFactor = 0.6;
} else if (lock) {
  text(w, head + (cur ? " " + sub : ""), 14, ink, true);
  if (next[0]) text(w, hm(next[0].s) + " " + next[0].t, 13); else if (!cur && sub) text(w, sub, 13);
  if (next[1]) text(w, hm(next[1].s) + " " + next[1].t, 13);
} else {
  const g = new LinearGradient(); g.locations = [0, 1];
  g.colors = (day ? ["#a6d7fb", "#fff3cf"] : ["#11133f", "#4a3b8a"]).map(c => new Color(c));
  w.backgroundGradient = g; w.setPadding(14, 16, 12, 16);
  const h = w.addStack(); h.centerAlignContent();
  const l = h.addStack(); l.layoutVertically();
  text(l, now.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" }), 13, mut, true);
  h.addSpacer();
  const im = h.addImage(SFSymbol.named(day ? "sun.max.fill" : "moon.stars.fill").image); im.imageSize = new Size(24, 24); im.tintColor = orb;
  w.addSpacer(6);
  text(w, head, fam === "small" ? 17 : 19, ink, true, fam === "small" ? 2 : 1).minimumScaleFactor = 0.8;
  if (sub) text(w, sub, 13, mut, false, 2);
  w.addSpacer(fam === "large" ? 14 : 8);
  if (fam === "small") { if (next[0]) { text(w, "Дальше " + hm(next[0].s), 13, mut); text(w, next[0].t, 14, ink, true); } }
  else rows(w, next.slice(0, fam === "medium" ? 2 : 8));
  w.addSpacer();
}
// Перерисовать, когда начнётся или закончится дело. Точный момент выбирает iOS.
const marks = [...list.flatMap(x => [x.s, x.e]), ...sun, 1440].filter(m => m > min).sort((a, b) => a - b);
w.refreshAfterDate = at(marks[0]);
Script.setWidget(w);
if (!config.runsInWidget) {
  const a = new Alert();
  a.title = "Todaylist";
  a.message = note || (P ? "План загружен. Добавь виджет Scriptable на экран и выбери в нём скрипт PlanDnya." : "Теперь вернись в Todaylist и нажми «Отправить план в виджет».");
  a.addAction("Хорошо");
  await a.presentAlert();
  if (P) await w.presentMedium();
}
Script.complete();

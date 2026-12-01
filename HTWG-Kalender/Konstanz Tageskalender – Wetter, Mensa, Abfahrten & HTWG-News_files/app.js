const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const todayIso = () => iso(new Date());

const STOPS = [
  { id: "de:08335:6554", name: "Konstanz, Bahnhof" },
  { id: "de:08335:11839", name: "Konstanz, Ellenrieder Gymnasium (HTWG)" },
  { id: "de:08335:12235", name: "Konstanz, ZOB" },
  { id: "de:08335:6555", name: "Konstanz, Petershausen Bahnhof" },
  { id: "de:08335:11925", name: "Konstanz, Universität" },
  { id: "de:08335:11918", name: "Konstanz, Sternenplatz" },
];

const state = {
  date: todayIso(),
  mensa: localStorage.getItem("mensa") || "htwg",
  diet: "all",
  price: localStorage.getItem("price") || "Studierende",
  stop: localStorage.getItem("stop") || STOPS[0].id,
  mode: "all",
  time: "",
  data: { weather: null, mensa: {}, news: null },
};

const WMO = {
  0: ["Klar", "sun"], 1: ["Überwiegend klar", "sun"], 2: ["Teils bewölkt", "partly"], 3: ["Bedeckt", "cloud"],
  45: ["Nebel", "fog"], 48: ["Reifnebel", "fog"], 51: ["Leichter Niesel", "rain"], 53: ["Niesel", "rain"], 55: ["Starker Niesel", "rain"],
  61: ["Leichter Regen", "rain"], 63: ["Regen", "rain"], 65: ["Starker Regen", "rain"], 66: ["Gefrierender Regen", "rain"], 67: ["Gefrierender Regen", "rain"],
  71: ["Leichter Schnee", "snow"], 73: ["Schnee", "snow"], 75: ["Starker Schnee", "snow"], 77: ["Schneegriesel", "snow"],
  80: ["Regenschauer", "rain"], 81: ["Regenschauer", "rain"], 82: ["Heftige Schauer", "rain"], 85: ["Schneeschauer", "snow"], 86: ["Schneeschauer", "snow"],
  95: ["Gewitter", "storm"], 96: ["Gewitter mit Hagel", "storm"], 99: ["Gewitter mit Hagel", "storm"],
};
const wmo = (c) => WMO[c] ?? ["–", "cloud"];
function icon(code, night = false) {
  const k = wmo(code)[1];
  const cloud = (cls = "i-cloud") => `<path class="${cls}" d="M14 34a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1 0 13z"/>`;
  const sun = night ? `<circle class="i-moon" cx="17" cy="15" r="8"/>` : `<circle class="i-sun" cx="17" cy="15" r="7"/><path class="i-sunray" d="M17 3v3M5 15h3M8.5 6.5l2 2M25.5 6.5l-2 2"/>`;
  const body = {
    sun: night ? `<circle class="i-moon" cx="24" cy="24" r="12"/>` : `<circle class="i-sun" cx="24" cy="24" r="10"/><path class="i-sunray" d="M24 4v5M24 39v5M4 24h5M39 24h5M10 10l3.5 3.5M34.5 34.5L38 38M10 38l3.5-3.5M34.5 13.5L38 10"/>`,
    partly: sun + cloud(),
    cloud: cloud(),
    fog: cloud() + `<path class="i-fog" d="M8 40h32M12 45h24"/>`,
    rain: cloud("i-cloud-dark") + `<path class="i-rain" d="M16 38l-2 6M24 38l-2 6M32 38l-2 6"/>`,
    snow: cloud() + `<circle class="i-snow" cx="16" cy="41" r="2"/><circle class="i-snow" cx="24" cy="44" r="2"/><circle class="i-snow" cx="32" cy="41" r="2"/>`,
    storm: cloud("i-cloud-dark") + `<path class="i-bolt" d="M25 34l-6 8h5l-3 6 8-9h-5l3-5z"/>`,
  }[k];
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
}

// Baden-Württemberg public holidays
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31);
  return new Date(y, mo - 1, ((h + l - 7 * m + 114) % 31) + 1, 12);
}
function holiday(dateStr) {
  const d = parse(dateStr), y = d.getFullYear(), e = easter(y);
  const fixed = { "01-01": "Neujahr", "01-06": "Heilige Drei Könige", "05-01": "Tag der Arbeit", "10-03": "Tag der Deutschen Einheit", "11-01": "Allerheiligen", "12-25": "1. Weihnachtstag", "12-26": "2. Weihnachtstag" };
  const mobile = { [-2]: "Karfreitag", 1: "Ostermontag", 39: "Christi Himmelfahrt", 50: "Pfingstmontag", 60: "Fronleichnam" };
  for (const [off, name] of Object.entries(mobile)) if (iso(addDays(e, Number(off))) === dateStr) return name;
  return fixed[dateStr.slice(5)] ?? null;
}
const isoWeek = (d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };

async function api(path) {
  const r = await fetch(path);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Fehler ${r.status}`);
  return j;
}
const errBox = (msg, retry) => `<div class="empty error"><span class="em">⚠️</span><div><strong>Daten konnten nicht geladen werden</strong>${esc(msg)}<br><button class="retry" data-retry="${retry}">Erneut versuchen</button></div></div>`;
const emptyBox = (em, title, text) => `<div class="empty"><span class="em">${em}</span><div><strong>${esc(title)}</strong>${esc(text)}</div></div>`;

// ---------- week ----------
function renderWeek() {
  const sel = parse(state.date), mon = addDays(sel, -((sel.getDay() + 6) % 7)), today = todayIso();
  $("#week-kw").textContent = `KW ${isoWeek(sel)}`;
  $("#week-range").textContent = `${mon.toLocaleDateString("de-DE", { day: "numeric", month: "short" })} – ${addDays(mon, 6).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" })}`;
  $("#date-input").value = state.date;
  const wx = state.data.weather?.days ?? {}, menu = state.data.mensa[state.mensa]?.days ?? {}, news = state.data.news?.items ?? [];
  $("#week-days").innerHTML = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(mon, i), k = iso(d), w = wx[k], hol = holiday(k);
    const cls = ["wd", i >= 5 && "wd-weekend", k === today && "wd-today", k < today && "wd-past"].filter(Boolean).join(" ");
    return `<li><button class="${cls}" data-date="${k}" aria-pressed="${k === state.date}">
      <span class="wd-marks">${menu[k]?.length ? '<i class="m-food" title="Speiseplan"></i>' : ""}${news.some((n) => n.date === k) ? '<i class="m-news" title="News"></i>' : ""}${hol ? `<i class="m-hol" title="${esc(hol)}"></i>` : ""}</span>
      <span class="wd-name">${d.toLocaleDateString("de-DE", { weekday: "short" })}</span>
      <span class="wd-num">${d.getDate()}</span>
      <span class="wd-wx">${w ? `${icon(w.code)} ${Math.round(w.max)}° <span class="lo">${Math.round(w.min)}°</span>` : ""}</span>
    </button></li>`;
  }).join("");
}

function renderHero() {
  const d = parse(state.date), t = todayIso(), diff = Math.round((parse(state.date) - parse(t)) / 864e5);
  $("#hero-weekday").textContent = d.toLocaleDateString("de-DE", { weekday: "long" });
  $("#hero-num").textContent = d.getDate();
  $("#hero-month").textContent = d.toLocaleDateString("de-DE", { month: "long", year: "numeric" });
  const rel = { 0: "Heute", 1: "Morgen", [-1]: "Gestern", 2: "Übermorgen" }[diff];
  $("#day-title").textContent = `${rel ? rel + ", " : ""}${d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}`;
  $("#hero-sub").textContent = `Kalenderwoche ${isoWeek(d)} · Tag ${Math.round((d - new Date(d.getFullYear(), 0, 1, 12)) / 864e5) + 1} des Jahres`;
  const facts = [], hol = holiday(state.date), w = state.data.weather?.days?.[state.date];
  if (hol) facts.push(`<li class="hol">🎉 ${esc(hol)}</li>`);
  if (d.getDay() === 0 || d.getDay() === 6) facts.push("<li>Wochenende</li>");
  if (w?.sunrise) facts.push(`<li>🌅 ${w.sunrise} · 🌇 ${w.sunset}</li>`);
  $("#hero-facts").innerHTML = facts.join("");
  const leaf = document.querySelector(".leaf"); leaf.style.animation = "none"; void leaf.offsetWidth; leaf.style.animation = "";
}

// ---------- weather ----------
function renderWeather() {
  const el = $("#weather-body");
  if (state.data.weather instanceof Error) return (el.innerHTML = errBox(state.data.weather.message, "weather"));
  if (!state.data.weather) return;
  const w = state.data.weather.days[state.date], isToday = state.date === todayIso(), c = state.data.weather.current;
  if (!w) return (el.innerHTML = emptyBox("🔭", "Keine Wetterdaten", "Für diesen Tag gibt es (noch) keine Vorhersage – verfügbar sind die letzten 14 und die nächsten 16 Tage."));
  const temp = isToday ? c.temp : w.max, code = isToday ? c.code : w.code;
  el.innerHTML = `<div class="wx-main"><div class="wx-icon">${icon(code, isToday && !c.isDay)}</div><div>
      <div class="wx-temp">${Math.round(temp)}°<small>${isToday ? `gefühlt ${Math.round(c.feels)}°` : `/ ${Math.round(w.min)}°`}</small></div>
      <div class="wx-desc">${wmo(code)[0]}</div>
      <div class="wx-note">${isToday ? `Jetzt · Tageshoch ${Math.round(w.max)}°, Tief ${Math.round(w.min)}°` : "Tageshöchst- / Tiefstwert"}</div></div></div>
    <div class="wx-stats">
      <div class="wx-stat"><span>Regen</span><b>${w.rain ?? 0} mm · ${w.rainChance ?? 0}%</b></div>
      <div class="wx-stat"><span>Wind</span><b>${Math.round(isToday ? c.wind : w.wind)} km/h</b></div>
      <div class="wx-stat"><span>${isToday ? "Feuchte" : "UV"}</span><b>${isToday ? c.humidity + " %" : (w.uv ?? 0).toFixed(1)}</b></div>
    </div>
    <div class="wx-hours">${w.hours.map((h) => `<div class="wx-hour"><time>${h.time}</time>${icon(h.code, Number(h.time.slice(0, 2)) >= 18)}<b>${Math.round(h.temp)}°</b><div class="rain">${h.rain ? h.rain + "%" : ""}</div></div>`).join("")}</div>`;
}

// ---------- mensa ----------
function renderMensa() {
  const el = $("#mensa-body"), m = state.data.mensa[state.mensa];
  document.querySelectorAll("[data-mensa]").forEach((b) => b.setAttribute("aria-checked", b.dataset.mensa === state.mensa));
  document.querySelectorAll("[data-diet]").forEach((b) => b.setAttribute("aria-checked", b.dataset.diet === state.diet));
  $("#price-group").value = state.price;
  if (m instanceof Error) return (el.innerHTML = errBox(m.message, "mensa"));
  if (!m) return (el.innerHTML = '<div class="skeleton"></div>');
  $("#mensa-src").href = m.source;
  let meals = m.days[state.date];
  const d = parse(state.date);
  if (!meals?.length) {
    const hol = holiday(state.date);
    return (el.innerHTML = d.getDay() === 0 || hol
      ? emptyBox("😴", "Mensa geschlossen", hol ? `${hol} – heute kein Mensabetrieb.` : "Sonntags bleibt die Küche kalt.")
      : emptyBox("🍽️", "Kein Speiseplan", "Seezeit veröffentlicht den Plan für etwa zwei Wochen im Voraus."));
  }
  if (state.diet === "vegan") meals = meals.filter((x) => x.tags.includes("vegan"));
  if (state.diet === "veg") meals = meals.filter((x) => x.tags.some((t) => t === "vegan" || t === "vegetarisch"));
  if (!meals.length) return (el.innerHTML = emptyBox("🥕", "Nichts Passendes", "Für diesen Filter gibt es heute kein Gericht."));
  const side = (c) => /beilage|salat|dessert|gemüse/i.test(c);
  const item = (x) => {
    const p = x.prices[state.price] ?? Object.values(x.prices)[0];
    return `<li class="meal ${/Seezeit-Teller/i.test(x.category) ? "featured" : ""}">
      <span class="meal-cat">${esc(x.category || "Angebot")}</span>
      <span class="meal-price">${p ? p + " €" : ""}</span>
      <span class="meal-title">${esc(x.title)}</span>
      <span class="meal-tags">${x.tags.map((t) => `<span class="tag tag-${esc(t)}">${esc(t)}</span>`).join("")}${x.allergens.length ? `<span class="tag tag-allergen">Kennz.: ${esc(x.allergens.join(", "))}</span>` : ""}</span></li>`;
  };
  const main = meals.filter((x) => !side(x.category)), sides = meals.filter((x) => side(x.category));
  el.innerHTML = `<ul class="meals">${main.map(item).join("")}</ul>${sides.length ? `<p class="meal-group">Beilagen &amp; Dessert</p><ul class="meals">${sides.map(item).join("")}</ul>` : ""}`;
}

// ---------- transit ----------
let depSeq = 0;
async function loadDepartures() {
  const el = $("#transit-body"), seq = ++depSeq, isToday = state.date === todayIso();
  el.innerHTML = '<div class="skeleton dark"></div>';
  const p = new URLSearchParams({ stop: state.stop, limit: "40" });
  if (!isToday || state.time) { p.set("date", state.date); p.set("time", state.time || "06:00"); }
  try {
    const j = await api(`/api/departures?${p}`);
    if (seq !== depSeq) return;
    let list = j.departures;
    if (state.mode !== "all") list = list.filter((x) => x.kind === state.mode);
    const fmt = (s) => new Date(s).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
    el.innerHTML = list.length
      ? `<div class="board-head"><span>Zeit</span><span>Linie</span><span>Ziel</span><span style="text-align:right">Steig</span></div>
        ${list.slice(0, 20).map((x) => `<div class="dep ${x.cancelled ? "cancelled" : ""}">
          <span class="dep-time">${fmt(x.planned)}${x.cancelled ? '<span class="rt late">fällt aus</span>' : x.delay != null ? `<span class="rt ${x.delay > 1 ? "late" : "ok"}">${x.delay > 0 ? "+" + x.delay : "pünktl."}</span>` : ""}</span>
          <span class="dep-line ${x.kind}">${esc(x.line)}</span>
          <span class="dep-dest">${esc(x.destination)}<small>${esc(x.product)}</small></span>
          <span class="dep-plat">${esc(x.platform ?? "")}</span></div>`).join("")}
        <div class="board-foot"><span>${esc(j.stop.name)}</span><span>${isToday && !state.time ? "Echtzeit, alle 60 s aktualisiert" : "Fahrplan"}</span></div>`
      : emptyBox("🚏", "Keine Abfahrten", "Für diese Auswahl wurden keine Abfahrten gefunden.");
  } catch (e) {
    if (seq === depSeq) el.innerHTML = errBox(e.message, "transit");
  }
}
function renderStops() {
  const list = [...STOPS];
  const custom = JSON.parse(localStorage.getItem("customStop") || "null");
  if (custom && !list.some((s) => s.id === custom.id)) list.push(custom);
  $("#stop-select").innerHTML = list.map((s) => `<option value="${esc(s.id)}" ${s.id === state.stop ? "selected" : ""}>${esc(s.name)}</option>`).join("");
}
let found = [], searchTimer;
$("#stop-q").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  const q = e.target.value.trim(), hit = found.find((s) => s.name === q);
  if (hit) return pickStop(hit);
  if (q.length < 2) return;
  searchTimer = setTimeout(async () => {
    try { found = (await api(`/api/stops?q=${encodeURIComponent(q)}`)).stops; $("#stop-suggestions").innerHTML = found.map((s) => `<option value="${esc(s.name)}">`).join(""); } catch {}
  }, 250);
});
$("#stop-search").addEventListener("submit", (e) => { e.preventDefault(); if (found[0]) pickStop(found[0]); });
function pickStop(s) {
  localStorage.setItem("customStop", JSON.stringify(s));
  state.stop = s.id; localStorage.setItem("stop", s.id);
  $("#stop-q").value = ""; renderStops(); loadDepartures();
}

// ---------- news ----------
function renderNews() {
  const el = $("#news-body"), n = state.data.news;
  if (n instanceof Error) return (el.innerHTML = errBox(n.message, "news"));
  if (!n) return;
  if (!n.items.length) return (el.innerHTML = emptyBox("📰", "Keine Meldungen", "Gerade sind keine News verfügbar."));
  const items = [...n.items].sort((a, b) => (b.date === state.date) - (a.date === state.date));
  el.innerHTML = `<ul class="news">${items.map((x) => `<li class="news-item ${x.date === state.date ? "on-day" : ""}"><a href="${esc(x.url)}" target="_blank" rel="noopener">
    ${x.image ? `<img src="${esc(x.image)}" alt="${esc(x.imageAlt)}" loading="lazy">` : '<span class="news-ph"></span>'}
    <div><div class="news-meta">${x.date ? parse(x.date).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) : ""}${x.date === state.date ? '<span class="badge">An diesem Tag</span>' : ""}</div>
    <div class="news-title">${esc(x.title)}</div><div class="news-teaser">${esc(x.teaser)}</div></div></a></li>`).join("")}</ul>`;
}

// ---------- loading ----------
async function loadWeather() { try { state.data.weather = await api("/api/weather"); } catch (e) { state.data.weather = e; } renderWeather(); renderWeek(); renderHero(); renderClockWeather(); }
async function loadMensa(key = state.mensa) { if (state.data.mensa[key] && !(state.data.mensa[key] instanceof Error)) return renderMensa(); delete state.data.mensa[key]; renderMensa(); try { state.data.mensa[key] = await api(`/api/mensa?mensa=${key}`); } catch (e) { state.data.mensa[key] = e; } renderMensa(); renderWeek(); }
async function loadNews() { try { state.data.news = await api("/api/news"); } catch (e) { state.data.news = e; } renderNews(); renderWeek(); }

function setDate(d) {
  state.date = d;
  history.replaceState(null, "", d === todayIso() ? location.pathname : `?tag=${d}`);
  renderWeek(); renderHero(); renderWeather(); renderMensa(); renderNews(); loadDepartures();
}

function renderClockWeather() {
  const c = state.data.weather?.current;
  $("#clock-weather").innerHTML = c ? `${icon(c.code, !c.isDay)} ${Math.round(c.temp)}°` : "";
}
function tick() { $("#clock-time").textContent = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }

// ---------- events ----------
$("#week-days").addEventListener("click", (e) => { const b = e.target.closest("[data-date]"); if (b) setDate(b.dataset.date); });
$("#prev-week").onclick = () => setDate(iso(addDays(parse(state.date), -7)));
$("#next-week").onclick = () => setDate(iso(addDays(parse(state.date), 7)));
$("#today-btn").onclick = () => setDate(todayIso());
$("#date-input").onchange = (e) => e.target.value && setDate(e.target.value);
document.addEventListener("keydown", (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key === "ArrowLeft") setDate(iso(addDays(parse(state.date), -1)));
  if (e.key === "ArrowRight") setDate(iso(addDays(parse(state.date), 1)));
});
document.querySelectorAll("[data-mensa]").forEach((b) => (b.onclick = () => { state.mensa = b.dataset.mensa; localStorage.setItem("mensa", state.mensa); loadMensa(); renderWeek(); }));
document.querySelectorAll("[data-diet]").forEach((b) => (b.onclick = () => { state.diet = b.dataset.diet; renderMensa(); }));
$("#price-group").onchange = (e) => { state.price = e.target.value; localStorage.setItem("price", state.price); renderMensa(); };
document.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => {
  state.mode = b.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-checked", x === b));
  loadDepartures();
}));
$("#stop-select").onchange = (e) => { state.stop = e.target.value; localStorage.setItem("stop", state.stop); loadDepartures(); };
$("#dep-time").onchange = (e) => { state.time = e.target.value; loadDepartures(); };
$("#dep-now").onclick = () => { state.time = ""; $("#dep-time").value = ""; setDate(todayIso()); };
document.addEventListener("click", (e) => {
  const r = e.target.closest("[data-retry]")?.dataset.retry;
  if (r === "weather") loadWeather(); if (r === "mensa") loadMensa(); if (r === "news") loadNews(); if (r === "transit") loadDepartures();
});

// ---------- init ----------
const fromUrl = new URLSearchParams(location.search).get("tag");
if (fromUrl && /^\d{4}-\d{2}-\d{2}$/.test(fromUrl)) state.date = fromUrl;
renderStops(); tick(); setInterval(tick, 10_000);
setDate(state.date);
loadWeather(); loadMensa(); loadNews();
setInterval(() => { if (state.date === todayIso() && !state.time && !document.hidden) loadDepartures(); }, 60_000);

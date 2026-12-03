const regionNames = {
  "01": "Andalusia",
  "02": "Aragon",
  "04": "Balearic Islands",
  "05": "Canary Islands",
  "07": "Castile and León",
  "08": "Castile-La Mancha",
  "09": "Catalonia",
  10: "Valencian Community",
  13: "Community of Madrid",
  14: "Region of Murcia",
  15: "Navarre",
  16: "Basque Country",
};

function ageLabel(source) {
  if (source === "Total") return "All ages";
  const bounds = source.match(/\d+/g);
  return bounds.length === 2
    ? `${bounds[0]}–${bounds[1]} years`
    : `${bounds[0]} years and over`;
}

function assignmentSource(label) {
  if (label?.startsWith("MAPA")) return "MAPA agricultural district";
  if (label?.startsWith("Burgos")) return "Provisional Burgos district";
  return label === "Ciudad autónoma" ? "Autonomous city" : label;
}

export function initializeExplorer(data, withData) {
  const R = data.balances.records;
  const CC = data.balances.cc.map(([id, name, codes]) => [
    id,
    regionNames[id] || name,
    codes,
  ]);
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const norm = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const muni = Object.keys(R).filter((k) => k.length === 5);
  const prov = Object.keys(R).filter((k) => k.length === 2 && k !== "00");
  const p2r = Object.fromEntries(
    CC.flatMap(([id, name, provinces]) =>
      provinces.split(" ").map((p) => [p, id]),
    ),
  );
  const rnames = Object.fromEntries(CC.map(([id, name]) => [id, name]));
  const GEO = data.boundaries;
  const districtCount = new Set(Object.values(GEO.labels).map(([id]) => id))
    .size;
  let cmap = {},
    cnames = {},
    selected = null,
    limit = 80,
    currentRows = [],
    drawRows = [];
  function assign(k, n, id) {
    cmap[k] = id;
    cnames[id] = n;
  }
  for (const [k, [id, name]] of Object.entries(GEO.labels)) assign(k, name, id);
  for (const p of ["51", "52"])
    for (const k of muni.filter((k) => k.startsWith(p)))
      if (!cmap[k]) assign(k, R[p][0], p + "-" + R[p][0]);
  function option(el, k, n) {
    let o = document.createElement("option");
    o.value = k;
    o.textContent = n;
    el.append(o);
  }
  CC.forEach(([k, n]) => option($("region"), k, n));
  function provinceOptions() {
    let r = $("region").value,
      p = $("province").value;
    $("province").innerHTML = '<option value="">All provinces</option>';
    prov
      .filter((k) => !r || p2r[k] === r)
      .forEach((k) => option($("province"), k, R[k][0]));
    if ([...$("province").options].some((o) => o.value === p))
      $("province").value = p;
  }
  provinceOptions();
  const kind = () => Number($("kind").value),
    sex = () => Number($("sex").value),
    yr = () => $("year").value,
    lev = () => $("level").value;
  function eligible(p) {
    return (
      (!$("region").value || p2r[p] === $("region").value) &&
      (!$("province").value || p === $("province").value)
    );
  }
  function idx(t, y) {
    return sex() * 15 + t * 5 + y - 2021;
  }
  function officialValue(code, t, y) {
    if (!R[code]) return null;
    if (y === "all") {
      let a = [2021, 2022, 2023, 2024, 2025]
        .map((z) => R[code][1][idx(t, z)])
        .filter((x) => x != null);
      return a.length ? a.reduce((s, x) => s + x, 0) : null;
    }
    return R[code][1][idx(t, +y)];
  }
  function sum(a) {
    const b = a.filter((x) => x != null);
    return b.length ? b.reduce((s, x) => s + x, 0) : null;
  }
  const YEARS = [2021, 2022, 2023, 2024, 2025];
  const POP = data.population;
  const pctMode = () => $("metric").value !== "abs";
  const knownAbsent = (k, y) => k === "48916" && y < 2024;
  const byProvince = Object.fromEntries(
    prov.map((p) => [p, muni.filter((k) => k.startsWith(p))]),
  );
  function popAnnual(codes, y) {
    let keys = codes.flatMap((k) =>
      k.length === 2 ? byProvince[k] || [] : [k],
    );
    let total = 0,
      used = 0;
    for (let k of keys) {
      let n = POP[k]?.[y - 2021];
      if (n == null) {
        if (knownAbsent(k, y)) continue;
        return null;
      }
      total += n;
      used++;
    }
    return used && total > 0 ? total : null;
  }
  function officialPopulation(codes, y) {
    if (y !== "all") return popAnnual(codes, +y);
    let a = YEARS.filter((z) =>
      codes.some((k) => val(k, kind(), z) != null),
    ).map((z) => popAnnual(codes, z));
    return a.length && a.every((x) => x != null) ? sum(a) / a.length : null;
  }
  function rawFor(codes, t, y) {
    return sum(codes.map((k) => val(k, t, y)));
  }
  function percent(n, p) {
    return n == null || p == null || p <= 0 ? null : (100 * n) / p;
  }
  function metricVal(n, p) {
    return pctMode() ? percent(n, p) : n;
  }
  function fmtPop(n) {
    return n == null
      ? "—"
      : n.toLocaleString("en-GB", { maximumFractionDigits: 1 });
  }
  function metricRow(d, t) {
    return metricVal(d.values[t], d.population);
  }
  $("popstatus").textContent =
    "Population reference · " +
    muni.length.toLocaleString("en-GB") +
    " municipalities · INE annual census, 1 January.";
  function groupFor(k) {
    let p = k.slice(0, 2);
    return lev() === "m"
      ? k
      : lev() === "p"
        ? p
        : lev() === "r"
          ? p2r[p]
          : cmap[k] || p + "-unassigned";
  }
  function rows() {
    let m = {};
    if (lev() === "p") {
      for (const k of prov.filter(eligible))
        m[k] = { id: k, n: R[k][0], p: k, codes: [k] };
    } else if (lev() === "r") {
      for (const k of prov.filter(eligible)) {
        let id = p2r[k];
        if (!m[id]) m[id] = { id, n: rnames[id], p: k, codes: [] };
        m[id].codes.push(k);
      }
    } else {
      // The capitals tables also contain INE's national total (00000).
      const municipalities = capitalMode()
        ? Object.keys(data[mode()]).filter((code) => R[code])
        : muni;
      for (const k of municipalities.filter((k) => eligible(k.slice(0, 2)))) {
        let p = k.slice(0, 2),
          id = groupFor(k);
        if (!m[id])
          m[id] = {
            id,
            n: lev() === "m" ? R[k][0] : cnames[id] || "Unassigned district",
            p,
            codes: [],
          };
        m[id].codes.push(k);
      }
    }
    return Object.values(m).map((d) => ({
      ...d,
      population: popFor(d.codes, yr()),
      values: [0, 1, 2].map((t) => sum(d.codes.map((k) => val(k, t, yr())))),
      missing: d.codes.filter((k) => val(k, kind(), yr()) == null).length,
    }));
  }
  function rowName(d) {
    return (
      d.n +
      (lev() === "m"
        ? " · " + R[d.p][0]
        : lev() === "c"
          ? " · " +
            [...new Set(d.codes.map((k) => R[k.slice(0, 2)][0]))].join(", ")
          : "")
    );
  }
  let thresholds = [];
  const pos = ["#d6ece7", "#9bcdbd", "#4ca58e", "#006d5b"],
    neg = ["#f5dfd9", "#e9b0a1", "#cf7464", "#973b32"];
  function absolutePalette(vals) {
    let a = vals
      .map(Math.abs)
      .filter((x) => x > 0)
      .sort((a, b) => a - b);
    let q = a.length ? a[Math.floor((a.length - 1) * 0.92)] : 1;
    let t = [
      Math.max(1, Math.round(q * 0.05)),
      Math.max(2, Math.round(q * 0.2)),
      Math.max(3, Math.round(q * 0.55)),
    ];
    for (let i = 1; i < t.length; i++) t[i] = Math.max(t[i], t[i - 1] + 1);
    thresholds = t;
    return t;
  }
  function color(v) {
    if (v == null) return "#c0c8ce";
    if (!v) return "#f9f8f2";
    let i = thresholds.filter((t) => Math.abs(v) > t).length;
    return (v > 0 ? pos : neg)[i];
  }
  function updateStatus() {
    $("status").textContent =
      `${GEO.coverage.toLocaleString("en-GB")} municipalities · ${districtCount} districts. Source boundaries are simplified for display.`;
    $("coverage").textContent =
      "Boundaries: IGN/CNIG (August 2026). Agricultural districts: MAPA (January 2026). Burgos uses ten provisional districts. Each municipality’s assignment and source are available in the CSV.";
  }
  function selectRow(d, fly = false) {
    if (!d) return;
    selected = d.id;
    showDetail(d);
    renderTable();
    if (mapView === "globe") {
      globe?.select(selected, { fly });
      return;
    }
    document
      .querySelectorAll("#map .area")
      .forEach((e) => e.classList.toggle("active", e.dataset.id === selected));
    if (fly) {
      let p = mapPositions.get(d.id);
      if (p) {
        let w = Math.max(0.1, p[2] - p[0]),
          h = Math.max(0.1, p[3] - p[1]);
        let k = Math.min(45, Math.max(1, 0.7 / Math.max(w / 950, h / 650)));
        zoomState = {
          k,
          x: 475 - (k * (p[0] + p[2])) / 2,
          y: 325 - (k * (p[1] + p[3])) / 2,
        };
        applyZoom();
      }
    }
  }
  const NS = "http://www.w3.org/2000/svg",
    mapEl = $("map");
  let mapView = "globe";
  let globe = null;
  let globeLoad = null;
  let readGeometry;
  let previousGlobeScope;
  let rowsById = new Map();
  const communalAreas = new Map((GEO.special || []).map(([province, name, shape], i) => [
    `communal-${i}`, { province, name, shape },
  ]));
  let viewport = null,
    zoomState = { k: 1, x: 0, y: 0 },
    mapPositions = new Map(),
    lastScope = "",
    drag = null,
    moved = false;
  function elem(tag, attrs = {}, parent) {
    let e = document.createElementNS(NS, tag);
    for (let [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.append(e);
    return e;
  }
  function applyZoom() {
    if (viewport)
      viewport.setAttribute(
        "transform",
        `translate(${zoomState.x} ${zoomState.y}) scale(${zoomState.k})`,
      );
  }
  function zoomAt(f, x = 475, y = 325) {
    let k = Math.max(1, Math.min(60, zoomState.k * f)),
      r = k / zoomState.k;
    zoomState = {
      k,
      x: x - (x - zoomState.x) * r,
      y: y - (y - zoomState.y) * r,
    };
    if (k === 1) zoomState = { k: 1, x: 0, y: 0 };
    applyZoom();
  }
  function mouse(e) {
    let r = mapEl.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * 950) / r.width,
      ((e.clientY - r.top) * 650) / r.height,
    ];
  }
  mapEl.addEventListener(
    "wheel",
    (e) => {
      if (!GEO) return;
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, ...mouse(e));
    },
    { passive: false },
  );
  mapEl.addEventListener("pointerdown", (e) => {
    if (!GEO || e.button !== 0 || !e.isPrimary) return;
    drag = { id: e.pointerId, p: mouse(e), x: zoomState.x, y: zoomState.y };
    moved = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    let p = mouse(e),
      dx = p[0] - drag.p[0],
      dy = p[1] - drag.p[1];
    if (e.pointerType === "touch" && !moved && Math.abs(dy) > Math.abs(dx)) return;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    if (moved) {
      zoomState.x = drag.x + dx;
      zoomState.y = drag.y + dy;
      applyZoom();
      $("tip").style.display = "none";
    }
  });
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.type === "pointercancel") moved = true;
    drag = null;
  }
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  function shapeFor(d) {
    let l = lev(),
      p = $("province").value;
    return l === "c" && p
      ? data.cp[d.id + "|" + p] || data.c[d.id]
      : data[l][d.id];
  }
  function showTooltip(id, event) {
    const tip = $("tip");
    const row = rowsById.get(id);
    const communal = communalAreas.get(id);
    if ((!row && !communal) || !event || !Number.isFinite(event.clientX)) {
      tip.style.display = "none";
      return;
    }
    tip.innerHTML = row
      ? `<b>${esc(rowName(row))}</b><br>${esc(metricName())}: ${display(metricRow(row, kind()))}<br>${esc(modeLabel())}<br>Reference population: ${fmtPop(row.population)}${row.missing ? "<br>Partial result" : ""}`
      : `<b>${esc(communal.name)}</b><br>Communal area without its own statistics`;
    tip.style.display = "block";
    tip.style.left = Math.max(0, Math.min(event.clientX + 12, innerWidth - tip.offsetWidth - 8)) + "px";
    tip.style.top = Math.max(0, Math.min(event.clientY + 12, innerHeight - tip.offsetHeight - 8)) + "px";
  }
  function updateGlobe() {
    const features = [];
    for (const [id, area] of communalAreas) {
      if (!eligible(area.province)) continue;
      const geometry = readGeometry(area.shape);
      if (geometry) features.push({ id, name: area.name, color: color(null), geometry, label: false });
    }
    for (const row of currentRows) {
      const geometry = readGeometry(shapeFor(row));
      if (geometry) features.push({ id: row.id, name: row.n, color: color(metricRow(row, kind())), geometry });
    }
    const scope = [$("region").value, $("province").value].join("|");
    const changed = scope !== previousGlobeScope;
    globe.setFeatures(features, { fit: changed && scope !== "|" });
    if (changed && scope === "|" && previousGlobeScope !== undefined) globe.home();
    previousGlobeScope = scope;
    globe.select(selected);
  }
  function setMapFeedback(text) {
    $("mapFeedback").textContent = text;
    $("mapFeedback").hidden = !text;
  }
  function showFlatFallback() {
    globe?.destroy();
    globe = null;
    previousGlobeScope = undefined;
    if (mapView === "globe") {
      setMapView("flat");
      setMapFeedback("The globe could not load. The flat map is available. Select Globe to retry.");
    }
  }
  function refreshGlobe() {
    try {
      updateGlobe();
    } catch {
      showFlatFallback();
    }
  }
  async function loadGlobe() {
    const [{ createGlobe }, { globeGeometry }] = await Promise.all([
      import("../globe/earth.js"),
      import("./globeGeography.js"),
    ]);
    readGeometry = globeGeometry;
    globe = await createGlobe($("globeCanvas"), {
      baseUrl: import.meta.env.BASE_URL.replace(/\/?$/, "/"),
      onSelect: (id) => { if (mapView === "globe") selectRow(rowsById.get(id)); },
      onHover: (id, event) => { if (mapView === "globe") showTooltip(id, event); },
      onCamera: ({ longitude, latitude }) => {
        const lat = `${Math.abs(latitude).toFixed(2)}° ${latitude < 0 ? "S" : "N"}`;
        const lon = `${Math.abs(longitude).toFixed(2)}° ${longitude < 0 ? "W" : "E"}`;
        $("mapCoordinates").textContent = `${lat} · ${lon}`;
      },
    });
    if (mapView === "globe") {
      globe.resize();
      updateGlobe();
      setMapFeedback("");
    }
  }
  function setMapView(view) {
    mapView = view;
    const isGlobe = view === "globe";
    $("mapStage").dataset.view = view;
    $("viewGlobe").setAttribute("aria-pressed", String(isGlobe));
    $("viewFlat").setAttribute("aria-pressed", String(!isGlobe));
    $("globeCanvas").hidden = !isGlobe;
    mapEl.toggleAttribute("hidden", isGlobe);
    $("worldView").hidden = !isGlobe;
    $("mapCoordinates").hidden = !isGlobe;
    $("globeHelp").hidden = !isGlobe;
    $("imageryCredit").hidden = !isGlobe;
    showTooltip(null);
    setMapFeedback("");
    if (!isGlobe) {
      drawMap(true);
    } else if (globe) {
      globe.resize();
      refreshGlobe();
    } else {
      setMapFeedback("Loading the globe…");
      globeLoad ??= loadGlobe().catch(showFlatFallback).finally(() => { globeLoad = null; });
    }
  }
  $("viewGlobe").onclick = () => { if (mapView !== "globe") setMapView("globe"); };
  $("viewFlat").onclick = () => { if (mapView !== "flat") setMapView("flat"); };
  $("worldView").onclick = () => globe?.world();
  function fit(items, rect) {
    let b = items.map((x) => x.s[1]),
      x0 = Math.min(...b.map((x) => x[0])),
      y0 = Math.min(...b.map((x) => x[1])),
      x1 = Math.max(...b.map((x) => x[2])),
      y1 = Math.max(...b.map((x) => x[3]));
    let k = Math.min(
        rect[2] / Math.max(0.001, x1 - x0),
        rect[3] / Math.max(0.001, y1 - y0),
      ),
      tx = rect[0] + (rect[2] - k * (x1 - x0)) / 2 - k * x0,
      ty = rect[1] + (rect[3] - k * (y1 - y0)) / 2 - k * y0;
    return { k, tx, ty };
  }
  function drawMap(reset) {
    let scope = lev() + "|" + $("region").value + "|" + $("province").value;
    if (!reset && scope === lastScope && viewport) {
      let byId = new Map(currentRows.map((x) => [x.id, x]));
      for (let el of mapEl.querySelectorAll(".area")) {
        let d = byId.get(el.dataset.id);
        if (d) el.setAttribute("fill", color(metricRow(d, kind())));
      }
      return;
    }
    lastScope = scope;
    mapEl.replaceChildren();
    mapPositions.clear();
    viewport = elem("g", {}, mapEl);
    if (reset) zoomState = { k: 1, x: 0, y: 0 };
    let all = currentRows
      .map((d) => ({ d, s: shapeFor(d) }))
      .filter((x) => x.s && x.s[0]);
    if (!all.length) return;
    const can = [],
      main = [];
    for (const item of all) {
      const isCanary =
        lev() === "r" ? item.d.id === "05" : ["35", "38"].includes(item.d.p);
      (isCanary ? can : main).push(item);
    }
    let inset =
      can.length && main.length && !$("province").value && !$("region").value;
    let chunks = inset
      ? [
          [main, [125, 20, 800, 600]],
          [can, [20, 487, 250, 135]],
        ]
      : [[all, [20, 20, 910, 610]]];
    if (inset) {
      elem(
        "rect",
        {
          x: 8,
          y: 466,
          width: 273,
          height: 172,
          rx: 5,
          fill: "#e9eee9",
          stroke: "#9dac9d",
        },
        viewport,
      );
      elem(
        "text",
        { x: 19, y: 482, "font-size": 11, fill: "#60717b" },
        viewport,
      ).textContent = "Canary Islands · inset";
    }
    for (let [items, rect] of chunks) {
      let { k, tx, ty } = fit(items, rect),
        layer = elem(
          "g",
          { transform: `translate(${tx} ${ty}) scale(${k})` },
          viewport,
        );
      for (let [p, n, s] of GEO.special || []) {
        if (!eligible(p)) continue;
        let isCan = ["35", "38"].includes(p);
        if (inset && (items === can) !== isCan) continue;
        let e = elem(
          "path",
          {
            d: s[0],
            fill: "#c0c8ce",
            "fill-rule": "evenodd",
            stroke: "#9ba7ad",
            "stroke-width": ".35",
            "vector-effect": "non-scaling-stroke",
          },
          layer,
        );
        elem("title", {}, e).textContent =
          n + " · Communal area without its own statistics";
      }
      for (let { d, s } of items) {
        let b = s[1];
        mapPositions.set(d.id, [
          b[0] * k + tx,
          b[1] * k + ty,
          b[2] * k + tx,
          b[3] * k + ty,
        ]);
        let el = elem(
          "path",
          {
            d: s[0],
            fill: color(metricRow(d, kind())),
            "fill-rule": "evenodd",
            class: "area" + (d.id === selected ? " active" : ""),
            "data-id": d.id,
          },
          layer,
        );
        el.addEventListener("pointermove", (e) => { if (!drag) showTooltip(d.id, e); });
        el.addEventListener("pointerleave", () => {
          $("tip").style.display = "none";
        });
        el.addEventListener("click", () => {
          if (!moved) selectRow(rowsById.get(d.id));
        });
      }
    }
    applyZoom();
  }
  function download(name, content) {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" }),
    );
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const csv = (s) => '"' + String(s ?? "").replace(/"/g, '""') + '"';
  $("exportMap").onclick = () =>
    download(
      "spain-district-assignments.csv",
      [
        [
          "Municipality code",
          "Municipality",
          "District ID",
          "District",
          "Source",
        ],
        ...muni.map((k) => [
          k,
          R[k][0],
          cmap[k],
          cnames[cmap[k]],
          assignmentSource(GEO.labels[k]?.[2]),
        ]),
      ]
        .map((row) => row.map(csv).join(","))
        .join("\n"),
    );
  $("reset").onclick = () => {
    if (mapView === "globe") {
      if ($("region").value || $("province").value) globe?.focus();
      else globe?.home();
      return;
    }
    zoomState = { k: 1, x: 0, y: 0 };
    applyZoom();
  };
  $("zin").onclick = () => mapView === "globe" ? globe?.zoomBy(1.5) : zoomAt(1.5);
  $("zout").onclick = () => mapView === "globe" ? globe?.zoomBy(1 / 1.5) : zoomAt(1 / 1.5);
  $("more").onclick = () => {
    limit += 100;
    renderTable();
  };
  $("search").oninput = () => {
    limit = 80;
    renderTable();
  };
  $("sort").onchange = () => {
    limit = 80;
    renderTable();
  };
  const provinceMode = () => ["provinceAge", "provinceNat"].includes(mode()),
    capitalMode = () =>
      ["capitalExt", "capitalIntAge", "capitalExtAge"].includes(mode()),
    flowMode = () =>
      ["flows", "nat", "capitalExt", "capitalIntAge", "capitalExtAge"].includes(
        mode(),
      );
  const mode = () => $("dataMode").value,
    born = () => Number($("birth").value),
    nat = () => Number($("nat").value),
    ag = () => $("age").value;
  const ageNames = Array.from({ length: 21 }, (_, i) =>
    i === 20 ? "100 years and over" : `${i * 5}–${i * 5 + 4} years`,
  );
  const sxList = () => (sex() === 0 ? [0, 1] : [sex() - 1]),
    bList = () => (born() === 0 ? [0, 1] : [born() - 1]);
  const ageList = () =>
    ag() === "all"
      ? Array.from({ length: 21 }, (_, i) => i)
      : ag().split(",").map(Number);
  const expandCodes = (codes) =>
    codes.flatMap((k) => (k.length === 2 ? byProvince[k] || [] : [k]));
  function strictSum(a) {
    return a.length && a.every((v) => v != null)
      ? a.reduce((s, v) => s + v, 0)
      : null;
  }
  function stock(k, y, ages = ageList(), bs = bList(), ss = sxList()) {
    let x = data.populationByBirth[k];
    if (!x) return null;
    let n = 0;
    for (let b of bs)
      for (let s of ss)
        for (let a of ages) {
          let v = x[((b * 2 + s) * 6 + (y - 2021)) * 21 + a];
          if (v == null || v < 0) return null;
          n += v;
        }
    return n;
  }
  function flow(k, y, j) {
    let x = data.internalBirth[k];
    if (!x) return null;
    let n = 0;
    for (let b of bList())
      for (let s of sxList()) {
        let v = x[((b * 2 + s) * 5 + (y - 2021)) * 2 + j];
        if (v == null || v < 0) return null;
        n += v;
      }
    return n;
  }
  function capFlow(k, y, j) {
    return (
      data.capitalExt[k]?.[((born() * 3 + nat()) * 5 + y - 2021) * 2 + j] ??
      null
    );
  }
  function provincial(k, t, y) {
    let n = mode() === "provinceNat";
    return (
      (n ? data.provinceNat : data.provinceAge)[k]?.[
        (((Number(ag()) * 3 + (n ? nat() : born())) * 3 + sex()) * 3 + t) * 5 +
          y -
          2021
      ] ?? null
    );
  }
  function natFlow(k, y, j) {
    return (
      data.internalNationality[k]?.[
        ((nat() * 3 + sex()) * 5 + y - 2021) * 2 + j
      ] ?? null
    );
  }
  function capAgeFlow(k, y, j) {
    return (
      (mode() === "capitalIntAge" ? data.capitalIntAge : data.capitalExtAge)[
        k
      ]?.[((Number(ag()) * 3 + sex()) * 5 + y - 2021) * 2 + j] ?? null
    );
  }
  function periodValue(f, y, k) {
    if (y !== "all") return f(+y);
    return strictSum(YEARS.filter((z) => !knownAbsent(k, z)).map(f));
  }
  function newMVal(k, t, y) {
    let m = mode();
    if (m === "official") return officialValue(k, t, y);
    if (provinceMode()) return periodValue((z) => provincial(k, t, z), y, k);
    if (m === "population") return t === 0 ? stock(k, +y) : null;
    let f =
      m === "capitalExt"
        ? capFlow
        : m === "nat"
          ? natFlow
          : capitalMode()
            ? capAgeFlow
            : flow;
    let i = periodValue((z) => f(k, z, 0), y, k),
      e = periodValue((z) => f(k, z, 1), y, k);
    return t === 1 ? i : t === 2 ? e : i == null || e == null ? null : i - e;
  }
  function val(k, t, y) {
    if (
      mode() === "official" ||
      provinceMode() ||
      capitalMode() ||
      k.length === 5
    )
      return newMVal(k, t, y);
    return strictSum(
      expandCodes([k])
        .filter((c) => y === "all" || !knownAbsent(c, +y))
        .map((c) => newMVal(c, t, y)),
    );
  }
  function popNew(k, y) {
    if (mode() === "population")
      return stock(
        k,
        y,
        Array.from({ length: 21 }, (_, i) => i),
        [0, 1],
        [0, 1],
      );
    if (mode() === "flows" && $("metric").value === "pctgroup")
      return stock(
        k,
        y,
        Array.from({ length: 21 }, (_, i) => i),
      );
    return POP[k]?.[y - 2021] ?? null;
  }
  function popFor(codes, y) {
    if (mode() === "official" || provinceMode() || capitalMode())
      return officialPopulation(codes, y);
    let keys = expandCodes(codes);
    let a = (y === "all" ? YEARS : [+y]).map((z) =>
      strictSum(
        keys.filter((k) => !knownAbsent(k, z)).map((k) => popNew(k, z)),
      ),
    );
    return a.every((v) => v != null) ? sum(a) / a.length : null;
  }
  function modeLabel() {
    return {
      official: "Official figures · INE 69767",
      flows: "Derived balance · INE 69744 and 69746",
      provinceAge: "Official provincial figures · INE 69765",
      provinceNat: "Official provincial figures · INE 69764",
      nat: "Derived balance · INE 69743 and 69745",
      capitalIntAge: "Derived balance · INE 69747 and 69750",
      capitalExtAge: "Derived balance · INE 69697 and 69712",
      capitalExt: "Derived balance · INE 69698 and 69713",
      population: "Official census figures · INE 68536",
    }[mode()];
  }
  function labels() {
    const internal = [
      "Net internal migration",
      "Internal arrivals",
      "Internal departures",
    ];
    const international = [
      "Net international migration",
      "International arrivals",
      "International departures",
    ];
    const provincial = ["Total", "Interprovincial", "International"];
    return {
      official: ["Total", "Internal", "International"],
      flows: internal,
      nat: internal,
      capitalIntAge: internal,
      capitalExtAge: international,
      provinceAge: provincial,
      provinceNat: provincial,
      capitalExt: international,
      population: ["Population", "", ""],
    }[mode()];
  }
  function metricName() {
    return labels()[kind()];
  }
  function fmtN(v, signed = true) {
    return v == null
      ? "—"
      : (signed && v > 0 ? "+" : "") + Math.round(v).toLocaleString("en-GB");
  }
  function isSigned(t) {
    return mode() !== "population" && (!flowMode() || t === 0);
  }
  function cell(d, t) {
    let v = metricRow(d, t);
    if (v == null) return "—";
    return pctMode()
      ? (isSigned(t) && v > 0 ? "+" : "") +
          v.toLocaleString("en-GB", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }) +
          "%"
      : fmtN(v, isSigned(t));
  }
  function display(v) {
    if (v == null) return "—";
    return pctMode()
      ? (isSigned(kind()) && v > 0 ? "+" : "") +
          v.toLocaleString("en-GB", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }) +
          "%"
      : fmtN(v, isSigned(kind()));
  }
  function config() {
    let m = mode(),
      oldYear = yr(),
      oldAge = ag(),
      oldKind = $("kind").value,
      oldMetric = $("metric").value;
    let ys =
      m === "population"
        ? [2026, 2025, 2024, 2023, 2022, 2021]
        : [2025, 2024, 2023, 2022, 2021, "all"];
    $("year").replaceChildren();
    ys.forEach((y) =>
      option(
        $("year"),
        String(y),
        y === "all" ? "2021–2025 (combined)" : String(y),
      ),
    );
    if (ys.map(String).includes(oldYear)) $("year").value = oldYear;
    $("birth").disabled = ![
      "flows",
      "population",
      "provinceAge",
      "capitalExt",
    ].includes(m);
    $("nat").disabled = !["capitalExt", "nat", "provinceNat"].includes(m);
    if ($("birth").disabled) $("birth").value = "0";
    if ($("nat").disabled) $("nat").value = "0";
    $("sex").disabled = m === "capitalExt";
    if (m === "capitalExt") $("sex").value = "0";
    $("age").disabled = ![
      "population",
      "provinceAge",
      "provinceNat",
      "capitalIntAge",
      "capitalExtAge",
    ].includes(m);
    $("level").disabled = provinceMode() || capitalMode();
    if (provinceMode()) $("level").value = "p";
    if (capitalMode()) $("level").value = "m";
    let a =
      provinceMode() || m === "capitalIntAge" || m === "capitalExtAge"
        ? (m === "capitalExtAge" ? data.capitalAges : data.ages).map((x, i) => [
            String(i),
            ageLabel(x),
          ])
        : [["all", "All ages"]];
    if (m === "population")
      for (let i = 0; i < 21; i++) a.push([String(i), ageNames[i]]);
    $("age").replaceChildren();
    a.forEach(([v, l]) => option($("age"), v, l));
    if (a.some((x) => x[0] === oldAge)) $("age").value = oldAge;
    $("kind").replaceChildren();
    labels().forEach((l, i) => {
      if (l) option($("kind"), String(i), l);
    });
    if ([...$("kind").options].some((o) => o.value === oldKind))
      $("kind").value = oldKind;
    $("metric").options[2].disabled = m !== "flows";
    if (m !== "flows" && oldMetric === "pctgroup") $("metric").value = "pct";
    $("provenance").textContent = modeLabel();
    $("headInt").hidden = m === "population";
    $("headExt").hidden = m === "population";
    for (let id of ["birth", "nat", "age"]) {
      $(id).parentElement.hidden = $(id).disabled;
    }
    $("modeNote").textContent = {
      official: "Net migration as published by INE.",
      flows:
        "Birthplace and sex, all ages. Aggregated arrivals and departures include moves between municipalities inside the selected area.",
      provinceAge:
        "Published provincial figures by age, birthplace and sex. Internal balances count moves between provinces.",
      provinceNat:
        "Published provincial figures by age, nationality and sex. Internal balances count moves between provinces.",
      nat: "Nationality and sex, all ages. Aggregated arrivals and departures include moves within the selected area.",
      capitalIntAge:
        "The 50 provincial capitals, by five-year age group and sex. Net migration is arrivals minus departures.",
      capitalExtAge:
        "The 50 provincial capitals, by broad age group and sex. Net migration is arrivals minus departures.",
      capitalExt:
        "The 50 provincial capitals, by birthplace and nationality. This table covers all ages and both sexes together.",
      population:
        "Residents recorded in the annual population census on 1 January.",
    }[m];
  }
  function palette(vals) {
    if (!pctMode()) return absolutePalette(vals);
    let a = vals
      .map(Math.abs)
      .filter((x) => x > 0)
      .sort((a, b) => a - b);
    if ($("scaleMode").value === "auto") {
      let q = a.length ? a[Math.floor((a.length - 1) * 0.92)] : 1;
      let r = (x) => Number(x.toPrecision(2));
      thresholds = [r(q * 0.15), r(q * 0.4), r(q * 0.75)];
      if (
        thresholds[0] === 0 ||
        !(thresholds[0] < thresholds[1] && thresholds[1] < thresholds[2])
      )
        thresholds = [q * 0.15, q * 0.4, q * 0.75];
      return thresholds;
    }
    thresholds = mode() === "population" ? [5, 15, 30] : [0.1, 0.5, 1.5];
    return thresholds;
  }
  function legend() {
    let t = thresholds,
      f = (x) => x.toLocaleString("en-GB", { maximumFractionDigits: 4 });
    let names = pctMode()
      ? [
          `0–${f(t[0])}%`,
          `>${f(t[0])}–${f(t[1])}%`,
          `>${f(t[1])}–${f(t[2])}%`,
          `>${f(t[2])}%`,
        ]
      : ["1–" + t[0], t[0] + 1 + "–" + t[1], t[1] + 1 + "–" + t[2], ">" + t[2]];
    let items = [
      ...neg.map((c, i) => [c, "− " + names[i]]).reverse(),
      ["#f9f8f2", "0"],
      ...pos.map((c, i) => [c, "+ " + names[i]]),
      ["#c0c8ce", "No data / communal area"],
    ];
    $("legend").innerHTML = items
      .map(
        ([c, n]) =>
          `<span class="legendItem"><span class="swatch" style="background:${c}"></span>${n}</span>`,
      )
      .join("");
    $("legendUnit").textContent = pctMode()
      ? ($("metric").value === "pctgroup"
          ? "Percentage of the selected population group."
          : "Percentage of the total population.") +
        ($("scaleMode").value === "auto"
          ? " Colours adapt to the selected area."
          : " Colours use fixed thresholds for this indicator.")
      : "Absolute number of people. Colours adapt to the selected area.";
  }
  function showDetail(d) {
    $("mapSelection").hidden = !d;
    if (!d) {
      $("detailTitle").textContent = "Territory details";
      $("detail").textContent =
        "Select a place on the map or in the table to see its annual figures.";
      return;
    }
    $("detailTitle").textContent = d.n;
    $("selectionName").textContent = d.n;
    const value = cell(d, kind());
    const unit = pctMode()
      ? ($("metric").value === "pctgroup" ? "of the selected population group" : "of the total population")
      : "people";
    $("selectionFigure").textContent = metricName() + " · " + (value === "—" ? "No data" : value + " " + unit);
    let series = (
      mode() === "population" ? [2021, 2022, 2023, 2024, 2025, 2026] : YEARS
    ).map((y) => [
      y,
      metricVal(rawFor(d.codes, kind(), y), popFor(d.codes, y)),
    ]);
    let max = Math.max(
      pctMode() ? 0.01 : 1,
      ...series.map((q) => Math.abs(q[1] || 0)),
    );
    let ls = labels(),
      cells = mode() === "population" ? [0] : [1, 2, 0];
    $("detail").innerHTML =
      `<div class="muted">${esc(rowName(d))} · ${esc($("year").selectedOptions[0].textContent)} · Reference population: ${fmtPop(d.population)}</div><p><strong>${esc(modeLabel())}</strong></p><div class="kpis">${cells.map((t) => `<div><small>${esc(ls[t])}</small><strong class="${d.values[t] < 0 ? "negative" : "positive"}">${cell(d, t)}</strong></div>`).join("")}</div><h3>Annual trend</h3><div class="timeline" style="grid-template-columns:repeat(${series.length},1fr)">${series.map(([y, v]) => `<div class="yearcol"><b>${display(v)}</b><div class="yearbar"><span class="axis"></span><i style="height:${(Math.abs(v || 0) / max) * 48}%;bottom:${v >= 0 ? 50 : 50 - (Math.abs(v || 0) / max) * 48}%;background:${v < 0 ? "#c16b5d" : "#258d78"}"></i></div>${y}</div>`).join("")}</div>${d.missing ? '<p class="error">Some underlying observations are missing. Totals include the available figures.</p>' : ""}${yr() === "all" && expandCodes(d.codes).includes("48916") ? '<p class="muted">Records for Usansolo begin in 2024.</p>' : ""}`;
  }
  function renderTable() {
    let q = norm($("search").value.trim()),
      s = $("sort").value,
      t = kind();
    let a = currentRows.filter(
      (d) => !q || norm(rowName(d) + " " + d.id).includes(q),
    );
    a.sort((a, b) =>
      s === "name"
        ? a.n.localeCompare(b.n, "en")
        : metricRow(a, t) == null && metricRow(b, t) == null
          ? a.n.localeCompare(b.n, "en")
          : metricRow(a, t) == null
            ? 1
            : metricRow(b, t) == null
              ? -1
              : s === "asc"
                ? metricRow(a, t) - metricRow(b, t)
                : metricRow(b, t) - metricRow(a, t),
    );
    drawRows = a;
    $("count").textContent =
      `${a.length.toLocaleString("en-GB")} ${a.length === 1 ? "territory" : "territories"} · ${Math.min(limit, a.length)} shown`;
    let body = $("rows");
    body.innerHTML = a
      .slice(0, limit)
      .map(
        (d) =>
          `<tr data-id="${esc(d.id)}" class="${selected === d.id ? "sel" : ""}"><td><button type="button" class="territory-link" aria-pressed="${selected === d.id}">${esc(d.n)}</button>${d.missing ? "<br><small>Partial data</small>" : ""}${lev() === "m" || lev() === "c" ? `<br><small>${esc(lev() === "c" ? [...new Set(d.codes.map((k) => R[k.slice(0, 2)][0]))].join(", ") : R[d.p][0])}</small>` : ""}</td>${[1, 2, 0].map((j) => `<td ${mode() === "population" && j !== 0 ? "hidden" : ""} class="${d.values[j] < 0 ? "negative" : "positive"}">${cell(d, j)}</td>`).join("")}</tr>`,
      )
      .join("");
    body.onclick = (event) => {
      const target = event.target.closest("tr[data-id]");
      if (!target) return;
      const fromKeyboard = event.detail === 0;
      selectRow(
        currentRows.find((row) => row.id === target.dataset.id),
        true,
      );
      if (fromKeyboard) body.querySelector("tr.sel button")?.focus();
    };
    if (!a.length)
      body.innerHTML = '<tr><td colspan="4">No matching territories.</td></tr>';
    $("more").style.display = a.length > limit ? "" : "none";
  }
  function redraw(reset = false) {
    currentRows = rows();
    rowsById = new Map(currentRows.map((row) => [row.id, row]));
    palette(
      currentRows.map((d) => metricRow(d, kind())).filter((x) => x != null),
    );
    let ls = labels();
    for (let [id, t] of [
      ["headInt", 1],
      ["headExt", 2],
      ["headTot", 0],
    ])
      $(id).textContent = ls[t] + (pctMode() ? " (%)" : "");
    legend();
    renderTable();
    let total = metricVal(
      sum(currentRows.map((d) => d.values[kind()])),
      popFor(
        currentRows.flatMap((d) => d.codes),
        yr(),
      ),
    );
    let n = currentRows.filter((d) => d.values[kind()] > 0).length;
    $("kpis").innerHTML =
      `<div><small>${esc(metricName())} · selected area</small><strong>${display(total)}</strong></div><div><small>Territories above zero</small><strong>${n.toLocaleString("en-GB")}</strong></div><div><small>Territories below zero</small><strong>${currentRows.filter((d) => d.values[kind()] < 0).length.toLocaleString("en-GB")}</strong></div>`;
    if (selected) {
      let d = currentRows.find((d) => d.id === selected);
      showDetail(d);
      if (!d) selected = null;
    }
    updateStatus();
    $("mapLayer").textContent = $("level").selectedOptions[0].textContent;
    $("map-title").textContent = $("dataMode").selectedOptions[0].textContent;
    $("mapPeriod").textContent = $("year").selectedOptions[0].textContent;
    if (mapView === "flat") drawMap(reset);
    else if (globe) refreshGlobe();
    else if (!globeLoad) setMapView("globe");
  }
  $("download").onclick = () => {
    const names = labels();
    const choice = (id) => $(id).selectedOptions[0].textContent;
    const breakdown = (id) => ($(id).disabled ? "All" : choice(id));
    const headers = [
      "Code",
      "Territory",
      "Period",
      "Source",
      "Birthplace",
      "Nationality",
      "Sex",
      "Age",
      "Unit",
      "Reference population",
      names[1] || "Not applicable",
      names[2] || "Not applicable",
      names[0],
      "Displayed value",
      "Units with missing data",
    ];
    const records = drawRows.map((d) => [
      d.id,
      d.n,
      choice("year"),
      modeLabel(),
      breakdown("birth"),
      breakdown("nat"),
      breakdown("sex"),
      breakdown("age"),
      choice("metric"),
      d.population,
      d.values[1],
      d.values[2],
      d.values[0],
      metricRow(d, kind()),
      d.missing,
    ]);
    download(
      `spain-${mode()}-${lev()}-${yr()}.csv`,
      [headers, ...records].map((row) => row.map(csv).join(",")).join("\n"),
    );
  };

  function loadSelection(render) {
    const level = provinceMode() ? "p" : capitalMode() ? "m" : lev();
    return withData(
      {
        mode: mode(),
        level,
        province: $("province").value,
        unit: $("metric").value,
      },
      render,
    );
  }

  $("dataMode").onchange = () =>
    loadSelection(() => {
      $("age").value = "";
      selected = null;
      showDetail(null);
      config();
      $("scaleMode").value = mode() === "population" ? "auto" : "fixed";
      redraw(true);
    });

  for (const id of [
    "year",
    "kind",
    "sex",
    "metric",
    "level",
    "region",
    "province",
    "birth",
    "nat",
    "age",
    "scaleMode",
  ]) {
    $(id).onchange = () => {
      if (id === "region") provinceOptions();
      if (id === "level" && lev() === "r") $("province").value = "";
      if (id === "province" && lev() === "r" && $("province").value)
        $("level").value = "p";
      const newArea = ["level", "region", "province"].includes(id);
      return loadSelection(() => {
        if (newArea) {
          selected = null;
          showDetail(null);
          limit = 80;
        }
        redraw(newArea);
      });
    };
  }
  config();
  redraw(true);
}

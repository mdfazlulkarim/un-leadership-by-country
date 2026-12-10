/* UN Leadership by Country: logos, head histories, power over time, budgets and senior posts. */
window.UNLX = (function () {
  "use strict";
  var U = window.UNL, el = U.el, short = U.short;
  var ROOT = document.documentElement.getAttribute("data-root") || "../";
  var NOW = 2026;

  var GRP = {
    "African States": "var(--grp-af)",
    "Asia-Pacific States": "var(--grp-ap)",
    "Eastern European States": "var(--grp-ee)",
    "Latin American and Caribbean States": "var(--grp-lac)",
    "Western European and Other States": "var(--grp-weog)"
  };
  var GRP_ORDER = ["Western European and Other States", "Eastern European States", "Latin American and Caribbean States", "Asia-Pacific States", "African States"];
  function grpColor(g) { return GRP[g] || "var(--grp-other)"; }
  function natLabel(h) { return h.display_nationality || short(h.nationality); }
  function fmtMoney(m) { m = +m; return m >= 1000 ? "$" + (m / 1000).toFixed(m >= 10000 ? 0 : 1) + " billion" : "$" + Math.round(m) + " million"; }
  function fmtMoneyShort(m) { m = +m; return m >= 1000 ? "$" + (m / 1000).toFixed(1) + "bn" : "$" + Math.round(m) + "m"; }

  /* ---------------------------------------------------------------- logos */
  function logoUrl(p) { if (!p) return ""; return /^https?:/.test(p) ? p : ROOT + p; }
  function logoTile(acr, path, size) {
    var t = el("span", { "class": "logo-tile" + (size ? " " + size : ""), "aria-hidden": "true" });
    function text() { t.classList.add("is-text"); t.replaceChildren(document.createTextNode(acr.length > 7 ? acr.replace(/[^A-Z]/g, "").slice(0, 6) || acr.slice(0, 6) : acr)); }
    var u = logoUrl(path);
    if (!u) { text(); return t; }
    var img = el("img", { src: u, alt: "", loading: "lazy", decoding: "async" });
    img.addEventListener("error", text);
    t.appendChild(img);
    return t;
  }

  /* ---------------------------------------------------------------- which head held each entity in a year */
  function activeIn(h, y) {
    var s = +h.start, e = h.end ? +h.end : NOW;
    if (s === e) return s === y;
    return s <= y && (y < e || (!h.end && y <= NOW));
  }
  function headsInYear(hist, y) {
    var by = {};
    hist.forEach(function (h) {
      if (!h.start || !activeIn(h, y)) return;
      var cur = by[h.acronym];
      // when two overlap, prefer the substantive head over an acting one, then the later start
      if (!cur || (cur.acting === "yes" && h.acting !== "yes") || (+h.start > +cur.start && !(h.acting === "yes" && cur.acting !== "yes"))) by[h.acronym] = h;
    });
    return Object.keys(by).map(function (k) { return by[k]; });
  }

  /* ---------------------------------------------------------------- entity history block (inside the pop-up) */
  function historyBlock(r, ctx) {
    var frag = document.createDocumentFragment();
    var prof = ctx.profiles[r.acronym];
    var hist = ctx.hist.filter(function (h) { return h.acronym === r.acronym; });

    if (prof) {
      var s0 = el("div", { "class": "dlg-section" });
      var h4 = el("h4"); h4.appendChild(el("i", { "class": "ico huma-calendar", "aria-hidden": "true" })); h4.appendChild(document.createTextNode("How it started"));
      s0.appendChild(h4);
      var rootYears = (prof.roots || "").split(";").map(function (e) { return parseInt(e, 10); }).filter(function (y) { return y > 0; });
      var earliest = rootYears.length ? Math.min.apply(null, rootYears) : +prof.founded;
      var line = (earliest < +prof.founded ? "Roots go back to " + earliest + " · current form since " + prof.founded : "Founded in " + prof.founded) + (prof.hq ? " · Headquarters: " + prof.hq : "");
      if (prof.joined_un && prof.joined_un !== prof.founded) line += " · Part of the UN system since " + prof.joined_un;
      s0.appendChild(el("p", { "class": "sub" }, line));
      var ul = el("ul", { "class": "roots" });
      (prof.roots || "").split(";").forEach(function (ev) {
        var i = ev.indexOf(":"); if (i < 0) return;
        var li = el("li"); li.appendChild(el("strong", null, ev.slice(0, i))); li.appendChild(document.createTextNode(ev.slice(i + 1))); ul.appendChild(li);
      });
      s0.appendChild(ul);
      frag.appendChild(s0);
    }

    var s1 = el("div", { "class": "dlg-section" });
    var h41 = el("h4"); h41.appendChild(el("i", { "class": "ico huma-leadership", "aria-hidden": "true" })); h41.appendChild(document.createTextNode("Every head since it began"));
    s1.appendChild(h41);
    if (!hist.length || hist[0]._currentOnly) {
      s1.appendChild(el("p", { "class": "sub" }, "Past heads have not been compiled for this entity yet; only the current head is shown above."));
      frag.appendChild(s1);
    } else {
      var full = hist.filter(function (h) { return h.acting !== "yes" && h.name.indexOf("directors of the") < 0; });
      var years = {}, total = 0;
      hist.forEach(function (h) {
        var y = (h.end ? +h.end : NOW) - +h.start; if (h.acting === "yes" || y <= 0) return;
        years[h.regional_group] = (years[h.regional_group] || 0) + y; total += y;
      });
      var natYears = {};
      hist.forEach(function (h) { var y = (h.end ? +h.end : NOW) - +h.start; if (h.acting === "yes" || y <= 0) return; var k = natLabel(h); natYears[k] = (natYears[k] || 0) + y; });
      var topNat = Object.keys(natYears).sort(function (a, b) { return natYears[b] - natYears[a]; })[0];
      var first = +hist[0].start;
      var weog = years["Western European and Other States"] || 0;
      var stats = el("div", { "class": "stat-line" });
      [[full.length, "heads (not counting acting heads)"], [Math.round(100 * weog / Math.max(1, total)) + "%", "of years led by Western Europe and Others"], [natYears[topNat] + " years", "led by " + (/^(United States|United Kingdom|Soviet Union|Netherlands)$/.test(topNat) ? "the " : "") + topNat + ", the most of any country"]]
        .forEach(function (s) { var sp = el("span"); sp.appendChild(el("strong", null, String(s[0]))); sp.appendChild(document.createTextNode(s[1])); stats.appendChild(sp); });
      s1.appendChild(stats);
      var used = {}; hist.forEach(function (h) { used[h.regional_group] = 1; });
      var lg = el("div", { "class": "grp-legend", "aria-hidden": "true" });
      GRP_ORDER.forEach(function (g) { if (!used[g]) return; var sp = el("span"); var i = el("i"); i.style.background = grpColor(g); sp.appendChild(i); sp.appendChild(document.createTextNode(U.GROUP_SHORT[g])); lg.appendChild(sp); });
      s1.appendChild(lg);
      var box = el("div", { "class": "chart hist-chart", role: "img", "aria-label": "Timeline of every head of " + r.acronym + " since " + first });
      s1.appendChild(box);
      var notes = hist.filter(function (h) { return h.note && /not compiled|not fully verified/i.test(h.note); });
      if (notes.length) s1.appendChild(el("p", { "class": "card-note" }, notes.map(function (h) { return h.note; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(" ") + "."));
      frag.appendChild(s1);
      requestAnimationFrame(function () { drawHistory(box, hist, first); });
    }

    var fin = ctx.finance[r.acronym];
    if (fin && fin.length) frag.appendChild(moneyBlock(r.acronym, fin));
    var gr = ctx.grades[r.acronym];
    if (gr) frag.appendChild(gradeBlock(r.acronym, gr, ctx));
    return frag;
  }

  function drawHistory(box, hist, first) {
    var W = Math.max(300, box.clientWidth || 640);
    var narrow = W < 520;
    var labelW = narrow ? 150 : 230, yrsW = 74, rowH = 24, top = 24;
    var x = d3.scaleLinear().domain([first, NOW + 1]).range([labelW, W - yrsW]);
    var H = top + hist.length * rowH + 6;
    var svg = d3.select(box).append("svg").attr("width", W).attr("height", H);
    var span = NOW + 1 - first, step = span > 120 ? 25 : span > 60 ? 10 : 5;
    var ticks = d3.range(Math.ceil(first / step) * step, NOW + 1, step);
    var ax = svg.append("g").attr("class", "axis");
    ax.selectAll("line").data(ticks).join("line").attr("x1", x).attr("x2", x).attr("y1", top - 6).attr("y2", H);
    ax.selectAll("text").data(ticks).join("text").attr("x", x).attr("y", top - 10).attr("text-anchor", "middle").text(String);
    var row = svg.selectAll("g.h-row").data(hist).join("g").attr("class", "h-row").attr("transform", function (d, i) { return "translate(0," + (top + i * rowH) + ")"; });
    row.append("text").attr("class", function (d) { return "h-name" + (d.acting === "yes" ? " h-acting" : ""); }).attr("x", 27).attr("y", rowH / 2).attr("dy", "0.35em")
      .text(function (d) { var n = d.name + (d.acting === "yes" ? " (acting)" : ""); var max = narrow ? 18 : 30; return n.length > max ? n.slice(0, max - 1) + "…" : n; });
    U.svgFlag(row, function (d) { return d.display_nationality ? "" : d.nationality; }, 0, rowH / 2 - 6);
    row.append("rect").attr("class", "h-bar").attr("x", function (d) { return x(+d.start); }).attr("y", 5).attr("height", rowH - 10).attr("rx", 3)
      .attr("width", function (d) { var e = d.end ? +d.end : NOW + 1; return Math.max(3, x(e === +d.start ? e + 0.4 : e) - x(+d.start)); })
      .style("fill", function (d) { return grpColor(d.regional_group); }).style("opacity", function (d) { return d.acting === "yes" ? 0.55 : 1; });
    row.append("text").attr("class", "h-years").attr("x", W - yrsW + 8).attr("y", rowH / 2).attr("dy", "0.35em")
      .text(function (d) { return d.end ? (d.start === d.end ? d.start : d.start + "–" + String(d.end).slice(2)) : d.start + "–"; });
    var hit = row.append("rect").attr("class", "hit").attr("x", 0).attr("y", 0).attr("width", W).attr("height", rowH).attr("tabindex", 0)
      .attr("aria-label", function (d) { return d.name + ", " + natLabel(d) + ", " + d.start + " to " + (d.end || "now"); });
    U.bindTip(hit, function (d) {
      var l = [{ text: d.name + (d.acting === "yes" ? " (acting)" : ""), cls: "tt-value", flag: d.display_nationality ? null : d.nationality },
        { text: natLabel(d) + " · " + U.GROUP_SHORT[d.regional_group] }, { text: d.start + " to " + (d.end || "now") }];
      if (d.note) l.push({ text: d.note, cls: "tt-detail" });
      return l;
    });
  }

  function moneyBlock(acr, fin) {
    var s = el("div", { "class": "dlg-section" });
    var h4 = el("h4"); h4.appendChild(el("i", { "class": "ico huma-fund", "aria-hidden": "true" })); h4.appendChild(document.createTextNode("Money in each year"));
    s.appendChild(h4);
    var last = fin[fin.length - 1];
    var peak = fin.reduce(function (a, b) { return +b.revenue > +a.revenue ? b : a; });
    var txt = "Revenue of " + fmtMoney(last.revenue) + " in " + last.year + (last.expenses ? ", spending of " + fmtMoney(last.expenses) : "") + ". ";
    if (peak.year !== last.year) txt += "The peak was " + fmtMoney(peak.revenue) + " in " + peak.year + ". ";
    if (last.voluntary_earmarked !== "" && +last.revenue > 0) txt += Math.round(100 * last.voluntary_earmarked / last.revenue) + "% of " + last.year + " revenue was earmarked by donors for specific uses.";
    s.appendChild(el("p", { "class": "sub" }, txt));
    var box = el("div", { "class": "chart", role: "img", "aria-label": "Revenue and spending of " + acr + " by year" });
    s.appendChild(box);
    s.appendChild(el("p", { "class": "card-note" }, "Blue: revenue. Grey: spending. Source: UN System Chief Executives Board (CEB) financial statistics, in US dollars."));
    requestAnimationFrame(function () { drawMoneyLines(box, fin); });
    return s;
  }
  function drawMoneyLines(box, fin) {
    var W = Math.max(300, box.clientWidth || 640), H = 170, m = { l: 52, r: 14, t: 10, b: 24 };
    var x = d3.scaleLinear().domain(d3.extent(fin, function (d) { return +d.year; })).range([m.l, W - m.r]);
    var y = d3.scaleLinear().domain([0, d3.max(fin, function (d) { return Math.max(+d.revenue || 0, +d.expenses || 0); })]).nice(4).range([H - m.b, m.t]);
    var svg = d3.select(box).append("svg").attr("width", W).attr("height", H);
    var g = svg.append("g").attr("class", "axis");
    g.selectAll("line").data(y.ticks(4)).join("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y).attr("y2", y).attr("class", "gridline").style("stroke", "var(--grid)");
    g.selectAll("text.yl").data(y.ticks(4)).join("text").attr("class", "yl").attr("x", m.l - 6).attr("y", y).attr("dy", "0.35em").attr("text-anchor", "end").style("font-size", "11.5px").style("fill", "var(--axis)").text(fmtMoneyShort);
    var xt = fin.length > 8 ? fin.filter(function (d, i) { return i % 2 === 0; }) : fin;
    g.selectAll("text.xl").data(xt).join("text").attr("class", "xl").attr("x", function (d) { return x(+d.year); }).attr("y", H - 6).attr("text-anchor", "middle").style("font-size", "11.5px").style("fill", "var(--axis)").text(function (d) { return d.year; });
    var lx = d3.line().defined(function (d) { return d.expenses !== ""; }).x(function (d) { return x(+d.year); }).y(function (d) { return y(+d.expenses); });
    var lr = d3.line().defined(function (d) { return d.revenue !== ""; }).x(function (d) { return x(+d.year); }).y(function (d) { return y(+d.revenue); });
    svg.append("path").attr("d", lx(fin)).style("fill", "none").style("stroke", "var(--baseline)").style("stroke-width", 2).style("stroke-dasharray", "4 3");
    svg.append("path").attr("d", lr(fin)).style("fill", "none").style("stroke", "var(--mark)").style("stroke-width", 2.5);
    var hit = svg.selectAll("rect.hit").data(fin).join("rect").attr("class", "hit").attr("x", function (d) { return x(+d.year) - 12; }).attr("y", m.t).attr("width", 24).attr("height", H - m.t - m.b);
    U.bindTip(hit, function (d) { return [{ text: d.year, cls: "tt-value" }, { text: "Revenue: " + fmtMoney(d.revenue) }, { text: "Spending: " + (d.expenses ? fmtMoney(d.expenses) : "n/a") }]; });
  }

  function seniorStats(g) {
    var senior = +g.UG + +g.D2 + +g.D1;
    var prof = senior + +g.P5 + +g.P4 + +g.P3 + +g.P2 + +g.P1 + +g.P67;
    return { senior: senior, prof: prof, per100: prof ? 100 * senior / prof : 0, total: +g.total };
  }
  function gradeBlock(acr, g, ctx) {
    var s = el("div", { "class": "dlg-section" });
    var h4 = el("h4"); h4.appendChild(el("i", { "class": "ico huma-group", "aria-hidden": "true" })); h4.appendChild(document.createTextNode("Senior posts in " + g.year));
    s.appendChild(h4);
    var st = seniorStats(g);
    var line = el("div", { "class": "stat-line" });
    [[g.UG, "at Under- or Assistant Secretary-General level"], [g.D2, "D-2 directors"], [g.D1, "D-1 directors"], [Number(g.total).toLocaleString("en-GB"), "staff in total"]]
      .forEach(function (x) { var sp = el("span"); sp.appendChild(el("strong", null, String(x[0]))); sp.appendChild(document.createTextNode(x[1])); line.appendChild(sp); });
    s.appendChild(line);
    s.appendChild(el("p", { "class": "sub" }, "That is " + st.per100.toFixed(1) + " senior posts for every 100 international professional staff. The median across the UN system is " + ctx.medianPer100.toFixed(1) + "."));
    s.appendChild(el("p", { "class": "card-note" }, "Source: CEB human resources statistics, staff on contracts of one year or more at 31 December. The CEB groups Under- and Assistant Secretaries-General together as ungraded posts."));
    return s;
  }

  /* ---------------------------------------------------------------- power over time (map, area chart, head-years) */
  var BINS = [
    { key: "1", label: "1 head", color: "var(--ramp-2)" },
    { key: "2", label: "2 heads", color: "var(--ramp-4)" },
    { key: "3", label: "3 to 5", color: "var(--ramp-5)" },
    { key: "6", label: "6 or more", color: "var(--ramp-perm)" },
    { key: "0", label: "None", color: "var(--map-never)" }
  ];
  function binOf(n) { return !n ? "0" : n >= 6 ? "6" : n >= 3 ? "3" : String(n); }

  function power(ctx, opts) {
    var hist = ctx.hist.filter(function (h) { return h.page === ctx.page; });
    var Y0 = opts.from || 1946, state = { year: NOW, timer: null };
    var slider = document.getElementById("power-year"), big = document.getElementById("power-year-big"), play = document.getElementById("power-play");
    slider.min = Y0; slider.max = NOW; slider.value = NOW;
    var lg = document.getElementById("power-legend"); lg.replaceChildren();
    BINS.forEach(function (b) { var k = el("span", { "class": "key" }); var s = el("span", { "class": "swatch" }); s.style.background = b.color; k.appendChild(s); k.appendChild(document.createTextNode(b.label)); lg.appendChild(k); });

    // yearly shares by regional group
    var series = d3.range(Y0, NOW + 1).map(function (y) {
      var hs = headsInYear(hist, y); var o = { year: y, n: hs.length };
      GRP_ORDER.forEach(function (g) { o[g] = hs.filter(function (h) { return h.regional_group === g; }).length; });
      return o;
    });

    var mapNode = document.getElementById("power-map"), areaNode = document.getElementById("power-area");
    var mapSvg, paths, byNum = {};
    ctx.countries.forEach(function (c) { if (c.iso_numeric && c.status !== "Former Member State") byNum[c.iso_numeric] = c; });

    function drawMap() {
      mapNode.replaceChildren();
      var width = Math.max(300, mapNode.clientWidth);
      var feats = topojson.feature(ctx.world, ctx.world.objects.countries).features.filter(function (f) { return f.id !== "010"; });
      var proj = d3.geoEqualEarth().fitWidth(width, { type: "FeatureCollection", features: feats });
      var path = d3.geoPath(proj); var b = path.bounds({ type: "FeatureCollection", features: feats });
      mapSvg = d3.select(mapNode).append("svg").attr("width", width).attr("height", Math.ceil(b[1][1]) + 2).attr("aria-hidden", "true");
      paths = mapSvg.append("g").selectAll("path").data(feats).join("path").attr("class", function (f) { return "country" + (byNum[U.featureId(f)] ? "" : " no-member"); }).attr("d", path)
        .on("pointerenter pointermove", function (evt, f) {
          var c = byNum[U.featureId(f)];
          if (!c) { U.showTip(evt, [{ text: f.properties.name, cls: "tt-value" }]); return; }
          var list = headsInYear(hist, state.year).filter(function (h) { return h.nationality === c.member_state; });
          var lines = [{ text: short(c.member_state), cls: "tt-value", flag: c.member_state }, { text: (list.length ? list.length + (list.length === 1 ? " head" : " heads") : "No heads") + " in " + state.year }];
          list.forEach(function (h) { lines.push({ text: h.acronym + ": " + h.name + (h.display_nationality ? " (" + h.display_nationality + ")" : ""), cls: "tt-detail" }); });
          U.showTip(evt, lines);
        }).on("pointerleave", U.hideTip);
      paint();
    }
    function paint() {
      var hs = headsInYear(hist, state.year), byNat = {};
      hs.forEach(function (h) { byNat[h.nationality] = (byNat[h.nationality] || 0) + 1; });
      if (paths) paths.style("fill", function (f) {
        var c = byNum[U.featureId(f)]; if (!c) return "var(--map-none)";
        var bin = binOf(byNat[c.member_state] || 0); return BINS.filter(function (x) { return x.key === bin; })[0].color;
      });
      big.textContent = state.year; slider.value = state.year;
      slider.setAttribute("aria-valuetext", String(state.year));
      // caption
      var n = hs.length, g = {}; hs.forEach(function (h) { g[h.regional_group] = (g[h.regional_group] || 0) + 1; });
      var weog = g["Western European and Other States"] || 0;
      var tops = Object.keys(byNat).map(function (k) { return [k, byNat[k]]; }).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); });
      var lead = tops.slice(0, 3).filter(function (t) { return t[1] >= 2; }).map(function (t) {
        var nm = t[0] === "United States of America" ? "the United States" : t[0] === "United Kingdom of Great Britain and Northern Ireland" ? "the United Kingdom" : (t[0] === "Russian Federation" && state.year < 1992 ? "the Soviet Union" : short(t[0]));
        return nm + " " + t[1];
      });
      var cap = document.getElementById("power-caption"); cap.replaceChildren();
      cap.appendChild(document.createTextNode("In " + state.year + ", " + n + " of the " + (ctx.page === "agencies" ? "entities" : "offices") + " in this list had a head. "));
      var sEl = el("strong", null, weog + " (" + (n ? Math.round(100 * weog / n) : 0) + "%)"); cap.appendChild(document.createTextNode("Nationals of Western Europe and Others led ")); cap.appendChild(sEl); cap.appendChild(document.createTextNode(". "));
      if (lead.length) cap.appendChild(document.createTextNode("Most heads: " + lead.join(", ") + "."));
      if (line) line.attr("x1", xA(state.year)).attr("x2", xA(state.year));
    }
    var xA, line;
    function drawArea() {
      areaNode.replaceChildren();
      var W = Math.max(300, areaNode.clientWidth), H = 230, m = { l: 40, r: 10, t: 8, b: 26 };
      xA = d3.scaleLinear().domain([Y0, NOW]).range([m.l, W - m.r]);
      var y = d3.scaleLinear().domain([0, 1]).range([H - m.b, m.t]);
      var norm = series.map(function (d) { var o = { year: d.year }; GRP_ORDER.forEach(function (g) { o[g] = d.n ? d[g] / d.n : 0; }); return o; });
      var stack = d3.stack().keys(GRP_ORDER)(norm);
      var svg = d3.select(areaNode).append("svg").attr("width", W).attr("height", H);
      var area = d3.area().x(function (d) { return xA(d.data.year); }).y0(function (d) { return y(d[0]); }).y1(function (d) { return y(d[1]); }).curve(d3.curveMonotoneX);
      svg.selectAll("path.layer").data(stack).join("path").attr("class", "layer").attr("d", area).style("fill", function (d) { return grpColor(d.key); });
      var ax = svg.append("g").attr("class", "axis");
      var yt = [0, 0.25, 0.5, 0.75, 1];
      ax.selectAll("text.y").data(yt).join("text").attr("class", "y").attr("x", m.l - 6).attr("y", y).attr("dy", "0.35em").attr("text-anchor", "end").text(function (d) { return Math.round(d * 100) + "%"; });
      var xt = d3.range(Math.ceil(Y0 / 10) * 10, NOW + 1, W < 520 ? 20 : 10);
      ax.selectAll("text.x").data(xt).join("text").attr("class", "x").attr("x", xA).attr("y", H - 6).attr("text-anchor", "middle").text(String);
      // label the Western Europe band where it is widest
      var wl = stack[0], at = wl[Math.min(wl.length - 1, 6)];
      svg.append("text").attr("class", "lbl").attr("x", m.l + 10).attr("y", y((at[0] + at[1]) / 2)).attr("dy", "0.35em").attr("text-anchor", "start").text(W < 420 ? "W. Europe and Others" : "Western Europe and Others");
      line = svg.append("line").attr("class", "yr-line").attr("y1", m.t).attr("y2", H - m.b).attr("x1", xA(state.year)).attr("x2", xA(state.year));
      var hit = svg.selectAll("rect.hit").data(series).join("rect").attr("class", "hit clickable").attr("x", function (d) { return xA(d.year) - (xA(Y0 + 1) - xA(Y0)) / 2; }).attr("y", m.t)
        .attr("width", Math.max(2, xA(Y0 + 1) - xA(Y0))).attr("height", H - m.t - m.b);
      U.bindTip(hit, function (d) {
        var l = [{ text: String(d.year), cls: "tt-value" }, { text: d.n + " heads" }];
        GRP_ORDER.forEach(function (g) { if (d[g]) l.push({ text: U.GROUP_SHORT[g] + ": " + d[g] + " (" + Math.round(100 * d[g] / d.n) + "%)", cls: "tt-detail" }); });
        return l;
      });
      hit.on("click", function (evt, d) { stop(); state.year = d.year; paint(); });
      var lg2 = document.getElementById("power-area-legend"); lg2.replaceChildren();
      GRP_ORDER.forEach(function (g) { var sp = el("span"); var i = el("i"); i.style.background = grpColor(g); sp.appendChild(i); sp.appendChild(document.createTextNode(U.GROUP_SHORT[g])); lg2.appendChild(sp); });
    }

    // head-years by country since Y0
    function drawYears() {
      var ny = {};
      d3.range(Y0, NOW + 1).forEach(function (y) { headsInYear(hist, y).forEach(function (h) { var k = h.display_nationality || h.nationality; ny[k] = (ny[k] || 0) + 1; }); });
      var data = Object.keys(ny).map(function (k) { return { c: k, n: ny[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 12);
      var totalY = d3.sum(Object.keys(ny), function (k) { return ny[k]; });
      U.hbar("power-years", data, {
        label: function (d) { return short(d.c); }, flag: function (d) { return d.c === "Soviet Union" || d.c === "Yugoslavia" || d.c === "Czechoslovakia" ? null : d.c; },
        value: function (d) { return d.n; }, valueText: function (d) { return d.n + " (" + Math.round(100 * d.n / totalY) + "%)"; }, valueW: 78,
        tip: function (d) { return [{ text: short(d.c), cls: "tt-value" }, { text: d.n + " years in charge of an entity, " + Y0 + " to " + NOW }, { text: Math.round(100 * d.n / totalY) + "% of all head-years", cls: "tt-detail" }]; }
      });
    }

    function stop() { if (state.timer) { clearInterval(state.timer); state.timer = null; play.setAttribute("aria-pressed", "false"); play.querySelector("span").textContent = "Play"; } }
    play.addEventListener("click", function () {
      if (state.timer) { stop(); return; }
      if (state.year >= NOW) state.year = Y0;
      play.setAttribute("aria-pressed", "true"); play.querySelector("span").textContent = "Pause";
      state.timer = setInterval(function () { state.year++; paint(); if (state.year >= NOW) stop(); }, 140);
    });
    slider.addEventListener("input", function () { stop(); state.year = +slider.value; paint(); });

    function drawAll() { drawArea(); drawMap(); drawYears(); }
    drawAll();
    U.onResize(drawAll);
  }

  /* ---------------------------------------------------------------- budgets: 2025 ranking with funding mix, and sparklines */
  function moneyRank(nodeId, finance, names, highlight) {
    var rows = Object.keys(finance).map(function (k) { var a = finance[k]; var l = a[a.length - 1]; return { k: k, d: l, name: names[k] || k }; })
      .filter(function (r) { return +r.d.year === 2025 && r.d.assessed !== ""; })
      .sort(function (a, b) { return b.d.revenue - a.d.revenue; });
    var node = document.getElementById(nodeId); node.replaceChildren();
    var W = Math.max(300, node.clientWidth), labelW = W < 520 ? 104 : 150, valW = 70, rowH = 26;
    var x = d3.scaleLinear().domain([0, d3.max(rows, function (r) { return +r.d.revenue; })]).range([0, W - labelW - valW]);
    var svg = d3.select(node).append("svg").attr("width", W).attr("height", rows.length * rowH + 4);
    var g = svg.selectAll("g").data(rows).join("g").attr("transform", function (d, i) { return "translate(" + labelW + "," + (i * rowH + 2) + ")"; });
    g.append("text").attr("class", function (d) { return "row-label" + (highlight && highlight.indexOf(d.k) >= 0 ? " is-hl" : ""); }).attr("x", -8).attr("y", rowH / 2).attr("dy", "0.35em").attr("text-anchor", "end").text(function (d) { return d.k; });
    var keys = [["assessed", "seg-assessed"], ["voluntary_core", "seg-core"], ["voluntary_earmarked", "seg-earmarked"], ["other", "seg-other"]];
    g.each(function (d) {
      var gg = d3.select(this), x0 = 0;
      keys.forEach(function (k) { var v = Math.max(0, +d.d[k[0]] || 0); gg.append("rect").attr("class", k[1]).attr("x", x(x0)).attr("y", 4).attr("height", rowH - 8).attr("width", Math.max(0, x(x0 + v) - x(x0))); x0 += v; });
    });
    g.append("text").attr("class", "value-label").attr("x", function (d) { return x(+d.d.revenue) + 6; }).attr("y", rowH / 2).attr("dy", "0.35em").text(function (d) { return fmtMoneyShort(d.d.revenue); });
    var hit = g.append("rect").attr("class", "hit").attr("x", -labelW).attr("y", 0).attr("width", W).attr("height", rowH).attr("tabindex", 0).attr("aria-label", function (d) { return d.k + ": " + fmtMoney(d.d.revenue); });
    U.bindTip(hit, function (d) {
      var t = +d.d.revenue; function pc(v) { return Math.round(100 * (+v || 0) / t) + "%"; }
      return [{ text: d.name, cls: "tt-value" }, { text: "2025 revenue: " + fmtMoney(t) },
        { text: "Assessed: " + pc(d.d.assessed) + " · Core: " + pc(d.d.voluntary_core), cls: "tt-detail" },
        { text: "Earmarked: " + pc(d.d.voluntary_earmarked) + " · Other: " + pc(d.d.other), cls: "tt-detail" }];
    });
  }
  function sparkGrid(nodeId, finance, names, order) {
    var node = document.getElementById(nodeId); node.replaceChildren();
    var keys = order || Object.keys(finance).sort(function (a, b) { var A = finance[a], B = finance[b]; return B[B.length - 1].revenue - A[A.length - 1].revenue; });
    keys.forEach(function (k) {
      var a = finance[k]; if (!a || a.length < 3) return;
      while (a.length > 3 && +a[0].revenue < 0.25 * +a[1].revenue) a = a.slice(1); // drop a first year that reflects a change in reporting
      var l = a[a.length - 1], f = a[0];
      var peak = a.reduce(function (p, d) { return +d.revenue > +p.revenue ? d : p; });
      var card = el("div", { "class": "spark" });
      var top = el("div", { "class": "s-top" });
      if (names[k] && names[k].logo !== undefined) top.appendChild(logoTile(k, names[k].logo));
      top.appendChild(el("span", { "class": "s-acr" }, k));
      top.appendChild(el("span", { "class": "s-val" }, fmtMoneyShort(l.revenue)));
      card.appendChild(top);
      var ch = Math.round(100 * (l.revenue - f.revenue) / Math.max(1, f.revenue));
      var sub = el("p", { "class": "s-sub" });
      var span = el("span", { "class": ch >= 0 ? "s-up" : "s-down" }, (ch >= 0 ? "+" : "") + ch + "%");
      sub.appendChild(span); sub.appendChild(document.createTextNode(" since " + f.year + (peak.year !== l.year ? " · peak " + fmtMoneyShort(peak.revenue) + " in " + peak.year : " · at its peak")));
      card.appendChild(sub);
      var svgEl = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svgEl.setAttribute("viewBox", "0 0 200 46"); svgEl.setAttribute("preserveAspectRatio", "none");
      var sx = d3.scaleLinear().domain([2011, 2025]).range([2, 198]);
      var sy = d3.scaleLinear().domain([0, d3.max(a, function (d) { return +d.revenue; })]).range([44, 3]);
      var s = d3.select(svgEl);
      s.append("path").attr("class", "s-area").attr("d", d3.area().x(function (d) { return sx(+d.year); }).y0(44).y1(function (d) { return sy(+d.revenue); })(a));
      s.append("path").attr("class", "s-line").attr("vector-effect", "non-scaling-stroke").attr("d", d3.line().x(function (d) { return sx(+d.year); }).y(function (d) { return sy(+d.revenue); })(a));
      card.appendChild(svgEl);
      card.setAttribute("title", (names[k] ? names[k].name : k) + ": " + a.map(function (d) { return d.year + " " + fmtMoneyShort(d.revenue); }).join(", "));
      node.appendChild(card);
    });
  }

  /* ---------------------------------------------------------------- senior posts chart */
  function seniorChart(nodeId, grades, highlight, minProf) {
    var rows = Object.keys(grades).map(function (k) { var st = seniorStats(grades[k]); st.k = k; st.g = grades[k]; return st; })
      .filter(function (r) { return r.prof >= (minProf || 40); })
      .sort(function (a, b) { return b.per100 - a.per100; });
    U.hbar(nodeId, rows, {
      label: function (d) { return d.k; }, value: function (d) { return d.per100; }, valueW: 132,
      valueText: function (d) { return d.per100.toFixed(1) + " per 100 (" + d.senior + ")"; },
      tip: function (d) {
        return [{ text: d.k, cls: "tt-value" }, { text: d.senior + " senior posts out of " + d.prof + " international professional and higher staff" },
          { text: "Ungraded (USG/ASG): " + d.g.UG + " · D-2: " + d.g.D2 + " · D-1: " + d.g.D1, cls: "tt-detail" },
          { text: "All staff: " + Number(d.g.total).toLocaleString("en-GB"), cls: "tt-detail" }];
      }
    });
    if (highlight) d3.select("#" + nodeId).selectAll("g.r").each(function (d) { if (highlight.indexOf(d.k) >= 0) { d3.select(this).select(".bar").classed("is-hl", true); d3.select(this).select(".row-label").classed("is-hl", true); } });
    var vals = rows.map(function (r) { return r.per100; }).sort(d3.ascending);
    return d3.median(vals);
  }

  return { logoTile: logoTile, historyBlock: historyBlock, power: power, moneyRank: moneyRank, sparkGrid: sparkGrid, seniorChart: seniorChart, seniorStats: seniorStats, headsInYear: headsInYear, grpColor: grpColor, GRP_ORDER: GRP_ORDER, fmtMoney: fmtMoney, fmtMoneyShort: fmtMoneyShort, NOW: NOW };
})();

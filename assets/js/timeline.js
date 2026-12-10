/* UN Leadership by Country: how the UN system grew, 1865 to today (time-lapse). */
(function () {
  "use strict";
  var U = window.UNL, X = window.UNLX, el = U.el;
  var NOW = 2026, Y0 = 1860;
  var LANES = [
    ["Specialized Agencies", "Specialized agencies", "var(--ramp-perm)"],
    ["Funds and Programmes", "Funds and programmes", "var(--ramp-3)"],
    ["Other Entities", "Other entities", "var(--ramp-2)"],
    ["Other Bodies", "Other entities", "var(--ramp-2)"],
    ["Related Organizations", "Related organizations", "var(--grp-ee)"],
    ["Research and Training", "Research and training", "var(--grp-ap)"],
    ["Regional Commissions", "Regional commissions", "var(--grp-af)"],
    ["secretariat", "Secretariat departments and offices", "var(--grp-lac)"]
  ];
  var MARKS = [[1919, "League of Nations"], [1945, "UN Charter"], [1991, "End of the Cold War"]];
  var state = { year: NOW, timer: null, show: "agencies" };

  function laneOf(r) { return r.page === "secretariat" ? "secretariat" : r.group; }
  function laneInfo(k) { return LANES.filter(function (l) { return l[0] === k; })[0]; }
  function events(p) {
    return (p.roots || "").split(";").map(function (e) { var i = e.indexOf(":"); return i < 0 ? null : { y: parseInt(e, 10), t: e.slice(i + 1) }; }).filter(function (e) { return e && e.y > 0; });
  }

  Promise.all([d3.csv(U.data("un_entity_heads.csv")), d3.csv(U.data("entity_profiles.csv")), d3.csv(U.data("countries.csv"))]).then(function (res) {
    var heads = {}; res[0].forEach(function (r) { heads[r.acronym] = r; });
    U.registerCountries(res[2]);
    var items = res[1].map(function (p) {
      var h = heads[p.acronym] || {}; var ev = events(p);
      var first = ev.length ? Math.min.apply(null, ev.map(function (e) { return e.y; }).concat([+p.founded])) : +p.founded;
      return { acr: p.acronym, name: h.name || p.acronym, page: p.page, lane: laneOf({ page: p.page, group: h.group }), founded: +p.founded, joined: +p.joined_un, first: first, hq: p.hq, ev: ev, logo: p.logo, head: h };
    });

    // headline numbers
    var ag = items.filter(function (d) { return d.page === "agencies"; });
    document.getElementById("t-oldest").textContent = d3.min(ag, function (d) { return d.founded; });
    document.getElementById("t-1946").textContent = ag.filter(function (d) { return d.founded <= 1946; }).length;
    document.getElementById("t-since90").textContent = ag.filter(function (d) { return d.founded >= 1990; }).length;
    document.getElementById("t-roots").textContent = ag.filter(function (d) { return d.first < d.founded; }).length;

    var slider = document.getElementById("tl-year"), big = document.getElementById("tl-year-big"), play = document.getElementById("tl-play");
    slider.min = Y0; slider.max = NOW; slider.value = NOW;

    var rowsSel, headLine, countLine, xS, countX, countY;
    function visible() { return items.filter(function (d) { return state.show === "both" || d.page === state.show; }); }

    function draw() {
      var node = document.getElementById("tl-chart"); node.replaceChildren();
      var list = visible();
      var W = Math.max(320, node.clientWidth), narrow = W < 640;
      var labelW = narrow ? 92 : 132, rowH = narrow ? 17 : 18, laneGap = 30, top = 30;
      xS = d3.scaleLinear().domain([Y0, NOW + 1]).range([labelW, W - 12]);
      // group rows by lane, sort by founding year
      var lanes = [], seen = {};
      LANES.forEach(function (l) { var key = l[1]; if (seen[key]) return; seen[key] = 1; var rows = list.filter(function (d) { var li = laneInfo(d.lane); return li && li[1] === key; }).sort(function (a, b) { return a.founded - b.founded || a.acr.localeCompare(b.acr); }); if (rows.length) lanes.push({ name: key, color: l[2], rows: rows }); });
      var y = top, layout = [];
      lanes.forEach(function (l) { l.y = y; y += 22; l.rows.forEach(function (d) { d.y = y; y += rowH; layout.push(d); }); y += laneGap - 10; });
      var H = y + 4;
      var svg = d3.select(node).append("svg").attr("width", W).attr("height", H);
      var ax = svg.append("g").attr("class", "axis");
      var ticks = d3.range(1870, NOW + 1, narrow ? 30 : 10);
      ax.selectAll("line").data(ticks).join("line").attr("x1", xS).attr("x2", xS).attr("y1", top - 8).attr("y2", H).style("stroke", "var(--grid)");
      ax.selectAll("text").data(ticks).join("text").attr("x", xS).attr("y", top - 14).attr("text-anchor", "middle").text(String);
      var mk = svg.append("g");
      MARKS.forEach(function (m) {
        mk.append("line").attr("x1", xS(m[0])).attr("x2", xS(m[0])).attr("y1", top - 8).attr("y2", H).style("stroke", "var(--baseline)").style("stroke-dasharray", "2 3");
      });
      var lg = svg.selectAll("g.lane").data(lanes).join("g").attr("class", "lane");
      lg.append("text").attr("class", "lane-label").attr("x", 0).attr("y", function (l) { return l.y + 12; }).text(function (l) { return l.name + " (" + l.rows.length + ")"; });
      rowsSel = svg.selectAll("g.tl-row").data(layout).join("g").attr("class", "tl-row").attr("transform", function (d) { return "translate(0," + d.y + ")"; });
      rowsSel.append("text").attr("class", "tl-name").attr("x", labelW - 8).attr("y", rowH / 2).attr("dy", "0.35em").attr("text-anchor", "end").text(function (d) { return d.acr; });
      rowsSel.append("line").attr("class", "tl-root").attr("x1", function (d) { return xS(d.first); }).attr("x2", function (d) { return xS(d.founded); }).attr("y1", rowH / 2).attr("y2", rowH / 2)
        .style("stroke", function (d) { return laneColor(d); }).style("display", function (d) { return d.first < d.founded ? null : "none"; });
      rowsSel.append("rect").attr("class", "tl-bar").attr("x", function (d) { return xS(d.founded); }).attr("y", 4).attr("height", rowH - 8).attr("rx", 2)
        .attr("width", function (d) { return Math.max(2, xS(NOW + 1) - xS(d.founded)); }).style("fill", function (d) { return laneColor(d); });
      rowsSel.each(function (d) {
        var g = d3.select(this);
        d.ev.forEach(function (e) { if (e.y >= d.first) g.append("circle").attr("class", "tl-ev").attr("cx", xS(e.y)).attr("cy", rowH / 2).attr("r", 3.2).style("fill", laneColor(d)); });
      });
      var hit = rowsSel.append("rect").attr("class", "hit clickable").attr("x", 0).attr("y", 0).attr("width", W).attr("height", rowH).attr("tabindex", 0)
        .attr("aria-label", function (d) { return d.acr + ", " + d.name + ", founded " + d.founded; });
      U.bindTip(hit, function (d) {
        var l = [{ text: d.acr + ": " + d.name, cls: "tt-value" }, { text: (d.first < d.founded ? "Roots in " + d.first + " · " : "") + "Founded " + d.founded + (d.hq ? " · " + d.hq : "") }];
        d.ev.slice(0, 5).forEach(function (e) { l.push({ text: e.y + ": " + e.t, cls: "tt-detail" }); });
        return l;
      });
      hit.on("click keydown", function (evt, d) { if (evt.type === "keydown" && evt.key !== "Enter" && evt.key !== " ") return; evt.preventDefault(); openItem(d); });
      headLine = svg.append("line").attr("class", "playhead").attr("y1", top - 8).attr("y2", H);
      var lb = svg.append("g").attr("class", "marks-labels");
      MARKS.forEach(function (m) { lb.append("text").attr("x", xS(m[0]) + 4).attr("y", H - 4).style("font-size", "11px").style("fill", "var(--text-muted)").text(narrow ? "" : m[1]); });
      drawCount(list);
      paint();
    }
    function laneColor(d) { var l = laneInfo(d.lane); return l ? l[2] : "var(--mark)"; }

    function drawCount(list) {
      var node = document.getElementById("tl-count"); node.replaceChildren();
      var W = Math.max(320, node.clientWidth), H = 120, m = { l: 34, r: 12, t: 8, b: 22 };
      countX = d3.scaleLinear().domain([Y0, NOW]).range([m.l, W - m.r]);
      var data = d3.range(Y0, NOW + 1).map(function (y) { return { y: y, n: list.filter(function (d) { return d.founded <= y; }).length }; });
      countY = d3.scaleLinear().domain([0, list.length]).nice(4).range([H - m.b, m.t]);
      var svg = d3.select(node).append("svg").attr("width", W).attr("height", H);
      var ax = svg.append("g").attr("class", "axis");
      ax.selectAll("line").data(countY.ticks(4)).join("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", countY).attr("y2", countY).style("stroke", "var(--grid)");
      ax.selectAll("text.y").data(countY.ticks(4)).join("text").attr("class", "y").attr("x", m.l - 6).attr("y", countY).attr("dy", "0.35em").attr("text-anchor", "end").text(String);
      ax.selectAll("text.x").data(d3.range(1880, NOW + 1, W < 640 ? 40 : 20)).join("text").attr("class", "x").attr("x", countX).attr("y", H - 5).attr("text-anchor", "middle").text(String);
      svg.append("path").datum(data).attr("d", d3.area().curve(d3.curveStepAfter).x(function (d) { return countX(d.y); }).y0(H - m.b).y1(function (d) { return countY(d.n); })).style("fill", "var(--mark)").style("opacity", 0.18);
      svg.append("path").datum(data).attr("d", d3.line().curve(d3.curveStepAfter).x(function (d) { return countX(d.y); }).y(function (d) { return countY(d.n); })).style("fill", "none").style("stroke", "var(--mark)").style("stroke-width", 2);
      countLine = svg.append("line").attr("class", "playhead").attr("y1", m.t).attr("y2", H - m.b);
      var hit = svg.selectAll("rect.hit").data(data).join("rect").attr("class", "hit clickable").attr("x", function (d) { return countX(d.y) - 2; }).attr("width", Math.max(2, countX(Y0 + 1) - countX(Y0))).attr("y", m.t).attr("height", H - m.t - m.b);
      U.bindTip(hit, function (d) { return [{ text: String(d.y), cls: "tt-value" }, { text: d.n + " in existence" }]; });
      hit.on("click", function (evt, d) { stop(); state.year = d.y; paint(); });
      document.getElementById("tl-count").setAttribute("data-n", list.length);
    }

    function paint() {
      var y = state.year;
      big.textContent = y; slider.value = y; slider.setAttribute("aria-valuetext", String(y));
      if (headLine) headLine.attr("x1", xS(Math.min(y + 0.5, NOW + 1))).attr("x2", xS(Math.min(y + 0.5, NOW + 1)));
      if (countLine) countLine.attr("x1", countX(y)).attr("x2", countX(y));
      if (rowsSel) {
        rowsSel.classed("is-future", function (d) { return d.first > y; }).classed("is-new", function (d) { return d.founded === y; });
        rowsSel.select(".tl-bar").attr("width", function (d) { return d.founded > y ? 0 : Math.max(2, xS(Math.min(y + 1, NOW + 1)) - xS(d.founded)); });
        rowsSel.select(".tl-root").attr("x2", function (d) { return xS(Math.min(d.founded, Math.max(d.first, y + 1))); });
      }
      var list = visible();
      var n = list.filter(function (d) { return d.founded <= y; }).length;
      document.getElementById("tl-n").textContent = n;
      // events up to this year: the latest four
      var evs = [];
      list.forEach(function (d) { d.ev.forEach(function (e) { if (e.y <= y) evs.push({ y: e.y, t: e.t, acr: d.acr }); }); });
      evs.sort(function (a, b) { return b.y - a.y; });
      var ul = document.getElementById("tl-events"); ul.replaceChildren();
      evs.slice(0, 4).forEach(function (e) { var li = el("li"); li.appendChild(el("strong", null, e.y + " · " + e.acr + ": ")); li.appendChild(document.createTextNode(e.t)); ul.appendChild(li); });
    }

    function openItem(d) {
      var body = el("div", { "class": "ent-dialog" });
      var dh = el("div", { "class": "dlg-head" }); dh.appendChild(X.logoTile(d.acr, d.logo, "lg")); dh.appendChild(el("p", { "class": "sub" }, d.name)); body.appendChild(dh);
      body.appendChild(el("p", { "class": "sub" }, (d.first < d.founded ? "Roots go back to " + d.first + " · current form since " + d.founded : "Founded in " + d.founded) + (d.hq ? " · Headquarters: " + d.hq : "") + (d.joined && d.joined !== d.founded ? " · Part of the UN system since " + d.joined : "")));
      var ul = el("ul", { "class": "roots" });
      d.ev.forEach(function (e) { var li = el("li"); li.appendChild(el("strong", null, String(e.y))); li.appendChild(document.createTextNode(e.t)); ul.appendChild(li); });
      body.appendChild(ul);
      if (d.head && d.head.head) {
        var p = el("p", { "class": "sub", style: "margin-top:14px" });
        p.appendChild(document.createTextNode("Today: " + d.head.head + ", " + d.head.head_title + (d.head.nationality ? " (" + U.short(d.head.nationality) + ")" : "") + "."));
        body.appendChild(p);
      }
      var foot = el("div", { "class": "btn-row", style: "margin:0" });
      var a = el("a", { "class": "btn", href: "../" + (d.page === "secretariat" ? "un-secretariat" : "un-agencies") + "/#" + encodeURIComponent(d.acr) });
      a.appendChild(el("i", { "class": "ico huma-leadership", "aria-hidden": "true" })); a.appendChild(document.createTextNode("Every head since it began"));
      foot.appendChild(a);
      U.openModal({ title: d.acr, icon: "huma-calendar", body: body, foot: foot });
    }

    function stop() { if (state.timer) { clearInterval(state.timer); state.timer = null; play.setAttribute("aria-pressed", "false"); play.querySelector("span").textContent = "Play"; } }
    play.addEventListener("click", function () {
      if (state.timer) { stop(); return; }
      if (state.year >= NOW) state.year = Y0;
      play.setAttribute("aria-pressed", "true"); play.querySelector("span").textContent = "Pause";
      state.timer = setInterval(function () { state.year++; paint(); if (state.year >= NOW) stop(); }, 90);
    });
    slider.addEventListener("input", function () { stop(); state.year = +slider.value; paint(); });
    document.querySelectorAll("[data-show]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.show = b.getAttribute("data-show");
        document.querySelectorAll("[data-show]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        draw();
      });
    });
    draw();
    U.onResize(draw);
  }).catch(U.loadError);
})();

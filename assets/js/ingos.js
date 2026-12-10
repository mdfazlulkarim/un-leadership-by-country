/* UN Leadership by Country: the largest international NGOs, plus the ICRC and IFRC. */
(function () {
  "use strict";
  var U = window.UNL, X = window.UNLX, el = U.el, short = U.short;
  var FAM = [
    ["Red Cross and Red Crescent", "var(--grp-lac)"],
    ["French \"without borders\"", "var(--grp-ee)"],
    ["Children and development", "var(--grp-ap)"],
    ["Faith-based", "var(--grp-af)"],
    ["Relief, rights and development", "var(--ramp-3)"],
    ["Refugee councils", "var(--grp-weog)"],
    ["Global South-led", "#3a9d4a"]
  ];
  var WAR = ["ICRC", "IFRC", "MSF", "SCI", "Oxfam", "CARE", "WVI", "IRC", "CRS", "NRC", "DRC", "MC", "PI", "IRW", "CWW", "BRAC", "HI"];
  var NORTH_GROUPS = ["Western European and Other States", "Eastern European States"];
  var SHORTN = { AAI: "ActionAid", CWW: "Concern", WVI: "World Vision", SCI: "Save the Children", PI: "Plan", MC: "Mercy Corps", IRW: "Islamic Relief", SP: "Samaritan's Purse" };
  function shortName(o) { return SHORTN[o.id] || o.id; }
  function famColor(f) { var x = FAM.filter(function (a) { return a[0] === f; })[0]; return x ? x[1] : "var(--grp-other)"; }

  Promise.all([d3.csv(U.data("ingos.csv")), d3.csv(U.data("ingo_links.csv")), d3.csv(U.data("countries.csv")), U.loadAtlas()]).then(function (res) {
    var orgs = res[0], links = res[1], countries = res[2], world = res[3];
    U.registerCountries(countries);
    var byId = {}; orgs.forEach(function (o) { byId[o.id] = o; });
    var cByName = {}; countries.forEach(function (c) { cByName[c.member_state] = c; });

    // tiles
    var withB = orgs.filter(function (o) { return o.budget_usd_m; });
    document.getElementById("t-n").textContent = orgs.length;
    document.getElementById("t-sum").textContent = "$" + (d3.sum(withB, function (o) { return +o.budget_usd_m; }) / 1000).toFixed(0) + " billion";
    document.getElementById("t-sum-label").textContent = "a year between them, in their latest reports (" + withB.length + " of " + orgs.length + " publish a figure)";
    var north = orgs.filter(function (o) { var c = cByName[o.hq_country]; return c && NORTH_GROUPS.indexOf(c.regional_group) >= 0; }).length;
    document.getElementById("t-north").textContent = north + " of " + orgs.length;
    document.getElementById("t-war").textContent = WAR.length + " of " + orgs.length;

    // legend
    var lg = document.getElementById("fam-legend");
    FAM.forEach(function (f) { var sp = el("span"); var i = el("i"); i.style.background = f[1]; sp.appendChild(i); sp.appendChild(document.createTextNode(f[0])); lg.appendChild(sp); });

    function drawFamily() {
      var node = document.getElementById("fam-chart"); node.replaceChildren();
      var W = Math.max(320, node.clientWidth), narrow = W < 640;
      var labelW = narrow ? 0 : 200, laneH = narrow ? 100 : 70, top = narrow ? 40 : 18;
      var fams = FAM.filter(function (f) { return orgs.some(function (o) { return o.family === f[0]; }); });
      var x = d3.scaleLinear().domain([1855, 1995]).range([labelW + 20, W - (narrow ? 118 : 30)]);
      var H = top + fams.length * laneH + 30;
      var svg = d3.select(node).append("svg").attr("width", W).attr("height", H);
      var ax = svg.append("g").attr("class", "axis");
      var ticks = d3.range(1860, 1996, narrow ? 40 : 20);
      ax.selectAll("line").data(ticks).join("line").attr("x1", x).attr("x2", x).attr("y1", top - 6).attr("y2", H - 22).style("stroke", "var(--grid)");
      ax.selectAll("text").data(ticks).join("text").attr("x", x).attr("y", H - 6).attr("text-anchor", "middle").style("font-size", "12px").style("fill", "var(--axis)").text(String);
      var laneY = {}; fams.forEach(function (f, i) { laneY[f[0]] = top + i * laneH + laneH / 2; });
      if (!narrow) svg.selectAll("text.lane").data(fams).join("text").attr("class", "lane").attr("x", 0).attr("y", function (f) { return laneY[f[0]]; }).attr("dy", "0.35em")
        .style("font-size", "13px").style("font-weight", "700").style("fill", "var(--text-primary)").text(function (f) { return f[0]; });
      svg.selectAll("line.lane-rule").data(fams).join("line").attr("class", "lane-rule").attr("x1", labelW).attr("x2", W).attr("y1", function (f) { return laneY[f[0]] + laneH / 2; }).attr("y2", function (f) { return laneY[f[0]] + laneH / 2; }).style("stroke", "var(--grid)");
      // spread dots that share a lane and nearly the same year
      var pos = {};
      fams.forEach(function (f) {
        var list = orgs.filter(function (o) { return o.family === f[0]; }).sort(function (a, b) { return a.founded - b.founded; });
        // stack dots whose labels would collide onto three rows (middle, above, below)
        var OFF = narrow ? [0, -17, 17, -34, 34] : [0, -18, 18], rowsEnd = OFF.map(function () { return -1e9; });
        list.forEach(function (o) {
          var px = x(+o.founded), w = 16 + 6.6 * shortName(o).length, r = 0;
          for (var i = 0; i < OFF.length; i++) { if (px - 9 > rowsEnd[i]) { r = i; break; } r = rowsEnd.indexOf(Math.min.apply(null, rowsEnd)); }
          rowsEnd[r] = px + w; pos[o.id] = { x: px, y: laneY[f[0]] + OFF[r] };
        });
      });
      // links as arcs
      var lk = svg.append("g");
      links.forEach(function (l) {
        var a = pos[l.from], b = pos[l.to]; if (!a || !b) return;
        var mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 26 - Math.abs(a.y - b.y) * 0.15;
        var p = lk.append("path").attr("d", "M" + a.x + "," + a.y + " Q" + mx + "," + my + " " + b.x + "," + b.y).style("fill", "none").style("stroke", "var(--text-muted)").style("stroke-width", 1.6).style("stroke-dasharray", "4 3");
        var hit = lk.append("path").attr("d", p.attr("d")).attr("class", "hit").style("fill", "none").style("stroke", "transparent").style("stroke-width", 12).style("pointer-events", "stroke").attr("tabindex", 0).attr("aria-label", l.note).datum(l);
        U.bindTip(hit, function (d) { return [{ text: byId[d.from].name + " and " + byId[d.to].name, cls: "tt-value" }, { text: d.note }]; });
      });
      var g = svg.selectAll("g.org").data(orgs).join("g").attr("class", "org").attr("transform", function (o) { return "translate(" + pos[o.id].x + "," + pos[o.id].y + ")"; });
      g.append("circle").attr("r", 7).style("fill", function (o) { return famColor(o.family); }).style("stroke", "var(--surface-1)").style("stroke-width", 2);
      g.append("text").attr("x", 10).attr("y", 0).attr("dy", "0.35em").style("font-size", "12px").style("font-weight", "600").style("fill", "var(--text-primary)").style("pointer-events", "none")
        .text(shortName);
      var hit = g.append("circle").attr("class", "hit").attr("r", 12).style("fill", "transparent").attr("tabindex", 0).attr("aria-label", function (o) { return o.name + ", founded " + o.founded; });
      U.bindTip(hit, function (o) { return [{ text: o.name, cls: "tt-value" }, { text: "Founded " + o.founded + " · " + o.hq_city }, { text: o.origin, cls: "tt-detail" }]; });
    }
    var ul = document.getElementById("fam-links");
    links.slice().sort(function (a, b) { return a.year - b.year; }).forEach(function (l) { var li = el("li"); li.appendChild(el("strong", null, l.year + ": ")); li.appendChild(document.createTextNode(l.note + ".")); ul.appendChild(li); });

    function drawMoney() {
      var rows = withB.slice().sort(function (a, b) { return b.budget_usd_m - a.budget_usd_m; });
      U.hbar("ingo-money", rows, {
        label: function (o) { return o.name.length > 26 ? o.id : o.name; }, value: function (o) { return +o.budget_usd_m; }, valueW: 118,
        valueText: function (o) { return X.fmtMoneyShort(o.budget_usd_m) + (o.budget_year ? " (" + o.budget_year + ")" : ""); },
        tip: function (o) {
          var l = [{ text: o.name, cls: "tt-value" }, { text: o.basis + ": " + Number(o.budget_local).toLocaleString("en-GB") + " " + o.currency + (o.budget_year ? " in " + o.budget_year : "") }, { text: "About " + X.fmtMoney(o.budget_usd_m) }];
          if (o.scope) l.push({ text: o.scope, cls: "tt-detail" });
          return l;
        }
      });
      d3.select("#ingo-money").selectAll("g.r .bar").style("fill", function (o) { return famColor(o.family); });
    }

    var BINS = [{ k: 1, label: "1 headquarters", c: "var(--ramp-2)" }, { k: 2, label: "2 to 3", c: "var(--ramp-4)" }, { k: 4, label: "4 or more", c: "var(--ramp-perm)" }, { k: 0, label: "None", c: "var(--map-never)" }];
    function binC(n) { return !n ? BINS[3].c : n >= 4 ? BINS[2].c : n >= 2 ? BINS[1].c : BINS[0].c; }
    var lgm = document.getElementById("hq-legend");
    BINS.forEach(function (b) { var k = el("span", { "class": "key" }); var s = el("span", { "class": "swatch" }); s.style.background = b.c; k.appendChild(s); k.appendChild(document.createTextNode(b.label)); lgm.appendChild(k); });
    var byC = {}; orgs.forEach(function (o) { (byC[o.hq_country] = byC[o.hq_country] || []).push(o); });
    function drawMap() {
      var node = document.getElementById("hq-map"); node.replaceChildren();
      var width = Math.max(300, node.clientWidth);
      var feats = topojson.feature(world, world.objects.countries).features.filter(function (f) { return f.id !== "010"; });
      var proj = d3.geoEqualEarth().fitWidth(width, { type: "FeatureCollection", features: feats });
      var path = d3.geoPath(proj); var b = path.bounds({ type: "FeatureCollection", features: feats });
      var byNum = {}; countries.forEach(function (c) { if (c.iso_numeric && c.status !== "Former Member State") byNum[c.iso_numeric] = c; });
      var svg = d3.select(node).append("svg").attr("width", width).attr("height", Math.ceil(b[1][1]) + 2).attr("aria-hidden", "true");
      svg.append("g").selectAll("path").data(feats).join("path").attr("class", function (f) { return "country" + (byNum[U.featureId(f)] ? "" : " no-member"); }).attr("d", path)
        .style("fill", function (f) { var c = byNum[U.featureId(f)]; return c ? binC((byC[c.member_state] || []).length) : "var(--map-none)"; })
        .on("pointerenter pointermove", function (evt, f) {
          var c = byNum[U.featureId(f)]; if (!c) { U.showTip(evt, [{ text: f.properties.name, cls: "tt-value" }]); return; }
          var list = byC[c.member_state] || [];
          var lines = [{ text: short(c.member_state), cls: "tt-value", flag: c.member_state }, { text: list.length ? list.length + " headquarters" : "None of these organizations" }];
          list.forEach(function (o) { lines.push({ text: o.name + " (" + o.hq_city + ")", cls: "tt-detail" }); });
          U.showTip(evt, lines);
        }).on("pointerleave", U.hideTip);
    }

    // cards
    var grid = document.getElementById("ingo-grid"); grid.replaceChildren();
    orgs.slice().sort(function (a, b) { return a.founded - b.founded; }).forEach(function (o) {
      var c = el("article", { "class": "ingo" });
      var top = el("div", { "class": "i-top" }); top.appendChild(X.logoTile(o.id === "AAI" ? "ActionAid" : o.id, o.logo));
      var nm = el("div"); nm.appendChild(el("div", { "class": "i-name" }, o.name));
      var meta = el("div", { "class": "i-meta" }); meta.appendChild(U.withFlag(o.hq_country, "Founded " + o.founded + " · " + o.hq_city)); nm.appendChild(meta);
      top.appendChild(nm); c.appendChild(top);
      var chip = el("span", { "class": "fam-chip" }, o.family); chip.style.background = famColor(o.family); var cp = el("div"); cp.appendChild(chip); c.appendChild(cp);
      c.appendChild(el("p", null, o.origin + "."));
      var bd = el("div", { "class": "i-budget" });
      if (o.budget_usd_m) {
        bd.appendChild(el("strong", null, "About " + X.fmtMoney(o.budget_usd_m)));
        bd.appendChild(document.createTextNode(" · " + o.basis.toLowerCase() + (o.budget_year ? ", " + o.budget_year : "") + " (" + Number(o.budget_local).toLocaleString("en-GB") + " " + o.currency + "). " + o.scope + ". "));
      } else {
        bd.appendChild(document.createTextNode(o.scope + ". "));
      }
      var a = el("a", { href: o.source_url, target: "_blank", rel: "noopener" }, /wikipedia/.test(o.source_url) ? "Source (Wikipedia)" : "Source"); bd.appendChild(a);
      c.appendChild(bd);
      grid.appendChild(c);
    });

    function drawAll() { drawFamily(); drawMoney(); drawMap(); }
    drawAll();
    U.onResize(drawAll);
  }).catch(U.loadError);
})();

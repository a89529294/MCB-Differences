(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function $(id) { return document.getElementById(id); }

  /* ================= 步驟式示範 ================= */
  var nextBtn = $("next"), prevBtn = $("prev");
  if (nextBtn) {

    // 每個步驟對應一個(誇大後的)晃動幅度 d,0 到 100
    var STEPS = [
      { d: 0,  title: "步驟 1:車身沒有晃動" },
      { d: 18, title: "步驟 2:車身出現很小的晃動" },
      { d: 75, title: "步驟 3:晃動變大" }
    ];
    var STAGE_SWITCH = 40; // 示意用:阻尼片由「變形」進入「滑動」的位置,廠商未公開實際數值

    var TEXT = {
      mcb: [
        ["靜止:彈簧撐著,阻尼片還沒作用",
         "車身沒有晃動時,MCB 就像一根穩固的支撐桿,安靜地撐著車身。"],
        ["第一階段:阻尼片自己微微變形,再彈回來",
         "動作很小時,樹脂材質的阻尼片先變形,同時產生想回復原狀的彈力,晃動被吸收掉一部分。碟形彈簧幾乎沒有縮短,仍然像支撐桿一樣穩穩撐住車身。"],
        ["第二階段:阻尼片在外殼內小幅滑動",
         "動作變大後,阻尼片在外殼內小幅滑動,把晃動的能量轉成微量的熱散掉。這一段不需要等油流動,碟形彈簧依然穩穩撐住車身。"]
      ],
      oil: [
        ["靜止:活塞不動,油不流動",
         "沒有動作就沒有阻尼力。阻尼力和活塞移動的快慢有關。"],
        ["活塞微微移動,油緩緩流過小孔",
         "動作很小時,油流很慢,而油壓阻尼力跟流速有關:越慢,力量越有限。Yamaha 說明它針對這種微米等級、極低速度的動作重新設計,讓這時候也有阻尼。"],
        ["活塞明顯移動,油快速流過小孔與閥門",
         "動作越大越快,油被推過小孔時的阻力越大,晃動的能量變成油的熱。氮氣室被壓縮,吸收被活塞桿擠進來的體積。"]
      ]
    };

    /* ---- 機械式零件 ---- */
    var springs = $("mcbSprings"), springEls = [];
    for (var i = 0; i < 7; i++) {
      var x = 96 + i * 17;
      var p = el("path", { d: "M" + x + " 62 L" + (x + 14) + " 91 L" + x + " 120" });
      springs.appendChild(p); springEls.push(p);
    }
    var plates = $("mcbPlates");
    for (var j = 0; j < 4; j++) plates.appendChild(el("rect", { x: 246 + j * 15, y: 60, width: 9, height: 62 }));

    /* ---- 油壓式零件:氮氣點、固定位置的油流點與箭頭 ---- */
    var gasG = $("oilGas"), gasEls = [];
    for (var g = 0; g < 10; g++) {
      var c = el("circle", { r: 2.2, cx: 0, cy: 70 + (g % 5) * 11 });
      gasG.appendChild(c); gasEls.push({ node: c, col: Math.floor(g / 5) });
    }
    var dotsG = $("oilDots"), dots = [];
    var offs = [-34, -22, 22, 34]; // 相對活塞中心;±22 為內圈,±34 為外圈
    [75, 107].forEach(function (y) {
      offs.forEach(function (o) {
        var dn = el("circle", { r: 2.6, cx: 196 + o, cy: y, opacity: 0 });
        dotsG.appendChild(dn); dots.push({ node: dn, off: o, y: y });
      });
    });
    var arrows = [];
    [75, 107].forEach(function (y) {
      var a = el("path", { d: "M0 0 L-9 0 M-9 0 L-5 -3.5 M-9 0 L-5 3.5", fill: "none", stroke: "#0F7C8C", "stroke-width": 1.8, "stroke-linecap": "round", opacity: 0 });
      a.setAttribute("data-y", y);
      dotsG.appendChild(a); arrows.push(a);
    });

    var mcbStage = $("mcbStage"), mcbDetail = $("mcbDetail");
    var oilStage = $("oilStage"), oilDetail = $("oilDetail");

    function render(d) {
      var dx = d * 0.16; // 誇大後的位移(像素)

      /* 機械式 */
      $("mcbRod").setAttribute("transform", "translate(" + dx.toFixed(2) + ",0)");
      var squeeze = 1 - d * 0.0009; // 彈簧幾乎不縮
      springEls.forEach(function (node, n) {
        var nx = 96 + n * 17 * squeeze;
        node.setAttribute("d", "M" + nx + " 62 L" + (nx + 14) + " 91 L" + nx + " 120");
      });
      var skew = Math.min(d, STAGE_SWITCH) * 0.28;
      var slide = d >= STAGE_SWITCH ? (d - STAGE_SWITCH) * 0.09 : 0;
      plates.setAttribute("transform", "translate(" + slide.toFixed(2) + ",0) skewX(" + (-skew).toFixed(2) + ")");
      $("mcbHeat").setAttribute("opacity", d >= STAGE_SWITCH ? Math.min(0.12 + (d - STAGE_SWITCH) / 60 * 0.6, 0.7).toFixed(2) : 0);

      /* 油壓式 */
      $("oilRod").setAttribute("transform", "translate(" + dx.toFixed(2) + ",0)");
      var fl = dx * 0.5;
      $("oilFloat").setAttribute("transform", "translate(" + fl.toFixed(2) + ",0)");
      var gasLeft = 326 + fl, gasW = 384 - gasLeft;
      gasEls.forEach(function (go) {
        go.node.setAttribute("cx", (gasLeft + 8 + go.col * (gasW - 16)).toFixed(2));
      });
      $("oilOil").setAttribute("width", (250 + fl).toFixed(2));
      $("oilHeat").setAttribute("cx", (196 + dx).toFixed(2));
      $("oilHeat").setAttribute("opacity", d >= STAGE_SWITCH ? Math.min(0.12 + (d - STAGE_SWITCH) / 60 * 0.6, 0.7).toFixed(2) : 0);
      dots.forEach(function (dot) {
        var inner = Math.abs(dot.off) === 22;
        var vis = inner ? (d >= STAGE_SWITCH ? 1 : 0) : (d > 4 ? 1 : 0);
        dot.node.setAttribute("cx", (196 + dx + dot.off).toFixed(1));
        dot.node.setAttribute("opacity", vis);
      });
      arrows.forEach(function (a) {
        var y = +a.getAttribute("data-y");
        a.setAttribute("transform", "translate(" + (196 + dx + 12).toFixed(1) + "," + y + ")");
        a.setAttribute("opacity", d > 4 ? 1 : 0);
      });
    }

    var stepIdx = 0, current = 0, raf = null;

    function tweenTo(target) {
      if (raf) cancelAnimationFrame(raf);
      if (reduceMotion) { current = target; render(current); return; }
      var from = current, start = null, dur = 650;
      function tick(ts) {
        if (start === null) start = ts;
        var k = Math.min((ts - start) / dur, 1);
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // ease in-out
        current = from + (target - from) * e;
        render(current);
        if (k < 1) raf = requestAnimationFrame(tick); else raf = null;
      }
      raf = requestAnimationFrame(tick);
    }

    var tabs = document.querySelectorAll(".step-tabs button");
    function go(n) {
      stepIdx = Math.max(0, Math.min(STEPS.length - 1, n));
      $("stepTitle").textContent = STEPS[stepIdx].title;
      mcbStage.textContent = TEXT.mcb[stepIdx][0]; mcbDetail.textContent = TEXT.mcb[stepIdx][1];
      oilStage.textContent = TEXT.oil[stepIdx][0]; oilDetail.textContent = TEXT.oil[stepIdx][1];
      tabs.forEach(function (b, i) {
        if (i === stepIdx) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      prevBtn.disabled = stepIdx === 0;
      nextBtn.textContent = stepIdx === STEPS.length - 1 ? "重新開始" : "下一步";
      tweenTo(STEPS[stepIdx].d);
    }

    nextBtn.addEventListener("click", function () { go(stepIdx === STEPS.length - 1 ? 0 : stepIdx + 1); });
    prevBtn.addEventListener("click", function () { go(stepIdx - 1); });
    tabs.forEach(function (b) {
      b.addEventListener("click", function () { go(+b.getAttribute("data-step")); });
    });

    go(0);
    render(0);
  }
})();

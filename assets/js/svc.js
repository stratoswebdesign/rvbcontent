/* Reverb Content – szolgáltatásoldalak saját mozgó elemei (a main.js után fut).
   Minden elem végső állapota a CSS-ben van, így JS nélkül és csökkentett mozgásnál (.is-still) is teljes a kép.
   A görgetéshez kötött mozgás a görgetéssel áll meg; a végtelen mozgást a .is-paused osztály (main.js) állítja le. */
(function () {
  "use strict";

  var root = document.documentElement;
  var still = root.classList.contains("is-still");
  var hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  var motion = hasGsap && !still;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var paused = function () { return root.classList.contains("is-paused"); };
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var seg = function (p, a, b) { return clamp01((p - a) / (b - a)); };
  var pad = function (n) { return n < 10 ? "0" + n : String(n); };
  var timecode = function (s) { var f = Math.round(s * 25); return "00:00:" + pad(Math.floor(f / 25)) + ":" + pad(f % 25); };
  // magyar számírás: öt jegytől nem törő szóközzel tagolva, tizedesvesszővel
  var fmtNum = function (v, dec) {
    var parts = v.toFixed(dec).split(".");
    var whole = parts[0].length > 4 ? parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ") : parts[0];
    return dec ? whole + "," + parts[1] : whole;
  };
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Hero-jelvény: utóképpel érkezik, az egérrel enyhén elmozdul ---------- */
  $$("[data-badge]").forEach(function (badge) {
    if (!motion) return;
    gsap.from(badge.querySelector(".svc-badge__frame"), { opacity: 0, scale: 0.92, duration: 1.2, ease: "expo.out", delay: 0.3 });
    gsap.fromTo(badge, { "--echo": 1 }, { "--echo": 0, duration: 1.8, ease: "expo.out", delay: 0.45 });
    if (!fine) return;
    var hero = badge.closest(".page-hero");
    hero.addEventListener("pointermove", function (e) {
      if (paused()) return;
      var r = hero.getBoundingClientRect();
      badge.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      badge.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
  });

  /* ---------- Fejezetfej: olvasási előrehaladás ---------- */
  if (motion) {
    $$(".chapter").forEach(function (ch) {
      var head = ch.querySelector(".chapter__head");
      if (!head) return;
      ScrollTrigger.create({
        trigger: ch,
        start: "top 70%",
        end: "bottom 55%",
        onUpdate: function (st) { head.style.setProperty("--p", st.progress.toFixed(3)); }
      });
    });
  }

  /* ---------- Számlálók: ár és megtekintésszám ----------
     A szám csak a látótérbe érve indul nulláról, addig (és keresőnek) a végső érték látszik. */
  var countUp = function (el) {
    var txt = el.textContent.replace(/[  ]/g, "");
    var dec = (txt.split(",")[1] || "").length;
    var target = parseFloat(txt.replace(",", "."));
    if (isNaN(target)) return;
    var o = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: "top 90%",
      once: true,
      onEnter: function () {
        gsap.fromTo(o, { v: 0 }, { v: target, duration: 1.8, ease: "expo.out", onUpdate: function () { el.textContent = fmtNum(o.v, dec); } });
      }
    });
  };
  if (motion) {
    $$(".price").forEach(function (price) {
      Array.prototype.slice.call(price.childNodes).forEach(function (n) {
        if (n.nodeType !== 3 || !/\d/.test(n.nodeValue)) return;
        var frag = document.createDocumentFragment();
        n.nodeValue.split(/(\d+(?:[  ]\d{3})*(?:,\d+)?)/).forEach(function (part, i) {
          if (!part) return;
          if (i % 2) {
            var s = document.createElement("span");
            s.className = "num";
            s.textContent = part;
            frag.appendChild(s);
            countUp(s);
          } else {
            frag.appendChild(document.createTextNode(part));
          }
        });
        price.replaceChild(frag, n);
      });
    });
    $$("[data-count]").forEach(countUp);
  }

  /* ---------- Formátumtáblák: képarány- és hosszjelek a szövegből ---------- */
  $$(".readout--text").forEach(function (table) {
    var ratioOnly = table.getAttribute("data-glyphs") === "ratio";
    var rows = $$("tbody tr", table);
    rows.forEach(function (tr) {
      var th = tr.querySelector("th");
      var td = tr.querySelector("td");
      if (!th || !td) return;
      var box = document.createElement("span");
      box.className = "fmt";
      box.setAttribute("aria-hidden", "true");
      (td.textContent.match(/\b\d{1,2}:\d{1,2}\b/g) || []).forEach(function (r) {
        var p = r.split(":");
        var w = +p[0];
        var h = +p[1];
        var k = 22 / Math.max(w, h);
        var g = document.createElement("i");
        g.className = "fmt__r";
        g.style.setProperty("--w", (w * k).toFixed(1));
        g.style.setProperty("--h", (h * k).toFixed(1));
        box.appendChild(g);
      });
      var m = ratioOnly ? null : td.textContent.match(/((?:\d+, )*\d+ és \d+) másodperc/);
      if (m) {
        m[1].split(/, | és /).forEach(function (s) {
          var d = document.createElement("i");
          d.className = "fmt__d";
          d.style.setProperty("--s", s);
          box.appendChild(d);
        });
      }
      if (box.children.length) th.appendChild(box);
    });
    if (!motion) return;
    gsap.from(rows, { opacity: 0, y: 14, duration: 0.8, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: table, start: "top 85%", once: true } });
    var glyphs = $$(".fmt i", table);
    if (glyphs.length) {
      gsap.from(glyphs, { scale: 0, transformOrigin: "left bottom", duration: 0.7, ease: "back.out(2)", stagger: 0.05, delay: 0.35, scrollTrigger: { trigger: table, start: "top 85%", once: true } });
    }
  });

  /* ---------- Te / Mi folyamat: a gerinc a görgetéssel telik, a lépések sorban gyulladnak ---------- */
  $$("[data-duet]").forEach(function (ol) {
    if (!motion) return;
    var steps = $$(".duet__step", ol);
    ol.style.setProperty("--p", "0");
    ScrollTrigger.create({
      trigger: ol,
      start: "top 70%",
      end: "bottom 55%",
      onUpdate: function (st) {
        ol.style.setProperty("--p", st.progress.toFixed(3));
        steps.forEach(function (s, i) { s.classList.toggle("is-on", st.progress > i / steps.length + 0.02); });
      }
    });
    gsap.from(steps, { opacity: 0, x: -18, duration: 0.9, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: ol, start: "top 88%", once: true } });
  });

  /* ---------- Pillér: filmtípus-tárcsa ----------
     Fülsor (nyilakkal, Home/End-del is), a gomb mindig a rövidebb úton fordul. Magától csak látótérben,
     mozgás engedélyezve és érintetlenül lép tovább; kattintás vagy billentyű után megáll. */
  $$("[data-dial]").forEach(function (dial) {
    var tabs = $$("[role=tab]", dial);
    var panels = $$("[role=tabpanel]", dial);
    var face = dial.querySelector(".dial__face");
    var count = dial.querySelector("[data-dial-count]");
    var angle = function (t) { return parseFloat(t.style.getPropertyValue("--a")); };
    var cur = 0;
    var rot = angle(tabs[0]);
    var touched = false;
    var hover = false;
    var inView = false;

    var select = function (i) {
      var next = (i + tabs.length) % tabs.length;
      if (next === cur) return;
      var out = panels[cur];
      var inn = panels[next];
      cur = next;
      tabs.forEach(function (t, k) {
        t.setAttribute("aria-selected", String(k === cur));
        t.tabIndex = k === cur ? 0 : -1;
      });
      rot += ((angle(tabs[cur]) - rot) % 360 + 540) % 360 - 180;
      face.style.setProperty("--rot", rot + "deg");
      count.textContent = pad(cur + 1) + " / " + pad(tabs.length);
      if (!motion) { out.hidden = true; inn.hidden = false; return; }
      gsap.killTweensOf([out, inn]);
      gsap.to(out, {
        opacity: 0, x: -24, filter: "blur(6px)", duration: 0.3, ease: "power2.in",
        onComplete: function () {
          out.hidden = true;
          gsap.set(out, { clearProps: "opacity,transform,filter" });
          inn.hidden = false;
          gsap.fromTo(inn, { opacity: 0, x: 24, filter: "blur(6px)" }, { opacity: 1, x: 0, filter: "blur(0px)", duration: 0.75, ease: "expo.out", clearProps: "filter" });
          var ico = inn.querySelector(".ico");
          if (ico) gsap.fromTo(ico, { y: -28, scale: 0.9 }, { y: 0, scale: 1, duration: 1, ease: "expo.out" });
        }
      });
    };

    panels.forEach(function (p, k) { p.hidden = k !== 0; });
    tabs.forEach(function (t, k) {
      t.tabIndex = k === 0 ? 0 : -1;
      t.addEventListener("click", function () { touched = true; select(k); });
      t.addEventListener("keydown", function (e) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (e.key === "Home") d = -cur;
        if (e.key === "End") d = tabs.length - 1 - cur;
        if (d === undefined) return;
        e.preventDefault();
        touched = true;
        select(cur + d);
        tabs[cur].focus();
      });
    });
    if (!motion) return;
    dial.addEventListener("pointerenter", function () { hover = true; });
    dial.addEventListener("pointerleave", function () { hover = false; });
    dial.addEventListener("focusin", function () { touched = true; });
    ScrollTrigger.create({ trigger: dial, start: "top 80%", end: "bottom 20%", onToggle: function (st) { inView = st.isActive; } });
    setInterval(function () { if (!touched && !hover && inView && !paused()) select(cur + 1); }, 4200);
  });

  /* ---------- Imázsfilm: a forgatókönyvből sorban kihúzzuk az általános mondatokat ---------- */
  $$("[data-redline]").forEach(function (fig) {
    if (!motion) return;
    var dels = $$("del", fig);
    var mark = fig.querySelector("mark");
    var page = fig.querySelector(".redline__page");
    dels.forEach(function (d) { d.style.setProperty("--s", "0%"); d.classList.add("is-live"); });
    mark.style.setProperty("--k", "0%");
    page.style.setProperty("--stamp", "0");
    var tl = gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 78%", end: "bottom 62%", scrub: 0.6 } });
    dels.forEach(function (d, i) {
      tl.to(d, {
        "--s": "100%", duration: 1, ease: "power1.inOut",
        onUpdate: function () { d.classList.toggle("is-live", this.progress() < 0.6); }
      }, i * 0.75);
    });
    tl.to(mark, { "--k": "100%", duration: 1, ease: "power2.out" }, ">-0.2")
      .to(page, { "--stamp": 1, duration: 0.5, ease: "back.out(3)" }, ">-0.3");
  });

  /* ---------- Reklámfilm: a hírfolyam pörög, 3 másodperc alatt megáll a nyitóképen ---------- */
  $$("[data-feed]").forEach(function (fig) {
    var track = fig.querySelector("[data-feed-track]");
    var screen = fig.querySelector(".feed__screen");
    var hook = fig.querySelector(".feed__post--hook");
    var tcEl = fig.querySelector("[data-feed-tc]");
    var target = function () { return -(hook.offsetTop - (screen.clientHeight - hook.offsetHeight) / 2); };
    if (!motion) {
      var place = function () { track.style.setProperty("--y", target() + "px"); };
      place();
      window.addEventListener("resize", place);
      return;
    }
    var ease = gsap.parseEase("expo.out");
    var o = { p: 0 };
    var lastY = 0;
    var settle = gsap.delayedCall(0.12, function () { track.style.setProperty("--v", "0"); }).pause();
    var render = function () {
      var y = target() * ease(o.p);
      track.style.setProperty("--y", y.toFixed(1) + "px");
      track.style.setProperty("--v", Math.min(Math.abs(y - lastY) / 18, 5).toFixed(2));
      lastY = y;
      settle.restart(true);
      tcEl.textContent = timecode(3 * o.p);
      fig.style.setProperty("--stop", o.p > 0.985 ? "1" : "0");
    };
    gsap.to(o, { p: 1, ease: "none", onUpdate: render, scrollTrigger: { trigger: fig, start: "top 85%", end: "center 42%", scrub: 0.8 } });
    render();
  });

  /* ---------- Reklámfilm: 6 / 15 / 30 mp-es vágások, a lejátszófej végigfut ---------- */
  $$("[data-cuts]").forEach(function (fig) {
    if (!motion) return;
    var clips = $$(".cuts__clip", fig);
    clips.forEach(function (c) { c.style.setProperty("--g", "0"); });
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 82%", end: "bottom 55%", scrub: 0.5 } })
      .to(clips, { "--g": 1, ease: "power2.out", stagger: 0.15, duration: 1 }, 0)
      .fromTo(fig, { "--ph": 0, "--pho": 1 }, { "--ph": 1, ease: "none", duration: 1.3 }, 0.1)
      .to(fig, { "--pho": 0, duration: 0.15 });
  });

  /* ---------- Termékvideó: forgótányér, a keret 16:9 → 4:5 → 9:16 között vált ---------- */
  $$("[data-turntable]").forEach(function (fig) {
    if (!motion) return;
    var frame = fig.querySelector("[data-tt-frame]");
    var ratioEl = fig.querySelector("[data-tt-ratio]");
    var placeEl = fig.querySelector("[data-tt-place]");
    var notes = $$("[data-tt-note]", fig);
    var list = $$("[data-tt-list] li", fig.closest(".chapter") || document);
    var stages = [
      { ar: 16 / 9, ratio: "16:9", place: "Termékoldal" },
      { ar: 4 / 5, ratio: "4:5", place: "Hirdetés" },
      { ar: 9 / 16, ratio: "9:16", place: "Reels" }
    ];
    var inOut = gsap.parseEase("power2.inOut");
    var current = -1;
    var o = { p: 0 };
    var render = function () {
      var p = o.p;
      var m1 = inOut(seg(p, 0.28, 0.38));
      var m2 = inOut(seg(p, 0.62, 0.72));
      fig.style.setProperty("--ry", (35 + p * 540).toFixed(1) + "deg");
      frame.style.setProperty("--ar", (stages[0].ar + (stages[1].ar - stages[0].ar) * m1 + (stages[2].ar - stages[1].ar) * m2).toFixed(4));
      var idx = p < 0.33 ? 0 : p < 0.67 ? 1 : 2;
      if (idx !== current) {
        current = idx;
        ratioEl.textContent = stages[idx].ratio;
        placeEl.textContent = stages[idx].place;
        list.forEach(function (li, k) { li.classList.toggle("is-on", k === idx); });
      }
      notes.forEach(function (n, k) { n.style.setProperty("--o", (seg(p, 0.02 + k * 0.06, 0.07 + k * 0.06) * (1 - seg(p, 0.24, 0.29))).toFixed(3)); });
    };
    gsap.to(o, { p: 1, ease: "none", onUpdate: render, scrollTrigger: { trigger: fig, start: "top 78%", end: "bottom 30%", scrub: 0.6 } });
    render();
  });

  /* ---------- Toborzó videó: élességállítás a hirdetésről a munkahelyre ---------- */
  $$("[data-focus]").forEach(function (fig) {
    if (!motion) return;
    var inOut = gsap.parseEase("power2.inOut");
    var o = { p: 0 };
    var render = function () {
      var p = inOut(o.p);
      fig.style.setProperty("--adb", (p * 5).toFixed(2));
      fig.style.setProperty("--ado", (1 - p * 0.5).toFixed(3));
      fig.style.setProperty("--ads", (1 - p * 0.05).toFixed(3));
      fig.style.setProperty("--vfb", ((1 - p) * 9).toFixed(2));
      fig.style.setProperty("--vfs", (1.04 - p * 0.04).toFixed(3));
      fig.style.setProperty("--vfo", (0.5 + p * 0.5).toFixed(3));
      fig.style.setProperty("--fm", o.p.toFixed(3));
    };
    gsap.to(o, { p: 1, ease: "none", onUpdate: render, scrollTrigger: { trigger: fig, start: "top 72%", end: "bottom 50%", scrub: 0.7 } });
    render();
  });

  /* ---------- Social: negyedéves naptár – alkalomszerű posztolás vs. rendszer ---------- */
  $$("[data-quarter]").forEach(function (fig) {
    var grid = fig.querySelector("[data-quarter-grid]");
    var buttons = $$("[data-mode]", fig);
    var W = 13;
    var D = 7;
    // illusztráció: egy jó hónap, aztán hetekig semmi
    var adhoc = { "0-0": "reel", "0-2": "photo", "0-3": "reel", "1-1": "photo", "1-4": "reel", "2-2": "story", "5-3": "reel", "9-1": "photo", "9-2": "story" };
    // negyedévente két forgatási nap, köztük minden héten ugyanaz a ritmus
    var system = { "0-1": "shoot", "6-1": "shoot" };
    for (var w = 0; w < W; w++) {
      [[0, "reel"], [2, "story"], [3, "reel"], [4, "photo"]].forEach(function (x) {
        var key = w + "-" + x[0];
        if (!system[key] && !(w === 0 && x[0] < 2)) system[key] = x[1];
      });
    }
    var marks = [];
    for (var wk = 0; wk < W; wk++) {
      var head = document.createElement("span");
      head.className = "quarter__wk";
      head.textContent = wk + 1;
      grid.appendChild(head);
      for (var d = 0; d < D; d++) {
        var cell = document.createElement("span");
        cell.className = "quarter__cell";
        var i = document.createElement("i");
        cell.appendChild(i);
        grid.appendChild(cell);
        marks.push({ key: wk + "-" + d, w: wk, cell: cell, i: i });
      }
    }
    var mode = "";
    var render = function (next, animate) {
      if (next === mode) return;
      mode = next;
      var plan = next === "system" ? system : adhoc;
      fig.classList.toggle("is-adhoc", next === "adhoc");
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === next)); });
      var shown = [];
      marks.forEach(function (m) {
        var kind = plan[m.key] || "";
        m.i.className = kind ? "q-" + kind : "";
        m.cell.classList.toggle("quarter__cell--shoot", kind === "shoot");
        if (kind) shown.push(m);
      });
      if (!animate) return;
      gsap.killTweensOf(marks.map(function (m) { return m.i; }));
      shown.forEach(function (m) {
        gsap.fromTo(m.i, { "--sc": 0 }, { "--sc": 1, duration: 0.55, ease: "back.out(2.2)", delay: m.i.className === "q-shoot" ? 0 : 0.15 + m.w * 0.07 });
      });
    };
    var touched = false;
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { touched = true; render(b.getAttribute("data-mode"), motion); });
    });
    if (!motion) { render("system", false); return; }
    render("adhoc", false);
    ScrollTrigger.create({
      trigger: fig,
      start: "top 70%",
      once: true,
      onEnter: function () {
        render("adhoc", false);
        gsap.from(marks.map(function (m) { return m.i; }).filter(function (x) { return x.className; }), { "--sc": 0, duration: 0.5, ease: "back.out(2)", stagger: 0.06 });
        gsap.delayedCall(1.6, function () { if (!touched) render("system", true); });
      }
    });
  });

  /* ---------- Social: a két oszlop arányosan nő (2000 → 70 000) ---------- */
  $$(".growth").forEach(function (g) {
    if (!motion) return;
    var bars = $$(".growth__bar", g);
    bars.forEach(function (b) { b.style.setProperty("--g", "0"); });
    ScrollTrigger.create({
      trigger: g,
      start: "top 85%",
      once: true,
      onEnter: function () { gsap.to(bars, { "--g": 1, duration: 1.8, ease: "expo.out", stagger: 0.3 }); }
    });
  });

  /* ---------- Hirdetéskezelés: a két térfél beúszik (a kör maga CSS-animáció) ---------- */
  $$("[data-relay]").forEach(function (fig) {
    if (!motion) return;
    gsap.from($$(".relay__half", fig), { opacity: 0, y: 30, duration: 1, ease: "expo.out", stagger: 0.18, scrollTrigger: { trigger: fig, start: "top 85%", once: true } });
  });

  /* ---------- Céges fotózás: kontaktlap, a kiválasztó körök sorban rajzolódnak ---------- */
  $$("[data-sheet]").forEach(function (fig) {
    if (!motion) return;
    var paths = $$(".sheet__marks path", fig);
    paths.forEach(function (p) { p.style.setProperty("--draw", "1"); });
    var tl = gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 75%", end: "bottom 45%", scrub: 0.6 } });
    paths.forEach(function (p, i) { tl.to(p, { "--draw": 0, duration: 1, ease: "power1.inOut" }, i * 0.7); });
    gsap.from($$(".sheet__frame", fig), { opacity: 0, y: 22, duration: 0.9, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: fig, start: "top 88%", once: true } });
  });
})();

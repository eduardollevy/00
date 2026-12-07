{
  const $ = s => document.querySelector(s),
    $$ = s => [...document.querySelectorAll(s)];
  const slides = $$(".slide"),
    N = slides.length,
    body = document.body;
  const AUTO_MS = 10000,
    PRE = "2o-";
  let cur = 0,
    auto = false,
    timer = null,
    t0 = 0,
    raf = null;
  const get = k => {
    try {
      return localStorage.getItem(PRE + k);
    } catch (e) {
      return null;
    }
  };
  const put = (k, v) => {
    try {
      localStorage.setItem(PRE + k, v);
    } catch (e) {}
  };
  $("#num").textContent = "1 / " + N;
  const clamp = v => Math.max(0, Math.min(100, v));
  function setPos(f, x, y, save) {
    f._pos = [x, y];
    f.querySelector("img").style.objectPosition = x + "% " + y + "%";
    if (save) put("pos-" + f.dataset.k, JSON.stringify(f._pos));
  }
  $$(".ph").forEach(f => {
    const img = f.querySelector("img");
    img.draggable = false;
    let p = (f.dataset.pos || "50 50").split(" ").map(Number);

    try {
      const v = JSON.parse(get("pos-" + f.dataset.k));
      if (Array.isArray(v)) p = v;
    } catch (e) {}

    setPos(f, p[0], p[1], false);

    f.addEventListener("pointerdown", e => {
      return;
      e.preventDefault();
      e.stopPropagation();
      try {
        f.setPointerCapture(e.pointerId);
      } catch (err) {}
      const sx = e.clientX,
        sy = e.clientY,
        p0 = [...f._pos],
        r = f.getBoundingClientRect();
      f.classList.add("moving");
      const mv = ev =>
        setPos(
          f,
          clamp(p0[0] - ((ev.clientX - sx) / r.width) * 150),
          clamp(p0[1] - ((ev.clientY - sy) / r.height) * 150),
          false
        );
      const up = () => {
        f.removeEventListener("pointermove", mv);
        f.classList.remove("moving");
        setPos(f, f._pos[0], f._pos[1], true);
      };
      f.addEventListener("pointermove", mv);
      f.addEventListener("pointerup", up, { once: true });
      f.addEventListener("pointercancel", up, { once: true });
    });
  });
  const eds = $$("[data-edit]");
  eds.forEach(el => {
    const v = get(el.dataset.edit);
    if (v) el.innerHTML = v;
    el.addEventListener("input", () => put(el.dataset.edit, el.innerHTML));

    el.addEventListener("click", e => {
      if (!body.classList.contains("show")) e.stopPropagation();
    });
  });
  function setEdit(on) {
    eds.forEach(el => (el.contentEditable = on ? "true" : "false"));
  }
  function go(i) {
    i = Math.max(0, Math.min(N - 1, i));
    if (i === cur) return;
    slides[cur].classList.remove("on");
    cur = i;
    slides[cur].classList.add("on");
    $("#num").textContent = cur + 1 + " / " + N;
    body.classList.toggle("final", cur === N - 1 && body.classList.contains("show"));
    rain = cur === N - 1 ? 1 : 0;
    if (auto) restart();
  }
  const next = () => {
    if (cur < N - 1) go(cur + 1);
    else if (auto) toggleAuto(false);
  };
  const prev = () => go(cur - 1);
  function restart() {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    t0 = performance.now();

    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / AUTO_MS);
      $("#prog").style.width = p * 100 + "%";
      if (p < 1) raf = requestAnimationFrame(tick);
    };

    tick();
    timer = setTimeout(next, AUTO_MS);
  }
  function toggleAuto(v) {
    auto = v === undefined ? !auto : v;
    $("#auto").classList.toggle("on", auto);

    $("#auto").innerHTML = auto
      ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';

    if (auto) restart();
    else {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      $("#prog").style.width = "0";
    }
  }
  function setShow(on) {
    body.classList.toggle("show", on);
    setEdit(!on);
    $("#mode").textContent = on ? "apresentando" : "preparar";
    if (document.activeElement) document.activeElement.blur();
    body.classList.toggle("final", on && cur === N - 1);
  }
  async function fullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (e) {}
  }
  $("#go").onclick = e => {
    e.stopPropagation();
    setShow(true);

    try {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    } catch (err) {}

    setTimeout(() => go(1), 350);
  };
  $("#next").onclick = e => {
    e.stopPropagation();
    next();
  };
  $("#prev").onclick = e => {
    e.stopPropagation();
    prev();
  };
  $("#auto").onclick = e => {
    e.stopPropagation();
    toggleAuto();
  };
  $("#fs").onclick = e => {
    e.stopPropagation();
    fullscreen();
  };
  $("#mode").onclick = e => {
    e.stopPropagation();
    setShow(!body.classList.contains("show"));
  };
  $("#ctl").addEventListener("click", e => e.stopPropagation());
  $("#save").onclick = e => {
    e.stopPropagation();
    const out = { pos: {}, txt: {} };

    $$(".ph").forEach(f => {
      out.pos[f.dataset.k] = f._pos.map(v => Math.round(v));
    });

    eds.forEach(el => {
      const v = get(el.dataset.edit);
      if (v !== null) out.txt[el.dataset.edit] = v;
    });

    $("#code").value = "AJUSTES " + JSON.stringify(out);
    $("#panel").classList.add("on");
    $("#code").select();
  };
  $("#panel").addEventListener("click", e => {
    e.stopPropagation();
    if (e.target.id === "panel") $("#panel").classList.remove("on");
  });
  $("#close").onclick = () => $("#panel").classList.remove("on");
  $("#copy").onclick = async () => {
    const t = $("#code");
    t.select();
    let ok = false;

    try {
      await navigator.clipboard.writeText(t.value);
      ok = true;
    } catch (e) {
      try {
        ok = document.execCommand("copy");
      } catch (err) {}
    }

    $("#copy").textContent = ok ? "Copiado" : "Selecione e copie (Ctrl+C)";
  };
  $("#stage").addEventListener("click", () => {
    if (body.classList.contains("show") && cur > 0) next();
  });
  document.addEventListener("contextmenu", e => {
    if (body.classList.contains("show")) {
      e.preventDefault();
      prev();
    }
  });
  document.addEventListener("keydown", e => {
    if (e.target.isContentEditable || e.target.tagName === "TEXTAREA") return;
    const k = e.key;

    if (k === "ArrowRight" || k === "PageDown" || k === " ") {
      e.preventDefault();
      next();
    } else if (k === "ArrowLeft" || k === "PageUp") {
      e.preventDefault();
      prev();
    } else if (k === "a" || k === "A") toggleAuto();
    else if (k === "f" || k === "F") fullscreen();
    else if (k === "e" || k === "E") setShow(!body.classList.contains("show"));
    else if (k === "Home") go(0);
  });
  let idleT = null;
  const wake = () => {
    body.classList.remove("idle", "hidecur");
    clearTimeout(idleT);

    idleT = setTimeout(() => {
      if (body.classList.contains("show")) body.classList.add("idle", "hidecur");
    }, 2600);
  };
  ["mousemove", "mousedown", "keydown", "touchstart"].forEach(ev =>
    document.addEventListener(ev, wake, { passive: true })
  );
  const cv = $("#sky"),
    cx = cv.getContext("2d");
  let W,
    H,
    dots = [],
    drops = [],
    rain = 0,
    rainA = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function size() {
    W = cv.width = innerWidth * devicePixelRatio;
    H = cv.height = innerHeight * devicePixelRatio;
  }
  size();
  addEventListener("resize", size);
  for (let i = 0; i < 70; i++)
    dots.push({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 2 + 0.4,
      s: Math.random() * 0.00015 + 0.00004,
      p: Math.random() * 6.28
    });
  for (let i = 0; i < 160; i++)
    drops.push({
      x: Math.random(),
      y: Math.random(),
      l: Math.random() * 0.03 + 0.015,
      s: Math.random() * 0.006 + 0.006
    });
  function frame(t) {
    cx.clearRect(0, 0, W, H);
    const d = devicePixelRatio;

    for (const o of dots) {
      o.y -= o.s;
      if (o.y < -0.02) o.y = 1.02;
      const a = 0.25 + 0.25 * Math.sin(t / 1400 + o.p);
      cx.beginPath();
      cx.fillStyle = `rgba(233,190,170,${a})`;
      cx.arc(o.x * W + Math.sin(t / 3000 + o.p) * 12 * d, o.y * H, o.r * d, 0, 6.28);
      cx.fill();
    }

    rainA += (rain - rainA) * 0.01;

    if (rainA > 0.01) {
      cx.strokeStyle = `rgba(200,190,215,${0.22 * rainA})`;
      cx.lineWidth = d;
      cx.beginPath();
      for (const r of drops) {
        r.y += r.s;
        r.x -= r.s * 0.12;
        if (r.y > 1.05) {
          r.y = -0.05;
          r.x = Math.random() * 1.1;
        }
        cx.moveTo(r.x * W, r.y * H);
        cx.lineTo((r.x - r.l * 0.12) * W, (r.y + r.l) * H);
      }
      cx.stroke();
    }

    if (!still) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  slides.forEach(sl => {
    let d = 0;

    sl.querySelectorAll(".anim").forEach(el => {
      el.style.setProperty("--d", d.toFixed(2) + "s");
      d += el.tagName === "FIGURE" ? 0.35 : 0.18;
    });
  });
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (cur === 0) slides[0].classList.add("on");
    })
  );
  setEdit(false);
}

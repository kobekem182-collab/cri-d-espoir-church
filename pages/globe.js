(() => {
  const canvas = document.querySelector("#earth"),
    ctx = canvas.getContext("2d"),
    toggle = document.querySelector("#spin");
  // Country-level reference points, not church coordinates.
  const positions = {
    CD: [23, -3],
    AO: [18, -12],
    ZA: [25, -30],
    FR: [2, 46],
    US: [-100, 39],
    IN: [79, 22],
    CN: [104, 35],
    JP: [139, 37],
  };
  const radians = Math.PI / 180,
    tilt = 0.25;
  const vector = ([lon, lat]) => [
    Math.cos(lon * radians) * Math.cos(lat * radians),
    Math.sin(lon * radians) * Math.cos(lat * radians),
    Math.sin(lat * radians),
  ];
  const points = (window.earthPoints || []).map(vector);
  const pins = Object.fromEntries(
    Object.entries(positions).map(([k, v]) => [k, vector(v)]),
  );
  const note = document.querySelector("#country-note"),
    choices = document.querySelector("#countries");
  let rows = [],
    selected = "CD",
    angle = 0.28,
    spin = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    visible = false,
    last = 0,
    drag = null,
    targets = [];
  function project([x, y, z]) {
    const u = x * Math.cos(angle) + y * Math.sin(angle);
    return [
      320 + 276 * (y * Math.cos(angle) - x * Math.sin(angle)),
      320 - 276 * (z * Math.cos(tilt) - u * Math.sin(tilt)),
      u * Math.cos(tilt) + z * Math.sin(tilt),
    ];
  }
  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, 640, 640);
    const globe = ctx.createRadialGradient(230, 170, 10, 320, 320, 278);
    globe.addColorStop(0, "#245889");
    globe.addColorStop(0.83, "#102c50");
    globe.addColorStop(1, "#386182");
    ctx.beginPath();
    ctx.arc(320, 320, 276, 0, 7);
    ctx.fillStyle = globe;
    ctx.fill();
    ctx.strokeStyle = "#f4d695";
    ctx.stroke();
    for (const v of points) {
      const [x, y, z] = project(v);
      if (z <= 0) continue;
      ctx.fillStyle = "rgba(237,209,150," + (0.24 + 0.65 * z) + ")";
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    targets = [];
    const [a, b, c] = project(pins.CD);
    for (const item of rows) {
      const [x, y, z] = project(pins[item.code]);
      if (z <= 0) continue;
      targets.push({ x, y, code: item.code });
      if (c > 0 && item.code !== "CD") {
        ctx.beginPath();
        ctx.moveTo(a, b);
        ctx.quadraticCurveTo((x + a) / 2, Math.min(y, b) - 52, x, y);
        ctx.strokeStyle = "#ffdf9380";
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, selected === item.code ? 12 : 8, 0, 7);
      ctx.shadowBlur = 16;
      ctx.shadowColor = "#ffc44d";
      ctx.fillStyle = item.confirmed ? "#ffce67" : "#081e37";
      ctx.fill();
      ctx.strokeStyle = "#ffdf86";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1;
    }
  }
  function frame(time) {
    if (!visible || !spin || !ctx) return;
    if (time - last > 40) {
      angle += 0.004;
      last = time;
      draw();
    }
    requestAnimationFrame(frame);
  }
  function running(value) {
    if (spin !== value) {
      spin = value;
      if (spin) requestAnimationFrame(frame);
    }
    toggle.textContent = spin ? "Ⅱ Pause" : "▷ Rotation";
  }
  function select(code) {
    selected = code;
    running(false);
    angle = positions[code][0] * radians;
    render();
  }
  function render() {
    const lang = document.documentElement.lang;
    const names =
      typeof Intl.DisplayNames === "function"
        ? new Intl.DisplayNames(lang, { type: "region" })
        : {
            of: (code) =>
              ({
                CD: "RDC",
                AO: "Angola",
                ZA: "Afrique du Sud",
                FR: "France",
                US: "États-Unis",
                IN: "Inde",
                CN: "Chine",
                JP: "Japon",
              })[code],
          };

    choices.replaceChildren();
    for (const item of rows) {
      const el = document.createElement("button");
      el.type = "button";
      el.textContent = names.of(item.code);
      el.setAttribute("aria-pressed", item.code === selected);
      el.onclick = () => select(item.code);
      choices.append(el);
      if (selected === item.code)
        note.textContent = [
          item.confirmed
            ? {
                fr: "Implantation confirmée",
                en: "Confirmed location",
                zh: "已确认",
                hi: "पुष्टि हुई",
              }[lang]
            : {
                fr: "Implantation non confirmée",
                en: "Unconfirmed location",
                zh: "尚未确认",
                hi: "पुष्टि बाकी",
              }[lang],
          item.note,
        ]
          .filter(Boolean)
          .join(" · ");
    }
    draw();
  }
  async function load() {
    try {
      const r = await fetch("/api/v1/locations", {
        credentials: "omit",
        cache: "no-store",
      });
      if (r.ok) rows = await r.json();
    } catch {}
    if (!rows.length)
      rows = Object.keys(positions).map((code) => ({
        code,
        confirmed: code === "CD",
      }));
    render();
  }
  if (ctx && points.length) {
    toggle.hidden = false;
    running(spin);
    toggle.onclick = () => running(!spin);
    canvas.onpointerdown = (e) => {
      drag = { x: e.clientX, angle };
      running(false);
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (!drag) return;
      angle = drag.angle + (drag.x - e.clientX) * 0.009;
      draw();
    };
    canvas.onpointercancel = () => (drag = null);
    canvas.onpointerup = (e) => {
      if (drag && Math.abs(drag.x - e.clientX) < 6) {
        const { left, top, width } = canvas.getBoundingClientRect();
        const near = targets.find(
          (t) =>
            Math.hypot(
              ((e.clientX - left) * 640) / width - t.x,
              ((e.clientY - top) * 640) / width - t.y,
            ) < 28,
        );
        if (near) select(near.code);
      }
      drag = null;
    };
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !visible) {
        visible = true;
        requestAnimationFrame(frame);
      } else visible = entry.isIntersecting;
    }).observe(canvas);
  } else canvas.hidden = true;
  new MutationObserver(render).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  window.addEventListener("community-update", load);
  load();
})();

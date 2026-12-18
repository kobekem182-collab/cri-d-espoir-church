// Identical player for the public home and the unpublished admin preview.
function createCinema(root) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const light = navigator.connection?.saveData || navigator.deviceMemory <= 2;
  const rail = document.createElement("div");
  rail.className = "film-rail";
  rail.innerHTML =
    '<div class="film-strip"></div><div class="film-controls"><button type="button" id="slide-prev">◂</button><button type="button" id="slide-pause"></button><button type="button" id="slide-next">▸</button></div>';
  root.append(rail);
  const strip = rail.firstChild,
    [prev, pause, next] = rail.querySelectorAll("button");
  let bg = root.querySelector(".film-bg"),
    items = [],
    index = 0,
    timer,
    busy = false,
    visible = true,
    paused = reduced.matches,
    config,
    generation = 0;
  const lang = () =>
    Math.max(
      0,
      ["fr", "en", "zh", "hi"].indexOf(document.documentElement.lang),
    );
  const t = (s) => s.split("|")[lang()];
  function labels() {
    prev.ariaLabel = t("Photo précédente|Previous photo|上一张|पिछली तस्वीर");
    next.ariaLabel = t("Photo suivante|Next photo|下一张|अगली तस्वीर");
    pause.ariaLabel = paused
      ? t("Reprendre|Resume|继续|फिर शुरू करें")
      : t("Pause|Pause|暂停|रोकें");
    pause.textContent = paused ? "▷" : "Ⅱ";
    pause.setAttribute("aria-pressed", String(paused));
    root.querySelector(".mission").innerHTML = t(
      "Délivrer ▴ Former ▴ Envoyer|Deliver ▴ Train ▴ Send|释放 ▴ 装备 ▴ 差派|मुक्ति ▴ प्रशिक्षण ▴ प्रेषण",
    ).replaceAll("▴", '<i aria-hidden="true">▴</i>');
    for (const b of strip.children) {
      const name = items[+b.dataset.key].photo.match(/eglise-(\d)\.jpeg$/)?.[1];
      const descriptions = [
        "Aile du bâtiment|Side wing|建筑侧翼|भवन का किनारा",
        "Cour de l’église|Church courtyard|教堂庭院|चर्च का आंगन",
        "Église au soleil|Church in sunlight|阳光下的教堂|धूप में चर्च",
        "Entrée principale|Main entrance|正门|मुख्य प्रवेश",
        "Allée du jardin|Garden path|花园小路|बगीचे का रास्ता",
        "Façade au crépuscule|Facade at dusk|黄昏的外墙|सांझ में भवन",
      ];
      b.ariaLabel = t(
        descriptions[name - 1] ||
          "Afficher la photo|Show photo|显示照片|तस्वीर दिखाएं",
      );
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (visible && !document.hidden && !paused && !busy && items.length > 1)
      timer = setTimeout(() => go(index + 1), config.seconds * 1000);
  }
  function draw(ms = 0) {
    const old = new Map(
      [...strip.children].map((b) => [
        +b.dataset.key,
        b.getBoundingClientRect().left,
      ]),
    );
    const cards = [];
    for (let n = 1; n <= Math.min(5, items.length - 1); n++) {
      const k = (index + (n === 5 ? items.length - 1 : n)) % items.length,
        b = document.createElement("button");
      b.type = "button";
      b.dataset.key = k;
      const img = new Image();
      img.src = items[k].photo;
      img.alt = "";
      img.draggable = false;
      b.append(img);
      b.onclick = () => go(k);
      cards.push(b);
    }
    strip.replaceChildren(...cards);
    labels();
    if (ms)
      for (const b of cards) {
        const rect = b.getBoundingClientRect(),
          x = old.get(+b.dataset.key);
        b.animate(
          [
            {
              transform:
                "translateX(" +
                (x == null ? rect.width + 12 : x - rect.left) +
                "px)",
              opacity: x == null ? 0 : 1,
            },
            { transform: "none", opacity: 1 },
          ],
          { duration: ms, easing: "cubic-bezier(.22,.7,.25,1)" },
        );
      }
  }
  async function go(k) {
    if (busy || items.length < 2) return;
    busy = true;
    clearTimeout(timer);
    const version = generation;
    k = (k + items.length) % items.length;
    const card =
      strip.querySelector('[data-key="' + k + '"]') || strip.lastChild;
    const photo = new Image();
    photo.className = "film-bg";
    photo.alt = "";
    photo.src = items[k].photo;
    try {
      await photo.decode();
      if (version !== generation) return;
      const a = card.getBoundingClientRect(),
        r = root.getBoundingClientRect();
      const ms =
        reduced.matches || !photo.animate
          ? 0
          : light
            ? Math.min(550, config.speed)
            : config.speed;
      const focus = strip.contains(document.activeElement);
      const old = bg;
      root.insertBefore(photo, old.nextSibling);
      index = k;
      draw(ms * 0.85);
      if (focus) strip.firstChild?.focus({ preventScroll: true });
      if (ms && r.width && a.width) {
        // Invert the cover crop using a uniform scale. No stretching of faces.
        const scale = Math.max(a.width / r.width, a.height / r.height);
        const x = a.left - r.left + (a.width - r.width) / 2,
          y = a.top - r.top + (a.height - r.height) / 2;
        const insetY = Math.max(0, (r.height - a.height / scale) / 2),
          insetX = Math.max(0, (r.width - a.width / scale) / 2);
        await photo.animate(
          Array.from({ length: light ? 3 : 16 }, (_, i) => {
            const remaining = 1 - i / (light ? 2 : 15);
            const zoom = 1 - (1 - scale) * remaining;
            return {
              transform: `translate(${x * remaining}px,${y * remaining}px) scale(${zoom})`,
              clipPath: `inset(${insetY * remaining}px ${insetX * remaining}px round ${(14 * remaining) / zoom}px)`,
            };
          }),
          { duration: ms, easing: "cubic-bezier(.55,.02,.16,1)" },
        ).finished;
      }
      if (version !== generation) {
        photo.remove();
        return;
      }
      old.remove();
      bg = photo;
    } catch {
      photo.remove();
      if (version === generation && card.dataset.key === String(k))
        card.hidden = true;
    } finally {
      if (version === generation) {
        busy = false;
        schedule();
      }
    }
  }
  prev.onclick = () => go(index - 1);
  next.onclick = () => go(index + 1);
  pause.onclick = () => {
    paused = !paused;
    labels();
    schedule();
  };
  let touch;
  root.ontouchstart = (e) => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
  };
  root.ontouchend = (e) => {
    if (!touch) return;
    const end = e.changedTouches[0],
      dx = end.clientX - touch.clientX;
    if (
      Math.abs(dx) > 45 &&
      Math.abs(dx) > 1.6 * Math.abs(end.clientY - touch.clientY)
    )
      go(index - Math.sign(dx));
    touch = null;
  };
  const observer = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    schedule();
  });
  observer.observe(root);
  const language = new MutationObserver(labels);
  language.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  const motion = () => {
    paused = reduced.matches || !config.auto;
    labels();
    schedule();
  };
  reduced.addEventListener("change", motion);
  document.addEventListener("visibilitychange", schedule);
  function show(data) {
    generation++;
    busy = false;
    index = 0;
    items = data;
    config = data[0].playback || { seconds: 7, speed: 1250, auto: true };
    root.querySelectorAll(".film-bg").forEach((img) => {
      if (img !== bg) img.remove();
    });
    bg.src = data[0].photo;
    rail.hidden = data.length < 2;
    draw();
    motion();
  }
  show(
    [3, 1, 4, 2, 6, 5].map((n) => ({ photo: "/images/eglise-" + n + ".jpeg" })),
  );
  return {
    show,
    destroy() {
      generation++;
      clearTimeout(timer);
      observer.disconnect();
      language.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      reduced.removeEventListener("change", motion);
    },
  };
}

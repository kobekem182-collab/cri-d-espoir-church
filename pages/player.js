(() => {
  const home = !!document.querySelector(".channels"),
    page = location.pathname.split("/").pop().split(".")[0];
  const simple = page === "podcasts";
  const tv = ["television", "medias", "rediffusions"].includes(page);
  const anchor = document.querySelector(".channels,.newhero,.media-hero");
  if (!anchor || document.getElementById("preview-only")) return;
  const mount = document.createElement("div");
  home ? anchor.before(mount) : anchor.after(mount);
  const lang = () => document.documentElement.lang.slice(0, 2);
  const t = (s) =>
    s.split("|")[Math.max(0, ["fr", "en", "zh", "hi"].indexOf(lang()))];
  const node = (parent, tag, text = "", cls = "") => {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = text;
    parent.append(n);
    return n;
  };
  const live = node(mount, "section", "", "airbox"),
    screen = node(mount, "section", "", "airbox"),
    archive = node(mount, "section", "", "airbox");
  const api = async (path, data, signal) => {
    const r = await fetch("/api/v1/broadcasts" + path, {
      signal,
      credentials: "omit",
      cache: "no-store",
      ...(data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : {}),
    });
    if (!r.ok) throw Error("HTTP " + r.status);
    return r.status === 204 ? null : r.json();
  };
  const offline = () =>
    t("Connexion interrompue|Connection interrupted|连接中断|कनेक्शन बाधित");
  const badge = () => t("EN DIRECT|LIVE|直播|लाइव");
  function button(p, label, fn) {
    const b = node(p, "button", label);
    b.type = "button";
    b.onclick = async () => {
      try {
        await fn(b);
      } catch (e) {
        if (e.name !== "AbortError") node(p, "output", offline());
      }
    };
    return b;
  }
  function share(p, r) {
    button(p, t("Partager|Share|分享|साझा करें"), async (b) => {
      const url =
        r.live_url ||
        location.origin +
          (r.phase === "live"
            ? "/pages/radio.html"
            : "/pages/podcasts.html?id=" + r.id);
      if (navigator.share) await navigator.share({ title: r.meta.title, url });
      else {
        await navigator.clipboard.writeText(url);
        b.textContent = "✓";
      }
    });
  }
  function describe(p, r) {
    const m = r.meta;
    if (m.cover) {
      const img = node(p, "img");
      img.loading = "lazy";
      img.alt = "";
      img.src = m.cover;
    }
    node(
      p,
      "strong",
      [m.category, m.language?.toUpperCase()].filter(Boolean).join(" · "),
    );
    node(p, "h3", m.title);
    node(p, "p", [m.theme, m.speaker].filter(Boolean).join(" · "));
    const date = new Date(m.date || r.started || r.created);
    node(
      p,
      "small",
      date.toLocaleString(lang(), { timeZone: "Africa/Kinshasa" }) +
        " · Kinshasa" +
        (r.duration
          ? " · " +
            Math.floor(r.duration / 60) +
            ":" +
            String(Math.floor(r.duration % 60)).padStart(2, "0")
          : ""),
    );
    if (m.description) {
      const d = node(p, "details");
      node(d, "summary", t("Description|Description|简介|विवरण"));
      node(d, "p", m.description);
    }
  }
  function video(p, r) {
    if (r.phase === "live") node(p, "strong", "CRI D’ESPOIR TV · " + badge());
    if (r.phase === "scheduled")
      node(p, "strong", t("À venir|Upcoming|预告|आगामी"));
    describe(p, r);
    if (r.meta.embed)
      button(p, "▶ " + t("Regarder|Watch|观看|देखें"), (b) => {
        const frame = node(p, "iframe");
        frame.title = r.meta.title;
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        frame.allowFullscreen = true;
        frame.src = "https://www.youtube.com/embed/" + r.video_id;
        b.replaceWith(frame);
      });
    node(p, "a", "YouTube ↗").href = r.live_url;
    if (r.views != null)
      node(p, "small", r.views + " " + t("vues|views|次观看|बार देखा गया"));
    if (r.spectators != null)
      node(p, "small", " · " + r.spectators + " " + badge());
    share(p, r);
  }
  let playing,
    current = null,
    counter;
  function disconnect() {
    playing?.abort();
    playing = null;
  }
  if (simple)
    document.addEventListener(
      "play",
      (e) => {
        if (e.target.tagName !== "AUDIO") return;
        for (const a of document.querySelectorAll("audio"))
          if (a !== e.target) a.pause();
        if (playing) {
          disconnect();
          const b = live.querySelector("button");
          if (b)
            b.textContent = t("Écouter le direct|Listen live|收听直播|लाइव सुनें");
        }
      },
      true,
    );
  async function listen(id, b, volume) {
    if (simple) document.querySelectorAll("audio").forEach((a) => a.pause());
    const play = t("Écouter le direct|Listen live|收听直播|लाइव सुनें");
    if (playing) {
      disconnect();
      b.textContent = play;
      return;
    }
    const controller = (playing = new AbortController()),
      signal = controller.signal;
    const ctx = new AudioContext(),
      gain = ctx.createGain();
    signal.onabort = () => ctx.close();
    gain.connect(ctx.destination);
    volume.oninput = () => (gain.gain.value = +volume.value);
    volume.oninput();
    b.textContent = "■ Stop";
    let next = 0;
    try {
      await ctx.resume();
      while (!signal.aborted) {
        try {
          const res = await fetch("/api/v1/broadcasts/listen/" + id, {
            signal,
            credentials: "omit",
          });
          if (res.status === 404) break;
          if (!res.ok) throw Error();
          const reader = res.body.getReader();
          while (!signal.aborted) {
            const { done, value } = await reader.read();
            if (done) break;
            const buffer = ctx.createBuffer(1, value.length, 16000),
              samples = buffer.getChannelData(0);
            for (let i = 0; i < value.length; i++) {
              const n = ~value[i] & 255,
                v = (((n & 15) * 8 + 132) << ((n >> 4) & 7)) - 132;
              samples[i] = (n & 128 ? -v : v) / 32768;
            }
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(gain);
            next = Math.max(next, ctx.currentTime + 0.12);
            source.start(next);
            next += buffer.duration;
            b.textContent = "■ Stop";
          }
        } catch {
          if (!signal.aborted) b.textContent = offline() + " ↻";
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
    } finally {
      if (playing === controller) {
        disconnect();
        b.textContent = play;
      }
    }
  }
  async function refresh() {
    try {
      const r = await api("/live");
      if (current !== r?.id) {
        disconnect();
        live.replaceChildren();
        current = r?.id;
        if (r) {
          node(live, "strong", "CRI D’ESPOIR RADIO — " + badge());
          if (simple) {
            node(live, "h2", r.meta.title);
            if (r.meta.speaker) node(live, "p", r.meta.speaker);
          } else describe(live, r);
          counter = node(live, "output");
          const volume = node(live, "input");
          volume.type = "range";
          volume.max = 1;
          volume.step = 0.01;
          volume.value = 0.9;
          volume.ariaLabel = "Volume";
          button(
            live,
            "▶ " + t("Écouter le direct|Listen live|收听直播|लाइव सुनें"),
            (b) => listen(r.id, b, volume),
          );
          if (!simple) share(live, r);
        } else if (!home && !tv && !simple)
          node(
            live,
            "strong",
            "CRI D’ESPOIR RADIO · " + t("Hors antenne|Off air|未直播|ऑफ़लाइन"),
          );
      }
      if (r)
        counter.textContent =
          Math.floor((Date.now() - Date.parse(r.started)) / 1000) +
          " s · " +
          r.audience +
          " " +
          t("auditeur(s)|listener(s)|听众|श्रोता");
    } catch {
      if (!playing) {
        current = null;
        live.replaceChildren();
        if (!home) node(live, "output", offline());
      }
    }
  }
  function episode(p, r) {
    if (simple) {
      if (r.meta.cover) {
        const img = node(p, "img");
        img.alt = "";
        img.loading = "lazy";
        img.src = r.meta.cover;
      }
      node(p, "h3", r.meta.title);
      node(
        p,
        "small",
        [
          r.meta.speaker,
          new Date(r.started || r.created).toLocaleDateString(lang(), {
            timeZone: "Africa/Kinshasa",
          }),
        ]
          .filter(Boolean)
          .join(" · "),
      );
    } else describe(p, r);
    const audio = node(p, "audio");
    audio.controls = true;
    audio.preload = "none";
    audio.src = r.audio;
    const activity = (data) => api("/" + r.id + "/activity", data);
    audio.addEventListener(
      "playing",
      () => activity({ action: "listen" }).catch(() => {}),
      { once: true },
    );
    if (simple) return;
    node(p, "small", r.listens + " " + t("écoutes|plays|次播放|बार सुना गया"));
    share(p, r);
    const key = "audio-" + r.id;
    const label = () => (localStorage.getItem(key) ? "★" : "☆");
    button(p, label(), async (b) => {
      const device =
          localStorage.getItem("bookmark-device") || crypto.randomUUID(),
        saved = !localStorage.getItem(key);
      localStorage.setItem("bookmark-device", device);
      await activity({ device, saved });
      if (saved) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
      b.textContent = label();
    }).ariaLabel = t("Favori|Favorite|收藏|पसंदीदा");
  }
  let load;
  if (!home) {
    function setup() {
      archive.replaceChildren();
      node(
        archive,
        "h2",
        simple
          ? t("À réécouter|Listen again|回听|फिर सुनें")
          : tv
            ? "CRI D’ESPOIR TV"
            : t(
                "Émissions & podcasts|Shows & podcasts|节目和播客|कार्यक्रम और पॉडकास्ट",
              ),
      );
      const filters = simple ? node(archive, "details") : archive;
      if (simple) node(filters, "summary", t("Rechercher|Search|搜索|खोजें"));
      const form = node(filters, "form");
      const q = node(form, "input");
      q.type = "search";
      q.placeholder = t(
        "Titre, thème, orateur, catégorie|Title, theme, speaker, category|标题、主题、讲员、类别|शीर्षक, विषय, वक्ता, श्रेणी",
      );
      const date = node(form, "input");
      date.type = "date";
      date.ariaLabel = "Date";
      const language = node(form, "select"),
        sort = node(form, "select"),
        category = node(form, "select");
      category.add(new Option(t("Catégories|Categories|类别|श्रेणियाँ"), ""));
      category.ariaLabel = category.options[0].text;
      language.ariaLabel = "Language";
      sort.ariaLabel = "Sort";
      language.add(new Option(t("Langues|Languages|语言|भाषाएँ"), ""));
      for (const l of ["fr", "en", "zh", "hi"])
        language.add(new Option(l.toUpperCase(), l));
      sort.add(new Option(t("Dernières émissions|Latest|最新|नवीनतम"), ""));
      sort.add(new Option(t("Populaires|Popular|热门|लोकप्रिय"), "popular"));
      node(form, "button", t("Rechercher|Search|搜索|खोजें"));
      const grid = node(archive, "div", "", "airgrid"),
        nav = node(archive, "div");
      let number = 1;
      load = async (reset = false) => {
        try {
          const id = new URLSearchParams(location.search).get("id");
          const data = await api(
            "?" +
              new URLSearchParams({
                kind: tv ? "tv" : "audio",
                page: number,
                category: category.value,
                q: q.value,
                language: language.value,
                day: date.value,
                sort: sort.value,
                ...(id && !reset ? { id } : {}),
              }),
          );
          if (simple)
            filters.hidden =
              !data.items.length &&
              !reset &&
              !q.value &&
              !date.value &&
              !language.value &&
              !category.value;
          for (const name of data.categories)
            if (!Array.from(category.options).some((o) => o.value === name))
              category.add(new Option(name, name));
          const active = [...grid.querySelectorAll("article")].find(
            (a) =>
              a.querySelector("iframe") ||
              a.querySelector("audio")?.paused === false,
          );
          if (
            !reset &&
            active &&
            data.items.some((r) => r.id === active.dataset.ref)
          )
            return;
          const mark = JSON.stringify(
            data.items.map((r) => [r.id, r.meta, r.duration]),
          );
          if (simple && !reset && grid.dataset.mark === mark) return;
          grid.dataset.mark = mark;
          grid.replaceChildren();
          nav.replaceChildren();
          if (!data.items.length)
            node(
              grid,
              "p",
              t(
                "Aucune émission disponible.|No shows available.|暂无节目。|कोई कार्यक्रम उपलब्ध नहीं।",
              ),
            );
          for (const r of data.items) {
            const card = node(grid, "article");
            card.dataset.ref = r.id;
            (tv ? video : episode)(card, r);
          }
          if (number > 1)
            button(nav, "←", () => {
              number--;
              return load(true);
            });
          if (data.more)
            button(nav, "→", () => {
              number++;
              return load(true);
            });
        } catch {
          if (simple && grid.querySelector("audio")) return;
          delete grid.dataset.mark;
          grid.replaceChildren();
          node(grid, "p", offline());
        }
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        number = 1;
        load(true);
      };
      load();
    }
    setup();
    let currentLang = lang();
    new MutationObserver(() => {
      if (lang() === currentLang) return;
      currentLang = lang();
      setup();
      if (!playing) {
        current = null;
        refresh();
      }
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });
  }
  async function update() {
    refresh();
    load?.();
    if (home)
      try {
        const r = (await api("?kind=tv")).items.find((r) => r.phase === "live");
        if (screen.dataset.id !== (r?.id || "")) {
          screen.replaceChildren();
          screen.dataset.id = r?.id || "";
          if (r) video(screen, r);
        }
      } catch {
        screen.replaceChildren();
        screen.dataset.id = "";
      }
  }
  window.addEventListener("broadcast-update", update);
  window.addEventListener("online", update);
  window.addEventListener("pagehide", disconnect);
  setInterval(refresh, 6000);
  setInterval(update, 60000);
  update();
})();

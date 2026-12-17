(() => {
  const words = {
    fr: [
      "Application",
      "Installer",
      "Hors connexion · Pages enregistrées",
      "En ligne",
      "Mettre à jour",
      "Notifications",
      "Activer",
      "Désactiver",
      "Non configurées",
      "Partager → Sur l’écran d’accueil",
      "Installation depuis le menu du navigateur, si disponible.",
      "Accès refusé ou indisponible",
      "Actualités",
      "Fermer",
      "Lecture hors connexion",
      "En savoir plus",
      "Pages enregistrées",
      "Connexion au serveur…",
      "Ouvrir le média",
    ],
    en: [
      "App",
      "Install",
      "Offline · Saved pages",
      "Online",
      "Update",
      "Notifications",
      "Enable",
      "Disable",
      "Not configured",
      "Share → Add to Home Screen",
      "Install from the browser menu if available.",
      "Denied or unavailable",
      "News",
      "Close",
      "Offline reading",
      "Learn more",
      "Pages saved",
      "Connecting…",
      "Open media",
    ],
    zh: [
      "应用",
      "安装",
      "离线 · 已保存的页面",
      "在线",
      "更新",
      "通知",
      "开启",
      "关闭",
      "未配置",
      "共享 → 添加到主屏幕",
      "如支持，可从浏览器菜单安装。",
      "被拒绝或不可用",
      "新闻",
      "关闭",
      "离线阅读",
      "了解更多",
      "已保存页面",
      "连接中…",
      "打开媒体",
    ],
    hi: [
      "ऐप",
      "इंस्टॉल करें",
      "ऑफ़लाइन · सहेजे गए पेज",
      "ऑनलाइन",
      "अपडेट",
      "सूचनाएँ",
      "चालू करें",
      "बंद करें",
      "कॉन्फ़िगर नहीं है",
      "शेयर → होम स्क्रीन पर जोड़ें",
      "यदि उपलब्ध हो तो ब्राउज़र मेनू से इंस्टॉल करें।",
      "अनुमति नहीं या अनुपलब्ध",
      "समाचार",
      "बंद करें",
      "ऑफ़लाइन पढ़ें",
      "और जानें",
      "पेज सहेजे गए",
      "कनेक्ट हो रहा है…",
      "मीडिया खोलें",
    ],
  };
  const lang = () =>
    Object.hasOwn(words, document.documentElement.lang)
      ? document.documentElement.lang
      : "fr";
  const bar = document.createElement("aside");
  bar.className = "app-tools";
  bar.innerHTML = `<span class="app-connect" role="status"></span><button class="app-update" hidden></button>
    <button class="app-install" hidden></button><button class="app-open"></button>`;
  const dialog = document.createElement("dialog");
  dialog.className = "app-panel";
  dialog.setAttribute("aria-labelledby", "app-title");
  dialog.innerHTML = `<button class="app-close">×</button>
    <img src="/icons/192.png" alt="" width="68" height="68">
    <h2 id="app-title">Cri d’Espoir Church</h2>
    <p class="app-hint"></p><button class="app-install" hidden></button>
    <div><strong></strong><span class="app-saved"></span></div>
    <div><strong></strong><button class="app-push" disabled></button></div>
    <p role="status" class="app-error"></p>`;
  let feed = document.querySelector("#church-feed");
  const pageCategories = {
    "notre-pasteur": ["pastor"],
    evenements: ["events"],
    podcasts: ["podcasts"],
    television: ["videos"],
    rediffusions: ["videos"],
    jeunesse: ["youth"],
    bibliotheque: ["library"],
    medias: ["podcasts", "videos"],
    "a-propos": ["events"],
  }[location.pathname.split("/").pop().split(".")[0]];
  if (!feed && pageCategories && document.querySelector("main")) {
    feed = document.createElement("div");
    feed.id = "church-feed";
    feed.hidden = true;
    const main = document.querySelector("main");
    const hero = main.querySelector("section,header");
    if (hero) hero.after(feed);
    else main.append(feed);
  }
  if (feed && !pageCategories) feed.before(bar);
  else (document.querySelector("main") || document.body).append(bar);
  document.body.append(dialog);
  const select = (selector) => dialog.querySelector(selector);
  const installButtons = [
    bar.querySelector(".app-install"),
    select(".app-install"),
  ];
  const push = select(".app-push");
  const update = bar.querySelector(".app-update");
  let promptEvent,
    registration,
    key,
    subscription,
    waiting,
    ready = false,
    reachable = null;
  let articles = [];
  const standalone = () =>
    matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const home = !!document.querySelector("#bulletins");
  const byId = (id) => document.getElementById(id);
  const labels = {
    fr: "Horaires des cultes|Actualités|Communiqués officiels|Publications récentes|Prochains événements|En préparation|Podcasts et rediffusions|Galerie|Mercredi|Vendredi|Dimanche · Francophone|Dimanche · Français et lingala|Dimanche · Évangélique|Premier dimanche du mois · Culte unique avec Sainte-Cène|Horaire à confirmer|Aucune publication pour le moment.|Partager|Enregistrer|Enregistré|Commenter|En attente de validation|Échec de l’opération|Lien copié|Flash info",
    en: "Service times|News|Official notices|Recent posts|Upcoming events|Coming soon|Podcasts and replays|Gallery|Wednesday|Friday|Sunday · French|Sunday · French and Lingala|Sunday · Evangelical|First Sunday of the month · One communion service|Time to be confirmed|Nothing published yet.|Share|Save|Saved|Comment|Awaiting moderation|Action failed|Link copied|News flash",
    zh: "聚会时间|新闻|官方公告|最新发布|近期活动|筹备中|播客及回放|相册|星期三|星期五|周日 · 法语|周日 · 法语及林加拉语|周日 · 福音|每月首个星期日 · 圣餐聚会|时间待定|暂无内容|分享|收藏|已收藏|评论|等待审核|操作失败|链接已复制|快讯",
    hi: "आराधना समय|समाचार|आधिकारिक सूचनाएँ|हाल की पोस्ट|आगामी कार्यक्रम|तैयारी जारी|पॉडकास्ट और रिप्ले|गैलरी|बुधवार|शुक्रवार|रविवार · फ्रेंच|रविवार · फ्रेंच और लिंगाला|रविवार · सुसमाचार|महीने का पहला रविवार · एक प्रभु भोज सभा|समय बाद में|अभी कोई पोस्ट नहीं।|साझा करें|सहेजें|सहेजा गया|टिप्पणी|समीक्षा लंबित|कार्रवाई विफल|लिंक कॉपी हुआ|ताज़ा खबर",
  };
  const el = (tag, value = "") => {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  };
  const photo = (src, alt = "") => {
    const i = el("img");
    i.src = src;
    i.alt = alt;
    i.loading = "lazy";
    return i;
  };
  const translated = (item) =>
    [item.translations[lang()], ...Object.values(item.translations)].find(
      (e) => e?.title && e.body,
    );
  let schedules = {},
    slideData = [],
    position = 0,
    defaults;
  function caption() {
    if (!home || !defaults) return;
    const slide = slideData[position] || {};
    const [title, description, link] = defaults.nodes;
    const first = document.querySelector(".hero-slide");
    if (first && slideData.length)
      first.style.backgroundImage =
        'url("' +
        new URL(defaults.photo || slideData[0].photo, location.origin).href +
        '")';

    title.textContent = slide.title || defaults.title;
    description.textContent = slide.description || defaults.description;
    link.textContent = slide.label || defaults.label;
    link.href = slide.url || defaults.url;
  }
  if (home) {
    const nodes = [
      document.querySelector("h1"),
      document.querySelector(".hero-description"),
      document.querySelector(".hero-actions a"),
    ];
    function capture() {
      defaults = {
        nodes,
        title: nodes[0].textContent,
        description: nodes[1].textContent,
        label: nodes[2].textContent,
        url: nodes[2].href,
      };
      caption();
    }
    capture();
    window.addEventListener("slide-change", (e) => {
      position = e.detail;
      caption();
    });
    window.addEventListener("home-copy", (e) => {
      Object.assign(defaults, e.detail);
      caption();
    });
    byId("language-select").addEventListener("change", () =>
      queueMicrotask(capture),
    );
    byId("updates").onclick = () => dialog.showModal();
    const header = document.querySelector(".site-header");
    header.insertBefore(installButtons[0], byId("updates"));
    async function updateHome() {
      if (byId("preview-only")) return;
      try {
        schedules = await api("pages/a-propos");
        const data = await api("slides");
        if (JSON.stringify(data) !== JSON.stringify(slideData)) {
          slideData = data;
          byId("hero-slides").replaceChildren(
            ...data.map((s, i) => {
              const slide = el("div");
              slide.className = "hero-slide";
              slide.style.backgroundImage =
                'url("' +
                new URL((i === 0 && defaults.photo) || s.photo, location.origin)
                  .href +
                '")';
              return slide;
            }),
          );
          window.dispatchEvent(new Event("slides-ready"));
        }
        render();
      } catch {}
    }
    window.addEventListener("page-update", updateHome);
    window.addEventListener("online", updateHome);
    updateHome();
  }
  function story(item, l) {
    const d = item.details || {},
      text = translated(item),
      card = el("article");
    card.className = "story";
    card.id = "post-" + item.id;
    const meta = el(
      "small",
      (d.pinned ? "★ " : "") +
        (d.author || "Cri d’Espoir Church") +
        " · " +
        new Date(d.date || item.createdAt).toLocaleString(lang(), {
          timeZone: "Africa/Kinshasa",
          dateStyle: "medium",
          timeStyle: "short",
        }),
    );
    if (d.format) meta.append(" · " + d.format);
    meta.prepend(photo("/icons/192.png"));
    card.append(meta, el("h3", text.title), el("p", text.body));
    if (d.event) card.append(el("strong", d.event));
    if (d.content) card.append(el("p", d.content));
    for (const url of d.photos || []) card.append(photo(url, text.title));
    if (item.media) {
      const a = el("a", words[lang()][18]);
      a.href = item.media;
      card.append(a);
      if (/\.mp4($|\?)/i.test(item.media)) {
        const video = el("video");
        video.controls = true;
        video.preload = "none";
        video.src = item.media;
        card.append(video);
      }
    }
    const note = el("p");
    note.role = "status";
    const send = (action, body) =>
      api("publications/" + item.id + "/" + action, "POST", body);
    function action(label, fn) {
      const b = el("button", label);
      card.append(b);
      b.onclick = async () => {
        b.disabled = true;
        try {
          await fn(b);
        } catch (e) {
          if (e.name !== "AbortError") note.textContent = l[21];
        } finally {
          b.disabled = false;
        }
      };
    }
    if (d.comments && item.commentCount) {
      const section = document.createElement("details");
      const label = document.createElement("summary");
      label.textContent = l[19] + " · " + item.commentCount;
      section.append(label);
      card.append(section);
      section.ontoggle = async () => {
        if (!section.open) return;
        section.replaceChildren(label);
        try {
          for (const c of await api("publications/" + item.id + "/comments")) {
            const p = document.createElement("p");
            p.textContent = c.body + " ";
            const b = document.createElement("button");
            b.textContent =
              "⚑ " +
              ({ en: "Report", zh: "举报", hi: "रिपोर्ट करें" }[
                document.documentElement.lang
              ] || "Signaler");
            b.onclick = async () => {
              try {
                await api("comments/" + c.id + "/report", "POST", {});
                b.disabled = true;
                b.textContent = "✓";
              } catch {
                b.textContent = "!";
              }
            };
            p.append(b);
            section.append(p);
          }
        } catch {
          label.textContent = "⚠ " + l[19];
        }
      };
    }
    if (d.comments)
      action(l[19] + " · " + item.commentCount, async () => {
        const body = prompt(l[19]);
        if (!body?.trim()) return;
        await send("comments", { body });
        note.textContent = l[20];
      });
    action(l[16], async () => {
      const url = location.origin + location.pathname + "#" + card.id;
      if (navigator.share) await navigator.share({ title: text.title, url });
      else {
        await navigator.clipboard.writeText(url);
        note.textContent = l[22];
      }
      await send("share", {});
    });
    const key = "saved-" + item.id;
    let saved = false;
    try {
      saved = !!localStorage.getItem(key);
    } catch {}
    action(l[saved ? 18 : 17], async (b) => {
      const device =
        localStorage.getItem("bookmark-device") || crypto.randomUUID();
      localStorage.setItem("bookmark-device", device);
      saved = (await send("favorite", { saved: !saved, device })).saved;
      if (saved) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
      b.textContent = l[saved ? 18 : 17];
    });
    card.append(note);
    return card;
  }
  let lastDisplay;
  function display() {
    const signature = JSON.stringify([
      lang(),
      articles,
      schedules,
      new Date(Date.now() + 3600000).toISOString().slice(0, 10),
    ]);
    if (signature === lastDisplay) return;
    lastDisplay = signature;
    const l = labels[lang()].split("|");
    const destinations = (item) =>
      item.details.destinations || [
        "home",
        { videos: "media", podcasts: "media" }[item.category] || item.category,
      ];
    const mediaCategory = {
      podcasts: "podcasts",
      television: "videos",
      rediffusions: "videos",
    }[document.body.dataset.page];
    const relevant = articles.filter(
      (item) =>
        translated(item) &&
        (!mediaCategory || item.category === mediaCategory) &&
        destinations(item).some((d) =>
          home
            ? ["news", "home", "events", "gallery"].includes(d)
            : pageCategories.includes(d) ||
              (d === "media" &&
                pageCategories.some((c) =>
                  ["videos", "podcasts"].includes(c),
                )) ||
              (mediaCategory && d === "home"),
        ),
    );
    feed.hidden = !home && !relevant.length;
    feed.replaceChildren();
    if (!home) feed.append(el("h2", words[lang()][12]));
    else {
      document
        .querySelectorAll("[data-copy]")
        .forEach((n) => (n.textContent = l[n.dataset.copy]));
      const times = schedules[lang()]?.schedule || schedules.fr?.schedule || [];
      byId("times").replaceChildren(
        ...[
          "17h00 – 19h30",
          "17h00 – 19h30",
          "07h00 – 09h15",
          "09h45 – 11h30",
          "15h30 – 18h00",
        ].map((v, i) => {
          const row = el("div", l[8 + i]);
          row.append(el("b", times[i] || v));
          return row;
        }),
      );
      byId("communion").textContent = l[13] + " · " + (times[5] || l[14]);
      byId("photos").replaceChildren(
        ...["eglise-1", "eglise-4", "eglise-6"].map((name) =>
          photo("/images/" + name + ".jpeg", "Cri d’Espoir Church"),
        ),
      );
      byId("bulletins").replaceChildren();
      byId("event-list").replaceChildren();
      const flash = relevant.find(
        (i) => i.details.pinned || i.category === "announcements",
      );
      byId("flash").hidden = !flash;
      if (flash)
        byId("flash").textContent = l[23] + "  ·  " + translated(flash).title;
    }
    for (const item of relevant) {
      if (!home) {
        feed.append(story(item, l));
        continue;
      }
      const dest = destinations(item);
      if (
        dest.includes("events") &&
        (!item.details.event ||
          item.details.event >=
            new Date(Date.now() + 3600000).toISOString().slice(0, 10))
      ) {
        const card = story(item, l);
        card.id += "-event";
        byId("event-list").append(card);
      }
      if (dest.includes("gallery"))
        byId("photos").prepend(
          ...(item.details.photos || []).map((src) =>
            photo(src, translated(item).title),
          ),
        );
      if (dest.some((d) => ["home", "news"].includes(d)))
        (item.category === "announcements" ? byId("bulletins") : feed).append(
          story(item, l),
        );
    }
    if (home)
      for (const node of [feed, byId("event-list"), byId("bulletins")])
        if (!node.children.length) node.append(el("p", l[15]));
    if (
      location.hash.startsWith("#post-") &&
      !byId(location.hash.slice(1))?.matches(":hover")
    ) {
      const target = byId(location.hash.slice(1));
      if (target && window.lastAnchor !== location.hash) {
        target.scrollIntoView();
        window.lastAnchor = location.hash;
      }
    }
  }
  function render() {
    const t = words[lang()];
    const offline = !navigator.onLine || reachable === false;
    bar.classList.toggle("is-offline", offline);
    bar.querySelector(".app-connect").textContent = offline
      ? t[2]
      : reachable
        ? t[3]
        : t[17];
    bar.querySelector(".app-open").textContent = t[0];
    update.hidden = !waiting;
    update.textContent = t[4];
    installButtons.forEach((button) => {
      button.hidden = !promptEvent || standalone();
      button.textContent = "↓  " + t[1];
    });
    select(".app-close").ariaLabel = t[13];
    select(".app-hint").textContent =
      standalone() || promptEvent
        ? ""
        : /iPhone|iPad|iPod/.test(navigator.userAgent)
          ? t[9]
          : t[10];
    const labels = dialog.querySelectorAll("strong");
    labels[0].textContent = t[14];
    labels[1].textContent = t[5];
    select(".app-saved").textContent = ready ? t[16] : "—";
    push.disabled = offline || !registration || (!key && !subscription);
    push.textContent = subscription ? t[7] : key ? t[6] : t[8];
    if (feed) display();
  }
  new MutationObserver(render).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  bar.querySelector(".app-open").onclick = () => dialog.showModal();
  select(".app-close").onclick = () => dialog.close();
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event;
    render();
  });
  window.addEventListener("appinstalled", () => {
    promptEvent = null;
    render();
  });
  for (const button of installButtons)
    button.onclick = async () => {
      await promptEvent?.prompt();
      promptEvent = null;
      render();
    };
  async function api(route, method = "GET", body) {
    const response = await fetch("/api/v1/" + route, {
      method,
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw Error("API");
    return response.status === 204 ? null : response.json();
  }
  let syncId = 0;
  async function sync() {
    const current = ++syncId;
    if (document.getElementById("preview-only")) return;
    if (navigator.onLine) {
      try {
        if (feed) {
          const items = [];
          for (let page = 1; ; page++) {
            const result = await api("publications?limit=100&page=" + page);
            if (current !== syncId) return;
            items.push(...result.items);
            if (!result.items.length || items.length >= result.total) break;
          }
          articles = items;
        }
        const config = await api("push/key");
        if (current !== syncId) return;
        reachable = true;
        if (registration?.pushManager && "Notification" in window) {
          key = config.key;
          subscription = await registration.pushManager.getSubscription();
        }
      } catch {
        if (current !== syncId) return;
        reachable = false;
      }
    }
    render();
  }
  push.onclick = async () => {
    push.disabled = true;
    select(".app-error").textContent = "";
    try {
      if (subscription) {
        await api("push/subscriptions", "DELETE", {
          endpoint: subscription.endpoint,
        });
        await subscription.unsubscribe();
        subscription = null;
      } else {
        if ((await Notification.requestPermission()) !== "granted")
          throw Error();
        const sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
        try {
          await api("push/subscriptions", "POST", sub);
        } catch (error) {
          await sub.unsubscribe();
          throw error;
        }
        subscription = sub;
      }
    } catch {
      select(".app-error").textContent = words[lang()][11];
    }
    render();
  };
  window.addEventListener("offline", render);
  window.addEventListener("online", sync);
  window.addEventListener("focus", () => {
    sync();
  });
  render();
  sync();
  if (feed)
    setInterval(() => {
      if (!document.hidden) sync();
    }, 60000);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) sync();
  });
  if (!document.getElementById("preview-only") && "EventSource" in window) {
    const stream = new EventSource("/api/v1/events");
    stream.onmessage = (event) => {
      if (
        ["pages", "locations", "programs", "publications"].includes(
          JSON.parse(event.data).topic,
        )
      )
        window.dispatchEvent(new Event("community-update"));
      if (JSON.parse(event.data).topic === "broadcasts")
        window.dispatchEvent(new Event("broadcast-update"));
      if (JSON.parse(event.data).topic === "publications") sync();
      if (["slides", "pages"].includes(JSON.parse(event.data).topic))
        window.dispatchEvent(new Event("page-update"));
    };
    stream.onopen = () => {
      window.dispatchEvent(new Event("community-update"));
      window.dispatchEvent(new Event("page-update"));
      sync();
    };
  }
  if (!("serviceWorker" in navigator)) return;
  const controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (controlled) location.reload();
  });
  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .then(async (reg) => {
      registration = reg;
      function check() {
        waiting =
          reg.waiting && navigator.serviceWorker.controller
            ? reg.waiting
            : null;
        render();
      }
      update.onclick = () => waiting?.postMessage("activate");
      check();
      reg.addEventListener("updatefound", () =>
        reg.installing?.addEventListener("statechange", check),
      );
      await navigator.serviceWorker.ready;
      ready = true;
      render();
      sync();
    })
    .catch(() => {
      select(".app-error").textContent = words[lang()][11];
    });
})();

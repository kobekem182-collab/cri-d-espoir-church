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
    boutique: ["boutique"],
    dons: ["dons"],
    genese: ["genese"],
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
  const tr = (s) =>
    s.split("|")[["fr", "en", "zh", "hi"].indexOf(lang())] || s.split("|")[0];
  const clipObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.intersectionRatio < 0.35) entry.target.pause();
    },
    { threshold: [0, 0.35] },
  );
  const zoom = el("dialog");
  zoom.className = "church-zoom";
  document.body.append(zoom);
  function enlarge(img) {
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.onclick = () => {
      const close = el("button", "×");
      close.ariaLabel = words[lang()][13];
      close.onclick = () => zoom.close();
      zoom.replaceChildren(close, photo(img.src, img.alt));
      zoom.showModal();
    };
    img.onkeydown = (e) => {
      if (["Enter", " "].includes(e.key)) {
        e.preventDefault();
        img.click();
      }
    };
    return img;
  }
  function testimony() {
    const root = byId("witness");
    root.querySelector("h2").textContent = tr(
      "Témoignages|Testimonies|见证|गवाहियाँ",
    );
    const box = root.querySelector("details");
    if (box.dataset.lang === lang()) return;
    box.dataset.lang = lang();
    const form = el("form");
    form.id = "witness-form";
    box.replaceChildren(
      el(
        "summary",
        tr("Proposer un témoignage|Share a testimony|提交见证|गवाही भेजें"),
      ),
      form,
    );
    function add(name, label, type = "text") {
      const l = el("label", tr(label)),
        f = el(type === "textarea" || type === "select" ? type : "input");
      if (f.tagName === "INPUT") f.type = type;
      f.name = name;
      f.required = !["author", "url"].includes(name);
      l.append(f);
      form.append(l);
      return f;
    }
    add("title", "Titre|Title|标题|शीर्षक").maxLength = 160;
    add(
      "author",
      "Nom public facultatif|Optional public name|公开姓名（可选）|वैकल्पिक सार्वजनिक नाम",
    ).maxLength = 100;
    add(
      "body",
      "Votre témoignage|Your testimony|您的见证|आपकी गवाही",
      "textarea",
    ).maxLength = 4000;
    const type = add("type", "Format|Format|形式|प्रारूप", "select");
    for (const [key, text] of Object.entries({
      text: "Texte|Text|文字|पाठ",
      photo: "Photo|Photo|照片|फ़ोटो",
      audio: "Audio|Audio|音频|ऑडियो",
      video: "Vidéo|Video|视频|वीडियो",
    }))
      type.add(new Option(tr(text), key));
    const url = add(
      "url",
      "Lien public HTTPS du média|Public HTTPS media link|公开 HTTPS 链接|सार्वजनिक HTTPS लिंक",
      "url",
    );
    type.onchange = () => {
      url.disabled = type.value === "text";
      url.required = !url.disabled;
      url.parentElement.hidden = url.disabled;
    };
    type.onchange();
    add(
      "consent",
      "J’ai les autorisations et j’accepte la publication après validation.|I have permission and consent to publication after review.|我已获得许可并同意审核后发布。|मेरे पास अनुमति है और मैं समीक्षा के बाद प्रकाशन से सहमत हूँ।",
      "checkbox",
    );
    const submit = el("button", tr("Envoyer|Submit|提交|भेजें")),
      note = el("output");
    form.append(submit, note);
    form.onsubmit = async (e) => {
      e.preventDefault();
      submit.disabled = true;
      try {
        await api("testimonies", "POST", {
          url: "",
          ...Object.fromEntries(new FormData(form)),
          language: lang(),
          consent: form.elements.consent.checked,
        });
        form.reset();
        type.onchange();
        note.textContent = labels[lang()].split("|")[20];
      } catch {
        note.textContent = labels[lang()].split("|")[21];
      } finally {
        submit.disabled = false;
      }
    };
  }
  function interactions(item, card, action, send, note) {
    const d = item.details,
      key = "liked-" + item.id,
      link = location.origin + location.pathname + "#" + card.id;
    let liked = !!localStorage.getItem(key);
    const caption = () =>
      (liked ? "♥ " : "♡ ") + tr("J’aime|Like|赞|पसंद") + " · " + item.likes;
    action(caption(), async (b) => {
      const device =
        localStorage.getItem("bookmark-device") || crypto.randomUUID();
      localStorage.setItem("bookmark-device", device);
      liked = (await send("like", { saved: !liked, device })).saved;
      if (liked) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
      b.textContent = caption();
      sync();
    });
    const counts = el("small", "↗ " + item.shares + " · ★ " + item.favorites);
    card.append(counts);
    const options = el("div");
    options.hidden = true;
    action("↗ WhatsApp · Facebook · SMS", () => {
      options.hidden = !options.hidden;
    });
    for (const [title, base] of Object.entries({
      WhatsApp: "https://wa.me/?text=",
      Facebook: "https://www.facebook.com/sharer/sharer.php?u=",
      SMS: "sms:?body=",
    })) {
      const a = el("a", title);
      a.href = base + encodeURIComponent(link);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.onclick = () => send("share", {}).catch(() => {});
      options.append(a);
    }
    const copy = el(
      "button",
      tr("Copier le lien|Copy link|复制链接|लिंक कॉपी करें"),
    );
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(link);
        note.textContent = labels[lang()].split("|")[22];
      } catch {
        note.textContent = link;
      }
    };
    options.append(copy);
    card.append(options);
    if (d.download)
      for (const [i, src] of (d.photos || []).entries()) {
        if (!src.startsWith("/")) continue;
        const a = el("a", "↓ Photo " + (i + 1));
        a.href = src;
        a.download = "Cri-Espoir-" + (i + 1) + ".jpg";
        card.append(a);
        if (navigator.canShare)
          action("↗ Photo " + (i + 1), async () => {
            const r = await fetch(src, { credentials: "omit" });
            if (!r.ok) throw Error();
            const files = [
              new File([await r.blob()], a.download, { type: "image/jpeg" }),
            ];
            if (!navigator.canShare({ files })) throw Error();
            await navigator.share({ files });
            await send("share", {});
          });
      }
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
    if (d.format && lang() === "fr") meta.append(" · " + d.format);
    meta.prepend(photo("/icons/192.png"));
    card.append(meta, el("h3", text.title), el("p", text.body));
    if (d.event) card.append(el("strong", d.event));
    if (d.content) card.append(el("p", d.content));
    for (const url of d.photos || [])
      card.append(enlarge(photo(url, text.title)));
    if (d.clip) {
      const video = el("video");
      video.src = "/api/v1/clips/" + d.clip;
      video.controls = true;
      video.playsInline = true;
      video.muted = true;
      video.preload = "none";
      video.onplay = () => {
        for (const v of document.querySelectorAll(".story video"))
          if (v !== video) v.pause();
      };
      card.append(video);
      clipObserver.observe(video);
    }
    if (item.media) {
      if (/\.(mp3|wav|m4a|ogg)(\?|$)/i.test(item.media)) {
        const a = el("audio");
        a.controls = true;
        a.src = item.media;
        a.preload = "none";
        card.append(a);
      }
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
    interactions(item, card, action, send, note);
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
    clipObserver.disconnect();
    feed.replaceChildren();
    if (!home && mediaCategory !== "podcasts")
      feed.append(el("h2", words[lang()][12]));
    if (home) {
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
      testimony();
      byId("witness-list").replaceChildren();
      byId("album-posts").replaceChildren();
      const shorts = byId("shorts");
      shorts.hidden = true;
      shorts.querySelector("div").replaceChildren();
      shorts.querySelector("h2").textContent = tr(
        "Vidéos courtes|Short videos|短视频|लघु वीडियो",
      );
      const album = byId("album-filter"),
        previous = album.value;
      album.replaceChildren(
        new Option(tr("Tous les albums|All albums|全部相册|सभी एल्बम"), ""),
      );
      for (const name of new Set(
        relevant
          .filter((i) => destinations(i).includes("gallery"))
          .map((i) => i.details.album || i.category),
      ))
        album.add(new Option(name, name));
      album.value = previous;
      album.hidden = album.options.length < 2;
      album.onchange = () => {
        lastDisplay = null;
        display();
      };
      byId("photos").replaceChildren(
        ...(album.value ? [] : ["eglise-1", "eglise-4", "eglise-6"]).map(
          (name) =>
            enlarge(photo("/images/" + name + ".jpeg", "Cri d’Espoir Church")),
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
        if (mediaCategory === "podcasts") {
          if (!item.media) continue;
          const row = el("article");
          row.className = "story";
          row.id = "post-" + item.id;
          row.append(el("h3", translated(item).title));
          if (/\.(mp3|wav|m4a|ogg|aac|opus)([?#]|$)/i.test(item.media)) {
            const player = el("audio");
            player.preload = "none";
            player.controls = true;
            player.src = item.media;
            row.append(player);
          } else {
            const a = el("a", words[lang()][18]);
            a.href = item.media;
            row.append(a);
          }
          feed.append(row);
        } else feed.append(story(item, l));
        continue;
      }
      const dest = destinations(item);
      if (item.category === "testimonies") {
        byId("witness-list").append(story(item, l));
        continue;
      }
      if (item.details.clip) {
        byId("shorts").hidden = false;
        byId("shorts").querySelector("div").append(story(item, l));
        continue;
      }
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
      if (
        dest.includes("gallery") &&
        (!byId("album-filter").value ||
          byId("album-filter").value === (item.details.album || item.category))
      ) {
        if (!dest.some((d) => ["home", "news"].includes(d)))
          byId("album-posts").append(story(item, l));
        byId("photos").prepend(
          ...(item.details.photos || []).map((src) =>
            enlarge(photo(src, translated(item).title)),
          ),
        );
      }
      if (dest.some((d) => ["home", "news"].includes(d)))
        (item.category === "announcements" ? byId("bulletins") : feed).append(
          story(item, l),
        );
    }
    if (mediaCategory === "podcasts") feed.hidden = !feed.childElementCount;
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
  const inbox = el("section"),
    preferences = el("details"),
    streamList = el("ol");
  inbox.className = "notice-center";
  inbox.append(preferences, streamList);
  dialog.append(inbox);
  const topicLabels = {
    announcements: "Communiqués|Announcements|公告|घोषणाएँ",
    publications: "Publications|Posts|帖子|पोस्ट",
    photos: "Photos|Photos|照片|फ़ोटो",
    events: "Événements|Events|活动|कार्यक्रम",
    services: "Cultes|Services|聚会|आराधना",
    testimonies: "Témoignages|Testimonies|见证|गवाहियाँ",
    radio: "Radio|Radio|电台|रेडियो",
    live: "Télévision|TV|电视|टीवी",
    podcasts: "Podcasts|Podcasts|播客|पॉडकास्ट",
    youth: "Jeunesse|Youth|青年|युवा",
  };
  function excluded() {
    return Object.keys(topicLabels).filter((k) =>
      localStorage.getItem("exclude-" + k),
    );
  }
  function updatePreferences(sub) {
    return api("push/preferences", "PUT", {
      endpoint: sub.endpoint,
      excluded: excluded(),
    });
  }
  async function notifications() {
    try {
      if (preferences.dataset.lang !== lang()) {
        preferences.dataset.lang = lang();
        preferences.replaceChildren(
          el("summary", tr("Préférences|Preferences|偏好|प्राथमिकताएँ")),
        );
        for (const [topic, title] of Object.entries(topicLabels)) {
          const label = el("label", tr(title)),
            check = el("input");
          check.type = "checkbox";
          check.checked = !excluded().includes(topic);
          check.onchange = async () => {
            if (check.checked) localStorage.removeItem("exclude-" + topic);
            else localStorage.setItem("exclude-" + topic, "1");
            try {
              if (subscription) await updatePreferences(subscription);
            } catch {
              select(".app-error").textContent = words[lang()][11];
            }
            notifications();
          };
          label.prepend(check);
          preferences.append(label);
        }
      }
      const rows = (await api("news")).filter(
        (n) => !excluded().includes(n.topic),
      );
      const seen = Number(localStorage.getItem("last-notice") || 0);
      const unread = dialog.open ? 0 : rows.filter((r) => r.id > seen).length;
      if (dialog.open && rows.length)
        localStorage.setItem("last-notice", Math.max(seen, rows[0].id));
      if (home) byId("updates").dataset.unread = unread || "";
      streamList.replaceChildren(
        ...rows.map((r) =>
          el(
            "li",
            new Date(r.created.replace(" ", "T") + "Z").toLocaleDateString(
              lang(),
              { timeZone: "Africa/Kinshasa" },
            ) +
              " · " +
              r.title,
          ),
        ),
      );
      if (!rows.length)
        streamList.append(el("li", labels[lang()].split("|")[15]));
    } catch {
      streamList.replaceChildren(el("li", words[lang()][11]));
    }
  }
  dialog.addEventListener("toggle", () => {
    if (dialog.open) notifications();
  });
  if (!byId("preview-only")) notifications();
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
          await updatePreferences(sub);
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
        ["notifications", "publications", "programs", "broadcasts"].includes(
          JSON.parse(event.data).topic,
        )
      )
        notifications();
      if (JSON.parse(event.data).topic === "interactions") sync();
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
      const reload = el(
        "button",
        tr("Actualiser l’application|Refresh app|刷新应用|ऐप रीफ़्रेश करें"),
      );
      reload.onclick = async () => {
        try {
          await reg.update();
          if (reg.waiting) reg.waiting.postMessage("activate");
          else location.reload();
        } catch {
          select(".app-error").textContent = words[lang()][11];
        }
      };
      dialog.append(reload);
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

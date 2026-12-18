(() => {
  const $ = (s) => document.querySelector(s),
    page = document.body.dataset.page;
  const create = (tag, value = "", cls = "") => {
    const n = document.createElement(tag);
    n.textContent = value;
    n.className = cls;
    return n;
  };
  const link = (url, label) => {
    const a = create("a", label, "more5");
    a.href = url;
    return a;
  };
  const copy = {
    mediaTitle:
      "La Parole de Dieu, partout avec vous.|God’s word, wherever you are.|神的话语，随时随地。|परमेश्वर का वचन, हर जगह।",

    all: "Tous les événements →|All events →|全部活动 →|सभी कार्यक्रम →",
    contact: "Restons en contact|Get in touch|联系我们|संपर्क करें",
    hello:
      "Une question, une visite ou une demande de prière ? Écrivez à notre équipe de Kinshasa.|For questions, visits or prayer requests, write to our Kinshasa team.|如需咨询、探访或代祷，请联系金沙萨团队。|प्रश्न, भेंट या प्रार्थना के लिए हमारी किन्शासा टीम से संपर्क करें।",
    write: "Écrire à l’église|Write to the church|联系教会|चर्च को लिखें",
    call: "Appel|Call|电话|कॉल",
    name: "Nom complet|Full name|姓名|पूरा नाम",
    subject: "Objet|Subject|主题|विषय",
    message: "Message|Message|留言|संदेश",
    send: "Envoyer|Send|发送|भेजें",
    landmark:
      "Entre la Police et Kin Marché|Between the police station and Kin Marché|警察局与 Kin Marché 之间|पुलिस और Kin Marché के बीच",
    route: "Itinéraire →|Directions →|路线 →|दिशा →",
    world:
      "Une mission internationale|International mission|国际使命|अंतरराष्ट्रीय मिशन",
    ok: "Demande reçue par l’église.|Request received by the church.|教会已收到请求。|चर्च को अनुरोध मिला।",
    fail: "Envoi non confirmé. Vérifiez vos informations et votre connexion.|Unable to confirm. Check your details and connection.|未能确认，请检查信息和网络。|जानकारी और कनेक्शन जाँचें।",
    evenements: "Événements|Events|活动|कार्यक्रम",
    genese: "GENÈSE|GENESIS|创世记|उत्पत्ति",
    radio: "Radio|Radio|电台|रेडियो",
    television: "Télévision|Television|电视|टेलीविजन",
    podcasts: "Podcasts|Podcasts|播客|पॉडकास्ट",
    rediffusions: "Rediffusions|Replays|回放|पुनः प्रसारण",
    media: "Médias|Media|媒体|मीडिया",
    "intro-genese":
      "Présentation du programme en préparation.|Program details coming soon.|项目介绍即将推出。|कार्यक्रम विवरण जल्द आएगा।",
    "intro-evenements":
      "Les programmes de notre communauté · Heure de Kinshasa|Our community calendar · Kinshasa time|活动日历 · 金沙萨时间|हमारे कार्यक्रम · किन्शासा समय",
    "intro-radio":
      "Le studio de la communauté · Kinshasa|Community studio · Kinshasa|社区电台 · 金沙萨|सामुदायिक स्टूडियो · किंशासा",
    "intro-television":
      "Retrouvez les vidéos de l’église sur la chaîne officielle.|Watch videos on our official channel.|访问我们的官方频道。|हमारे आधिकारिक चैनल पर वीडियो देखें।",
    "intro-podcasts":
      "Les derniers épisodes publiés par l’église.|Latest episodes from the church.|教会最新节目。|चर्च के नवीनतम एपिसोड।",
    "intro-rediffusions":
      "Les vidéos publiées par notre équipe.|Videos from the church.|教会发布的视频。|चर्च के वीडियो।",
    upcoming: "À venir|Upcoming|即将举行|आगामी",
    current: "En cours|In progress|进行中|जारी",
    past: "Passés|Past|已结束|समाप्त",
    pending:
      "Dates à confirmer|Dates to be confirmed|日期待定|तिथि की पुष्टि बाकी",
    weekly: "Chaque semaine|Weekly|每周|साप्ताहिक",
    monthly: "Chaque mois|Monthly|每月|मासिक",
    quarterly: "Chaque trimestre|Quarterly|每季度|त्रैमासिक",
    annual: "Chaque année|Yearly|每年|वार्षिक",
    attend: "S’inscrire|Register|报名|पंजीकरण",
    hours: "Horaires des cultes|Services|聚会时间|आराधना समय",
    sun: "Premier dimanche · Culte unique avec Sainte-Cène à la place des trois cultes|First Sunday · One communion service replaces all three|每月首个周日仅举行圣餐聚会|पहले रविवार को तीनों की जगह एक प्रभु भोज सभा",
    wait: "Horaire à confirmer|Time to be confirmed|时间待定|समय तय होना है",
    days: "Mercredi / Vendredi / Dimanche · Francophone / Dimanche · Français et lingala / Dimanche · Évangélique|Wednesday / Friday / Sunday · French / Sunday · French & Lingala / Sunday · Evangelical|周三 / 周五 / 周日 · 法语 / 周日 · 双语 / 周日 · 福音|बुधवार / शुक्रवार / रविवार · फ्रेंच / रविवार · द्विभाषी / रविवार · सुसमाचार",
    home: "Accueil|Home|首页|होम",
    empty:
      "Aucun contenu publié.|Nothing published yet.|暂无内容。|अभी कोई सामग्री नहीं।",
    error: "Service indisponible|Service unavailable|服务不可用|सेवा उपलब्ध नहीं",
    ministry: "Programmes|Programs|项目|कार्यक्रम",
    slogan:
      "Délivrer — Former — Envoyer|Deliver — Train — Send|释放 — 装备 — 差派|मुक्ति — प्रशिक्षण — प्रेषण",
  };
  const lang = () =>
    ["fr", "en", "zh", "hi"].includes(document.documentElement.lang)
      ? document.documentElement.lang
      : "fr";
  const t = (k) =>
    copy[k]?.split("|")[["fr", "en", "zh", "hi"].indexOf(lang())] || k;
  const local =
    $("#edition-lang") || (page === "contact" && $("#languageSelect"));
  if (local) {
    try {
      local.value = localStorage.getItem("churchLanguage") || "fr";
    } catch {}
    document.documentElement.lang = local.value;
    local.onchange = () => {
      document.documentElement.lang = local.value;
      try {
        localStorage.setItem("churchLanguage", local.value);
      } catch {}
    };
  }
  if (page) {
    const nav = create("nav", "", "footer5");
    const logo = create("img");
    logo.src = "/icons/192.png";
    logo.width = 50;
    logo.alt = "Cri d’Espoir Church";
    nav.append(logo);
    for (const [key, path] of Object.entries({
      home: "/",
      evenements: "evenements.html",
      genese: "genese.html",
      media: "medias.html",
      contact: "contact.html",
    })) {
      const a = link(path, "");
      a.dataset.t = key;
      nav.append(a);
    }
    const motto = create("small");
    motto.dataset.t = "slogan";
    nav.append(motto);
    const footer = $("footer:not(.donation-intro-footer)");
    if (footer) footer.before(nav);
    else document.body.append(nav);
    const hero = $(
      ".about-hero,.pastor-hero,.library-hero,.boutique-hero,.registration-hero,.youth-hero,.contact-hero,.newhero,.media-hero,.donation-hero",
    );
    if (hero) {
      hero.classList.add("cover5");
      const photo = create("img", "", "feature5");
      photo.src =
        "/images/" +
        ({
          "a-propos": "eglise-3",
          "notre-pasteur": "Couple-pastoral",
          bibliotheque: "bibliotheque-1",
          boutique: "boutique-2",
          jeunesse: "jeunesse-generation",
          medias: "medias-audio",
          podcasts: "medias-audio",
          radio: "medias-audio",
          contact: "eglise-4",
          genese: "eglise-6",
          evenements: "eglise-1",
          dons: "eglise-2",
        }[page] || "eglise-5") +
        (page === "jeunesse" ? ".jpg" : ".jpeg");
      photo.alt = "";
      hero.append(photo);
    }
  }
  const api = async (path, data) => {
    if ($("#preview-only")) throw Error();
    const res = await fetch("/api/v1/" + path, {
      method: data ? "POST" : "GET",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw Error();
    if (!data) return res.json();
  };
  document.addEventListener("submit", async (event) => {
    const form = event.target;
    if (!form.dataset.inbox) return;
    event.preventDefault();
    const result = form.querySelector("[data-result]"),
      submit = form.querySelector("button[type=submit],button:not([type])");
    submit.disabled = true;
    result.hidden = false;
    result.textContent = "…";
    try {
      const data = Object.fromEntries(new FormData(form));
      await api("inbox/" + form.dataset.inbox, data);
      for (const input of form.querySelectorAll(
        "textarea,input:not([type=hidden])",
      ))
        input.value = "";
      result.textContent = t("ok");
    } catch {
      result.textContent = t("fail");
    } finally {
      submit.disabled = false;
    }
  });
  let programs = [],
    times = [],
    posts = [],
    loaded = false;
  function registration(p) {
    const details = create("details");
    details.append(create("summary", t("attend")));
    const form = create("form");
    form.dataset.inbox = "programs";
    form.method = "post";
    for (const name of ["name", "email", "program"]) {
      const input = create("input");
      input.name = name;
      input.required = true;
      input.type =
        name === "program" ? "hidden" : name === "email" ? "email" : "text";
      if (name === "program") {
        input.value = p.id;
        form.append(input);
      } else {
        const label = create("label", name === "name" ? t("name") : "Email");
        label.append(input);
        form.append(label);
      }
    }
    const result = create("p");
    result.dataset.result = "";
    result.role = "status";
    form.append(create("button", t("send"), "more5"), result);
    details.append(form);
    return details;
  }
  function eventCard(p) {
    const translated = p.translations?.[lang()];
    p = {
      ...p,
      title: translated?.title || p.title,
      description: translated?.description || p.description,
    };
    const card = create("article", "", "program5");
    const first = p.photos?.[0];
    if (first) {
      const img = create("img");
      img.src = first;
      img.alt = p.title;
      img.loading = "lazy";
      card.append(img);
    }
    const line = [
      p.slot.date &&
        new Date(p.slot.start).toLocaleDateString(lang(), {
          timeZone: "Africa/Kinshasa",
          dateStyle: "long",
        }),
      p.start,
      p.end,
      p.frequency !== "once" && t(p.frequency),
    ]
      .filter(Boolean)
      .join(" · ");
    card.append(
      create("small", line || t("pending")),
      create("h3", p.title),
      create("p", p.description),
    );
    if (!page) return card;
    if (p.place || p.speakers)
      card.append(
        create("strong", [p.place, p.speakers].filter(Boolean).join(" · ")),
      );
    for (const src of p.photos?.slice(1) || []) {
      const img = create("img");
      img.src = src;
      img.alt = p.title;
      img.loading = "lazy";
      card.append(img);
    }
    if (p.slot.phase !== "past") {
      if (p.slot.phase === "upcoming" && p.start) {
        const clock = create("time");
        clock.dataset.start = p.slot.start;
        card.append(clock);
      }
      if (p.zoom) card.append(link(p.zoom, "Zoom →"));
      if (p.registration) card.append(registration(p));
    }
    return card;
  }
  function tick() {
    for (const node of document.querySelectorAll("[data-start]")) {
      const n = Math.max(
        0,
        Math.ceil((node.dataset.start - Date.now()) / 1000),
      );
      node.textContent =
        "− " +
        Math.floor(n / 86400) +
        " d  " +
        [Math.floor(n / 3600) % 24, Math.floor(n / 60) % 60, n % 60]
          .map((v) => String(v).padStart(2, "0"))
          .join(":");
    }
  }
  function render() {
    document.querySelectorAll("[data-t]").forEach((node) => {
      if (node.dataset.lang5 !== lang()) {
        node.textContent = t(node.dataset.t);
        node.dataset.lang5 = lang();
      }
    });
    if (page === "notre-pasteur") {
      const labels = [
        "name",
        "Email",
        "Téléphone|Phone|电话|फ़ोन",
        "Date|Date|日期|तिथि",
        "Heure|Time|时间|समय",
        "subject",
        "message",
      ];
      document
        .querySelectorAll("#pastor-request-form label")
        .forEach((node, i) => {
          const key = labels[i];
          if (key)
            node.textContent = key.includes("|")
              ? key.split("|")[["fr", "en", "zh", "hi"].indexOf(lang())]
              : t(key);
        });
      $("#pastor-request-form button[type=submit]").textContent = t("send");
    }
    const eventSelect = $("#eventId");
    if (eventSelect) {
      const saved = eventSelect.value,
        open = programs.filter(
          (p) => p.registration && p.slot.phase !== "past",
        );
      eventSelect.replaceChildren(
        new Option(
          open.length ? t("attend") : loaded ? t("empty") : t("error"),
          "",
        ),
      );
      for (const p of open)
        eventSelect.add(
          new Option(p.translations?.[lang()]?.title || p.title, p.id),
        );
      eventSelect.value = saved;
      $("#eventForm [type=submit]").disabled = !open.length;
    }
    const root = $("#programs");
    if (root) {
      const next = programs
        .filter((p) => ["upcoming", "current"].includes(p.slot.phase))
        .sort((a, b) => a.slot.start - b.slot.start);
      const list = page ? programs : next;
      if (!root.querySelector("details[open] form")) {
        root.replaceChildren();
        for (const phase of ["current", "upcoming", "pending", "past"]) {
          const group = list
            .filter((p) => p.slot.phase === phase)
            .sort((a, b) => a.slot.start - b.slot.start);
          if (!group.length) continue;
          if (page) root.append(create("h2", t(phase)));
          const grid = create("div", "", "grid5");
          for (const p of group) grid.append(eventCard(p));
          root.append(grid);
        }
        if (page && !list.length)
          root.append(create("p", loaded ? t("empty") : t("error")));
        if (!page && programs.some((p) => p.slot.phase === "pending")) {
          const details = create("details");
          details.open = true;
          details.append(
            create("summary", t("ministry") + " · " + t("pending")),
          );
          const grid = create("div", "", "grid5");
          for (const p of programs.filter((p) => p.slot.phase === "pending"))
            grid.append(eventCard(p));
          details.append(grid);
          root.append(details);
        }
        tick();
      }
    }
    const hours = $(".hours5");
    if (hours) {
      hours.replaceChildren(create("h2", t("hours")));
      t("days")
        .split(" / ")
        .forEach((name, i) => {
          const p = create("p", name);
          p.append(
            create(
              "strong",
              times[i] ||
                [
                  "17h00 – 19h30",
                  "17h00 – 19h30",
                  "07h00 – 09h15",
                  "09h45 – 11h30",
                  "15h30 – 18h00",
                ][i],
            ),
          );
          hours.append(p);
        });
      hours.append(
        create(
          "b",
          t("sun") + " · " + (times[5] || t("wait")) + " · Africa/Kinshasa",
        ),
      );
    }
    const media = $("#media5");
    if (media) {
      media.replaceChildren();
      for (const [key, category] of [
        ["podcasts", "podcasts"],
        ["rediffusions", "videos"],
      ]) {
        const section = create("section");
        section.append(link("/pages/" + key + ".html", t(key) + " →"));
        for (const item of posts
          .filter(
            (i) =>
              i.category === category &&
              (!i.details.destinations ||
                i.details.destinations.some((d) =>
                  ["home", "media"].includes(d),
                )),
          )
          .slice(0, 3)) {
          const entry = [
            item.translations[lang()],
            ...Object.values(item.translations),
          ].find((v) => v.title);
          section.append(
            link("/pages/" + key + ".html#post-" + item.id, entry.title),
          );
        }
        media.append(section);
      }
    }
  }
  let version = 0;
  async function load() {
    const n = ++version;
    try {
      if ($("#programs") || $("#eventId")) {
        const rows = await api("programs");
        if (n !== version) return;
        programs = rows;
        loaded = true;
      }
      if ($(".hours5"))
        times = (await api("pages/a-propos")).fr?.schedule || [];
      if ($("#media5"))
        posts = (
          await Promise.all(
            ["videos", "podcasts"].map((c) =>
              api("publications?category=" + c + "&limit=3"),
            ),
          )
        ).flatMap((x) => x.items);
    } catch {
      loaded = false;
    }
    if (n === version) render();
  }
  new MutationObserver(render).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  window.addEventListener("community-update", load);
  window.addEventListener("online", load);
  if ($("#programs")) {
    setInterval(tick, 1000);
    setInterval(() => {
      if (
        !document.hidden &&
        programs.some(
          (p) =>
            (p.slot.phase === "current" && Date.now() >= p.slot.end) ||
            (p.slot.phase === "upcoming" && Date.now() >= p.slot.start),
        )
      )
        load();
    }, 5000);
  }
  render();
  load();
})();

(() => {
  if (document.getElementById("preview-only")) return;
  const key = location.pathname.split("/").pop().split(".")[0] || "index";
  const page = key === "index" ? "home" : key;
  const head = document.querySelector(
    page === "medias"
      ? ".media-hero h1"
      : page === "dons"
        ? "#intro-title"
        : "h1",
  );
  if (
    !head ||
    ["radio", "television", "podcasts", "rediffusions"].includes(page)
  )
    return;
  const description =
    page === "home"
      ? document.querySelector(".hero-description")
      : head.parentElement.querySelector("h1 ~ p");
  const phones = [...document.querySelectorAll(".floating-contact-item")].map(
    (row, i) => {
      const links = [...row.querySelectorAll("a")];
      const labels = [
        row.querySelector("strong"),
        document.querySelectorAll(".contact-number-card p")[i],
      ];
      const original = labels[0].textContent,
        hrefs = links.map((a) => a.href);
      return (value) => {
        for (const label of labels) label.textContent = value || original;
        const urls = value
          ? ["https://wa.me/" + value.slice(1), "sms:" + value, "tel:" + value]
          : hrefs;
        links.forEach((link, index) => (link.href = urls[index]));
      };
    },
  );
  let heroPhoto = document.querySelector(".hero-slide");
  const originalPhoto = heroPhoto?.style.backgroundImage;
  const custom =
    page === "a-propos"
      ? [
          "identityParagraph1",
          "identityParagraph2",
          "visionDescription",
          "mandateDescription",
          "valuesDescription",
          "activitiesDescription",
          "activityMissionText",
        ].map((k) => [k, document.querySelector('[data-i18n="' + k + '"]')])
      : page === "notre-pasteur"
        ? [
            ["bio", ".pastor-profile-text > p:first-of-type"],
            ["ministry", ".pastor-profile-text > p:nth-of-type(2)"],
            ["pastorVision", "#pastor-vision .pastor-section-heading p"],
            ["international", ".pastor-international-content p"],
          ].map(([k, selector]) => [k, document.querySelector(selector)])
        : [];
  const items = [
    ...custom.map((pair) => pair[1]),
    head,
    description,
    ...document.querySelectorAll(
      ".about-schedule-table tbody tr td:last-child",
    ),
  ];
  const originals = new Map();
  const extra = document.createElement("div");
  extra.className = "church-extra";
  const anchor =
    (page === "home" && document.querySelector("#church-feed")) ||
    document.querySelector("main") ||
    document.body;
  if (anchor.id === "church-feed") anchor.before(extra);
  else if (anchor.firstElementChild) anchor.firstElementChild.after(extra);
  else anchor.prepend(extra);
  let content = {},
    sequence = 0;
  function render() {
    const lang = document.documentElement.lang;
    const values = content[lang] || {};
    const changes = [
      ...custom.map(([k]) => values.copy?.[k]),
      values.title,
      values.description,
      ...(values.schedule || content.fr?.schedule || []),
    ];
    items.forEach((el, i) => {
      if (!el) return;
      const old = originals.get(el);
      if (old && el.textContent === old.value) el.replaceChildren(...old.nodes);
      originals.delete(el);
      if (!changes[i]) return;
      originals.set(el, { nodes: [...el.childNodes], value: changes[i] });
      el.textContent = changes[i];
    });
    extra.replaceChildren();
    const headings = {
      history: "Histoire|History|历史|इतिहास",
      organisation: "Organisation|Organization|组织|संगठन",
      alliances: "Alliances|Partnerships|合作|साझेदारी",
      strategy: "Stratégies|Strategies|策略|रणनीतियाँ",
      prophetic:
        "Champ prophétique|Prophetic ministry|先知事工|भविष्यवाणी की सेवकाई",
      teachings: "Enseignements|Teachings|教导|शिक्षाएँ",
    };
    const sections = Object.keys(headings)
      .filter((k) => values.copy?.[k])
      .map((k) => [
        headings[k].split("|")[["fr", "en", "zh", "hi"].indexOf(lang)],
        values.copy[k],
      ]);
    if (values.sections || sections.length) {
      const group = document.createElement("section");
      group.className = "section5";
      for (const [title, ...rest] of sections.concat(
        (values.sections || "")
          .split("\n")
          .filter((s) => s.trim())
          .map((s) => s.split("|")),
      )) {
        const card = document.createElement("article"),
          h = document.createElement("h3"),
          p = document.createElement("p");
        h.textContent = title;
        p.textContent = rest.join("|");
        card.append(h, p);
        group.append(card);
      }
      group.id = "chapters";
      extra.append(group);
    }
    phones.forEach((update, i) => update(values.phones?.[i]));
    if (page === "home") {
      heroPhoto = document.querySelector(".hero-slide");
      const detail = {
        photo: values.photo || "",
        title: head.textContent,
        description: description.textContent,
      };
      if (values.title) detail.title = values.title;
      if (values.description) detail.description = values.description;
      window.dispatchEvent(new CustomEvent("home-copy", { detail }));
    }
    if (heroPhoto && page !== "home")
      heroPhoto.style.backgroundImage = values.photo
        ? 'url("' + new URL(values.photo).href + '")'
        : originalPhoto;
    if (values.photo && !heroPhoto) {
      const img = document.createElement("img");
      img.src = values.photo;
      img.alt = values.title || head.textContent;
      img.referrerPolicy = "no-referrer";
      extra.append(img);
    }
    if (values.contact) {
      const p = document.createElement("p");
      p.textContent = values.contact;
      extra.append(p);
    }
    if (values.video) {
      const a = document.createElement("a");
      a.href = values.video;
      a.rel = "noopener noreferrer";
      a.target = "_blank";
      a.textContent =
        {
          fr: "Voir la vidéo",
          en: "Watch video",
          zh: "观看视频",
          hi: "वीडियो देखें",
        }[lang] || "Vidéo";
      extra.append(a);
    }
  }
  async function load() {
    const version = ++sequence;
    try {
      const response = await fetch("/api/v1/pages/" + page, {
        credentials: "omit",
        cache: "no-store",
      });
      if (!response.ok) return;
      const result = await response.json();
      if (version === sequence) {
        content = result;
        render();
      }
    } catch {
      /* Contenu HTML conservé hors connexion. */
    }
  }
  new MutationObserver(render).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  window.addEventListener("online", load);
  window.addEventListener("page-update", load);
  load();
})();

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  let me;
  const can = (p) => me?.permissions.includes(p);
  const adminApp = $("#admin-app");
  const logoutButton = $("#logout-button");

  const publicationForm = $("#publication-form");
  const publicationMessage = $("#publication-message");
  const publicationList = $("#publication-list");
  const editorHeading = $("#editor-heading");
  const previewPanel = $("#preview-panel");

  const STORAGE_KEY = "cri_espoir_publications_v1";
  const LANGUAGES = ["fr", "en", "zh", "hi"];

  const CATEGORY_NAMES = {
    announcements: "Communiqués",
    music: "Musique",
    library: "Bibliothèque",
    podcasts: "Podcasts et audio",
    videos: "Vidéos et TV/Direct",
    youth: "Jeunesse",
    news: "Actualités",
    events: "Publications événementielles",
    pastor: "Pasteur et enseignements",
    testimonies: "Témoignages",
    departments: "Départements",
    home: "Accueil du site",
  };

  let publications = [];
  let version = 0;
  const endpoint = "/admin/publications";

  async function request(path, method = "GET", body) {
    const response = await fetch("/api/v1" + path, {
      method,
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status === 401 && !adminApp.hidden) location.reload();
    if (!response.ok)
      throw Error(
        (await response.json().catch(() => null))?.error ||
          String(response.status),
      );
    return response.status === 204 ? null : response.json();
  }

  let photos = [];
  function element(tag, value = "") {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }
  function click(label, handler) {
    const b = element("button", label);
    b.type = "button";
    b.className = "secondary-button";
    b.onclick = async () => {
      b.disabled = true;
      try {
        await handler();
      } catch {
        alert(
          "Opération non confirmée. Vérifiez les champs, la connexion et vos droits.",
        );
      } finally {
        b.disabled = false;
      }
    };
    return b;
  }
  async function upload(file) {
    if (
      !file ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 15000000
    )
      throw Error();
    const image = await createImageBitmap(file);
    const canvas = element("canvas"),
      scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return (
      await request("/admin/photos", "POST", {
        jpeg: canvas.toDataURL("image/jpeg", 0.84).split(",")[1],
      })
    ).photo;
  }
  function thumbs() {
    $("#thumbs").replaceChildren(
      ...photos.map((src, i) => {
        const row = element("div"),
          img = element("img");
        img.src = src;
        row.append(
          img,
          click(i ? "Mettre en couverture" : "Couverture · Retirer", () => {
            photos.splice(i, 1);
            if (i) photos.unshift(src);
            thumbs();
          }),
        );
        if (i)
          row.append(
            click("Retirer", () => {
              photos.splice(i, 1);
              thumbs();
            }),
          );
        return row;
      }),
    );
  }
  $("#pictures").onchange = async (e) => {
    const field = e.target;
    publicationForm.inert = true;
    publicationMessage.textContent = "Transfert…";
    try {
      if (field.files.length + photos.length > 8) throw Error();
      for (const file of field.files) photos.push(await upload(file));
      publicationMessage.textContent =
        "Photos transférées. Enregistrez la publication.";
    } catch {
      publicationMessage.textContent =
        "Transfert incomplet. Maximum 8 photos JPEG, PNG ou WebP de 15 Mo chacune.";
    } finally {
      field.value = "";
      thumbs();
      publicationForm.inert = false;
    }
  };
  function details() {
    const when = $("#when").value;
    return {
      author: $("#author").value,
      photos,
      content: $("#content").value,
      event: $("#eventDate").value,
      date: when ? new Date(when + ":00+01:00").toISOString() : "",
      destinations: $$("#dest input:checked").map((x) => x.value),
      format: $("#format").value,
      album: $("#album").value,
      clip: $("#remove-clip").checked ? "" : $("#clip-id").value,
      download: $("#download").checked,
      comments: $("#comments").checked,
      pinned: $("#pin").checked,
      notify: $("#notify-post").checked,
    };
  }
  function populate(d = {}) {
    photos = [...(d.photos || [])];
    $("#album").value = d.album || "";
    $("#clip-id").value = d.clip || "";
    $("#download").checked = !!d.download;
    $("#clip").value = "";
    $("#remove-clip").checked = false;
    $("#format").value = d.format || "";
    thumbs();
    $("#author").value = d.author || "";
    $("#content").value = d.content || "";
    $("#eventDate").value = d.event || "";
    $("#when").value = d.date
      ? new Date(Date.parse(d.date) + 3600000).toISOString().slice(0, 16)
      : "";
    for (const [key, id] of [
      ["pinned", "pin"],
      ["comments", "comments"],
      ["notify", "notify-post"],
    ])
      $("#" + id).checked = !!d[key];
    for (const x of $$("#dest input"))
      x.checked = (d.destinations || ["home"]).includes(x.value);
  }
  function setupEditor() {
    for (const [value, name, scope] of [
      ["home", "Accueil"],
      ["news", "Actualités", "news"],
      ["youth", "Jeunesse", "youth"],
      ["media", "Médias", "videos"],
      ["events", "Événements", "events"],
      ["gallery", "Galerie"],
      ["boutique", "Boutique", "home"],
      ["dons", "Dons", "home"],
      ["genese", "GENÈSE", "home"],
      ["pastor", "Pasteur", "pastor"],
      ["library", "Bibliothèque", "library"],
    ]) {
      if (
        scope &&
        !me.scopes.includes("*") &&
        !me.scopes.includes(scope) &&
        !(value === "media" && me.scopes.includes("podcasts"))
      )
        continue;
      const label = element("label", name),
        input = element("input");
      input.type = "checkbox";
      input.value = value;
      input.defaultChecked = value === "home";
      label.prepend(input);
      $("#dest").append(label);
    }
    $("#notify-post").parentElement.hidden = !can("notify");
    const actions = $("#editor-actions");
    function submit(status) {
      $("#pub-status").value = status;
      publicationForm.requestSubmit();
    }
    actions.append(click("Brouillon", () => submit("draft")));
    if (can("publish"))
      actions.append(
        click("Publier maintenant", () => {
          $("#when").value = "";
          submit("published");
        }),
        click("Programmer", () => {
          if (!$("#when").value || Date.parse(details().date) <= Date.now())
            return alert("Choisissez une date future à Kinshasa.");
          submit("published");
        }),
      );
    for (const button of $$(".shortcuts [data-category]"))
      button.hidden =
        !can("create") ||
        !$('#pub-category option[value="' + button.dataset.category + '"]');
    if (can("notify"))
      $(".shortcuts").append(
        click("Notification", () => showSection("alerts")),
      );
    if (
      can("pages") &&
      can("publish") &&
      can("edit") &&
      me.scopes.some((s) => ["home", "*"].includes(s))
    )
      setupSlider().catch(
        () => ($("#slider-editor").textContent = "Diaporama indisponible"),
      );
  }
  async function setupSlider() {
    const root = $("#slider-editor"),
      slides = await request("/slides");
    root.hidden = false;
    let player;
    const settings = slides[0].playback || {
      seconds: 7,
      speed: 1250,
      auto: true,
    };
    const snapshot = () =>
      slides.map(({ playback, ...slide }, i) =>
        i ? slide : { ...slide, playback: { ...settings } },
      );
    function draw() {
      player?.destroy();
      root.replaceChildren(element("summary", "Accueil · Diaporama"));
      const form = element("form");
      form.onsubmit = (e) => e.preventDefault();
      for (const [key, name, min, max] of [
        ["seconds", "Durée par photo (secondes)", 3, 60],
        ["speed", "Durée de transition (ms)", 300, 3000],
        ["auto", "Défilement automatique"],
      ]) {
        const label = element("label", name),
          input = element("input");
        if (key === "auto") {
          input.type = "checkbox";
          input.checked = settings.auto;
        } else {
          input.type = "number";
          input.min = min;
          input.max = max;
          input.required = true;
          input.value = settings[key];
        }
        input.oninput = () => {
          settings[key] = key === "auto" ? input.checked : input.valueAsNumber;
        };
        label.append(input);
        form.append(label);
      }
      const preview = element("section");
      preview.hidden = true;
      root.append(
        form,
        click("Prévisualiser le diaporama", () => {
          if (!form.reportValidity()) return;
          player?.destroy();
          preview.hidden = false;
          preview.className = "cinema";
          preview.innerHTML =
            '<img class="film-bg" alt=""><div class="signature"><p>Centre missionnaire</p><h1>CRI D’ESPOIR <span>CHURCH</span></h1><div class="mission"></div></div>';
          player = createCinema(preview);
          player.show(snapshot());
          preview.scrollIntoView({ block: "center" });
        }),
        preview,
      );
      slides.forEach((slide, i) => {
        const row = element("div"),
          img = element("img");
        img.src = slide.photo;
        row.append(img);
        const file = element("input");
        file.type = "file";
        file.accept = "image/png,image/jpeg,image/webp";
        file.onchange = async () => {
          root.inert = true;
          try {
            slide.photo = await upload(file.files[0]);
            draw();
          } catch {
            alert("Transfert refusé");
          } finally {
            root.inert = false;
          }
        };
        row.append(file);
        file.ariaLabel = "Remplacer la photo";
        if (i)
          row.append(
            click("↑ Monter", () => {
              slides.splice(i, 1);
              slides.splice(i - 1, 0, slide);
              draw();
            }),
          );
        if (slides.length > 1)
          row.append(
            click("Retirer", () => {
              slides.splice(i, 1);
              draw();
            }),
          );
        root.append(row);
      });
      if (slides.length < 12)
        root.append(
          click("Ajouter une photo", () => {
            slides.push({
              photo: "/images/eglise-1.jpeg",
              title: "",
              description: "",
              label: "",
              url: "",
            });
            draw();
          }),
        );
      root.append(
        click("Publier le diaporama", async () => {
          if (
            form.reportValidity() &&
            confirm("Mettre en ligne le diaporama ?")
          ) {
            await request("/admin/slides", "PUT", snapshot());
            alert("Diaporama publié.");
          }
        }),
      );
    }
    draw();
  }
  async function overview() {
    const [info, health] = await Promise.all([
      request("/admin/overview"),
      request("/health"),
    ]);
    const metrics = $("#overview");
    metrics.replaceChildren();
    function count(label, n) {
      const box = element("article");
      box.className = "stat-card";
      box.append(element("span", label), element("strong", n));
      metrics.append(box);
    }
    for (const [key, n] of Object.entries(info.counts || {})) count(key, n);
    if (info.membres != null) {
      count("Membres enregistrés", info.membres);
      for (const [kind, name] of [
        ["newMember", "Demandes · nouveaux"],
        ["visitor", "Fiches visiteurs"],
      ])
        count(name, info.demandes.find((r) => r.kind === kind)?.n || 0);
    }
    if (info.notifications != null) count("Notifications", info.notifications);
    if (can("read")) {
      const live = publications.filter(
        (p) =>
          p.status === "published" &&
          (!p.details.date || Date.parse(p.details.date) <= Date.now()),
      );
      for (const [key, label] of Object.entries({
        announcements: "Communiqués",
        events: "Publications événementielles",
        videos: "Vidéos",
        podcasts: "Podcasts",
      }))
        count(label, live.filter((p) => p.category === key).length);
      count(
        "Photos publiées",
        new Set(live.flatMap((p) => p.details.photos || [])).size,
      );
      count(
        "Commentaires publics",
        live.reduce((n, p) => n + p.commentCount, 0),
      );
      const recent = $("#live-posts");
      recent.replaceChildren(element("h3", "Dernières publications"));
      for (const p of live
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 4))
        recent.append(
          element(
            "p",
            Object.values(p.translations).find((e) => e.title)?.title,
          ),
        );
      for (const p of live
        .filter(
          (p) =>
            p.details.event >=
            new Date(Date.now() + 3600000).toISOString().slice(0, 10),
        )
        .sort((a, b) => a.details.event.localeCompare(b.details.event))
        .slice(0, 4))
        recent.append(
          element("p", p.details.event + " · " + p.translations.fr.title),
        );
      for (const c of info.comments || [])
        recent.append(
          element("p", "Commentaire · " + c.status + " · " + c.body),
        );
    }
    $("#service-line").textContent =
      "API " +
      health.server +
      "   ·   SQLite " +
      health.database +
      "   ·   Web Push " +
      health.webPush;
  }
  function publicLink(item) {
    const a = element("a", "Voir sur le site ↗"),
      d = item.details.destinations || ["home"];
    const route =
      d.includes("home") || d.includes("news")
        ? "/"
        : d.includes("events")
          ? "/"
          : d.includes("gallery")
            ? "/#gallery"
            : "/pages/" +
              {
                pastor: "notre-pasteur",
                boutique: "boutique",
                dons: "dons",
                genese: "genese",
                media: "medias",
                youth: "jeunesse",
                library: "bibliotheque",
              }[d[0]] +
              ".html";
    a.href =
      route +
      (route.includes("#")
        ? ""
        : "#post-" +
          item.id +
          (route === "/" && !d.some((k) => ["home", "news"].includes(k))
            ? "-event"
            : ""));
    a.target = "_blank";
    a.rel = "noopener";
    a.className = "back-to-site";
    return a;
  }
  async function refresh() {
    if (!can("read")) return;
    const current = ++version;
    const items = [];
    let page = 1;
    while (true) {
      const result = await request(endpoint + "?limit=100&page=" + page++);
      if (current !== version) return;
      items.push(...result.items);
      if (items.length >= result.total || !result.items.length) break;
    }
    publications = items;
    overview().catch(
      () => ($("#service-line").textContent = "État indisponible"),
    );
    renderAll();
    $("#sync").textContent = "Publications synchronisées avec le serveur";
  }

  async function openDashboard(account) {
    me = account;
    $("#new-program").hidden = !can("programs");
    $("#new-program").onclick = () => showSection("programs");
    startControl({
      upload,
      request,
      me,
      showSection,
      getItems: () => publications,
      editPublication,
    });
    setupEditor();
    if (!can("read")) overview().catch(() => {});
    setInterval(() => {
      if (!document.hidden && publications.some((p) => p.details.date)) {
        renderAll();
        overview().catch(() => {});
      }
    }, 60000);
    await refresh();

    adminApp.hidden = false;
    showSection("dashboard");
    if (can("attendance")) startAttendance(request, showSection);
    if (!can("read") && !can("members") && !can("programs")) return;
    const events = new EventSource("/api/v1/events");
    events.onmessage = (event) => {
      if (JSON.parse(event.data).topic === "programs")
        window.dispatchEvent(new Event("program-update"));
      if (
        ["interactions", "broadcasts", "stats"].includes(
          JSON.parse(event.data).topic,
        )
      )
        events.onopen();
    };
    events.onopen = () =>
      (can("read") ? refresh() : overview()).catch(() => {
        $("#sync").textContent = "Synchronisation interrompue";
      });
    events.onerror = () => {
      $("#sync").textContent = "Reconnexion en cours…";
    };
    try {
      if (!can("create")) return;
      const legacy = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(legacy)) return;
      for (const item of legacy) {
        const button = document.createElement("button");
        button.className = "secondary-button";
        button.textContent =
          "Reprendre le brouillon local · " +
          (item.translations?.fr?.title || "Sans titre");
        button.onclick = () => {
          resetEditor();
          fillTranslations(item.translations);
          $("#pub-category").value = item.category;
          $("#pub-media").value = item.media || "";
          $("#pub-status").value = "draft";
          showSection("publishing");
        };
        $("#legacy").append(button);
      }
    } catch {
      /* Le stockage local peut être désactivé. */
    }
  }

  request("/auth/me")
    .then(openDashboard)
    .catch(() => {
      document.body.textContent = "Session indisponible. Rechargez la page.";
    });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
  logoutButton.onclick = async () => {
    try {
      await request("/auth/logout", "POST", {});
      location.reload();
    } catch {
      alert("Déconnexion non confirmée. Réessayez.");
    }
  };
  function showSection(sectionName) {
    const onAir = document.querySelector('.desk[data-onair="true"]');
    if (onAir && onAir.id !== "view-" + sectionName) {
      alert(
        "Le microphone est ouvert. Arrêtez la diffusion avant de changer de rubrique.",
      );
      return;
    }
    $("#feedback").hidden = true;
    $("#side").classList.remove("open");
    $("#menu").setAttribute("aria-expanded", "false");
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent("section", { detail: sectionName }));
    $$(".content-section").forEach((section) => {
      section.hidden = section.id !== `section-${sectionName}`;
    });

    $$(".nav-item").forEach((button) => {
      button.classList.toggle("active", button.dataset.section === sectionName);
    });

    if (sectionName === "publications") renderPublications();
    if (CATEGORY_NAMES[sectionName]) renderCategory(sectionName);
  }

  $$(".nav-item").forEach((button) => {
    button.addEventListener("click", () => {
      showSection(button.dataset.section);
    });
  });

  $$("[data-go]").forEach((button) => {
    button.addEventListener("click", () => {
      resetEditor();
      $("#pub-category").value =
        button.dataset.category ||
        button.closest("section")?.querySelector("[data-category-list]")
          ?.dataset.categoryList ||
        $("#pub-category").value;
      showSection("publishing");
      const target = {
        events: "events",
        youth: "youth",
        pastor: "pastor",
        videos: "media",
        podcasts: "media",
        library: "library",
      }[$("#pub-category").value];
      if (target && $('#dest input[value="' + target + '"]'))
        $('#dest input[value="' + target + '"]').checked = true;
      if (button.id === "photo-shortcut") {
        $("#dest input[value=gallery]").checked = true;
        $("#pictures").click();
      }
    });
  });

  // Choix des quatre langues dans l'éditeur.
  $$(".language-tab").forEach((button) => {
    button.addEventListener("click", () => {
      const language = button.dataset.lang;

      $$(".language-tab").forEach((tab) => {
        tab.classList.toggle("active", tab === button);
      });

      $$(".translation-panel").forEach((panel) => {
        panel.hidden = panel.dataset.panel !== language;
      });
    });
  });

  function readTranslations() {
    const translations = {};

    LANGUAGES.forEach((language) => {
      translations[language] = {
        title: $(`#title-${language}`).value.trim(),
        body: $(`#body-${language}`).value.trim(),
      };
    });

    return translations;
  }

  function fillTranslations(translations) {
    LANGUAGES.forEach((language) => {
      const entry = translations?.[language] || {};
      $(`#title-${language}`).value = entry.title || "";
      $(`#body-${language}`).value = entry.body || "";
    });
  }

  function translationsComplete(translations) {
    return LANGUAGES.some((language) => {
      return translations[language].title && translations[language].body;
    });
  }

  publicationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = $("#publication-id").value;
    const status = $("#pub-status").value;
    const translations = readTranslations();

    if (status === "published" && !translationsComplete(translations)) {
      publicationMessage.textContent =
        "Renseignez le titre et la description dans au moins une langue.";
      publicationMessage.style.color = "#ff8891";
      return;
    }

    if (
      ["published", "archived"].includes(status) &&
      !confirm("Confirmer le statut « " + statusLabel(status) + " » ?")
    )
      return;
    const submit = publicationForm.querySelector('[type="submit"]');
    if (!details().destinations.length) {
      publicationMessage.textContent = "Sélectionnez une destination.";
      return;
    }
    let saved;
    publicationForm.inert = true;
    submit.disabled = true;
    try {
      const clip = $("#clip").files[0];
      if (clip && !$("#remove-clip").checked) {
        const r = await fetch("/api/v1/admin/clips", {
          method: "POST",
          headers: { "Content-Type": "video/mp4" },
          body: clip,
        });
        if (!r.ok) {
          publicationMessage.textContent =
            "Vidéo refusée. Vérifiez MP4, 30 secondes, 24 Mio et FFmpeg sur le serveur.";
          return;
        }
        $("#clip-id").value = (await r.json()).id;
        $("#clip").value = "";
      }
      saved = await request(
        endpoint + (id ? "/" + id : ""),
        id ? "PUT" : "POST",
        {
          details: details(),
          category: $("#pub-category").value,
          status,
          translations,
          media: $("#pub-media").value.trim(),
        },
      );
    } catch {
      publicationMessage.textContent =
        "Enregistrement non confirmé. Vérifiez la liste et les champs.";
      return;
    } finally {
      publicationForm.inert = false;
      submit.disabled = false;
    }
    await refresh().catch(() => {
      $("#sync").textContent = "Actualisation nécessaire";
    });

    publicationMessage.textContent = "Publication enregistrée.";
    publicationMessage.style.color = "#89dcb4";

    renderAll();
    resetEditor(false);
    if (status === "published") {
      if (Date.parse(saved.details.date) > Date.now())
        publicationMessage.textContent = "Publication programmée.";
      else publicationMessage.append(publicLink(saved));
    }
  });

  $("#preview-button").addEventListener("click", () => {
    const translations = readTranslations();
    const language = $(".language-tab.active")?.dataset.lang || "fr";

    $("#preview-title").textContent =
      translations[language].title || "(Titre non renseigné)";

    $("#preview-body").textContent =
      translations[language].body || "(Description non renseignée)";

    const media = $("#pub-media").value.trim();
    const mediaLink = $("#preview-media");

    if (media && isSafeHttpUrl(media)) {
      mediaLink.href = media;
      mediaLink.hidden = false;
    } else {
      mediaLink.removeAttribute("href");
      mediaLink.hidden = true;
    }

    $("#preview-pictures").replaceChildren(
      element("p", $("#content").value),
      ...photos.map((src) => {
        const img = element("img");
        img.src = src;
        return img;
      }),
    );
    previewPanel.hidden = false;
    previewPanel.scrollIntoView();
  });

  $("#cancel-edit").addEventListener("click", () => {
    resetEditor();
  });

  function resetEditor(clearMessage = true) {
    publicationForm.reset();
    populate();
    $("#publication-id").value = "";
    editorHeading.textContent = "Créer une publication";
    previewPanel.hidden = true;

    fillTranslations({});

    $$(".language-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.lang === "fr");
    });

    $$(".translation-panel").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== "fr";
    });

    if (clearMessage) {
      publicationMessage.textContent = "";
    }
  }

  function editPublication(id) {
    const item = publications.find((publication) => publication.id === id);

    if (!item) return;

    $("#publication-id").value = item.id;
    $("#pub-category").value = item.category;
    $("#pub-status").value = item.status;
    $("#pub-media").value = item.media || "";

    populate(item.details);
    fillTranslations(item.translations);
    editorHeading.textContent = "Modifier la publication";
    publicationMessage.textContent = "";

    showSection("publishing");
    previewPanel.hidden = true;
  }

  async function deletePublication(id) {
    if (!confirm("Voulez-vous vraiment supprimer cette publication ?")) {
      return;
    }

    try {
      await request(endpoint + "/" + id, "DELETE");
      await refresh();
    } catch {
      alert("Vérifiez la suppression en actualisant la page.");
    }
  }

  function statusLabel(status) {
    return (
      {
        draft: "Brouillon",
        review: "À vérifier",
        published: "Publié",
        archived: "Archivé",
      }[status] || status
    );
  }

  function isSafeHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }

  function createPublicationCard(item) {
    const card = document.createElement("article");
    card.className = "publication-card";

    const title = document.createElement("h3");
    title.textContent =
      item.translations?.fr?.title || "(Sans titre en français)";
    card.appendChild(title);

    const meta = document.createElement("p");
    meta.className = "publication-meta";
    meta.textContent =
      `${CATEGORY_NAMES[item.category] || item.category} · ` +
      `${statusLabel(item.status)}`;
    card.appendChild(meta);

    const description = document.createElement("p");
    description.textContent =
      item.translations?.fr?.body || "Aucune description en français.";
    card.appendChild(description);

    const languages = document.createElement("p");
    languages.className = "publication-meta";
    languages.textContent =
      "Langues : " +
      LANGUAGES.map((language) => {
        const translation = item.translations?.[language];
        return translation?.title && translation?.body
          ? language.toUpperCase() + " ✓"
          : language.toUpperCase() + " —";
      }).join(" · ");
    card.appendChild(languages);

    if (item.media && isSafeHttpUrl(item.media)) {
      const mediaLink = document.createElement("a");
      mediaLink.href = item.media;
      mediaLink.target = "_blank";
      mediaLink.rel = "noopener noreferrer";
      mediaLink.textContent = "Ouvrir le média";
      card.appendChild(mediaLink);
    }

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Modifier";
    editButton.addEventListener("click", () => editPublication(item.id));
    const editable =
      can("edit") &&
      (item.status !== "published" || can("publish")) &&
      (item.status !== "archived" || can("archive"));
    if (editable) actions.appendChild(editButton);
    if (item.status === "published") {
      if (Date.parse(item.details.date) > Date.now())
        meta.textContent =
          "Programmé · " +
          new Date(item.details.date).toLocaleString("fr", {
            timeZone: "Africa/Kinshasa",
          });
      else actions.append(publicLink(item));
    }
    if (editable && item.status !== "archived") {
      actions.append(
        click(item.details.pinned ? "Désépingler" : "Épingler", async () => {
          const { status, category, media, translations, details } = item;
          await request(endpoint + "/" + item.id, "PUT", {
            status,
            category,
            media,
            translations,
            details: { ...details, pinned: !details.pinned },
          });
          await refresh();
        }),
      );
    }
    if (item.details.notify)
      card.append(element("p", "Notification demandée · vérifier les envois"));

    function transition(status, label) {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = async () => {
        if (!confirm(label + " cette publication ?")) return;
        const { category, translations, media } = item;
        try {
          await request(endpoint + "/" + item.id, "PUT", {
            status,
            details: item.details,
            category,
            translations,
            media,
          });
          await refresh();
        } catch {
          alert(
            "Modification refusée. Vérifiez les traductions et vos droits.",
          );
        }
      };
      actions.append(button);
    }
    if (editable && item.status === "published" && can("publish"))
      transition("draft", "Masquer");
    if (editable && item.status === "archived")
      transition("draft", "Restaurer");
    if (editable && item.status !== "archived" && can("archive"))
      transition("archived", "Archiver");
    if (editable && ["draft", "review"].includes(item.status) && can("publish"))
      transition("published", "Publier");

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Supprimer";
    deleteButton.addEventListener("click", () => deletePublication(item.id));
    if (can("delete") && (item.status !== "published" || can("publish")))
      actions.appendChild(deleteButton);

    card.appendChild(actions);
    return card;
  }

  let pageIndex = 0;
  for (const field of [$("#pub-search"), $("#pub-filter")])
    field.oninput = () => {
      pageIndex = 0;
      renderPublications();
    };
  function renderPublications() {
    publicationList.replaceChildren();

    const state = $("#pub-filter").value;
    const term = $("#pub-search").value.toLowerCase();
    const results = publications.filter(
      (p) =>
        (!state || p.status === state) &&
        JSON.stringify(p.translations).toLowerCase().includes(term),
    );
    pageIndex = Math.min(
      pageIndex,
      Math.max(0, Math.ceil(results.length / 10) - 1),
    );
    const pager = $("#pub-pager");
    pager.replaceChildren();
    if (results.length > 10)
      for (const delta of [-1, 1]) {
        const button = document.createElement("button");
        button.textContent = delta > 0 ? "Suivant →" : "← Précédent";
        button.disabled =
          delta > 0 ? (pageIndex + 1) * 10 >= results.length : !pageIndex;
        button.onclick = () => {
          pageIndex += delta;
          renderPublications();
        };
        pager.append(button);
      }
    if (!results.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "Aucune publication enregistrée pour le moment.";
      publicationList.appendChild(empty);
      return;
    }

    results.slice(pageIndex * 10, pageIndex * 10 + 10).forEach((item) => {
      publicationList.appendChild(createPublicationCard(item));
    });
  }

  function renderCategory(category) {
    const list = $(`[data-category-list="${category}"]`);
    if (!list) return;

    list.replaceChildren();

    const items = publications.filter(
      (item) =>
        item.category === category &&
        (item.status === "published" ||
          (category === "testimonies" && item.status === "review")),
    );

    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent =
        "Aucun contenu publié dans cette rubrique pour le moment.";
      list.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      list.appendChild(createPublicationCard(item));
    });
  }

  function renderAll() {
    $("#total-count").textContent = publications.length;
    $("#published-count").textContent = publications.filter(
      (item) =>
        item.status === "published" &&
        !(Date.parse(item.details.date) > Date.now()),
    ).length;
    $("#draft-count").textContent = publications.filter(
      (item) => item.status === "draft",
    ).length;

    renderPublications();

    Object.keys(CATEGORY_NAMES).forEach((category) => {
      renderCategory(category);
    });
  }

  renderAll();
});

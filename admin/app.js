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
    events: "Événements",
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
    renderAll();
    $("#sync").textContent = "Publications synchronisées avec le serveur";
  }

  async function openDashboard(account) {
    me = account;
    startControl({
      request,
      me,
      showSection,
      getItems: () => publications,
      editPublication,
    });
    await refresh();

    adminApp.hidden = false;
    showSection("dashboard");
    if (can("attendance")) startAttendance(request, showSection);
    if (!can("read")) return;
    const events = new EventSource("/api/v1/events");
    events.onmessage = (event) => {
      if (JSON.parse(event.data).topic === "stats") events.onopen();
    };
    events.onopen = () =>
      refresh().catch(() => {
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
    return LANGUAGES.every((language) => {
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
        "Pour publier, remplissez le titre et la description dans les quatre langues.";
      publicationMessage.style.color = "#ff8891";
      return;
    }

    if (
      ["published", "archived"].includes(status) &&
      !confirm("Confirmer le statut « " + statusLabel(status) + " » ?")
    )
      return;
    const submit = publicationForm.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      await request(endpoint + (id ? "/" + id : ""), id ? "PUT" : "POST", {
        category: $("#pub-category").value,
        status,
        translations,
        media: $("#pub-media").value.trim(),
      });
    } catch {
      publicationMessage.textContent =
        "Enregistrement non confirmé. Vérifiez la liste et les champs.";
      return;
    } finally {
      submit.disabled = false;
    }
    await refresh().catch(() => {
      $("#sync").textContent = "Actualisation nécessaire";
    });

    publicationMessage.textContent = "Publication enregistrée.";
    publicationMessage.style.color = "#89dcb4";

    renderAll();
    resetEditor(false);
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

    previewPanel.hidden = false;
  });

  $("#cancel-edit").addEventListener("click", () => {
    resetEditor();
  });

  function resetEditor(clearMessage = true) {
    publicationForm.reset();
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
    function transition(status, label) {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = async () => {
        if (!confirm(label + " cette publication ?")) return;
        const { category, translations, media } = item;
        try {
          await request(endpoint + "/" + item.id, "PUT", {
            status,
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
      (item) => item.category === category && item.status === "published",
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
      (item) => item.status === "published",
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

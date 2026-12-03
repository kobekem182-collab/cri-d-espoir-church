"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const loginScreen = $("#login-screen");
  const adminApp = $("#admin-app");
  const loginForm = $("#login-form");
  const loginError = $("#login-error");
  const logoutButton = $("#logout-button");

  const publicationForm = $("#publication-form");
  const publicationMessage = $("#publication-message");
  const publicationList = $("#publication-list");
  const editorHeading = $("#editor-heading");
  const previewPanel = $("#preview-panel");

  const LANGUAGES = ["fr", "en", "zh", "hi"];

  const CATEGORY_NAMES = {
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
    gallery: "Galerie",
    about: "À propos et vision de l’église",
    "youth-vision": "Vision Jeunesse",
    "youth-gallery": "Galerie Jeunesse"
  };

  let publications = [];
  const youthSections = ["dashboard", "publishing", "publications", "youth", "comments", "logins"];
  let account;

  function applyAccount() {
    const youth = account.role === "youth";
    adminApp.classList.toggle("youth-admin", youth);
    $("#active-account").textContent = account.name + (youth ? " · Équipe Jeunesse" : " · Administration centrale");
    for (const button of $$(".nav-item")) {
      button.hidden = youth && !youthSections.includes(button.dataset.section);
    }
    for (const option of $("#pub-category").options) {
      option.hidden = option.disabled = youth && !["youth", "youth-vision", "youth-gallery"].includes(option.value);
    }
    if (youth) $("#pub-category").value = "youth";
  }

  async function openDashboard() {
    [account, publications] = await Promise.all([
      churchRequest("/api/admin/me"),
      churchRequest("/api/admin/publications")
    ]);
    applyAccount();
    loginScreen.hidden = true;
    adminApp.hidden = false;
    renderAll();
    showSection("dashboard");
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await churchRequest("/api/login", "POST", {
        name: $("#admin-name").value,
        password: $("#admin-password").value
      });
      loginForm.reset();
      await openDashboard();
    } catch (error) {
      loginError.textContent = error.message;
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      await churchRequest("/api/logout", "POST");
      location.reload();
    } catch (error) {
      alert(error.message);
    }
  });

  function showSection(sectionName) {
    if (account?.role === "youth" && !youthSections.includes(sectionName)) return;
    $$(".content-section").forEach((section) => {
      section.hidden = section.id !== `section-${sectionName}`;
    });

    $$(".nav-item").forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.section === sectionName
      );
    });

    document.dispatchEvent(new CustomEvent("church-section", { detail: sectionName }));
    if (sectionName === "publications") renderPublications();
    if (CATEGORY_NAMES[sectionName]) renderCategory(sectionName);
    if (sectionName === "youth") {
      renderCategory("youth-vision");
      renderCategory("youth-gallery");
    }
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
        button.dataset.category || $("#pub-category").value;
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
        body: $(`#body-${language}`).value.trim()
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
      return translations[language].title &&
        translations[language].body;
    });
  }

  publicationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = $("#publication-id").value;
    const status = $("#pub-status").value;
    const translations = readTranslations();

    if (status === "published" &&
        !translationsComplete(translations)) {
      publicationMessage.textContent =
        "Pour publier, remplissez le titre et la description dans les quatre langues.";
      publicationMessage.style.color = "var(--danger)";
      return;
    }

    const previous = publications.find((item) => item.id === id);

    const publication = {
      id: id || (
        window.crypto?.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`
      ),
      category: $("#pub-category").value,
      status,
      media: $("#pub-media").value.trim(),
      translations,
      createdAt: previous?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const submit = publicationForm.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const photo = $("#pub-photo").files[0];
      if (photo) {
        if (photo.size > 8 * 1024 * 1024) throw new Error("Photo de 8 Mo maximum.");
        const encoded = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(photo);
        });
        publication.media = (await churchRequest("/api/admin/photos", "POST", { base64: encoded })).url;
      }
      publication.mediaType = photo ? "image" : $("#pub-media-type").value;
      const saved = await churchRequest("/api/admin/publications/" + encodeURIComponent(publication.id), "PUT", publication);
      publications = id ? publications.map(item => item.id === id ? saved : item) : [saved, ...publications];
    } catch (error) {
      publicationMessage.textContent = error.message;
      publicationMessage.style.color = "var(--danger)";
      return;
    } finally {
      submit.disabled = false;
    }

    publicationMessage.textContent = "Publication enregistrée.";
    publicationMessage.style.color = "var(--success)";

    renderAll();
    resetEditor(false);
  });

  $("#translate-button").addEventListener("click", async event => {
    const button = event.currentTarget;
    const source = $(".language-tab.active").dataset.lang;
    const translations = readTranslations();
    button.disabled = true;
    try {
      const generated = await churchRequest("/api/admin/translate", "POST", { source, ...translations[source] });
      for (const [lang, entry] of Object.entries(generated)) {
        const title = $(`#title-${lang}`);
        const body = $(`#body-${lang}`);
        if (!title.value.trim()) title.value = entry.title;
        if (!body.value.trim()) body.value = entry.body;
      }
      publicationMessage.style.color = "var(--success)";
      publicationMessage.textContent = "Traductions ajoutées aux champs vides. Relisez-les avant publication.";
    } catch (error) {
      publicationMessage.style.color = "var(--danger)";
      publicationMessage.textContent = error.message;
    } finally {
      button.disabled = false;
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

    previewPanel.hidden = false;
  });

  $("#cancel-edit").addEventListener("click", () => {
    resetEditor();
  });

  function resetEditor(clearMessage = true) {
    publicationForm.reset();
    if (account?.role === "youth") $("#pub-category").value = "youth";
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
    const item = publications.find((publication) =>
      publication.id === id
    );

    if (!item) return;

    $("#publication-id").value = item.id;
    $("#pub-category").value = item.category;
    $("#pub-status").value = item.status;
    $("#pub-media").value = item.media || "";

    $("#pub-media-type").value = item.mediaType || "link";
    fillTranslations(item.translations);
    editorHeading.textContent = "Modifier la publication";
    publicationMessage.textContent = "";

    showSection("publishing");
    previewPanel.hidden = true;
  }

  async function deletePublication(id) {
    if (!confirm("Voulez-vous vraiment supprimer cette publication ?")) return;
    try {
      await churchRequest("/api/admin/publications/" + encodeURIComponent(id), "DELETE");
      publications = publications.filter(item => item.id !== id);
      renderAll();
    } catch (error) {
      alert(error.message);
    }
  }

  function statusLabel(status) {
    return {
      draft: "Brouillon",
      review: "À vérifier",
      published: "Publié",
      archived: "Archivé"
    }[status] || status;
  }

  function isSafeHttpUrl(value) {
    try {
      if (value.startsWith("/media/")) return true;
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
    languages.textContent = "Langues : " + LANGUAGES.map((language) => {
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
      if (item.mediaType === "image") {
        const image = document.createElement("img");
        image.className = "publication-thumb";
        image.src = item.media;
        image.alt = title.textContent;
        image.loading = "lazy";
        card.appendChild(image);
      }
      card.appendChild(mediaLink);
    }

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Modifier";
    editButton.addEventListener("click", () => editPublication(item.id));
    actions.appendChild(editButton);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Supprimer";
    deleteButton.addEventListener("click", () =>
      deletePublication(item.id)
    );
    actions.appendChild(deleteButton);

    card.appendChild(actions);
    return card;
  }

  function renderPublications() {
    publicationList.replaceChildren();

    if (!publications.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "Aucune publication enregistrée pour le moment.";
      publicationList.appendChild(empty);
      return;
    }

    publications.forEach((item) => {
      publicationList.appendChild(createPublicationCard(item));
    });
  }

  function renderCategory(category) {
    const list = $(`[data-category-list="${category}"]`);
    if (!list) return;

    list.replaceChildren();

    const items = publications.filter((item) =>
      item.category === category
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
    $("#published-count").textContent =
      publications.filter((item) => item.status === "published").length;
    $("#draft-count").textContent =
      publications.filter((item) => item.status === "draft").length;

    renderPublications();

    Object.keys(CATEGORY_NAMES).forEach((category) => {
      renderCategory(category);
    });
  }

  openDashboard().catch(error => {
    if (error.status !== 401) loginError.textContent = error.message;
  });
});
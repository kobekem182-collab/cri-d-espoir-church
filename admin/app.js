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

  const STORAGE_KEY = "cri_espoir_publications_v1";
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
    home: "Accueil du site"
  };

  let publications = loadPublications();

  function loadPublications() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const data = stored ? JSON.parse(stored) : [];
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Lecture du stockage impossible :", error);
      return [];
    }
  }

  function savePublications() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(publications));
      return true;
    } catch (error) {
      console.error("Sauvegarde impossible :", error);
      alert("Impossible d'enregistrer. Vérifiez le stockage du navigateur.");
      return false;
    }
  }

  // Connexion de démonstration uniquement.
  // Ne pas utiliser cette méthode pour sécuriser un vrai site public.
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = $("#admin-name").value.trim();
    const password = $("#admin-password").value;

    if (name.toLowerCase() === "responsable" &&
        password === "Demo2026!") {
      loginError.textContent = "";
      loginScreen.hidden = true;
      adminApp.hidden = false;
      renderAll();
      showSection("dashboard");
    } else {
      loginError.textContent =
        "Nom ou mot de passe incorrect. Réessayez.";
    }
  });

  logoutButton.addEventListener("click", () => {
    adminApp.hidden = true;
    loginScreen.hidden = false;
    loginForm.reset();
    loginError.textContent = "";
  });

  function showSection(sectionName) {
    $$(".content-section").forEach((section) => {
      section.hidden = section.id !== `section-${sectionName}`;
    });

    $$(".nav-item").forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.section === sectionName
      );
    });

    if (sectionName === "publications") renderPublications();
    if (sectionName === "members") renderMembers();
    if (sectionName === "notifications") renderNotifications();
    if (CATEGORY_NAMES[sectionName]) renderCategory(sectionName);
  }

  $$(".nav-item").forEach((button) => {
    button.addEventListener("click", () => {
      showSection(button.dataset.section);
    });
  });

  $("[data-go]").forEach((button) => {
    button.addEventListener("click", () => {
      const destination = button.dataset.go;

      if (destination && document.getElementById("section-" + destination)) {
        if (destination === "publishing") {
          resetEditor();
          $("#pub-category").value =
            button.dataset.category || $("#pub-category").value;
        }
        showSection(destination);
        return;
      }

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

  publicationForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const id = $("#publication-id").value;
    const status = $("#pub-status").value;
    const translations = readTranslations();

    if (status === "published" &&
        !translationsComplete(translations)) {
      publicationMessage.textContent =
        "Pour publier, remplissez le titre et la description dans les quatre langues.";
      publicationMessage.style.color = "#bd3545";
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

    const oldPublications = [...publications];

    if (id) {
      publications = publications.map((item) =>
        item.id === id ? publication : item
      );
    } else {
      publications.unshift(publication);
    }

    if (!savePublications()) {
      publications = oldPublications;
      return;
    }

    publicationMessage.textContent = "Publication enregistrée.";
    publicationMessage.style.color = "#198754";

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
    const item = publications.find((publication) =>
      publication.id === id
    );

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

  function deletePublication(id) {
    if (!confirm("Voulez-vous vraiment supprimer cette publication ?")) {
      return;
    }

    const previous = [...publications];
    publications = publications.filter((item) => item.id !== id);

    if (!savePublications()) {
      publications = previous;
      return;
    }

    renderAll();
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
      item.category === category && item.status === "published"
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

  const MEMBERS_KEY = "cri_espoir_members_v1";
  const NOTIFICATIONS_KEY = "cri_espoir_admin_notifications_v1";
  let members = loadLocalCollection(MEMBERS_KEY);
  let adminNotifications = loadLocalCollection(NOTIFICATIONS_KEY);

  function loadLocalCollection(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) {
      console.error("Lecture locale impossible :", error);
      return [];
    }
  }

  function saveLocalCollection(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { alert("Enregistrement impossible dans ce navigateur. Vérifiez l’espace disponible."); return false; }
  }

  function addAdminNotification(title, message) {
    adminNotifications.unshift({ id: window.crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()), title, message, createdAt: new Date().toISOString(), read: false });
    adminNotifications = adminNotifications.slice(0, 80);
    saveLocalCollection(NOTIFICATIONS_KEY, adminNotifications);
    renderNotifications();
  }

  function renderNotifications() {
    const list = $("#notification-list");
    if (!list) return;
    list.replaceChildren();
    const unread = adminNotifications.filter(item => !item.read).length;
    ["#nav-notification-count", "#top-notification-count"].forEach(selector => {
      const badge = $(selector);
      if (badge) { badge.textContent = unread; badge.hidden = unread === 0; }
    });
    $("#notification-summary").textContent = unread + " non lue(s) · " + adminNotifications.length + " au total";
    if (!adminNotifications.length) {
      const empty = document.createElement("div"); empty.className = "empty-state";
      empty.textContent = "Aucune notification pour le moment."; list.appendChild(empty); return;
    }
    adminNotifications.forEach(item => {
      const row = document.createElement("article"); row.className = "notification-row" + (item.read ? "" : " unread");
      const main = document.createElement("div"); main.className = "notification-row-main";
      const title = document.createElement("h3"); title.textContent = item.title;
      const message = document.createElement("p"); message.textContent = item.message;
      const time = document.createElement("time"); time.dateTime = item.createdAt; time.textContent = new Date(item.createdAt).toLocaleString("fr-FR");
      main.append(title, message, time); row.appendChild(main);
      if (!item.read) {
        const button = document.createElement("button"); button.className = "secondary-button"; button.type = "button"; button.textContent = "Marquer comme lue";
        button.addEventListener("click", () => { item.read = true; saveLocalCollection(NOTIFICATIONS_KEY, adminNotifications); renderNotifications(); });
        row.appendChild(button);
      }
      list.appendChild(row);
    });
  }

  function renderMembers() {
    const list = $("#member-list");
    if (!list) return;
    list.replaceChildren();
    const pending = members.filter(member => member.status === "En attente").length;
    const approved = members.filter(member => member.status === "Approuvé").length;
    $("#members-total").textContent = members.length;
    $("#members-pending").textContent = pending;
    $("#members-approved").textContent = approved;
    $("#member-list-count").textContent = members.length + (members.length > 1 ? " dossiers" : " dossier");
    if (!members.length) {
      const empty = document.createElement("div"); empty.className = "empty-state";
      empty.textContent = "Aucune demande enregistrée. Les demandes du formulaire public ne sont pas encore synchronisées."; list.appendChild(empty); return;
    }
    members.forEach(member => {
      const row = document.createElement("article"); row.className = "member-row";
      const main = document.createElement("div"); main.className = "member-row-main";
      const name = document.createElement("h3"); name.textContent = member.name;
      const details = document.createElement("p"); details.textContent = [member.kind, member.phone, member.email].filter(Boolean).join(" · ");
      const status = document.createElement("span"); status.className = "member-status"; status.textContent = member.status;
      main.append(name, details, status); row.appendChild(main);
      const actions = document.createElement("div"); actions.className = "member-actions";
      if (member.status === "En attente") {
        const approve = document.createElement("button"); approve.type = "button"; approve.className = "approve-member"; approve.textContent = "Approuver";
        approve.addEventListener("click", () => updateMemberStatus(member.id, "Approuvé"));
        const reject = document.createElement("button"); reject.type = "button"; reject.className = "reject-member"; reject.textContent = "Refuser";
        reject.addEventListener("click", () => updateMemberStatus(member.id, "Refusé"));
        actions.append(approve, reject);
      }
      row.appendChild(actions); list.appendChild(row);
    });
  }

  function updateMemberStatus(id, status) {
    const member = members.find(item => item.id === id); if (!member) return;
    const previous = members.map(item => ({...item}));
    member.status = status; member.updatedAt = new Date().toISOString();
    if (!saveLocalCollection(MEMBERS_KEY, members)) { members = previous; return; }
    addAdminNotification(status === "Approuvé" ? "Membre approuvé" : "Demande refusée", member.name + " : statut mis à jour (« " + status + " »).");
    renderMembers();
  }

  $("#member-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = $("#member-name").value.trim(); if (!name) return;
    const member = { id: window.crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()), name, phone: $("#member-phone").value.trim(), email: $("#member-email").value.trim(), kind: $("#member-kind").value, status: "En attente", createdAt: new Date().toISOString() };
    members.unshift(member);
    if (!saveLocalCollection(MEMBERS_KEY, members)) { members.shift(); return; }
    $("#member-form").reset(); $("#member-message").textContent = "Demande enregistrée dans ce navigateur.";
    addAdminNotification("Nouvelle demande d’inscription", "Une demande a été ajoutée pour " + member.name + ".");
    renderMembers();
  });

  $("#mark-notifications-read").addEventListener("click", () => {
    adminNotifications = adminNotifications.map(item => ({...item, read: true}));
    saveLocalCollection(NOTIFICATIONS_KEY, adminNotifications); renderNotifications();
  });

  renderAll();
  renderMembers();
  renderNotifications();
});
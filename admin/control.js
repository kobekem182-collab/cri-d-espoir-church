function startControl({
  upload,
  request,
  me,
  showSection,
  getItems,
  editPublication,
}) {
  const $ = (id) => document.getElementById(id);
  const can = (p) => me.permissions.includes(p);
  const scope = (k) => me.scopes.includes("*") || me.scopes.includes(k);
  const make = (tag, text = "", cls = "") => {
    const e = document.createElement(tag);
    e.className = cls;
    e.textContent = text;
    return e;
  };
  const date = (stamp) =>
    stamp
      ? new Date(stamp.replace(" ", "T") + "Z").toLocaleString("fr-FR", {
          timeZone: "Africa/Kinshasa",
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "—";
  const note = (text, error = false) => {
    const e = $("feedback");
    e.hidden = !text;
    e.textContent = text;
    e.className = error ? "error-message" : "notice";
  };
  const run = async (task, success = "") => {
    note("Chargement…");
    try {
      await task();
      note(success);
    } catch (error) {
      note(
        error.message === "409"
          ? "Cet identifiant existe déjà."
          : "Opération non confirmée. Vérifiez les champs, vos droits et la connexion.",
        true,
      );
    }
  };
  function button(title, fn, cls = "") {
    const e = make("button", title, cls);
    e.type = "button";
    e.onclick = fn;
    return e;
  }
  function field(parent, title, name, type = "text", values = {}) {
    const label = make("label", title);
    const input = make(
      type === "select" ? "select" : type === "textarea" ? "textarea" : "input",
    );
    if (input.tagName === "INPUT") input.type = type;
    input.name = name;
    for (const [value, text] of Object.entries(values))
      input.append(new Option(text, value));
    label.append(input);
    parent.append(label);
    return input;
  }
  function card(parent, title, subtitle) {
    const row = make("article", "", "panel");
    row.append(make("h3", title), make("p", subtitle));
    parent.append(row);
    return row;
  }
  function action(form, title, fn) {
    const submit = make("button", title, "gold-button");
    submit.type = "submit";
    form.append(submit);
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!confirm(title + " ?")) return;
      submit.disabled = true;
      await run(async () => {
        await fn(Object.fromEntries(new FormData(form)));
      }, "Opération enregistrée.");
      submit.disabled = false;
    };
  }
  function pager(parent, page, more, go) {
    const line = make("div", "", "pager");
    if (page > 1) line.append(button("← Précédent", () => go(page - 1)));
    line.append(make("span", "Page " + page));
    if (more) line.append(button("Suivant →", () => go(page + 1)));
    parent.append(line);
  }
  const sections = {
    airlog: "Historique Radio et TV",
    studio: "Radio · Studio",
    television: "TV · Studio",
    moderation: "Commentaires",
    programs: "Événements",
    mailbox: "Contacts",
    appointments: "Rendez-vous pastoraux",
    locations: "Implantations",
    hours: "Horaires des cultes",

    accounts: "Administrateurs",
    roles: "Rôles et permissions",
    history: "Historique administratif",
    alerts: "Notifications",
    members: "Demandes et visites",
    pages: "Contenus publics",
    health: "État des services",
  };
  const checks = {
    airlog: "audit",
    studio: "radio",
    television: "tv",
    moderation: "moderate",
    programs: "programs",
    mailbox: "mailbox",
    appointments: "appointments",
    locations: "locations",
    hours: "pages",

    accounts: "manage",
    roles: "manage",
    history: "audit",
    alerts: "notify",
    members: "members",
    attendance: "attendance",
    health: "diagnostics",
    pages: "pages",
  };
  const paths = {
    home: "Accueil",
    "a-propos": "À propos",
    "notre-pasteur": "Notre pasteur",
    medias: "Médias",
    jeunesse: "Jeunesse",
    bibliotheque: "Bibliothèque",
    contact: "Contact",
    dons: "Dons",
    boutique: "Boutique",
    genese: "GENÈSE",
    evenements: "Événements",
    inscription: "Inscriptions",
  };
  const category = {
    home: "home",
    "a-propos": "home",
    "notre-pasteur": "pastor",
    medias: "videos",
    jeunesse: "youth",
    bibliotheque: "library",
    contact: "home",
    dons: "home",
    boutique: "home",
    genese: "home",
    evenements: "events",
    inscription: "home",
  };
  const teams = {
    department: "Département",
    visitor: "Visiteur",
    oldMember: "Ancien membre",
    newMember: "Nouveau membre",
  };
  const labels = {
    mailbox: "Lire les contacts",
    appointments: "Rendez-vous",
    locations: "Implantations",
    programs: "Événements et inscriptions",

    read: "Consulter les publications",
    create: "Créer",
    edit: "Modifier",
    archive: "Archiver et restaurer",
    publish: "Publier",
    delete: "Supprimer",
    audit: "Voir les journaux",
    export: "Exporter les journaux",
    members: "Demandes et validation des membres",
    attendance: "Voir les présences",
    notify: "Notifications",
    diagnostics: "Diagnostics",
    pages: "Éditer les pages",
    manage: "Administrer les accès",
  };
  const groups = [
    [
      "Gestion générale",
      ["dashboard", "accounts", "roles", "history", "alerts"],
      [],
    ],
    [
      "Église",
      ["attendance", "members", "departments"],
      ["Fiches des membres", "Identités numériques", "QR codes"],
    ],
    [
      "Site public",
      [
        "pages",
        "mailbox",
        "appointments",
        "locations",
        "publishing",
        "publications",
        "news",
        "pastor",
        "library",
        "testimonies",
      ],
      ["Boutique", "Albums", "Dons et projets"],
    ],
    [
      "Médias",
      ["studio", "airlog", "television", "moderation", "videos", "podcasts"],
      ["Encodage YouTube Live"],
    ],
    [
      "Activités",
      ["programs", "hours", "events", "youth"],
      ["Ministères", "Galerie jeunesse", "Statistiques d’audience"],
    ],
    [
      "Technique",
      ["health", "settings"],
      [
        "Paramètres généraux",
        "Configuration PWA et API",
        "Stockage",
        "Sauvegardes en ligne",
        "Double authentification",
      ],
    ],
  ];
  $("podcast-editor").hidden = !scope("podcasts") || !can("create");
  const side = $("side"),
    main = document.querySelector("main");
  const old = Object.fromEntries(
    [...side.querySelectorAll("button")].map((e) => [e.dataset.section, e]),
  );
  const nav = [];
  side.replaceChildren();
  for (const [label, keys, pending] of groups) {
    const block = make("div", "", "nav-group");
    block.append(make("p", label, "menu-label"));
    for (const key of keys) {
      if (
        key === "hours" &&
        (!scope("home") || !can("edit") || !can("publish"))
      )
        continue;
      if (checks[key] && !can(checks[key])) continue;
      if (key === "pages" && (!can("edit") || !can("publish"))) continue;
      if (
        !checks[key] &&
        !["dashboard", "settings"].includes(key) &&
        !can("read")
      )
        continue;
      if (key === "publishing" && (!can("create") || !me.scopes.length))
        continue;
      if (
        !checks[key] &&
        !["dashboard", "settings", "publishing", "publications"].includes(
          key,
        ) &&
        !(key === "podcasts" && can("radio")) &&
        !scope(key)
      )
        continue;
      let link = old[key];
      if (!link || key === "members") {
        link = button(sections[key], () => showSection(key), "nav-item");
        link.dataset.section = key;
        const icon = old[key] || old.settings;
        link.prepend(icon.querySelector("svg").cloneNode(true));
        const section = make("section", "", "content-section");
        section.id = "section-" + key;
        section.hidden = true;
        section.append(make("p", label, "eyebrow"), make("h1", sections[key]));
        const body = make("div");
        body.id = "view-" + key;
        section.append(body);
        main.append(section);
      }
      block.append(link);
      nav.push(link);
    }
    if (pending.length && can("manage")) {
      const details = make("details");
      details.append(make("summary", "En préparation · " + pending.length));
      for (const title of pending) details.append(make("p", title));
      block.append(details);
    }
    if (block.children.length > 1) side.append(block);
  }
  $("menu").onclick = () =>
    $("menu").setAttribute(
      "aria-expanded",
      String(side.classList.toggle("open")),
    );
  $("collapse").onclick = () =>
    $("collapse").setAttribute(
      "aria-expanded",
      String(!document.body.classList.toggle("collapsed")),
    );
  $("profile").textContent = (me.display_name || me.name) + " · " + me.label;
  $("bell").hidden = !can("notify");
  $("bell").onclick = () => showSection("alerts");
  const search = $("search"),
    matches = $("matches");
  search.oninput = () => {
    const term = search.value.trim().toLowerCase();
    matches.hidden = !term;
    matches.replaceChildren();
    function add(text, go) {
      matches.append(
        button(text, () => {
          matches.hidden = true;
          search.value = "";
          go();
        }),
      );
    }
    for (const link of nav)
      if (link.textContent.toLowerCase().includes(term))
        add(link.textContent.trim(), () => link.click());
    for (const item of getItems()
      .filter((i) =>
        JSON.stringify(i.translations).toLowerCase().includes(term),
      )
      .slice(0, 6))
      add(item.translations.fr.title || "Brouillon", () => {
        showSection("publications");
        $("pub-filter").value = "";
        $("pub-search").value = term;
        $("pub-search").oninput();
      });
    if (!matches.childElementCount) matches.append(make("p", "Aucun résultat"));
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".finder")) matches.hidden = true;
  });
  search.onkeydown = (e) => {
    if (e.key === "Escape") matches.hidden = true;
  };
  for (const option of [...$("pub-category").options])
    if (!scope(option.value)) option.remove();
  for (const option of [...$("pub-status").options])
    if (
      (option.value === "published" && !can("publish")) ||
      (option.value === "archived" && !can("archive"))
    )
      option.remove();
  for (const trigger of document.querySelectorAll("[data-go]"))
    trigger.hidden = !can("create") || !me.scopes.length;
  if (!can("read"))
    for (const e of document.querySelectorAll(
      "#section-dashboard > .stats-grid,#section-dashboard > .hero-line,.sync-status",
    ))
      e.hidden = true;
  const actionNames = {
    login: "Connexion",
    logout: "Déconnexion",
    denied: "Connexion refusée",
    "accounts.bootstrap": "Création du premier compte",
    "accounts.create": "Création de compte",
    "accounts.reset": "Réinitialisation",
    "accounts.disable": "Désactivation",
    "accounts.enable": "Réactivation",
    "accounts.role": "Changement de rôle",
    "accounts.revoke": "Révocation",
    "roles.permissions": "Permissions modifiées",
    "publications.create": "Création de publication",
    "publications.update": "Modification de publication",
    "publications.delete": "Suppression de publication",
    "pages.publish": "Mise à jour du site",
    "attendance.arrival": "Arrivée",
    "attendance.departure": "Départ",
    "history.export": "Export du journal",
    "status.published": "Publication",
    "status.archived": "Archivage",
    "status.draft": "Brouillon",
    "requests.visitor": "Visite",
    "requests.oldMember": "Mise à jour demandée",
    "requests.newMember": "Nouvelle adhésion",
  };
  const describe = (r) => actionNames[r.action] || r.action;
  const who = (r) =>
    r.actor ||
    (r.module === "auth"
      ? "Compte inconnu"
      : r.action === "accounts.local-recovery"
        ? "Opérateur local"
        : !r.admin
          ? "Site public"
          : "Compte historique");
  async function recent() {
    if (!can("audit")) return;
    const [connections, audit] = await Promise.all([
      request("/audit/connections"),
      request("/audit?period=year"),
    ]);
    const c = connections.find((c) => c.status !== "failed"),
      r = audit.items.find((x) => x.module !== "auth");
    const box = $("recent");
    box.hidden = false;
    box.replaceChildren();
    if (c)
      card(
        box,
        "Dernière connexion",
        c.actor + " · " + c.role + " · " + date(c.started),
      );
    if (r)
      card(
        box,
        "Dernière activité",
        who(r) + " · " + describe(r) + " · " + date(r.created_at),
      );
  }
  async function accounts(root) {
    root.replaceChildren();
    const [users, { roles }] = await Promise.all([
      request("/administrators"),
      request("/roles"),
    ]);
    const options = Object.fromEntries(roles.map((r) => [r.id, r.label]));
    const reload = () => accounts(root);
    root.replaceChildren();
    const create = make("form", "", "panel");
    create.append(make("h2", "Ajouter un responsable"));
    field(create, "Nom ou identifiant", "name").required = true;
    const pw = field(
      create,
      "Mot de passe individuel · 14 caractères minimum",
      "password",
      "password",
    );
    pw.required = true;
    pw.minLength = 14;
    pw.autocomplete = "new-password";
    field(create, "Rôle", "role", "select", {
      "": "Choisir un rôle",
      ...options,
    }).required = true;
    action(create, "Créer le compte", async (body) => {
      await request("/administrators", "POST", body);
      await reload();
    });
    root.append(create);
    for (const user of users) {
      const row = card(
        root,
        user.name + " · " + options[user.role],
        (user.active ? "Actif" : "Désactivé") +
          " · " +
          user.sessions +
          " session(s) · Création " +
          date(user.created_at) +
          " · Dernière connexion " +
          date(user.last_login),
      );
      const patch = async (data) => {
        await request("/administrators/" + user.id, "PATCH", data);
        if (user.id === me.id) location.reload();
        else await reload();
      };
      function update(text, body) {
        row.append(
          button(text, () => {
            if (confirm(text + " · " + user.name + " ?"))
              run(() => patch(body), "Compte mis à jour.");
          }),
        );
      }
      if (user.sessions) update("Révoquer les sessions", { revoke: true });
      if (user.id === me.id) continue;
      update(user.active ? "Désactiver" : "Réactiver", {
        active: !user.active,
      });
      const details = make("details");
      details.append(make("summary", "Modifier les accès"));
      row.append(details);
      const modify = make("form");
      field(modify, "Rôle", "role", "select", options).value = user.role;
      action(modify, "Changer de rôle", patch);
      const reset = make("form");
      const input = field(
        reset,
        "Nouveau mot de passe individuel",
        "password",
        "password",
      );
      input.autocomplete = "new-password";
      input.minLength = 14;
      input.required = true;
      action(reset, "Réinitialiser et révoquer les sessions", patch);
      details.append(modify, reset);
    }
  }
  async function roles(root) {
    const data = await request("/roles");
    root.replaceChildren();
    for (const role of [
      { label: "", permissions: [], scopes: [] },
      ...data.roles,
    ]) {
      const box = make("details", "", "panel");
      box.append(make("summary", role.label || "＋ Créer un rôle"));
      root.append(box);
      if (role.id === "admin") {
        box.append(make("p", "Tous les accès · rôle protégé"));
        continue;
      }
      const form = make("form");
      box.append(form);
      const input = field(form, "Nom du rôle", "label");
      input.value = role.label;
      input.required = true;
      for (const [key, title, options] of [
        ["permissions", "Autorisations", data.permissions],
        ["scopes", "Rubriques autorisées", data.categories],
      ]) {
        form.append(make("h3", title));
        for (const value of options) {
          const check = field(form, labels[value] || value, key, "checkbox");
          check.value = value;
          check.checked = role[key].includes(value);
        }
      }
      action(form, "Enregistrer les permissions", async () => {
        const fields = new FormData(form);
        await request(
          "/roles" + (role.id ? "/" + role.id : ""),
          role.id ? "PUT" : "POST",
          {
            label: input.value,
            permissions: fields.getAll("permissions"),
            scopes: fields.getAll("scopes"),
          },
        );
        await roles(root);
      });
    }
  }
  function members(root) {
    const check = make("form", "", "panel");
    field(check, "Vérifier un code membre", "serial");
    action(check, "Vérifier", async (data) => {
      const r = await request("/admin/identity", "POST", data);
      alert(r.full_name);
    });
    const filter = make("div", "", "filters"),
      list = make("div");
    root.replaceChildren(check, filter, list);
    const kind = field(filter, "Type de demande", "kind", "select", {
      "": "Toutes les demandes",
      ...teams,
    });
    const load = (page) =>
      run(async () => {
        const res = await request(
          "/admin/requests?kind=" + kind.value + "&page=" + page,
        );
        list.replaceChildren();
        for (const item of res.items) {
          const row = card(
            list,
            item.person,
            teams[item.kind] + " · " + date(item.created_at),
          );
          const detail = make("details");
          detail.append(make("summary", "Consulter la demande"));
          for (const [k, v] of Object.entries(item.details))
            if (v && k !== "confirmInformation")
              detail.append(
                make(
                  "p",
                  {
                    phone: "Téléphone",
                    email: "Courriel",
                    address: "Adresse",
                    memberNumber: "N° membre",
                    joinDate: "Adhésion",
                    department: "Département",
                    function: "Fonction",
                    familyDetails: "Famille",
                    birthDate: "Naissance",
                    firstVisitDate: "Première visite",
                    invitedBy: "Invitation",
                    desiredDepartment: "Département souhaité",
                    motivation: "Motivation",
                    location: "Localité",
                    visitType: "Visite",
                    followUp: "Rappel",
                    companions: "Accompagnants",
                  }[k] +
                    " · " +
                    v,
                ),
              );
          row.append(detail);
          if (["newMember", "oldMember"].includes(item.kind))
            row.append(
              button(
                item.member_id
                  ? "Afficher la carte"
                  : "Valider et créer la carte",
                () =>
                  run(async () => {
                    if (
                      !item.member_id &&
                      !confirm("Valider cette adhésion après vérification ?")
                    )
                      return;
                    const result = await request(
                      "/admin/requests/" + item.id + "/identity",
                      "POST",
                      {},
                    );
                    const img = make("img");
                    img.alt = result.serial;
                    img.src = result.qr;
                    row.append(img, make("p", result.serial));
                  }),
              ),
            );
        }
        if (!res.items.length) list.append(make("p", "Aucune demande."));
        pager(list, page, res.more, load);
      });
    kind.onchange = () => load(1);
    return load(1);
  }
  function historyView(root) {
    const filters = make("form", "", "filters"),
      list = make("div");
    root.replaceChildren(
      make("p", "Heure de Kinshasa · Conservation de 400 jours"),
      filters,
      list,
    );
    const mode = field(filters, "Vue", "view", "select", {
      journal: "Journal et rapports",
      sessions: "Connexions",
    });
    for (const [k, l] of Object.entries({
      actor: "Responsable",
      role: "Code du rôle",
      module: "Module",
      action: "Type d’action",
    }))
      field(filters, l, k);
    field(filters, "Date de référence", "date", "date");
    field(filters, "Période", "period", "select", {
      day: "Jour",
      week: "Semaine",
      month: "Mois",
      quarter: "Trimestre",
      year: "Année",
    });
    filters.append(make("button", "Filtrer", "gold-button"));
    const load = (page) =>
      run(async () => {
        const sessions = mode.value === "sessions";
        const params = new URLSearchParams(new FormData(filters));
        params.delete("view");
        if (!params.get("date")) params.delete("date");
        params.set("page", page);
        const data = await request(
          "/audit" + (sessions ? "/connections" : "") + "?" + params,
        );
        list.replaceChildren();
        if (!sessions) {
          const summary = make("div", "", "stats-grid");
          list.append(
            make(
              "p",
              "Du " + data.from + " au " + data.until + " (fin exclue)",
            ),
            summary,
          );
          for (const [key, title] of Object.entries({
            logins: "Connexions",
            active: "Administrateurs actifs",
            actions: "Actions",
            creations: "Créations",
            modifications: "Modifications",
            comments: "Commentaires modérés",
            notifications: "Envois acceptés",
          })) {
            const stat = make("article", "", "stat-card");
            stat.append(make("span", title), make("strong", data.stats[key]));
            summary.append(stat);
          }
          list.append(
            make(
              "p",
              data.modules
                .map((m) => m.module + " · " + m.total)
                .join("   /   "),
            ),
          );
          if (can("export")) {
            const link = make("a", "Exporter en CSV", "back-to-site");
            link.href = "/api/v1/audit/export?" + params;
            list.append(link);
          }
        }
        const rows = sessions ? data : data.items;
        for (const r of rows) {
          const box = make("details", "", "event");
          const title = sessions
            ? {
                active: "Session active",
                expired: "Expirée",
                failed: "Connexion refusée",
                logout: "Déconnecté",
                revoked: "Révoquée",
              }[r.status]
            : describe(r);
          const summary = make(
            "summary",
            title +
              " · " +
              (r.display_name && r.display_name !== r.actor
                ? r.display_name + " · "
                : "") +
              (r.actor || (sessions ? "Compte inconnu" : who(r))),
          );
          summary.append(make("small", date(r.started || r.created_at)));
          box.append(summary);
          box.append(
            make(
              "p",
              "#" +
                r.id +
                " · " +
                (r.role || "—") +
                " · " +
                (sessions
                  ? "Dernière activité " +
                    date(r.last_seen) +
                    " · Fin " +
                    date(r.ended)
                  : [
                      r.module,
                      r.action,
                      r.target || "—",
                      r.result === "ok" ? "Réussi" : "Échec",
                    ].join(" · ")),
            ),
          );
          list.append(box);
        }
        if (!rows.length)
          list.append(make("p", "Aucun événement pour cette sélection."));
        pager(
          list,
          page,
          sessions ? rows.length === 15 : page * 15 < data.stats.total,
          load,
        );
      });
    filters.onsubmit = (e) => {
      e.preventDefault();
      load(1);
    };
    mode.onchange = () => {
      for (const k of ["module", "action"]) {
        const f = filters.elements.namedItem(k);
        f.disabled = mode.value === "sessions";
        f.parentElement.hidden = f.disabled;
      }
      load(1);
    };
    return load(1);
  }
  async function alerts(root) {
    const [health, entries] = await Promise.all([
      request("/health"),
      request("/notifications"),
    ]);
    root.replaceChildren();
    if (health.webPush === "configured") {
      const form = make("form", "", "panel");
      field(form, "Thème", "topic", "select", {
        announcements: "Communiqués",
        publications: "Publications",
        events: "Événements",
        services: "Cultes",
        radio: "Radio",
        live: "Direct",
        podcasts: "Podcasts",
        youth: "Jeunesse",
        photos: "Photos",
      });
      field(form, "Titre", "title").required = true;
      field(form, "Message", "body", "textarea").required = true;
      const result = make("p");
      action(form, "Envoyer aux abonnés", async (data) => {
        const r = await request("/notifications", "POST", data);
        result.textContent = r.accepted + " acceptés · " + r.failed + " échecs";
        form.reset();
      });
      root.append(form, result);
    } else
      card(
        root,
        "Notifications Web Push",
        "Envoi indisponible · clés VAPID à configurer.",
      );
    root.append(make("h2", "Dernières demandes d’envoi"));
    if (!entries.length) root.append(make("p", "Aucune demande."));
    for (const entry of entries)
      card(root, entry.title, entry.topic + " · " + date(entry.created_at));
  }
  async function health(root) {
    const status = await request("/health");
    root.replaceChildren();
    card(root, "Serveur Express", status.server);
    card(root, "Base SQLite", status.database);
    card(
      root,
      "Web Push",
      status.webPush === "configured"
        ? "Configuré"
        : "En attente de configuration",
    );
  }
  function pages(root, initial) {
    root.replaceChildren();
    const filters = make("div", "", "filters");
    const page = field(
      filters,
      "Page",
      "page",
      "select",
      Object.fromEntries(
        Object.entries(paths).filter(([key]) => scope(category[key])),
      ),
    );
    if (initial) {
      page.value = initial;
      page.disabled = true;
    }
    const lang = field(filters, "Langue", "locale", "select", {
      fr: "Français",
      en: "English",
      zh: "中文",
      hi: "हिन्दी",
    });
    const editor = make("div");
    root.append(filters, editor);
    let seq = 0;
    const load = () =>
      run(async () => {
        const version = ++seq,
          key = page.value,
          locale = lang.value;
        editor.replaceChildren();
        if (!key) return;
        const existing = await request("/pages/" + key);
        if (version !== seq) return;
        const data = existing[locale] || {};
        const form = make("form", "", "panel");
        editor.append(form);
        form.append(
          make(
            "p",
            "Un champ vide conserve ou rétablit le contenu initial. Les URL externes doivent utiliser HTTPS.",
          ),
        );
        for (const [name, title, type] of [
          ["title", "Titre"],
          ["description", "Présentation", "textarea"],
          [
            "photo",
            key === "home"
              ? "Photo de présentation sous le diaporama"
              : "Photographie complémentaire",
            "url",
          ],
          ["video", "Lien vidéo", "url"],
          ["contact", "Coordonnées ou annonce"],
        ]) {
          field(form, title, name, type).value = data[name] || "";
        }
        if (["a-propos", "notre-pasteur", "genese"].includes(key))
          field(
            form,
            "Sections complémentaires · une ligne par section, sous la forme Titre | Texte",
            "sections",
            "textarea",
          ).value = data.sections || "";
        const fieldsByPage = {
          "a-propos": {
            identityParagraph1: "Présentation",
            identityParagraph2: "Perspectives",
            visionDescription: "Vision",
            mandateDescription: "Mandat",
            valuesDescription: "Valeurs",
            activitiesDescription: "Activités",
            activityMissionText: "Action sociale",
            history: "Histoire",
            organisation: "Organisation",
          },
          "notre-pasteur": {
            bio: "Biographie",
            ministry: "Ministère",
            pastorVision: "Vision",
            international: "Champ international",
            alliances: "Alliances",
            strategy: "Stratégies",
            prophetic: "Champ prophétique",
            teachings: "Enseignements",
          },
        };
        const editorial = fieldsByPage[key];
        if (editorial)
          for (const [k, title] of Object.entries(editorial)) {
            const input = field(form, title, "copy-" + k, "textarea");
            input.value = data.copy?.[k] || "";
            input.maxLength = 1800;
          }
        if (key === "a-propos") {
          [
            "École des disciples",
            "Jeûne et prière",
            "Francophone",
            "Culte bilingue",
            "Culte évangélique",
            "Sainte-Cène · premier dimanche",
          ].forEach(
            (title, i) =>
              (field(form, "Horaire · " + title, "schedule").value =
                data.schedule?.[i] || existing.fr?.schedule?.[i] || ""),
          );
        }
        const preview = make("div");
        form.append(
          button("Prévisualiser", () => {
            const fields = new FormData(form);
            preview.replaceChildren(
              make("h2", fields.get("title")),
              make("p", fields.get("description")),
              make("p", fields.get("contact")),
              make("p", fields.getAll("schedule").join(" · ")),
            );
            if (fields.get("video"))
              preview.append(make("p", fields.get("video")));
            if (fields.get("photo")?.startsWith("https://")) {
              const img = make("img");
              img.referrerPolicy = "no-referrer";
              img.src = fields.get("photo");
              img.alt = "Aperçu";
              preview.append(img);
            }
          }),
          preview,
        );
        action(form, "Publier les modifications", async (body) => {
          if (editorial) {
            body.copy = {};
            for (const k in editorial) {
              body.copy[k] = body["copy-" + k];
              delete body["copy-" + k];
            }
          }
          body.schedule =
            key === "a-propos"
              ? new FormData(form).getAll("schedule")
              : Array(5).fill("");
          await request("/admin/pages/" + key + "/" + locale, "PUT", body);
        });
        const link = make("a", "Ouvrir la page ↗", "back-to-site");
        link.href = key === "home" ? "/" : "/pages/" + key + ".html";
        link.target = "_blank";
        link.rel = "noopener";
        editor.append(link);
      });
    page.onchange = lang.onchange = load;
    return load();
  }
  const statuses = {
    pending: "En attente",
    read: "Lu",
    resolved: "Traité",
    accepted: "Accepté",
    rescheduled: "Reporté",
    refused: "Refusé",
  };
  async function inbox(root, area, page = 1) {
    const rows = await request("/admin/inbox/" + area + "?page=" + page);
    root.replaceChildren();
    if (!rows.length) root.append(make("p", "Aucune demande reçue."));
    for (const row of rows.slice(0, 20)) {
      const d = row.body,
        panel = card(
          root,
          d.name + " · " + (d.title || d.subject),
          date(row.created_at) + " · " + statuses[row.state],
        );
      panel.append(
        make(
          "p",
          [
            d.email,
            d.phone,
            d.requestType,
            d.date,
            d.preferredDate,
            d.preferredTime,
          ]
            .filter(Boolean)
            .join(" · "),
        ),
        make("p", d.message || ""),
      );
      if (row.replacement)
        panel.append(
          make(
            "p",
            "Nouvelle date · " +
              row.replacement.replace("T", " ") +
              " (Kinshasa)",
          ),
        );
      if (!can("edit")) continue;
      const form = make("form"),
        keys =
          area === "mailbox"
            ? ["pending", "read", "resolved"]
            : ["pending", "accepted", "rescheduled", "refused"];
      const select = field(
        form,
        "Traitement",
        "state",
        "select",
        Object.fromEntries(keys.map((k) => [k, statuses[k]])),
      );
      select.value = row.state;
      const next = field(
        form,
        "Report · heure de Kinshasa",
        "replacement",
        "datetime-local",
      );
      next.value = row.replacement || "";
      select.onchange = () => {
        next.required = select.value === "rescheduled";
        next.parentElement.hidden = !next.required;
      };
      select.onchange();
      action(form, "Enregistrer la décision", async (data) => {
        await request("/admin/inbox/" + area + "/" + row.id, "PATCH", data);
        await inbox(root, area, page);
      });
      panel.append(form);
    }
    pager(root, page, rows.length > 20, (n) => run(() => inbox(root, area, n)));
  }
  async function places(root) {
    const rows = await request("/locations");
    root.replaceChildren();
    for (const item of rows) {
      const form = make("form", "", "panel");
      form.append(
        make(
          "h3",
          new Intl.DisplayNames("fr", { type: "region" }).of(item.code),
        ),
      );
      field(form, "Informations publiques", "note").value = item.note;
      const confirmed = field(
        form,
        "Implantation confirmée",
        "confirmed",
        "checkbox",
      );
      confirmed.checked = !!item.confirmed;
      if (can("publish") && can("edit"))
        action(form, "Publier", (data) =>
          request("/admin/locations/" + item.code, "PUT", {
            ...data,
            confirmed: confirmed.checked,
          }),
        );
      root.append(form);
    }
  }
  const frequencies = {
    once: "Ponctuel ou à préciser",
    weekly: "Hebdomadaire",
    monthly: "Mensuel",
    quarterly: "Trimestriel",
    annual: "Annuel",
  };
  async function calendar(root) {
    const rows = await request("/admin/programs");
    root.replaceChildren();
    function editor(p = {}) {
      const form = make("form", "", "panel program-form");
      form.append(
        make("h2", p.id ? "Modifier le programme" : "Créer un événement"),
      );
      const states = { draft: "Brouillon" };
      if (can("publish")) states.published = "Publié";
      if (can("archive")) states.archived = "Archivé";
      field(form, "État", "status", "select", states).value =
        p.status || "draft";
      for (const [key, label, type, values] of [
        ["title", "Nom"],
        ["description", "Description", "textarea"],
        ["frequency", "Récurrence", "select", frequencies],
        ["day", "Première date confirmée", "date"],
        ["start", "Début · Kinshasa", "time"],
        ["end", "Fin · Kinshasa", "time"],
        ["place", "Lieu"],
        ["speakers", "Intervenants"],
        ["zoom", "Lien Zoom officiel", "url"],
        [
          "reminder",
          "Rappel sur le tableau de bord · minutes avant le début (0 = aucun)",
          "number",
        ],
      ]) {
        const input = field(form, label, key, type, values);
        input.value =
          p[key] ??
          (key === "frequency" ? "once" : key === "reminder" ? 0 : "");
        input.required = ["title", "description"].includes(key);
        if (key === "reminder") {
          input.min = 0;
          input.max = 43200;
        }
      }
      const languages = make("details");
      languages.append(make("summary", "Traductions · EN / 中文 / हिन्दी"));
      for (const lang of ["en", "zh", "hi"])
        for (const key of ["title", "description"]) {
          const f = field(
            languages,
            lang.toUpperCase() +
              " · " +
              (key === "title" ? "Nom" : "Description"),
            lang + "-" + key,
            key === "title" ? "text" : "textarea",
          );
          f.value = p.translations?.[lang]?.[key] || "";
        }
      form.append(languages);
      const reg = field(
        form,
        "Ouvrir les inscriptions",
        "registration",
        "checkbox",
      );
      reg.checked = !!p.registration;
      const photos = [...(p.photos || [])],
        strip = make("div");
      function draw() {
        strip.replaceChildren();
        photos.forEach((src, i) => {
          const img = make("img");
          img.src = src;
          img.alt = i ? "Photo" : "Affiche";
          strip.append(
            img,
            button("Retirer " + (i ? "la photo" : "l’affiche"), () => {
              photos.splice(i, 1);
              draw();
            }),
          );
        });
      }
      draw();
      form.append(strip);
      if (can("create")) {
        const file = field(
          form,
          "Affiche en premier, puis photos · 8 maximum",
          "files",
          "file",
        );
        file.multiple = true;
        file.accept = "image/png,image/jpeg,image/webp";
        file.onchange = () =>
          run(async () => {
            form.inert = true;
            try {
              if (photos.length + file.files.length > 8) throw Error();
              for (const f of file.files) photos.push(await upload(f));
            } finally {
              form.inert = false;
              file.value = "";
              draw();
            }
          });
      }
      action(form, "Enregistrer le programme", async (data) => {
        delete data.files;
        data.translations = {};
        for (const lang of ["en", "zh", "hi"]) {
          const title = data[lang + "-title"],
            description = data[lang + "-description"];
          data.translations[lang] = { title, description };
          delete data[lang + "-title"];
          delete data[lang + "-description"];
        }
        await request(
          "/admin/programs" + (p.id ? "/" + p.id : ""),
          p.id ? "PUT" : "POST",
          {
            ...data,
            registration: reg.checked,
            photos,
            reminder: Number(data.reminder),
          },
        );
        await calendar(root);
      });
      form.append(button("Annuler", () => run(() => calendar(root))));
      root.replaceChildren(form);
      form.scrollIntoView();
    }
    if (can("create"))
      root.append(button("＋ Nouvel événement", () => editor(), "gold-button"));
    root.append(
      button(
        "Inscriptions reçues",
        () => run(() => inbox(root, "programs")),
        "secondary-button",
      ),
    );
    for (const p of rows) {
      const panel = card(
        root,
        p.title,
        { draft: "Brouillon", published: "Publié", archived: "Archivé" }[
          p.status
        ] +
          " · " +
          frequencies[p.frequency] +
          " · " +
          (p.slot.date || "Date à confirmer"),
      );
      if (
        can("edit") &&
        (p.status !== "published" || can("publish")) &&
        (p.status !== "archived" || can("archive"))
      )
        panel.append(button("Modifier", () => editor(p)));
      if (can("delete") && p.status === "archived")
        panel.append(
          button("Supprimer", () =>
            run(async () => {
              if (!confirm("Supprimer définitivement ce programme ?")) return;
              await request("/admin/programs/" + p.id, "DELETE");
              await calendar(root);
            }),
          ),
        );
    }
  }
  const profile = make("form", "", "panel");
  const display = field(
    profile,
    "Nom affiché · identifiant de connexion inchangé",
    "name",
  );
  display.value = me.display_name || me.name;
  action(profile, "Enregistrer le nom", async (data) => {
    await request("/admin/profile", "PUT", data);
    $("profile").textContent = data.name + " · " + me.label;
  });
  const security = make("form", "", "panel");
  security.id = "password-change";
  const secrets = ["current", "password", "confirmation"].map((key, i) => {
    const input = field(
      security,
      [
        "Mot de passe actuel",
        "Nouveau mot de passe · 14 caractères minimum",
        "Confirmation du nouveau mot de passe",
      ][i],
      key,
      "password",
    );
    input.required = true;
    input.autocomplete = i ? "new-password" : "current-password";
    if (i) input.minLength = 14;
    input.maxLength = 256;
    return input;
  });
  security.append(
    button("Afficher / Masquer", () => {
      for (const input of secrets)
        input.type = input.type === "password" ? "text" : "password";
    }),
  );
  action(security, "Enregistrer les modifications", async (data) => {
    if (data.password !== data.confirmation || data.password === data.current) {
      alert(
        "Vérifiez la confirmation et choisissez un mot de passe différent.",
      );
      throw Error();
    }
    await request("/auth/security", "PUT", data);
    security.reset();
    location.replace("/admin/");
  });
  const sessions = make("div", "", "panel");
  async function loadSessions() {
    const rows = await request("/auth/security");
    sessions.replaceChildren(make("h2", "Sessions et connexions · " + me.name));
    sessions.append(
      button("Déconnecter les autres sessions", () =>
        run(async () => {
          if (!confirm("Révoquer les autres sessions ?")) return;
          await request("/auth/security", "DELETE", {});
          await loadSessions();
        }),
      ),
    );
    if (can("manage"))
      for (const key of ["accounts", "roles"])
        sessions.append(button(sections[key], () => showSection(key)));
    if (can("audit"))
      sessions.append(button(sections.history, () => showSection("history")));
    for (const r of rows)
      sessions.append(
        make(
          "p",
          [
            r.current
              ? "Ici"
              : r.active
                ? "Active"
                : r.status === "active"
                  ? "Expirée"
                  : r.status,
            date(r.started),
            r.display_name,
            "Dernière activité " + date(r.last_seen),
          ].join(" · "),
        ),
      );
  }
  document.addEventListener("section", (e) => {
    if (e.detail === "settings") run(loadSessions);
  });
  $("section-settings").prepend(
    make("h1", "Sécurité et accès"),
    profile,
    security,
    sessions,
  );
  if (can("programs")) {
    const area = make("div");
    $("section-dashboard").querySelector("h1").after(area);
    const reminders = async () => {
      const rows = await request("/admin/programs");
      area.replaceChildren();
      for (const p of rows)
        if (
          p.status === "published" &&
          p.reminder &&
          p.slot.phase === "upcoming" &&
          p.slot.start - Date.now() <= p.reminder * 60000
        )
          card(
            area,
            "Rappel · " + p.title,
            p.slot.date + " · " + p.start + " · Kinshasa",
          );
      $("program-count").textContent = rows.filter(
        (p) => p.status === "published",
      ).length;
    };
    reminders().catch(() => {});
    setInterval(() => {
      if (!document.hidden) reminders().catch(() => {});
    }, 60000);
    window.addEventListener("program-update", () =>
      reminders().catch(() => {}),
    );
  } else $("program-count").parentElement.hidden = true;
  async function airlog(root, page = 1) {
    const rows = await request("/admin/air-history?page=" + page);
    root.replaceChildren();
    for (const row of rows.slice(0, 20)) {
      const c = card(
        root,
        row.title,
        [
          row.kind,
          row.theme,
          row.speaker,
          row.started,
          row.phase,
          row.visibility,
          row.recording,
          row.duration != null ? Math.round(row.duration) + " s" : "",
          row.video_id
            ? row.views + " vues"
            : "Pic " + row.peak + " · " + row.listens + " lectures",
        ]
          .filter(Boolean)
          .join(" · "),
      );
      if (row.video_id) {
        const a = make("a", "YouTube ↗");
        a.href = "https://www.youtube.com/watch?v=" + row.video_id;
        c.append(a);
      } else if (row.recording === "ready" && can("radio")) {
        const a = make("audio");
        a.src = "/api/v1/audio/" + row.id;
        a.preload = "none";
        a.controls = true;
        c.append(a);
      }
    }
    if (!rows.length) root.append(make("p", "Aucune diffusion enregistrée."));
    pager(root, page, rows.length > 20, (p) => run(() => airlog(root, p)));
  }
  const views = {
    airlog,
    studio: (r) => studioView(r, request, upload, me, false),
    television: (r) => studioView(r, request, upload, me, true),
    moderation: (r) => moderationView(r, request),
    mailbox: (r) => inbox(r, "mailbox"),
    appointments: (r) => inbox(r, "appointments"),
    programs: calendar,
    locations: places,
    hours: (r) => pages(r, "a-propos"),

    accounts,
    roles,
    history: historyView,
    members,
    alerts,
    pages,
    health,
    dashboard: recent,
  };
  document.addEventListener("section", (event) => {
    const view = views[event.detail];
    if (event.detail === "podcasts" && can("radio")) {
      const pod = $("view-podcasts");
      if (!pod.childElementCount)
        run(() => studioView(pod, request, upload, me, false, true));
      else pod.dispatchEvent(new Event("refresh-recordings"));
    }
    if (view) {
      const root = $("view-" + event.detail);
      if (event.detail === "studio" && root?.childElementCount) {
        root.dispatchEvent(new Event("refresh-recordings"));
        return;
      }
      if (root) root.replaceChildren();
      run(() => view(root));
    }
  });
}

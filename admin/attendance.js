async function startAttendance(request, showSection) {
  const $ = (id) => document.getElementById(id);
  $("menu").onclick = () =>
    $("menu").setAttribute(
      "aria-expanded",
      String($("side").classList.toggle("open")),
    );
  const tab = document.querySelector('[data-section="attendance"]');
  const path = "/admin/attendance";
  const groups = [
    "Protocole",
    "Ouvriers",
    "Chorale",
    "Jeunesse",
    "Intercession",
    "Médias",
    "Évangélisation",
    "Accueil",
    "Technique",
  ];
  let data,
    editing,
    serial = 0,
    section = "dashboard";
  const day = $("day"),
    filter = $("team-filter"),
    dialog = $("point");
  const node = (tag, text, style = "") => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = style;
    return el;
  };
  const present = (row) => !row.departure;
  function render() {
    const rows = data.items.filter(
      (r) =>
        (!filter.value || filter.value === r.grade) &&
        (!$("state").value ||
          $("state").value === (present(r) ? "open" : "closed")) &&
        r.person
          .toLocaleLowerCase("fr")
          .includes($("find").value.toLocaleLowerCase("fr").trim()),
    );
    $("summary").textContent =
      rows.filter(present).length + " sur place · " + rows.length + " au total";
    const box = $("records");
    box.replaceChildren();
    if (!rows.length)
      return box.append(
        node("p", "Aucune présence pour cette sélection.", "empty-state"),
      );
    const head = node("div", "", "row headings");
    for (const title of [
      "Nom",
      "Grade ou équipe",
      "Arrivée",
      "Sortie",
      "Statut",
      "",
    ])
      head.append(node("span", title));
    box.append(head);
    for (const r of rows) {
      const line = node("div", "", "row");
      const end = r.departure;
      line.append(
        node("strong", r.person),
        node("span", r.grade, "team"),
        node("span", r.arrival.slice(11), "in-time"),
        node(
          "span",
          end
            ? end.startsWith(data.date)
              ? end.slice(11)
              : end.replace("T", " ")
            : "—",
          "out-time",
        ),
        node("span", end ? "Sorti" : "Sur place", end ? "pill" : "pill on"),
      );
      if (!end) {
        const button = node("button", "Sortie →");
        button.onclick = () => open(r);
        line.append(button);
      }
      box.append(line);
    }
  }
  async function load() {
    const current = ++serial;
    const dashboard = section === "dashboard";
    if (!dashboard && data?.date !== day.value) {
      $("records").textContent = "Chargement du registre…";
      $("summary").textContent = "";
      data = null;
    }
    try {
      const result = await request(
        path + (!dashboard && day.value ? "?date=" + day.value : ""),
      );
      if (current !== serial) return;
      data = result;
      const teams = [...new Set([...groups, ...data.grades])];
      $("grades").replaceChildren(...teams.map((t) => new Option(t, t)));
      const old = filter.value;
      filter.replaceChildren(
        new Option("Tous les grades", ""),
        ...teams.map((t) => new Option(t, t)),
      );
      filter.value = old;
      if (dashboard) {
        $("shift-overview").hidden = false;
        $("today").textContent =
          new Date(data.date + "T12:00").toLocaleDateString("fr", {
            dateStyle: "full",
          }) + " · Kinshasa";
        const here = data.items.filter(present);
        $("arrived").textContent = data.items.length;
        $("here").textContent = here.length;
        $("left").textContent = data.items.length - here.length;
        $("breakdown").replaceChildren(
          ...teams
            .map((t) => [t, here.filter((r) => r.grade === t).length])
            .filter(
              ([t, n]) => n || groups.indexOf(t) === 0 || t === "Ouvriers",
            )
            .map(([t, n]) => {
              const button = node("button", t + " · " + n);
              button.onclick = () => {
                day.value = data.date;
                filter.value = t;
                $("state").value = "open";
                $("find").value = "";
                showSection("attendance");
              };
              return button;
            }),
        );
      } else {
        day.value = data.date;
        render();
      }
    } catch (error) {
      if (current !== serial) return;
      if (error.message === "403") tab.hidden = true;
      $("shift-overview").hidden = true;
      data = null;
      $("records").textContent = "Registre indisponible. Réessayez.";
      $("summary").textContent = "";
    }
  }
  function open(row) {
    editing = row;
    $("point-form").reset();
    $("problem").textContent = "";
    $("point-title").textContent = row
      ? "Enregistrer la sortie"
      : "Nouvelle arrivée";
    for (const key of ["person", "grade", "arrival"]) {
      $(key).readOnly = !!row;
      $(key).value = row?.[key] || "";
    }
    const now = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Africa/Kinshasa",
      dateStyle: "short",
      timeStyle: "short",
    })
      .format(new Date())
      .replace(" ", "T");
    if (!row) $("grade").value = filter.value;
    if (!row)
      $("arrival").value = (day.value || now.slice(0, 10)) + now.slice(10);
    $("departure").value = row ? now : "";
    $("departure").required = !!row;
    $("out-label").firstChild.textContent = row
      ? "Sortie"
      : "Sortie (facultatif)";
    dialog.showModal();
    $(row ? "departure" : "person").focus();
  }
  $("checkin").onclick = () => open(null);
  $("cancel-point").onclick = () => dialog.close();
  $("point-form").onsubmit = async (event) => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    try {
      const departure = $("departure").value || undefined;
      if (editing)
        await request(path + "/" + editing.id, "PATCH", { departure });
      else
        await request(path, "POST", {
          person: $("person").value,
          grade: $("grade").value,
          arrival: $("arrival").value,
          departure,
        });
      day.value = $("arrival").value.slice(0, 10);
      filter.value = $("state").value = $("find").value = "";
      dialog.close();
      await load();
    } catch (e) {
      $("problem").textContent =
        e.message.length > 4
          ? e.message
          : "Pointage non confirmé. Vérifiez les données.";
    } finally {
      button.disabled = false;
    }
  };
  $("open-shifts").onclick = () => {
    day.value = "";
    filter.value = $("state").value = $("find").value = "";
    showSection("attendance");
  };
  for (const field of [filter, $("find"), $("state")])
    field.oninput = () => {
      if (data) render();
    };
  day.onchange = load;
  document.addEventListener("section", (event) => {
    section = event.detail;
    serial++;
    if (section === "attendance" || section === "dashboard") load();
  });
  setInterval(() => {
    if (
      !document.hidden &&
      !dialog.open &&
      ["dashboard", "attendance"].includes(section)
    )
      load();
  }, 30000);
  await load();
}

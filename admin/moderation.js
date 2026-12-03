"use strict";
document.addEventListener("DOMContentLoaded", () => {
  const get = id => document.getElementById(id);
  const list = get("comment-list");
  const status = get("moderation-status");
  const filter = get("comment-status");
  const more = get("comment-more");
  let cursor = null;
  let request = 0;
  const create = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };

  async function loadComments(append = false) {
    const version = ++request;
    more.disabled = true;
    try {
      const query = new URLSearchParams({ status: filter.value });
      if (append && cursor) query.set("before", cursor);
      const { items, next } = await churchRequest("/api/admin/comments?" + query);
      if (version !== request) return;
      if (!append) list.replaceChildren();
      status.textContent = items.length || append ? "" : "Aucun commentaire dans cet état.";
      for (const item of items) {
        const card = create("article");
        card.className = "publication-card";
        card.append(create("h3", item.title || "Publication"), create("p", item.author + " · " +
          new Date(item.created_at).toLocaleString("fr")), create("p", item.body));
        const actions = create("div");
        actions.className = "card-actions";
        for (const [label, method] of [["Publier", "PUT"], ["Supprimer", "DELETE"]]) {
          if (method === "PUT" && item.approved) continue;
          const button = create("button", label);
          if (method === "DELETE") button.className = "delete-button";
          button.onclick = async () => {
            if (method === "DELETE" && !confirm("Supprimer ce commentaire ?")) return;
            button.disabled = true;
            try {
              await churchRequest("/api/admin/comments/" + item.id, method);
              card.remove();
              status.textContent = method === "PUT" ? "Commentaire publié." : "Commentaire supprimé.";
            } catch (error) {
              status.textContent = error.message;
              button.disabled = false;
            }
          };
          actions.append(button);
        }
        card.append(actions);
        list.append(card);
      }
      cursor = next;
      more.hidden = !cursor;
    } catch (error) {
      if (version === request) status.textContent = error.message;
    } finally {
      if (version === request) more.disabled = false;
    }
  }
  more.onclick = () => loadComments(true);
  filter.onchange = () => loadComments();

  const contact = get("contact-editor");
  contact.onsubmit = async event => {
    event.preventDefault();
    try {
      await churchRequest("/api/admin/contact", "PUT", Object.fromEntries(new FormData(contact)));
      get("contact-status").textContent = "Coordonnées publiées.";
    } catch (error) {
      get("contact-status").textContent = error.message;
    }
  };
  document.addEventListener("church-section", async ({ detail }) => {
    if (detail === "comments") await loadComments();
    if (detail === "logins") {
      const history = get("login-history");
      try {
        const rows = await churchRequest("/api/admin/logins");
        history.replaceChildren(...rows.map(row => {
          const item = create("li");
          item.append(create("strong", row.name), create("span", (row.role === "youth" ? "Jeunesse" : "Administration centrale") +
            " · " + new Date(row.logged_at).toLocaleString("fr")));
          return item;
        }));
      } catch (error) { history.replaceChildren(create("li", error.message)); }
    }
    if (detail === "contact") {
      try {
        const settings = await churchRequest("/api/contact");
        if (!settings) return;
        contact.elements.email.value = settings.email;
        settings.phones.forEach((phone, index) => { contact.elements["phone" + (index + 1)].value = phone; });
      } catch (error) { get("contact-status").textContent = error.message; }
    }
  });
});

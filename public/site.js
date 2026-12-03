"use strict";

(() => {

const labels = {
  fr: { publications: "Dernières publications", radio: "Radio en direct", replays: "Rediffusions", offline: "Aucune émission en cours.", empty: "Aucune rediffusion disponible.", open: "Ouvrir le média" },
  en: { publications: "Latest updates", radio: "Live radio", replays: "Replays", offline: "No broadcast on air.", empty: "No replays available.", open: "Open media" },
  zh: { publications: "最新发布", radio: "电台直播", replays: "节目回放", offline: "当前没有直播。", empty: "暂无回放。", open: "打开媒体" },
  hi: { publications: "नवीनतम सूचनाएँ", radio: "लाइव रेडियो", replays: "रिकॉर्डिंग", offline: "अभी कोई प्रसारण नहीं है।", empty: "कोई रिकॉर्डिंग उपलब्ध नहीं है।", open: "मीडिया खोलें" }
};
const regions = [...document.querySelectorAll("[data-church-publications]")];
const radio = document.getElementById("radio-direct");
const player = document.getElementById("public-radio-player");
let publications = [];
let broadcast = { replays: [] };
let replayIds = "";
const element = (tag, text) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
};

const commentWords = {
  fr: ["Galerie", "Vision Jeunesse", "Commentaires", "Votre nom public", "Votre commentaire", "Envoyer", "Commentaire transmis pour validation.", "Aucun commentaire publié.", "Voir la suite", "La galerie est vide."],
  en: ["Gallery", "Youth vision", "Comments", "Your public name", "Your comment", "Send", "Comment sent for review.", "No published comments.", "Load more", "The gallery is empty."],
  zh: ["相册", "青年愿景", "评论", "公开姓名", "您的评论", "发送", "评论已提交审核。", "暂无公开评论。", "查看更多", "相册为空。"],
  hi: ["गैलरी", "युवा दृष्टि", "टिप्पणियाँ", "आपका सार्वजनिक नाम", "आपकी टिप्पणी", "भेजें", "टिप्पणी समीक्षा के लिए भेजी गई।", "कोई प्रकाशित टिप्पणी नहीं।", "और देखें", "गैलरी खाली है।"]
};
function commentPanel(item, words, language) {
  const [, , heading, nameLabel, bodyLabel, send, receipt, empty, showMore] = words;
  const panel = element("details");
  panel.className = "church-comments";
  const list = element("div");
  const status = element("p");
  status.setAttribute("role", "status");
  const more = element("button", showMore);
  more.hidden = true;
  const form = element("form");
  const author = element("input");
  author.name = "author";
  author.maxLength = 60;
  author.required = true;
  const nameField = element("label", nameLabel);
  nameField.append(author);
  const body = element("textarea");
  body.name = "body";
  body.maxLength = 1200;
  body.rows = 3;
  body.required = true;
  const bodyField = element("label", bodyLabel);
  bodyField.append(body);
  const submit = element("button", send);
  const endpoint = "/api/publications/" + encodeURIComponent(item.id) + "/comments";
  let next;
  async function load(before) {
    more.disabled = true;
    try {
      const result = await churchRequest(endpoint + (before ? "?before=" + before : ""));
      if (!before) list.replaceChildren();
      for (const comment of result.items) {
        const row = element("div");
        row.className = "church-comment";
        row.append(element("strong", comment.author), element("small", new Date(comment.created_at).toLocaleDateString(language)), element("p", comment.body));
        list.append(row);
      }
      if (!before && !result.items.length) list.append(element("p", empty));
      next = result.next;
      more.hidden = !next;
    } catch (error) {
      status.textContent = error.message;
    } finally {
      more.disabled = false;
    }
  }
  panel.addEventListener("toggle", () => { if (panel.open) load(); });
  more.onclick = () => load(next);
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      await churchRequest(endpoint, "POST", Object.fromEntries(new FormData(form)));
      form.reset();
      status.textContent = receipt;
    } catch (error) { status.textContent = error.message; }
    finally { submit.disabled = false; }
  };
  form.append(nameField, bodyField, submit);
  panel.append(element("summary", heading), list, more, form, status);
  return panel;
}

function renderPublications(region, dictionary, language) {
  const words = commentWords[language] || commentWords.fr;
  const allowed = region.dataset.churchPublications.split(" ");
  const items = publications.filter(item => allowed.includes(item.category));
  if (region.hasAttribute("data-vision")) {
    const latest = items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    document.querySelector('[data-vision-fallback="' + allowed[0] + '"]').hidden = Boolean(latest);
    region.hidden = !latest;
    if (latest) {
      const text = latest.translations[language] || latest.translations.fr;
      region.replaceChildren(element("h2", text.title), element("p", text.body), commentPanel(latest, words, language));
    }
    return;
  }
  const gallery = region.id === "galerie" || allowed.includes("youth-gallery");
  region.hidden = items.length === 0 && !gallery && region.id !== "tv-direct";
  if (!items.length) {
    region.replaceChildren(...(gallery ? [element("h2", words[0]), element("p", words[9])] : []));
    return;
  }
  const grid = element("div");
  grid.className = "church-publication-grid";
  for (const item of items) {
    const translation = item.translations[language] || item.translations.fr;
    const card = element("article");
    if (item.media && item.mediaType === "image") {
      const image = element("img");
      image.src = item.media;
      image.alt = translation.title;
      image.loading = "lazy";
      card.append(image);
    }
    card.append(element("h3", translation.title), element("p", translation.body));
    if (item.media && ["audio", "video"].includes(item.mediaType)) {
      const media = element(item.mediaType);
      media.src = item.media;
      media.controls = true;
      media.preload = "none";
      card.append(media);
    } else if (item.media && item.mediaType === "link") {
      const link = element("a", dictionary.open);
      link.href = item.media;
      card.append(link);
    }
    card.append(commentPanel(item, words, language));
    grid.append(card);
  }
  const heading = gallery ? words[0] : allowed.includes("youth-vision") ? words[1] : dictionary.publications;
  region.replaceChildren(element("h2", heading), grid);
}

function renderRadio(dictionary) {
  if (!radio) return;
  for (const label of document.querySelectorAll("[data-radio-label]")) {
    label.textContent = dictionary[label.dataset.radioLabel];
  }
  document.getElementById("public-radio-status").textContent = broadcast.live?.title || dictionary.offline;
  player.hidden = !broadcast.live;
  if (broadcast.live && player.dataset.broadcast !== broadcast.live.id) {
    player.dataset.broadcast = broadcast.live.id;
    player.src = "/api/radio/live";
  }
  if (!broadcast.live && player.hasAttribute("src")) {
    player.removeAttribute("src");
    delete player.dataset.broadcast;
    player.load();
  }
  if (player.error && broadcast.live) player.load();
  const list = document.getElementById("public-radio-replays");
  const ids = broadcast.replays.map(item => item.id).join();
  if (!ids) list.replaceChildren(element("p", dictionary.empty));
  else if (ids !== replayIds) {
    list.replaceChildren(...broadcast.replays.map(item => {
      const row = element("article");
      const audio = element("audio");
      audio.controls = true;
      audio.preload = "none";
      audio.src = "/api/radio/replays/" + item.id;
      row.append(element("h3", item.title), audio);
      return row;
    }));
  }
  replayIds = ids;
}

function render() {
  const language = document.documentElement.lang;
  const dictionary = labels[language] || labels.fr;
  for (const region of regions) renderPublications(region, dictionary, language);
  const galleryLink = document.querySelector("[data-gallery-link]");
  if (galleryLink) galleryLink.textContent = (commentWords[language] || commentWords.fr)[0];
  renderRadio(dictionary);
}

new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
if (regions.length) churchRequest("/api/publications").then(items => { publications = items; render(); }).catch(console.warn);
if (radio) {
  const refresh = () => churchRequest("/api/radio").then(result => {
    broadcast = result;
    renderRadio(labels[document.documentElement.lang] || labels.fr);
  }).catch(console.warn);
  refresh();
  setInterval(refresh, 6000);
}
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(console.warn);
})();

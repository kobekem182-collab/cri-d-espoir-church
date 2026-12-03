"use strict";

(() => {

const labels = {
  fr: { publications: "Dernières publications", radio: "Radio en direct", replays: "Rediffusions", offline: "Aucune émission en cours.", empty: "Aucune rediffusion disponible.", open: "Ouvrir le média" },
  en: { publications: "Latest updates", radio: "Live radio", replays: "Replays", offline: "No broadcast on air.", empty: "No replays available.", open: "Open media" },
  zh: { publications: "最新发布", radio: "电台直播", replays: "节目回放", offline: "当前没有直播。", empty: "暂无回放。", open: "打开媒体" },
  hi: { publications: "नवीनतम सूचनाएँ", radio: "लाइव रेडियो", replays: "रिकॉर्डिंग", offline: "अभी कोई प्रसारण नहीं है।", empty: "कोई रिकॉर्डिंग उपलब्ध नहीं है।", open: "मीडिया खोलें" }
};
const region = document.querySelector("[data-church-publications]");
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

function renderPublications(dictionary, language) {
  if (!region) return;
  const allowed = region.dataset.churchPublications.split(" ");
  const items = publications.filter(item => allowed.includes(item.category));
  region.hidden = items.length === 0 && region.id !== "tv-direct";
  if (!items.length) return;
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
    grid.append(card);
  }
  region.replaceChildren(element("h2", dictionary.publications), grid);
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
  renderPublications(dictionary, language);
  renderRadio(dictionary);
}

new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
if (region) churchRequest("/api/publications").then(items => { publications = items; render(); }).catch(console.warn);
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

(() => {
  const words = {
    fr: [
      "Application",
      "Installer",
      "Hors connexion · Pages enregistrées",
      "En ligne",
      "Mettre à jour",
      "Notifications",
      "Activer",
      "Désactiver",
      "Non configurées",
      "Partager → Sur l’écran d’accueil",
      "Installation depuis le menu du navigateur, si disponible.",
      "Accès refusé ou indisponible",
      "Actualités",
      "Fermer",
      "Lecture hors connexion",
      "En savoir plus",
      "Pages enregistrées",
      "Connexion au serveur…",
      "Ouvrir le média",
    ],
    en: [
      "App",
      "Install",
      "Offline · Saved pages",
      "Online",
      "Update",
      "Notifications",
      "Enable",
      "Disable",
      "Not configured",
      "Share → Add to Home Screen",
      "Install from the browser menu if available.",
      "Denied or unavailable",
      "News",
      "Close",
      "Offline reading",
      "Learn more",
      "Pages saved",
      "Connecting…",
      "Open media",
    ],
    zh: [
      "应用",
      "安装",
      "离线 · 已保存的页面",
      "在线",
      "更新",
      "通知",
      "开启",
      "关闭",
      "未配置",
      "共享 → 添加到主屏幕",
      "如支持，可从浏览器菜单安装。",
      "被拒绝或不可用",
      "新闻",
      "关闭",
      "离线阅读",
      "了解更多",
      "已保存页面",
      "连接中…",
      "打开媒体",
    ],
    hi: [
      "ऐप",
      "इंस्टॉल करें",
      "ऑफ़लाइन · सहेजे गए पेज",
      "ऑनलाइन",
      "अपडेट",
      "सूचनाएँ",
      "चालू करें",
      "बंद करें",
      "कॉन्फ़िगर नहीं है",
      "शेयर → होम स्क्रीन पर जोड़ें",
      "यदि उपलब्ध हो तो ब्राउज़र मेनू से इंस्टॉल करें।",
      "अनुमति नहीं या अनुपलब्ध",
      "समाचार",
      "बंद करें",
      "ऑफ़लाइन पढ़ें",
      "और जानें",
      "पेज सहेजे गए",
      "कनेक्ट हो रहा है…",
      "मीडिया खोलें",
    ],
  };
  const lang = () =>
    Object.hasOwn(words, document.documentElement.lang)
      ? document.documentElement.lang
      : "fr";
  const bar = document.createElement("aside");
  bar.className = "app-tools";
  bar.innerHTML = `<span class="app-connect" role="status"></span><button class="app-update" hidden></button>
    <button class="app-install" hidden></button><button class="app-open"></button>`;
  const dialog = document.createElement("dialog");
  dialog.className = "app-panel";
  dialog.setAttribute("aria-labelledby", "app-title");
  dialog.innerHTML = `<button class="app-close">×</button>
    <img src="/icons/192.png" alt="" width="68" height="68">
    <h2 id="app-title">Cri d’Espoir Church</h2>
    <p class="app-hint"></p><button class="app-install" hidden></button>
    <div><strong></strong><span class="app-saved"></span></div>
    <div><strong></strong><button class="app-push" disabled></button></div>
    <p role="status" class="app-error"></p>`;
  let feed = document.querySelector("#church-feed");
  const pageCategories = {
    "notre-pasteur": ["pastor"],
    jeunesse: ["youth"],
    bibliotheque: ["library"],
    medias: ["podcasts", "videos"],
    "a-propos": ["events"],
  }[location.pathname.split("/").pop().split(".")[0]];
  if (!feed && pageCategories && document.querySelector("main")) {
    feed = document.createElement("div");
    feed.id = "church-feed";
    feed.hidden = true;
    const main = document.querySelector("main");
    const hero = main.querySelector("section,header");
    if (hero) hero.after(feed);
    else main.append(feed);
  }
  if (feed && !pageCategories) feed.before(bar);
  else (document.querySelector("main") || document.body).append(bar);
  document.body.append(dialog);
  const select = (selector) => dialog.querySelector(selector);
  const installButtons = [
    bar.querySelector(".app-install"),
    select(".app-install"),
  ];
  const push = select(".app-push");
  const update = bar.querySelector(".app-update");
  let promptEvent,
    registration,
    key,
    subscription,
    waiting,
    ready = false,
    reachable = null;
  let articles = [];
  const standalone = () =>
    matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  function render() {
    const t = words[lang()];
    const offline = !navigator.onLine || reachable === false;
    bar.classList.toggle("is-offline", offline);
    bar.querySelector(".app-connect").textContent = offline
      ? t[2]
      : reachable
        ? t[3]
        : t[17];
    bar.querySelector(".app-open").textContent = t[0];
    update.hidden = !waiting;
    update.textContent = t[4];
    installButtons.forEach((button) => {
      button.hidden = !promptEvent || standalone();
      button.textContent = "↓  " + t[1];
    });
    select(".app-close").ariaLabel = t[13];
    select(".app-hint").textContent =
      standalone() || promptEvent
        ? ""
        : /iPhone|iPad|iPod/.test(navigator.userAgent)
          ? t[9]
          : t[10];
    const labels = dialog.querySelectorAll("strong");
    labels[0].textContent = t[14];
    labels[1].textContent = t[5];
    select(".app-saved").textContent = ready ? t[16] : "—";
    push.disabled = offline || !registration || (!key && !subscription);
    push.textContent = subscription ? t[7] : key ? t[6] : t[8];
    if (!feed) return;
    feed.hidden = !articles.length;
    feed.replaceChildren();
    const heading = document.createElement("h2");
    heading.textContent = t[12];
    feed.append(heading);
    for (const item of articles) {
      const text = item.translations[lang()];
      const card = document.createElement("article");
      for (const [tag, value] of [
        ["h3", text.title],
        ["p", text.body],
      ]) {
        const el = document.createElement(tag);
        el.textContent = value;
        card.append(el);
      }
      if (item.media && /^https?:\/\//i.test(item.media)) {
        const link = document.createElement("a");
        link.href = item.media;
        link.textContent = t[18];
        card.append(link);
      }
      feed.append(card);
    }
  }
  new MutationObserver(render).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  bar.querySelector(".app-open").onclick = () => dialog.showModal();
  select(".app-close").onclick = () => dialog.close();
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event;
    render();
  });
  window.addEventListener("appinstalled", () => {
    promptEvent = null;
    render();
  });
  for (const button of installButtons)
    button.onclick = async () => {
      await promptEvent?.prompt();
      promptEvent = null;
      render();
    };
  async function api(route, method = "GET", body) {
    const response = await fetch("/api/v1/" + route, {
      method,
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw Error("API");
    return response.status === 204 ? null : response.json();
  }
  async function sync() {
    if (document.getElementById("preview-only")) return;
    if (navigator.onLine) {
      try {
        if (feed)
          articles = pageCategories
            ? (
                await Promise.all(
                  pageCategories.map(
                    async (cat) =>
                      (await api("publications?limit=6&category=" + cat)).items,
                  ),
                )
              )
                .flat()
                .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                .slice(0, 6)
            : (await api("publications?limit=6")).items;
        const config = await api("push/key");
        reachable = true;
        if (registration?.pushManager && "Notification" in window) {
          key = config.key;
          subscription = await registration.pushManager.getSubscription();
        }
      } catch {
        reachable = false;
      }
    }
    render();
  }
  push.onclick = async () => {
    push.disabled = true;
    select(".app-error").textContent = "";
    try {
      if (subscription) {
        await api("push/subscriptions", "DELETE", {
          endpoint: subscription.endpoint,
        });
        await subscription.unsubscribe();
        subscription = null;
      } else {
        if ((await Notification.requestPermission()) !== "granted")
          throw Error();
        const sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
        try {
          await api("push/subscriptions", "POST", sub);
        } catch (error) {
          await sub.unsubscribe();
          throw error;
        }
        subscription = sub;
      }
    } catch {
      select(".app-error").textContent = words[lang()][11];
    }
    render();
  };
  window.addEventListener("offline", render);
  window.addEventListener("online", sync);
  window.addEventListener("focus", () => {
    if (!reachable) sync();
  });
  render();
  sync();
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) sync();
  });
  if (!document.getElementById("preview-only") && "EventSource" in window) {
    const stream = new EventSource("/api/v1/events");
    stream.onmessage = (event) => {
      if (JSON.parse(event.data).topic === "publications") sync();
      if (JSON.parse(event.data).topic === "pages")
        window.dispatchEvent(new Event("page-update"));
    };
    stream.onopen = () => {
      if (!reachable) sync();
    };
  }
  if (!("serviceWorker" in navigator)) return;
  const controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (controlled) location.reload();
  });
  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .then(async (reg) => {
      registration = reg;
      function check() {
        waiting =
          reg.waiting && navigator.serviceWorker.controller
            ? reg.waiting
            : null;
        render();
      }
      update.onclick = () => waiting?.postMessage("activate");
      check();
      reg.addEventListener("updatefound", () =>
        reg.installing?.addEventListener("statechange", check),
      );
      await navigator.serviceWorker.ready;
      ready = true;
      render();
      sync();
    })
    .catch(() => {
      select(".app-error").textContent = words[lang()][11];
    });
})();

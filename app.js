/* =====================================================
   CENTRE MISSIONNAIRE Cri d’Espoir Church
   Application publique : langues, diaporama et menu
===================================================== */

document.addEventListener("DOMContentLoaded", function () {

  /* =====================================================
     1. TRADUCTIONS DE LA PAGE D'ACCUEIL
  ===================================================== */

  const translations = {
    fr: {
      pageTitle: "Cri d'Espoir Church | Délivrer, Former, Envoyer",
      navHome: "Accueil",
      attendanceLink: "Présences",
      navAbout: "À propos",
      navPastor: "Notre Pasteur",
      navMedia: "Médias",
      navLibrary: "Bibliothèque",
      navYouth: "Jeunesse",
      navRegister: "Inscription",
      navShop: "Boutique",
      navDonate: "Dons",
      navContact: "Contact",

      heroEyebrow: "CENTRE MISSIONNAIRE",
      heroTitle: "Cri d’Espoir Church",
      heroMotto: "Délivrer, Former, Envoyer",
      heroDescription:
        "Élever un peuple d'alliance, consacré à Jésus-Christ et envoyé pour annoncer son Nom dans le monde.",
      heroDiscover: "Découvrir notre vision",
      heroLive: "Culte en ligne",

      welcomeKicker: "BIENVENUE",
      welcomeTitle: "Une église, une vision, une mission",
      welcomeText:
        "Un peuple appelé à vivre l'alliance avec Dieu, à grandir dans sa Parole et à porter l'espérance de Jésus-Christ.",

      mission1Title: "Délivrer",
      mission1Text:
        "Annoncer la liberté et l'espérance en Jésus-Christ.",
      mission2Title: "Former",
      mission2Text:
        "Former des disciples enracinés dans la Parole de Dieu.",
      mission3Title: "Envoyer",
      mission3Text:
        "Envoyer des témoins pour partager l'Évangile dans le monde.",

      pastorKicker: "CONDUITE SPIRITUELLE",
      pastorTitle: "Notre Pasteur",
      pastorText:
        "Découvrez la présentation, la vision et le ministère de notre pasteur.",
      pastorButton: "Découvrir le pasteur",

      activitiesKicker: "NOTRE VIE D'ÉGLISE",
      activitiesTitle: "Grandissons ensemble",
      activitiesText:
        "Retrouvez les ressources et les activités de notre communauté.",

      activityMedia: "TV et culte en ligne",
      activityMediaText: "Suivez les cultes et les messages.",
      activityLibrary: "Bibliothèque",
      activityLibraryText: "Découvrez les ressources spirituelles.",
      activityYouth: "Jeunesse",
      activityYouthText: "Découvrez les activités des jeunes.",
      activityDonate: "Soutenir la mission",
      activityDonateText: "Contribuez à l'œuvre de l'église.",
      learnMore: "En savoir plus →",

      joinKicker: "REJOIGNEZ-NOUS",
      joinTitle: "Faisons avancer la mission ensemble",
      joinText:
        "Découvrez notre communauté et prenez part à ses activités.",
      joinButton: "Nous rejoindre",

      footerMotto: "Délivrer, Former, Envoyer",
      footerRights: "Tous droits réservés.",
      previousSlide: "Photo précédente",
      nextSlide: "Photo suivante",
      openMenu: "Ouvrir le menu",
      closeMenu: "Fermer le menu",
      languageLabel: "Choisir la langue"
    },

    en: {
      pageTitle: "Cri d'Espoir Church | Deliver, Train, Send",
      navHome: "Home",
      attendanceLink: "Attendance",
      navAbout: "About Us",
      navPastor: "Our Pastor",
      navMedia: "Media",
      navLibrary: "Library",
      navYouth: "Youth",
      navRegister: "Registration",
      navShop: "Shop",
      navDonate: "Donations",
      navContact: "Contact",

      heroEyebrow: "MISSIONARY CENTRE",
      heroTitle: "Cri d’Espoir Church",
      heroMotto: "Deliver · Train · Send",
      heroDescription:
        "Raising a covenant people, devoted to Jesus Christ and sent to proclaim His Name throughout the world.",
      heroDiscover: "Discover Our Vision",
      heroLive: "Watch Online",

      welcomeKicker: "WELCOME",
      welcomeTitle: "One Church, One Vision, One Mission",
      welcomeText:
        "A people called to live in covenant with God, grow in His Word and share the hope of Jesus Christ.",

      mission1Title: "Deliver",
      mission1Text:
        "Proclaim freedom and hope in Jesus Christ.",
      mission2Title: "Train",
      mission2Text:
        "Equip disciples who are rooted in the Word of God.",
      mission3Title: "Send",
      mission3Text:
        "Send witnesses to share the Gospel throughout the world.",

      pastorKicker: "SPIRITUAL LEADERSHIP",
      pastorTitle: "Our Pastor",
      pastorText:
        "Discover our pastor's ministry, vision and introduction.",
      pastorButton: "Meet Our Pastor",

      activitiesKicker: "OUR CHURCH LIFE",
      activitiesTitle: "Let's Grow Together",
      activitiesText:
        "Explore the resources and activities of our community.",

      activityMedia: "Church TV and Online Services",
      activityMediaText: "Watch services and listen to messages.",
      activityLibrary: "Library",
      activityLibraryText: "Explore spiritual resources.",
      activityYouth: "Youth",
      activityYouthText: "Discover youth activities.",
      activityDonate: "Support the Mission",
      activityDonateText: "Contribute to the work of the church.",
      learnMore: "Learn More →",

      joinKicker: "JOIN US",
      joinTitle: "Let's Move the Mission Forward Together",
      joinText:
        "Discover our community and take part in its activities.",
      joinButton: "Join Us",

      footerMotto: "Deliver · Train · Send",
      footerRights: "All rights reserved.",
      previousSlide: "Previous photo",
      nextSlide: "Next photo",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      languageLabel: "Choose language"
    },

    zh: {
      pageTitle: "Cri d'Espoir Church | 释放、装备、差派",
      navHome: "首页",
      attendanceLink: "出席",
      navAbout: "关于我们",
      navPastor: "我们的牧师",
      navMedia: "媒体",
      navLibrary: "图书馆",
      navYouth: "青年事工",
      navRegister: "登记",
      navShop: "商店",
      navDonate: "奉献",
      navContact: "联系我们",

      heroEyebrow: "宣教中心",
      heroTitle: "Cri d’Espoir Church",
      heroMotto: "释放 · 装备 · 差派",
      heroDescription:
        "建立与神立约的群体，专心跟随耶稣基督，并被差派到世界各地传扬祂的名。",
      heroDiscover: "了解我们的异象",
      heroLive: "在线参加崇拜",

      welcomeKicker: "欢迎",
      welcomeTitle: "一个教会，一个异象，一个使命",
      welcomeText:
        "我们蒙召与神立约，在祂的话语中成长，并传扬耶稣基督带来的盼望。",

      mission1Title: "释放",
      mission1Text: "传扬在耶稣基督里的自由与盼望。",
      mission2Title: "装备",
      mission2Text: "装备扎根于神话语中的门徒。",
      mission3Title: "差派",
      mission3Text: "差派见证人到世界各地传扬福音。",

      pastorKicker: "属灵带领",
      pastorTitle: "我们的牧师",
      pastorText: "了解牧师的介绍、异象和事工。",
      pastorButton: "认识我们的牧师",

      activitiesKicker: "教会生活",
      activitiesTitle: "让我们一同成长",
      activitiesText: "探索我们教会的资源与活动。",

      activityMedia: "教会电视与在线崇拜",
      activityMediaText: "观看崇拜并聆听信息。",
      activityLibrary: "图书馆",
      activityLibraryText: "探索属灵资源。",
      activityYouth: "青年事工",
      activityYouthText: "了解青年的活动。",
      activityDonate: "支持宣教使命",
      activityDonateText: "支持教会的事工。",
      learnMore: "了解更多 →",

      joinKicker: "加入我们",
      joinTitle: "让我们携手推进使命",
      joinText: "了解我们的群体并参与教会活动。",
      joinButton: "加入我们",

      footerMotto: "释放 · 装备 · 差派",
      footerRights: "版权所有。",
      previousSlide: "上一张照片",
      nextSlide: "下一张照片",
      openMenu: "打开菜单",
      closeMenu: "关闭菜单",
      languageLabel: "选择语言"
    },

    hi: {
      pageTitle: "Cri d'Espoir Church | मुक्ति, प्रशिक्षण, प्रेषण",
      navHome: "होम",
      attendanceLink: "उपस्थिति",
      navAbout: "हमारे बारे में",
      navPastor: "हमारे पास्टर",
      navMedia: "मीडिया",
      navLibrary: "पुस्तकालय",
      navYouth: "युवा सेवकाई",
      navRegister: "पंजीकरण",
      navShop: "दुकान",
      navDonate: "दान",
      navContact: "संपर्क",

      heroEyebrow: "मिशनरी केंद्र",
      heroTitle: "Cri d’Espoir Church",
      heroMotto: "मुक्ति · प्रशिक्षण · प्रेषण",
      heroDescription:
        "परमेश्वर के साथ वाचा में रहने वाले लोगों को तैयार करना, यीशु मसीह के प्रति समर्पित करना और उनका नाम संसार में घोषित करने के लिए भेजना।",
      heroDiscover: "हमारी vision जानें",
      heroLive: "ऑनलाइन आराधना",

      welcomeKicker: "आपका स्वागत है",
      welcomeTitle: "एक कलीसिया, एक vision, एक मिशन",
      welcomeText:
        "एक ऐसा समुदाय जो परमेश्वर के साथ वाचा में रहने, उनके वचन में बढ़ने और यीशु मसीह की आशा बाँटने के लिए बुलाया गया है।",

      mission1Title: "मुक्ति",
      mission1Text: "यीशु मसीह में स्वतंत्रता और आशा का संदेश देना।",
      mission2Title: "प्रशिक्षण",
      mission2Text: "परमेश्वर के वचन में जड़ें जमाए हुए शिष्यों को तैयार करना।",
      mission3Title: "प्रेषण",
      mission3Text: "संसार में सुसमाचार बाँटने के लिए गवाहों को भेजना।",

      pastorKicker: "आत्मिक नेतृत्व",
      pastorTitle: "हमारे पास्टर",
      pastorText: "हमारे पास्टर के परिचय, vision और सेवकाई को जानें।",
      pastorButton: "पास्टर के बारे में जानें",

      activitiesKicker: "हमारी कलीसियाई जीवनशैली",
      activitiesTitle: "आइए, साथ मिलकर बढ़ें",
      activitiesText: "हमारे समुदाय के संसाधनों और गतिविधियों को देखें।",

      activityMedia: "चर्च टीवी और ऑनलाइन आराधना",
      activityMediaText: "आराधना और संदेश देखें।",
      activityLibrary: "पुस्तकालय",
      activityLibraryText: "आत्मिक संसाधनों को खोजें।",
      activityYouth: "युवा सेवकाई",
      activityYouthText: "युवाओं की गतिविधियों को जानें।",
      activityDonate: "मिशन का समर्थन करें",
      activityDonateText: "कलीसिया के कार्य में योगदान दें।",
      learnMore: "और जानें →",

      joinKicker: "हमसे जुड़ें",
      joinTitle: "आइए, मिलकर मिशन को आगे बढ़ाएँ",
      joinText: "हमारे समुदाय को जानें और गतिविधियों में भाग लें।",
      joinButton: "हमसे जुड़ें",

      footerMotto: "मुक्ति · प्रशिक्षण · प्रेषण",
      footerRights: "सर्वाधिकार सुरक्षित।",
      previousSlide: "पिछली तस्वीर",
      nextSlide: "अगली तस्वीर",
      openMenu: "मेनू खोलें",
      closeMenu: "मेनू बंद करें",
      languageLabel: "भाषा चुनें"
    }
  };

  /* =====================================================
     2. LANGUE ACTIVE ET MEMORISATION
  ===================================================== */

  const languageSelect = document.getElementById("language-select");
  const supportedLanguages = ["fr", "en", "zh", "hi"];

  function getSavedLanguage() {
    try {
      const saved = localStorage.getItem("churchLanguage");

      if (supportedLanguages.includes(saved)) {
        return saved;
      }
    } catch (error) {
      console.warn("La langue ne peut pas être mémorisée.", error);
    }

    return "fr";
  }

  function applyLanguage(language) {
    const selectedLanguage = translations[language]
      ? language
      : "fr";

    const dictionary = translations[selectedLanguage];

    document.documentElement.lang = selectedLanguage;
    document.title = dictionary.pageTitle;

    document.querySelectorAll("[data-i18n]").forEach(function (element) {
      const key = element.getAttribute("data-i18n");

      if (Object.prototype.hasOwnProperty.call(dictionary, key)) {
        element.textContent = dictionary[key];
      }
    });

    if (languageSelect) {
      languageSelect.value = selectedLanguage;
      languageSelect.setAttribute(
        "aria-label",
        dictionary.languageLabel
      );
    }

    const previousButton = document.getElementById("slide-prev");
    const nextButton = document.getElementById("slide-next");
    const menuToggle = document.getElementById("menu-toggle");

    if (previousButton) {
      previousButton.setAttribute(
        "aria-label",
        dictionary.previousSlide
      );
    }

    if (nextButton) {
      nextButton.setAttribute(
        "aria-label",
        dictionary.nextSlide
      );
    }

    if (menuToggle) {
      const menuIsOpen = document
        .getElementById("main-nav")
        ?.classList.contains("open");

      menuToggle.setAttribute(
        "aria-label",
        menuIsOpen ? dictionary.closeMenu : dictionary.openMenu
      );
    }

    try {
      localStorage.setItem("churchLanguage", selectedLanguage);
    } catch (error) {
      console.warn("La préférence linguistique n'a pas été enregistrée.", error);
    }
  }

  if (languageSelect) {
    languageSelect.addEventListener("change", function () {
      applyLanguage(languageSelect.value);
    });
  }

  applyLanguage(getSavedLanguage());

  /* =====================================================
     3. MENU MOBILE
  ===================================================== */

  const menuToggle = document.getElementById("menu-toggle");
  const mainNav = document.getElementById("main-nav");

  if (menuToggle && mainNav) {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mainNav.classList.contains("open")) {
        menuToggle.click();
        menuToggle.focus();
      }
    });
    menuToggle.addEventListener("click", function () {
      const isOpen = mainNav.classList.toggle("open");

      menuToggle.setAttribute("aria-expanded", String(isOpen));

      const dictionary =
        translations[document.documentElement.lang] || translations.fr;

      menuToggle.setAttribute(
        "aria-label",
        isOpen ? dictionary.closeMenu : dictionary.openMenu
      );
    });

    mainNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");

        const dictionary =
          translations[document.documentElement.lang] || translations.fr;

        menuToggle.setAttribute("aria-label", dictionary.openMenu);
      });
    });
  }

  /* =====================================================
     4. DIAPORAMA : PHOTOS OFFICIELLES
  ===================================================== */

  let slides = Array.from(
    document.querySelectorAll(".hero-slide")
  );

  const dotsContainer = document.getElementById("slide-dots");
  const previousSlideButton = document.getElementById("slide-prev");
  const nextSlideButton = document.getElementById("slide-next");
  const counter = document.getElementById("hero-counter");

  let currentSlide = 0;
  let slideshowTimer = null;
  const pause = document.getElementById("slide-pause");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reducedMotion.matches;

  if (pause) {
    const updatePause = () => {
      pause.textContent = paused ? "▷" : "Ⅱ";
      pause.setAttribute("aria-pressed", String(paused));
    };
    updatePause();
    pause.addEventListener("click", () => {
      paused = !paused;
      updatePause();
      startSlideshow();
    });
    reducedMotion.addEventListener("change", () => {
      paused = reducedMotion.matches;
      updatePause();
      startSlideshow();
    });
  }

  function showSlide(index) {
    if (slides.length === 0) {
      return;
    }

    currentSlide = (index + slides.length) % slides.length;

    slides.forEach(function (slide, slideIndex) {
      slide.classList.toggle("active", slideIndex === currentSlide);
      slide.setAttribute(
        "aria-hidden",
        String(slideIndex !== currentSlide)
      );
    });

    if (dotsContainer) {
      const dots = dotsContainer.querySelectorAll(".slide-dot");

      dots.forEach(function (dot, dotIndex) {
        const isActive = dotIndex === currentSlide;

        dot.classList.toggle("active", isActive);
        dot.setAttribute("aria-current", String(isActive));
      });
    }

    if (counter) {
      window.dispatchEvent(new CustomEvent("slide-change",{detail:currentSlide}));
      const currentNumber = String(currentSlide + 1).padStart(2, "0");
      const totalNumber = String(slides.length).padStart(2, "0");

      counter.textContent = currentNumber + " / " + totalNumber;
    }
  }

  function stopSlideshow() {
    if (slideshowTimer !== null) {
      window.clearInterval(slideshowTimer);
      slideshowTimer = null;
    }
  }

  function startSlideshow() {
    stopSlideshow();

    if (slides.length < 2) {
      return;
    }

    if (paused || document.hidden) {
      return;
    }

    slideshowTimer = window.setInterval(function () {
      showSlide(currentSlide + 1);
    }, 8500);
  }

  function moveSlide(index) {
    showSlide(index);
    startSlideshow();
  }

  function drawDots(){
  if (dotsContainer && slides.length > 0) {
    dotsContainer.textContent = "";

    slides.forEach(function (_, index) {
      const dot = document.createElement("button");

      dot.type = "button";
      dot.className = "slide-dot";
      dot.setAttribute("aria-label", "Photo " + (index + 1));

      dot.addEventListener("click", function () {
        moveSlide(index);
      });

      dotsContainer.appendChild(dot);
    });
  }

  }
  drawDots();
  window.addEventListener('slides-ready',()=>{
    slides=Array.from(document.querySelectorAll('.hero-slide'))
    drawDots();showSlide(0);startSlideshow()
  })
  if (previousSlideButton) {
    previousSlideButton.addEventListener("click", function () {
      moveSlide(currentSlide - 1);
    });
  }

  if (nextSlideButton) {
    nextSlideButton.addEventListener("click", function () {
      moveSlide(currentSlide + 1);
    });
  }

  if (slides.length > 0) {
    showSlide(0);
    startSlideshow();
  }

  /* =====================================================
     5. PAUSE DU DIAPORAMA QUAND LA PAGE EST MASQUEE
  ===================================================== */

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stopSlideshow();
    } else {
      startSlideshow();
    }
  });

  /* =====================================================
     6. ANNEE AUTOMATIQUE DANS LE PIED DE PAGE
  ===================================================== */

  const currentYear = document.getElementById("current-year");

  if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
  }

});
/* =========================================
   NOTRE PASTEUR — JAVASCRIPT
   BLOC 1 : LANGUES, MENU ET PRÉSENTATION
   Langues : FR / EN / ZH / HI
========================================= */

document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  const SUPPORTED_LANGUAGES = ["fr", "en", "zh", "hi"];
  const LANGUAGE_KEY = "churchLanguage";

  const menuButton = document.getElementById("pastor-menu-toggle");
  const navigation = document.getElementById("pastor-navigation");
  const discoverButton = document.getElementById("discover-pastor");

  let currentLanguage = "fr";

  const translations = {
    fr: {
      menuOpen: "Ouvrir le menu",
      menuClose: "Fermer le menu",
      discover: "Découvrir le pasteur",
      closePresentation: "Fermer la présentation",
      organization: "CENTRE MISSIONNAIRE CRI D’ESPOIR",
      welcome: "Bienvenue dans le ministère du pasteur Mike Wabantu",
      presentation:
        "Découvrez une vision fondée sur trois mouvements : délivrer, former et envoyer, afin de servir Jésus-Christ et de partager son message.",
      vision: "Découvrir la vision",
      services: "Découvrir les services",
      imageAlt: "Révérend Mike Wabantu"
    },

    en: {
      menuOpen: "Open menu",
      menuClose: "Close menu",
      discover: "Discover the pastor",
      closePresentation: "Close presentation",
      organization: "CRI D’ESPOIR MISSIONARY CENTER",
      welcome: "Welcome to the ministry of Pastor Mike Wabantu",
      presentation:
        "Discover a vision built on three movements: deliver, train, and send, serving Jesus Christ and sharing His message.",
      vision: "Discover the vision",
      services: "Explore our services",
      imageAlt: "Reverend Mike Wabantu"
    },

    zh: {
      menuOpen: "打开菜单",
      menuClose: "关闭菜单",
      discover: "认识牧师",
      closePresentation: "关闭介绍",
      organization: "希望之声宣教中心",
      welcome: "欢迎认识迈克·瓦班图牧师的事工",
      presentation:
        "了解我们的三大使命：释放、培育、差派，服事耶稣基督并传扬祂的信息。",
      vision: "了解我们的异象",
      services: "了解我们的事工",
      imageAlt: "迈克·瓦班图牧师"
    },

    hi: {
      menuOpen: "मेनू खोलें",
      menuClose: "मेनू बंद करें",
      discover: "पादरी के बारे में जानें",
      closePresentation: "परिचय बंद करें",
      organization: "क्रि देस्पुआ मिशनरी केंद्र",
      welcome: "पादरी माइक वाबांतु की सेवकाई में आपका स्वागत है",
      presentation:
        "तीन उद्देश्यों पर आधारित दृष्टि को जानें: मुक्ति, प्रशिक्षण और भेजना, ताकि यीशु मसीह की सेवा करें और उनका संदेश साझा करें।",
      vision: "दृष्टि जानें",
      services: "सेवाओं के बारे में जानें",
      imageAlt: "रेवरेंड माइक वाबांतु"
    }
  };

  /* -----------------------------------------
     1. LIRE LA LANGUE ENREGISTRÉE
  ----------------------------------------- */

  function readSavedLanguage() {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);

      if (SUPPORTED_LANGUAGES.includes(saved)) {
        return saved;
      }
    } catch (error) {
      // Utiliser le français si le stockage est indisponible.
    }

    return "fr";
  }

  /* -----------------------------------------
     2. ACTUALISER LES BOUTONS DE LANGUE
  ----------------------------------------- */

  function updateLanguageButtons() {
    document
      .querySelectorAll("[data-pastor-language]")
      .forEach(function (button) {
        const selected =
          button.dataset.pastorLanguage === currentLanguage;

        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
  }

  /* -----------------------------------------
     3. TRADUIRE LES ÉLÉMENTS CONNUS
  ----------------------------------------- */

  function translatePage() {
    const text = translations[currentLanguage];

    document.documentElement.lang = currentLanguage;

    if (menuButton) {
      menuButton.setAttribute(
        "aria-label",
        navigation && navigation.classList.contains("is-open")
          ? text.menuClose
          : text.menuOpen
      );
    }

    if (discoverButton) {
      discoverButton.textContent = text.discover;
    }

    const overlay = document.getElementById(
      "pastor-discovery-overlay"
    );

    if (overlay) {
      overlay.querySelector(".pastor-discovery-close")
        ?.setAttribute("aria-label", text.closePresentation);

      overlay.querySelector(".pastor-discovery-label")
        .textContent = text.organization;

      overlay.querySelector("#pastor-discovery-title")
        .textContent = text.welcome;

      overlay.querySelector(".pastor-discovery-text")
        .textContent = text.presentation;

      const visionButton = overlay.querySelector(
        '[data-discovery-action="vision"]'
      );

      const servicesButton = overlay.querySelector(
        '[data-discovery-action="services"]'
      );

      if (visionButton) visionButton.textContent = text.vision;
      if (servicesButton) servicesButton.textContent = text.services;

      const photo = overlay.querySelector(".pastor-discovery-photo");

      if (photo) photo.alt = text.imageAlt;
    }

    updateLanguageButtons();
  }

  /* -----------------------------------------
     4. CHANGER DE LANGUE
  ----------------------------------------- */

  document
    .querySelectorAll("[data-pastor-language]")
    .forEach(function (button) {
      button.addEventListener("click", function () {
        const requestedLanguage = button.dataset.pastorLanguage;

        if (!SUPPORTED_LANGUAGES.includes(requestedLanguage)) {
          return;
        }

        currentLanguage = requestedLanguage;

        try {
          localStorage.setItem(LANGUAGE_KEY, currentLanguage);
        } catch (error) {
          // La langue reste active pour cette page.
        }

        translatePage();
      });
    });

  /* -----------------------------------------
     5. MENU MOBILE
  ----------------------------------------- */

  if (menuButton && navigation) {
    menuButton.addEventListener("click", function () {
      const isOpen = navigation.classList.toggle("is-open");

      menuButton.setAttribute("aria-expanded", String(isOpen));
      menuButton.setAttribute(
        "aria-label",
        isOpen
          ? translations[currentLanguage].menuClose
          : translations[currentLanguage].menuOpen
      );
    });

    navigation.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navigation.classList.remove("is-open");
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute(
          "aria-label",
          translations[currentLanguage].menuOpen
        );
      });
    });

    document.addEventListener("click", function (event) {
      if (
        !navigation.contains(event.target) &&
        !menuButton.contains(event.target)
      ) {
        navigation.classList.remove("is-open");
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute(
          "aria-label",
          translations[currentLanguage].menuOpen
        );
      }
    });
  }

  /* -----------------------------------------
     6. FENÊTRE DE PRÉSENTATION DU PASTEUR
  ----------------------------------------- */

  function openPastorPresentation() {
    if (document.getElementById("pastor-discovery-overlay")) {
      return;
    }

    const overlay = document.createElement("div");

    overlay.id = "pastor-discovery-overlay";
    overlay.className = "pastor-discovery-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute(
      "aria-labelledby",
      "pastor-discovery-title"
    );

    overlay.innerHTML = `
      <div class="pastor-discovery-window">
        <button
          type="button"
          class="pastor-discovery-close"
          aria-label="Fermer la présentation"
        >×</button>

        <img
          class="pastor-discovery-photo"
          src="../images/pasteur.jpeg"
          alt="Révérend Mike Wabantu"
        >

        <p class="pastor-discovery-label"></p>
        <h2 id="pastor-discovery-title"></h2>
        <p class="pastor-discovery-text"></p>

        <div class="pastor-discovery-actions">
          <button
            type="button"
            class="pastor-button"
            data-discovery-action="vision"
          ></button>

          <button
            type="button"
            class="pastor-button pastor-button-outline"
            data-discovery-action="services"
          ></button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    document.body.classList.add("pastor-modal-open");

    const closeButton = overlay.querySelector(
      ".pastor-discovery-close"
    );

    function closePresentation() {
      overlay.remove();
      document.body.classList.remove("pastor-modal-open");

      if (discoverButton) discoverButton.focus();
    }

    closeButton.addEventListener("click", closePresentation);

    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) {
        closePresentation();
      }
    });

    overlay.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closePresentation();
      }
    });

    overlay.querySelectorAll("[data-discovery-action]")
      .forEach(function (button) {
        button.addEventListener("click", function () {
          const targetId =
            button.dataset.discoveryAction === "vision"
              ? "pastor-vision"
              : "pastor-services";

          closePresentation();

          const target = document.getElementById(targetId);

          if (target) {
            target.scrollIntoView({
              behavior: "smooth",
              block: "start"
            });
          }
        });
      });

    translatePage();
    closeButton.focus();
  }

  if (discoverButton) {
    discoverButton.addEventListener(
      "click",
      openPastorPresentation
    );
  }

  /* -----------------------------------------
     7. INITIALISATION
  ----------------------------------------- */

  currentLanguage = readSavedLanguage();
  translatePage();
});/* =========================================
   NOTRE PASTEUR — BLOC 2
   TRADUCTIONS DES SERVICES ET FORMULAIRES
   À placer avant la dernière fermeture }); du bloc 1
========================================= */

const pastorExtraTranslations = {
  fr: {
    servicesTitle: "Comment pouvons-nous vous accompagner ?",
    appointment: "Rendez-vous pastoral",
    preaching: "Invitation à prêcher",
    conference: "Conférence ou événement",
    spiritual: "Soutien spirituel et prière",
    partnership: "Partenariat et mission",
    other: "Autre demande",
    scheduleTitle: "Horaires de réception",
    scheduleDays: "Mardi et jeudi",
    scheduleHours: "09 h 00 – 15 h 00",
    requestTitle: "Préparer votre demande",
    name: "Nom complet",
    email: "Adresse e-mail",
    phone: "Téléphone / WhatsApp",
    date: "Date souhaitée",
    time: "Heure souhaitée",
    subject: "Objet de la demande",
    message: "Votre message",
    submit: "Préparer ma demande",
    donationTitle: "Soutenir la mission",
    donationText:
      "Votre soutien contribue aux activités de l’œuvre missionnaire. Les modalités de contribution seront communiquées après confirmation.",
    donationButton: "Découvrir les modalités",
    donationNotice:
      "Les coordonnées de paiement doivent être confirmées par l’administration avant tout versement.",
    formNotice:
      "Votre demande est préparée sur cet appareil. L’envoi en ligne sera activé lorsque le site sera connecté à son système de réception."
  },

  en: {
    servicesTitle: "How can we support you?",
    appointment: "Pastoral appointment",
    preaching: "Invitation to preach",
    conference: "Conference or event",
    spiritual: "Spiritual support and prayer",
    partnership: "Partnership and mission",
    other: "Other request",
    scheduleTitle: "Reception hours",
    scheduleDays: "Tuesday and Thursday",
    scheduleHours: "9:00 AM – 3:00 PM",
    requestTitle: "Prepare your request",
    name: "Full name",
    email: "Email address",
    phone: "Phone / WhatsApp",
    date: "Preferred date",
    time: "Preferred time",
    subject: "Request subject",
    message: "Your message",
    submit: "Prepare my request",
    donationTitle: "Support the mission",
    donationText:
      "Your support contributes to the mission's activities. Contribution details will be provided after confirmation.",
    donationButton: "View contribution details",
    donationNotice:
      "Payment details must be confirmed by the administration before any payment.",
    formNotice:
      "Your request has been prepared on this device. Online submission will be enabled when the website is connected to its receiving system."
  },

  zh: {
    servicesTitle: "我们可以如何为您提供帮助？",
    appointment: "牧者预约",
    preaching: "邀请讲道",
    conference: "会议或活动",
    spiritual: "属灵支持与祷告",
    partnership: "合作与宣教",
    other: "其他请求",
    scheduleTitle: "接待时间",
    scheduleDays: "星期二和星期四",
    scheduleHours: "09:00–15:00",
    requestTitle: "填写您的请求",
    name: "姓名",
    email: "电子邮箱",
    phone: "电话 / WhatsApp",
    date: "希望日期",
    time: "希望时间",
    subject: "请求主题",
    message: "您的留言",
    submit: "准备请求",
    donationTitle: "支持宣教事工",
    donationText:
      "您的支持有助于宣教事工的开展。确认后将提供捐助方式。",
    donationButton: "查看捐助方式",
    donationNotice:
      "付款前，请先向行政部门确认付款信息。",
    formNotice:
      "请求已在此设备上准备好。网站连接到接收系统后，将启用在线提交功能。"
  },

  hi: {
    servicesTitle: "हम आपकी सहायता कैसे कर सकते हैं?",
    appointment: "पादरी से मिलने का समय",
    preaching: "प्रचार के लिए आमंत्रण",
    conference: "सम्मेलन या कार्यक्रम",
    spiritual: "आध्यात्मिक सहायता और प्रार्थना",
    partnership: "साझेदारी और मिशन",
    other: "अन्य अनुरोध",
    scheduleTitle: "मुलाक़ात का समय",
    scheduleDays: "मंगलवार और गुरुवार",
    scheduleHours: "सुबह 9:00 – दोपहर 3:00",
    requestTitle: "अपना अनुरोध तैयार करें",
    name: "पूरा नाम",
    email: "ईमेल पता",
    phone: "फ़ोन / WhatsApp",
    date: "पसंदीदा तारीख",
    time: "पसंदीदा समय",
    subject: "अनुरोध का विषय",
    message: "आपका संदेश",
    submit: "मेरा अनुरोध तैयार करें",
    donationTitle: "मिशन का समर्थन करें",
    donationText:
      "आपका सहयोग मिशन के कार्यों में मदद करता है। पुष्टि के बाद योगदान की जानकारी दी जाएगी।",
    donationButton: "योगदान की जानकारी देखें",
    donationNotice:
      "भुगतान करने से पहले प्रशासन से भुगतान विवरण की पुष्टि करें।",
    formNotice:
      "आपका अनुरोध इस डिवाइस पर तैयार किया गया है। वेबसाइट को प्राप्ति प्रणाली से जोड़ने के बाद ऑनलाइन भेजना शुरू होगा।"
  }
};

/*
 * Ce dictionnaire sera utilisé par les fonctions
 * de traduction et les formulaires dans le prochain bloc.
 *//* =========================================
   NOTRE PASTEUR — BLOC 3
   SERVICES, FORMULAIRES ET DONS
========================================= */

(function () {
  "use strict";

  const extra = pastorExtraTranslations;
  const requestButtons = document.querySelectorAll("[data-request]");
  const requestPanel = document.getElementById("pastor-request-panel");
  const requestClose = document.getElementById("pastor-request-close");
  const requestForm = document.getElementById("pastor-request-form");
  const requestType = document.getElementById("pastor-request-type");
  const appointmentFields = document.getElementById("pastor-appointment-fields");
  const formNotice = document.getElementById("pastor-form-notice");

  const donationButton = document.getElementById("pastor-donation-button");
  const donationDetails = document.getElementById("pastor-donation-details");

  const requestTitles = {
    fr: {
      appointment: "Demande de rendez-vous pastoral",
      preaching: "Invitation à prêcher",
      conference: "Demande pour une conférence ou un événement",
      spiritual: "Demande de soutien spirituel et de prière",
      partnership: "Demande de partenariat et de mission",
      other: "Autre demande"
    },
    en: {
      appointment: "Pastoral appointment request",
      preaching: "Invitation to preach",
      conference: "Conference or event request",
      spiritual: "Spiritual support and prayer request",
      partnership: "Partnership and mission request",
      other: "Other request"
    },
    zh: {
      appointment: "牧者预约申请",
      preaching: "讲道邀请",
      conference: "会议或活动申请",
      spiritual: "属灵支持与祷告申请",
      partnership: "合作与宣教申请",
      other: "其他请求"
    },
    hi: {
      appointment: "पादरी से मिलने का अनुरोध",
      preaching: "प्रचार के लिए आमंत्रण",
      conference: "सम्मेलन या कार्यक्रम का अनुरोध",
      spiritual: "आध्यात्मिक सहायता और प्रार्थना का अनुरोध",
      partnership: "साझेदारी और मिशन का अनुरोध",
      other: "अन्य अनुरोध"
    }
  };

  function getLanguage() {
    try {
      const language = localStorage.getItem("churchLanguage") || "fr";
      return ["fr", "en", "zh", "hi"].includes(language) ? language : "fr";
    } catch (error) {
      return "fr";
    }
  }

  function openRequest(type) {
    if (!requestPanel || !requestType) return;

    const language = getLanguage();
    const dictionary = extra[language] || extra.fr;
    const titles = requestTitles[language] || requestTitles.fr;

    requestType.value = type;
    requestPanel.hidden = false;

    const heading = requestPanel.querySelector("h2, h3");
    if (heading) {
      heading.textContent = titles[type] || dictionary.requestTitle;
    }

    if (appointmentFields) {
      appointmentFields.hidden = type !== "appointment";
    }

    if (formNotice) {
      formNotice.hidden = true;
      formNotice.textContent = "";
    }

    requestPanel.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    const nameField = document.getElementById("pastor-request-name");
    if (nameField) {
      window.setTimeout(function () {
        nameField.focus();
      }, 300);
    }
  }

  requestButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      openRequest(button.dataset.request);
    });
  });

  if (requestClose && requestPanel) {
    requestClose.addEventListener("click", function () {
      requestPanel.hidden = true;
    });
  }

  /* -----------------------------------------
     FORMULAIRE : PRÉPARATION LOCALE SEULEMENT
  ----------------------------------------- */

  if (requestForm) {
    requestForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const language = getLanguage();
      const dictionary = extra[language] || extra.fr;

      if (!requestForm.reportValidity()) return;

      if (formNotice) {
        formNotice.textContent = dictionary.formNotice;
        formNotice.hidden = false;
        formNotice.setAttribute("role", "status");
      }
    });
  }

  /* -----------------------------------------
     DONS : AFFICHER LES INFORMATIONS
  ----------------------------------------- */

  if (donationButton && donationDetails) {
    donationButton.addEventListener("click", function () {
      const isHidden = donationDetails.hidden;
      donationDetails.hidden = !isHidden;

      donationButton.setAttribute("aria-expanded", String(isHidden));

      if (isHidden) {
        donationDetails.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
      }
    });
  }
})();/* =========================================
   NOTRE PASTEUR — BLOC 4/4
   FINITIONS ET TRADUCTIONS COMPLÉMENTAIRES
========================================= */

(function () {
  "use strict";

  /* 1. ANNÉE AUTOMATIQUE DANS LE PIED DE PAGE */

  const yearElement = document.getElementById("pastor-current-year");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  /* 2. TRADUCTIONS COMPLÉMENTAIRES */

  const pageTranslations = {
    fr: {
      visionTitle: "Notre vision",
      visionIntro: "Délivrer, former et envoyer",
      deliverTitle: "Délivrer",
      deliverText: "Accompagner les personnes vers la liberté en Jésus-Christ.",
      trainTitle: "Former",
      trainText: "Former des disciples enracinés dans la Parole de Dieu.",
      sendTitle: "Envoyer",
      sendText: "Envoyer des personnes annoncer l’Évangile autour d’elles et dans le monde.",
      internationalTitle: "Une mission tournée vers les nations",
      internationalText: "Nous portons une vision missionnaire qui dépasse les frontières.",
      contactTitle: "Entrer en contact",
      contactText: "Pour toute demande, utilisez le formulaire correspondant à votre besoin.",
      footer: "Tous droits réservés."
    },

    en: {
      visionTitle: "Our vision",
      visionIntro: "Deliver, train, and send",
      deliverTitle: "Deliver",
      deliverText: "Help people find freedom in Jesus Christ.",
      trainTitle: "Train",
      trainText: "Train disciples rooted in the Word of God.",
      sendTitle: "Send",
      sendText: "Send people to share the Gospel locally and around the world.",
      internationalTitle: "A mission reaching the nations",
      internationalText: "We carry a missionary vision that reaches beyond borders.",
      contactTitle: "Get in touch",
      contactText: "For any request, use the form that matches your needs.",
      footer: "All rights reserved."
    },

    zh: {
      visionTitle: "我们的异象",
      visionIntro: "释放、培育、差派",
      deliverTitle: "释放",
      deliverText: "帮助人们在耶稣基督里得着自由。",
      trainTitle: "培育",
      trainText: "培育扎根于上帝话语的门徒。",
      sendTitle: "差派",
      sendText: "差派信徒在当地及世界各地传扬福音。",
      internationalTitle: "面向万国的宣教使命",
      internationalText: "我们的宣教异象超越国界。",
      contactTitle: "联系我们",
      contactText: "请根据您的需要选择相应的申请表。",
      footer: "版权所有。"
    },

    hi: {
      visionTitle: "हमारी दृष्टि",
      visionIntro: "मुक्ति, प्रशिक्षण और भेजना",
      deliverTitle: "मुक्ति",
      deliverText: "लोगों को यीशु मसीह में स्वतंत्रता पाने में सहायता करना।",
      trainTitle: "प्रशिक्षण",
      trainText: "परमेश्वर के वचन में स्थिर शिष्यों को तैयार करना।",
      sendTitle: "भेजना",
      sendText: "लोगों को अपने क्षेत्र और दुनिया में सुसमाचार साझा करने के लिए भेजना।",
      internationalTitle: "राष्ट्रों तक पहुँचने वाला मिशन",
      internationalText: "हमारी मिशन दृष्टि सीमाओं से आगे तक पहुँचती है।",
      contactTitle: "संपर्क करें",
      contactText: "अपने अनुरोध के अनुसार संबंधित फ़ॉर्म का उपयोग करें।",
      footer: "सर्वाधिकार सुरक्षित।"
    }
  };

  /*
   * Utilitaire disponible pour les prochaines extensions :
   * ajoute data-pastor-i18n="clé" à un élément HTML
   * pour le traduire avec ce dictionnaire.
   */
  window.CriDespoirPastorTranslations = pageTranslations;

  window.translatePastorElement = function (element, key, language) {
    if (!element) return;

    const selectedLanguage = ["fr", "en", "zh", "hi"].includes(language)
      ? language
      : "fr";

    const dictionary = pageTranslations[selectedLanguage];

    if (Object.prototype.hasOwnProperty.call(dictionary, key)) {
      element.textContent = dictionary[key];
    }
  };

  /* 3. LIENS DE NAVIGATION INTERNES */

  document.querySelectorAll(
    '.pastor-page a[href^="#"]'
  ).forEach(function (link) {
    link.addEventListener("click", function (event) {
      const selector = link.getAttribute("href");

      if (!selector || selector === "#") return;

      const target = document.querySelector(selector);

      if (target) {
        event.preventDefault();

        target.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }
    });
  });

  /* 4. ACCESSIBILITÉ DES PANNEAUX */

  document.querySelectorAll("[data-request]").forEach(function (button) {
    button.setAttribute("aria-haspopup", "true");
  });

  const donationDetails = document.getElementById("pastor-donation-details");
  const donationButton = document.getElementById("pastor-donation-button");

  if (donationButton && donationDetails) {
    donationButton.setAttribute(
      "aria-controls",
      "pastor-donation-details"
    );

    donationButton.setAttribute(
      "aria-expanded",
      String(!donationDetails.hidden)
    );
  }

})();
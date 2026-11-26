/* =====================================================
   CRI D'ESPOIR — DON JS
   BLOC 1/3 : TRADUCTIONS EN QUATRE LANGUES
   FR / EN / ZH / HI
   ===================================================== */

"use strict";

const DonationApp = (() => {
  const LANGUAGE_KEY = "churchLanguage";
  const DEFAULT_LANGUAGE = "fr";

  const translations = {
    fr: {
      introEyebrow: "UN GESTE D'AMOUR, UNE MISSION QUI CONTINUE",
      introTitle: "Votre générosité peut changer des vies.",
      introDescription: "Ensemble, soutenons l'œuvre de Dieu, relevons les familles et transmettons l'espérance aux générations futures.",
      introButton: "Découvrir les dons",
      introQuote: "« Que chacun donne comme il l'a résolu en son cœur. »",
      introAutoNote: "La page des dons s'ouvrira automatiquement dans quelques instants.",
      introFooter: "Donner avec amour • Servir avec foi",

      churchSubtitle: "Centre Missionnaire",
      mainEyebrow: "ENSEMBLE, FAISONS GRANDIR L'ESPÉRANCE",
      mainTitle: "Choisissez la mission que vous souhaitez soutenir.",
      mainDescription: "Chaque contribution compte. Choisissez un projet et indiquez le montant que vous souhaitez offrir.",
      projectsEyebrow: "VOTRE GÉNÉROSITÉ EN ACTION",
      projectsTitle: "Nos projets de soutien",
      projectsDescription: "Sélectionnez une catégorie pour préparer votre contribution.",

      projectTemple: "Construction du temple",
      projectTempleDesc: "Contribuer à un lieu d'adoration et de rassemblement.",
      projectSocial: "Actions sociales",
      projectSocialDesc: "Participer aux actions d'entraide auprès des familles.",
      projectChildren: "Enfants et familles",
      projectChildrenDesc: "Soutenir les initiatives destinées aux enfants et aux familles.",
      projectEducation: "Éducation et formation",
      projectEducationDesc: "Encourager l'apprentissage et le développement des compétences.",
      projectYouth: "Jeunesse",
      projectYouthDesc: "Accompagner les jeunes dans leur croissance et leurs projets.",
      projectTithe: "Dîme",
      projectTitheDesc: "Présenter votre dîme selon votre conviction et votre engagement.",
      projectThanksgiving: "Action de grâce",
      projectThanksgivingDesc: "Exprimer votre reconnaissance par une contribution volontaire.",
      projectPastors: "Œuvre pastorale",
      projectPastorsDesc: "Soutenir les activités pastorales et l'accompagnement spirituel.",
      projectMissions: "Missions et évangélisation",
      projectMissionsDesc: "Participer à la diffusion du message de l'Évangile.",
      projectGeneral: "Don général",
      projectGeneralDesc: "Faire une contribution destinée aux besoins généraux de l'œuvre.",

      chooseProject: "Soutenir ce projet",
      chooseCategory: "Choisir cette catégorie",
      makeDonation: "Faire un don",

      formEyebrow: "VOTRE CONTRIBUTION",
      formTitle: "Préparer mon don",
      formDescription: "Complétez les informations ci-dessous pour préparer votre don.",
      selectedProjectLabel: "Projet choisi",
      amountLabel: "Montant du don",
      currencyLabel: "Devise",
      nameLabel: "Nom complet",
      emailLabel: "Adresse e-mail",
      countryLabel: "Pays de résidence",
      countryPlaceholder: "Choisir un pays",
      phoneLabel: "Téléphone (facultatif)",

      paymentTitle: "Paiement sécurisé",
      paymentDescription: "Après vérification de votre demande, les moyens de paiement disponibles vous seront indiqués. Ne transmettez jamais votre code PIN Mobile Money.",
      paymentPending: "Les paiements en ligne ne sont pas encore activés.",
      submitDonation: "Préparer ma demande de don",
      cancelButton: "Retour aux projets",

      trustEyebrow: "MERCI POUR VOTRE CONFIANCE",
      trustTitle: "Chaque geste de générosité compte.",
      trustDescription: "Votre soutien contribue à faire avancer la mission. Les modalités de paiement et de confirmation seront communiquées clairement.",
      backHome: "Retour à l'accueil",
      footerMessage: "Délivrer • Former • Envoyer",

      errorAmount: "Veuillez saisir un montant valide supérieur à zéro.",
      errorName: "Veuillez saisir votre nom complet.",
      errorCountry: "Veuillez sélectionner votre pays.",
      errorEmail: "Veuillez vérifier votre adresse e-mail.",
      formNotConnected: "Votre demande est prête, mais l'envoi en ligne n'est pas encore connecté. Aucun paiement n'a été effectué.",
      selectProjectFirst: "Veuillez choisir un projet.",
      currencyUSD: "Dollar américain (USD)",
      currencyCDF: "Franc congolais (CDF)",
      currencyEUR: "Euro (EUR)"
    },

    en: {
      introEyebrow: "A GESTURE OF LOVE, A MISSION THAT CONTINUES",
      introTitle: "Your generosity can change lives.",
      introDescription: "Together, let us support God's work, uplift families and pass hope on to future generations.",
      introButton: "Explore donations",
      introQuote: "\"Each of you should give what you have decided in your heart.\"",
      introAutoNote: "The donations page will open automatically shortly.",
      introFooter: "Give with love • Serve with faith",

      churchSubtitle: "Missionary Center",
      mainEyebrow: "TOGETHER, LET US GROW HOPE",
      mainTitle: "Choose the mission you would like to support.",
      mainDescription: "Every contribution matters. Choose a project and enter the amount you wish to give.",
      projectsEyebrow: "YOUR GENEROSITY IN ACTION",
      projectsTitle: "Our support projects",
      projectsDescription: "Select a category to prepare your contribution.",

      projectTemple: "Church construction",
      projectTempleDesc: "Help provide a place for worship and gathering.",
      projectSocial: "Social outreach",
      projectSocialDesc: "Support assistance initiatives for families.",
      projectChildren: "Children and families",
      projectChildrenDesc: "Support initiatives for children and families.",
      projectEducation: "Education and training",
      projectEducationDesc: "Encourage learning and skills development.",
      projectYouth: "Youth",
      projectYouthDesc: "Support young people in their growth and projects.",
      projectTithe: "Tithe",
      projectTitheDesc: "Give your tithe according to your convictions and commitment.",
      projectThanksgiving: "Thanksgiving",
      projectThanksgivingDesc: "Express gratitude through a voluntary contribution.",
      projectPastors: "Pastoral ministry",
      projectPastorsDesc: "Support pastoral activities and spiritual guidance.",
      projectMissions: "Missions and evangelism",
      projectMissionsDesc: "Help share the message of the Gospel.",
      projectGeneral: "General donation",
      projectGeneralDesc: "Contribute toward the general needs of the ministry.",

      chooseProject: "Support this project",
      chooseCategory: "Choose this category",
      makeDonation: "Donate",

      formEyebrow: "YOUR CONTRIBUTION",
      formTitle: "Prepare my donation",
      formDescription: "Complete the information below to prepare your donation.",
      selectedProjectLabel: "Selected project",
      amountLabel: "Donation amount",
      currencyLabel: "Currency",
      nameLabel: "Full name",
      emailLabel: "Email address",
      countryLabel: "Country of residence",
      countryPlaceholder: "Choose a country",
      phoneLabel: "Phone (optional)",

      paymentTitle: "Secure payment",
      paymentDescription: "Available payment methods will be communicated after your request is reviewed. Never share your Mobile Money PIN.",
      paymentPending: "Online payments are not yet activated.",
      submitDonation: "Prepare donation request",
      cancelButton: "Back to projects",

      trustEyebrow: "THANK YOU FOR YOUR TRUST",
      trustTitle: "Every act of generosity matters.",
      trustDescription: "Your support helps the mission move forward. Payment and confirmation details will be communicated clearly.",
      backHome: "Back to home",
      footerMessage: "Deliver • Train • Send",

      errorAmount: "Please enter a valid amount greater than zero.",
      errorName: "Please enter your full name.",
      errorCountry: "Please select your country.",
      errorEmail: "Please check your email address.",
      formNotConnected: "Your request is ready, but online submission is not connected yet. No payment has been made.",
      selectProjectFirst: "Please choose a project.",
      currencyUSD: "US dollar (USD)",
      currencyCDF: "Congolese franc (CDF)",
      currencyEUR: "Euro (EUR)"
    },

    zh: {
      introEyebrow: "一份爱心，让使命继续",
      introTitle: "您的慷慨能够改变生命。",
      introDescription: "让我们一起支持上帝的事工，帮助家庭，并把希望传递给下一代。",
      introButton: "查看奉献项目",
      introQuote: "“各人要随本心所酌定的去做。”",
      introAutoNote: "奉献页面将在片刻后自动打开。",
      introFooter: "以爱奉献 • 凭信心服事",

      churchSubtitle: "宣教中心",
      mainEyebrow: "让我们一起传递希望",
      mainTitle: "请选择您想支持的事工。",
      mainDescription: "每一份奉献都很重要。请选择项目并填写奉献金额。",
      projectsEyebrow: "让爱心付诸行动",
      projectsTitle: "我们的支持项目",
      projectsDescription: "请选择一个类别以准备您的奉献。",

      projectTemple: "教堂建设",
      projectTempleDesc: "支持敬拜与聚会场所的建设。",
      projectSocial: "社会关怀",
      projectSocialDesc: "支持帮助家庭的关怀行动。",
      projectChildren: "儿童与家庭",
      projectChildrenDesc: "支持面向儿童和家庭的项目。",
      projectEducation: "教育与培训",
      projectEducationDesc: "鼓励学习并提升技能。",
      projectYouth: "青年事工",
      projectYouthDesc: "支持青年成长及其计划。",
      projectTithe: "十分之一奉献",
      projectTitheDesc: "按照您的信念与承诺献上十分之一。",
      projectThanksgiving: "感恩奉献",
      projectThanksgivingDesc: "以自愿奉献表达感恩。",
      projectPastors: "牧养事工",
      projectPastorsDesc: "支持牧养工作与属灵关怀。",
      projectMissions: "宣教与福音传播",
      projectMissionsDesc: "支持传播福音的信息。",
      projectGeneral: "一般奉献",
      projectGeneralDesc: "支持事工的日常需要。",

      chooseProject: "支持此项目",
      chooseCategory: "选择此类别",
      makeDonation: "奉献",

      formEyebrow: "您的奉献",
      formTitle: "准备奉献",
      formDescription: "请填写以下信息以准备您的奉献。",
      selectedProjectLabel: "已选项目",
      amountLabel: "奉献金额",
      currencyLabel: "货币",
      nameLabel: "姓名",
      emailLabel: "电子邮箱",
      countryLabel: "居住国家",
      countryPlaceholder: "选择国家",
      phoneLabel: "电话（选填）",

      paymentTitle: "安全支付",
      paymentDescription: "审核您的申请后，我们将告知可用的付款方式。请勿透露您的移动支付 PIN。",
      paymentPending: "在线支付尚未启用。",
      submitDonation: "准备奉献申请",
      cancelButton: "返回项目",

      trustEyebrow: "感谢您的信任",
      trustTitle: "每一份爱心都很重要。",
      trustDescription: "您的支持帮助事工继续前进。付款与确认方式将清楚告知。",
      backHome: "返回首页",
      footerMessage: "释放 • 培训 • 差派",

      errorAmount: "请输入大于零的有效金额。",
      errorName: "请输入您的姓名。",
      errorCountry: "请选择您的国家。",
      errorEmail: "请检查您的电子邮箱地址。",
      formNotConnected: "申请已准备好，但在线提交功能尚未连接。尚未进行任何付款。",
      selectProjectFirst: "请先选择一个项目。",
      currencyUSD: "美元 (USD)",
      currencyCDF: "刚果法郎 (CDF)",
      currencyEUR: "欧元 (EUR)"
    },

    hi: {
      introEyebrow: "प्रेम का एक कार्य, जारी रहने वाला मिशन",
      introTitle: "आपकी उदारता जीवन बदल सकती है।",
      introDescription: "आइए, हम मिलकर परमेश्वर के कार्य का समर्थन करें, परिवारों की सहायता करें और आने वाली पीढ़ियों तक आशा पहुँचाएँ।",
      introButton: "दान के विकल्प देखें",
      introQuote: "“हर एक जन जैसा मन में ठाने वैसा ही दान करे।”",
      introAutoNote: "दान का पृष्ठ कुछ ही क्षणों में अपने आप खुलेगा।",
      introFooter: "प्रेम से दें • विश्वास से सेवा करें",

      churchSubtitle: "मिशनरी केंद्र",
      mainEyebrow: "आइए, मिलकर आशा बढ़ाएँ",
      mainTitle: "वह मिशन चुनें जिसका आप समर्थन करना चाहते हैं।",
      mainDescription: "हर योगदान महत्वपूर्ण है। एक परियोजना चुनें और दान की राशि भरें।",
      projectsEyebrow: "आपकी उदारता का प्रभाव",
      projectsTitle: "हमारी सहायता परियोजनाएँ",
      projectsDescription: "अपना योगदान तैयार करने के लिए एक श्रेणी चुनें।",

      projectTemple: "चर्च निर्माण",
      projectTempleDesc: "आराधना और सभा के स्थान के निर्माण में सहायता करें।",
      projectSocial: "सामाजिक सहायता",
      projectSocialDesc: "परिवारों की सहायता करने वाली पहलों का समर्थन करें।",
      projectChildren: "बच्चे और परिवार",
      projectChildrenDesc: "बच्चों और परिवारों के लिए योजनाओं का समर्थन करें।",
      projectEducation: "शिक्षा और प्रशिक्षण",
      projectEducationDesc: "सीखने और कौशल विकास को प्रोत्साहित करें।",
      projectYouth: "युवा",
      projectYouthDesc: "युवाओं की प्रगति और योजनाओं में सहायता करें।",
      projectTithe: "दशमांश",
      projectTitheDesc: "अपने विश्वास और प्रतिबद्धता के अनुसार दशमांश दें।",
      projectThanksgiving: "धन्यवाद अर्पण",
      projectThanksgivingDesc: "स्वैच्छिक योगदान द्वारा आभार व्यक्त करें।",
      projectPastors: "पादरी सेवकाई",
      projectPastorsDesc: "पादरी कार्य और आध्यात्मिक मार्गदर्शन का समर्थन करें।",
      projectMissions: "मिशन और सुसमाचार प्रचार",
      projectMissionsDesc: "सुसमाचार के संदेश को फैलाने में सहायता करें।",
      projectGeneral: "सामान्य दान",
      projectGeneralDesc: "सेवकाई की सामान्य आवश्यकताओं में योगदान दें।",

      chooseProject: "इस परियोजना का समर्थन करें",
      chooseCategory: "यह श्रेणी चुनें",
      makeDonation: "दान करें",

      formEyebrow: "आपका योगदान",
      formTitle: "मेरा दान तैयार करें",
      formDescription: "दान तैयार करने के लिए नीचे दी गई जानकारी भरें।",
      selectedProjectLabel: "चुनी गई परियोजना",
      amountLabel: "दान की राशि",
      currencyLabel: "मुद्रा",
      nameLabel: "पूरा नाम",
      emailLabel: "ईमेल पता",
      countryLabel: "निवास का देश",
      countryPlaceholder: "देश चुनें",
      phoneLabel: "फ़ोन (वैकल्पिक)",

      paymentTitle: "सुरक्षित भुगतान",
      paymentDescription: "आपके अनुरोध की समीक्षा के बाद उपलब्ध भुगतान विकल्प बताए जाएँगे। अपना Mobile Money PIN कभी साझा न करें।",
      paymentPending: "ऑनलाइन भुगतान अभी सक्रिय नहीं हैं।",
      submitDonation: "दान का अनुरोध तैयार करें",
      cancelButton: "परियोजनाओं पर लौटें",

      trustEyebrow: "आपके विश्वास के लिए धन्यवाद",
      trustTitle: "उदारता का हर कार्य महत्वपूर्ण है।",
      trustDescription: "आपका सहयोग मिशन को आगे बढ़ाने में मदद करता है। भुगतान और पुष्टि की जानकारी स्पष्ट रूप से दी जाएगी।",
      backHome: "मुखपृष्ठ पर लौटें",
      footerMessage: "मुक्त करना • प्रशिक्षित करना • भेजना",

      errorAmount: "कृपया शून्य से अधिक सही राशि दर्ज करें।",
      errorName: "कृपया अपना पूरा नाम दर्ज करें।",
      errorCountry: "कृपया अपना देश चुनें।",
      errorEmail: "कृपया अपना ईमेल पता जाँचें।",
      formNotConnected: "आपका अनुरोध तैयार है, लेकिन ऑनलाइन भेजने की सुविधा अभी जुड़ी नहीं है। कोई भुगतान नहीं हुआ है।",
      selectProjectFirst: "कृपया पहले एक परियोजना चुनें।",
      currencyUSD: "अमेरिकी डॉलर (USD)",
      currencyCDF: "कांगोली फ़्रैंक (CDF)",
      currencyEUR: "यूरो (EUR)"
    }
  };

  /* Le système d'affichage sera ajouté au bloc 2/3. */

  return {
    translations,
    LANGUAGE_KEY,
    DEFAULT_LANGUAGE
  };
})();/* =====================================================
   CRI D'ESPOIR — DON JS
   BLOC 2/3 : LANGUES ET AFFICHAGE
   À COLLER À LA SUITE DU BLOC 1
   ===================================================== */

const DonationController = (() => {
  const translations = DonationApp.translations;
  const LANGUAGE_KEY = DonationApp.LANGUAGE_KEY;
  const DEFAULT_LANGUAGE = DonationApp.DEFAULT_LANGUAGE;

  const projectKeys = {
    temple: "projectTemple",
    social: "projectSocial",
    children: "projectChildren",
    education: "projectEducation",
    youth: "projectYouth",
    tithe: "projectTithe",
    thanksgiving: "projectThanksgiving",
    pastors: "projectPastors",
    missions: "projectMissions",
    general: "projectGeneral"
  };

  let currentLanguage = DEFAULT_LANGUAGE;
  let introTimer = null;

  function getSavedLanguage() {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      return translations[saved] ? saved : DEFAULT_LANGUAGE;
    } catch (error) {
      return DEFAULT_LANGUAGE;
    }
  }

  function translatePage(language) {
    currentLanguage = translations[language] ? language : DEFAULT_LANGUAGE;

    try {
      localStorage.setItem(LANGUAGE_KEY, currentLanguage);
    } catch (error) {
      // La page continue à fonctionner même si le stockage est indisponible.
    }

    document.documentElement.lang = currentLanguage;

    const dictionary = translations[currentLanguage];

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.dataset.i18n;

      if (Object.prototype.hasOwnProperty.call(dictionary, key)) {
        element.textContent = dictionary[key];
      }
    });

    document.querySelectorAll("[data-donation-language]").forEach((button) => {
      const active = button.dataset.donationLanguage === currentLanguage;

      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    const currencySelect = document.getElementById("donation-currency");

    if (currencySelect) {
      const currencyLabels = {
        USD: dictionary.currencyUSD,
        CDF: dictionary.currencyCDF,
        EUR: dictionary.currencyEUR
      };

      Array.from(currencySelect.options).forEach((option) => {
        if (currencyLabels[option.value]) {
          option.textContent = currencyLabels[option.value];
        }
      });
    }

    const countrySelect = document.getElementById("donor-country");

    if (countrySelect && countrySelect.options.length > 0) {
      const firstOption = countrySelect.options[0];

      if (!firstOption.value) {
        firstOption.textContent = dictionary.countryPlaceholder;
      }
    }

    document.querySelectorAll("[data-project-name]").forEach((element) => {
      const key = projectKeys[element.dataset.projectName];

      if (key && dictionary[key]) {
        element.textContent = dictionary[key];
      }
    });

    return currentLanguage;
  }

  function enterDonations() {
    const intro = document.getElementById("donation-intro");
    const main = document.getElementById("donation-main");

    if (introTimer !== null) {
      clearTimeout(introTimer);
      introTimer = null;
    }

    if (intro) {
      intro.hidden = true;
    }

    if (main) {
      main.hidden = false;
      main.classList.add("donation-main-visible");
    }
  }

  function startIntroTimer() {
    if (introTimer !== null) {
      clearTimeout(introTimer);
    }

    introTimer = setTimeout(enterDonations, 15000);
  }

  function getLanguage() {
    return currentLanguage;
  }

  function getText(key) {
    return translations[currentLanguage][key] || key;
  }

  function init() {
    translatePage(getSavedLanguage());

    document.querySelectorAll("[data-donation-language]").forEach((button) => {
      button.addEventListener("click", () => {
        translatePage(button.dataset.donationLanguage);
      });
    });

    const enterButton = document.getElementById("enter-donations");

    if (enterButton) {
      enterButton.addEventListener("click", enterDonations);
    }

    startIntroTimer();
  }

  return {
    init,
    translatePage,
    enterDonations,
    getLanguage,
    getText,
    projectKeys
  };
})();

/* Le bloc 3/3 appellera DonationController.init()
   et ajoutera la gestion du formulaire. *//* =====================================================
   CRI D'ESPOIR — DON JS
   BLOC 3/3 : PROJETS ET FORMULAIRE
   À COLLER À LA SUITE DU BLOC 2
   ===================================================== */

(function () {
  "use strict";

  function initDonationForm() {
    const form = document.getElementById("donation-form");
    const formSection = document.getElementById("donation-form-section");
    const projectInput = document.getElementById("donation-purpose");
    const amountInput = document.getElementById("donation-amount");
    const nameInput = document.getElementById("donor-name");
    const emailInput = document.getElementById("donor-email");
    const countryInput = document.getElementById("donor-country");
    const message = document.getElementById("donation-form-message");
    const cancelButton = document.getElementById("cancel-donation-form");

    if (!form || !formSection) {
      console.error(
        "Cri d'Espoir : formulaire introuvable. Vérifiez pages/dons.html."
      );
      return;
    }

    function showMessage(text, type) {
      if (!message) return;

      message.textContent = text;
      message.className = "donation-form-message";

      if (type) {
        message.classList.add("is-" + type);
      }

      message.hidden = false;
      message.setAttribute("role", type === "error" ? "alert" : "status");
    }

    function clearMessage() {
      if (!message) return;

      message.textContent = "";
      message.hidden = true;
      message.className = "donation-form-message";
    }

    function openForm(projectKey) {
      const dictionary = DonationApp.translations[
        DonationController.getLanguage()
      ];

      const translatedKey = DonationController.projectKeys[projectKey];

      if (!translatedKey || !dictionary[translatedKey]) {
        showMessage(
          dictionary.selectProjectFirst,
          "error"
        );
        return;
      }

      if (projectInput) {
        projectInput.value = projectKey;
      }

      const selectedProject = document.getElementById("selected-project-name");

      if (selectedProject) {
        selectedProject.textContent = dictionary[translatedKey];
      }

      clearMessage();
      formSection.hidden = false;
      formSection.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start"
      });
    }

    document.querySelectorAll("[data-donation-purpose]").forEach((button) => {
      button.addEventListener("click", () => {
        openForm(button.dataset.donationPurpose);
      });
    });

    if (cancelButton) {
      cancelButton.addEventListener("click", () => {
        formSection.hidden = true;
        clearMessage();

        const projects = document.getElementById("donation-projects");

        if (projects) {
          projects.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        }
      });
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearMessage();

      const dictionary = DonationApp.translations[
        DonationController.getLanguage()
      ];

      const amount = Number(amountInput ? amountInput.value : 0);
      const fullName = nameInput ? nameInput.value.trim() : "";
      const email = emailInput ? emailInput.value.trim() : "";
      const country = countryInput ? countryInput.value : "";
      const project = projectInput ? projectInput.value : "";

      if (!project || !DonationController.projectKeys[project]) {
        showMessage(dictionary.selectProjectFirst, "error");
        return;
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        showMessage(dictionary.errorAmount, "error");

        if (amountInput) amountInput.focus();
        return;
      }

      if (!fullName) {
        showMessage(dictionary.errorName, "error");

        if (nameInput) nameInput.focus();
        return;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage(dictionary.errorEmail, "error");

        if (emailInput) emailInput.focus();
        return;
      }

      if (!country) {
        showMessage(dictionary.errorCountry, "error");

        if (countryInput) countryInput.focus();
        return;
      }

      /*
       * MODE DÉMONSTRATION :
       * Aucun paiement n'est exécuté.
       * Aucune donnée personnelle n'est envoyée à un serveur.
       * La connexion à un backend et à un fournisseur de paiement
       * sera nécessaire avant toute collecte réelle.
       */

      showMessage(dictionary.formNotConnected, "notice");
    });

    const yearElement = document.querySelector("[data-current-year]");

    if (yearElement) {
      yearElement.textContent = String(new Date().getFullYear());
    }
  }

  function startDonationPage() {
    DonationController.init();
    initDonationForm();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startDonationPage, {
      once: true
    });
  } else {
    startDonationPage();
  }
})();
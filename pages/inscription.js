/* =====================================================
   CRI D'ESPOIR — INSCRIPTION
   JAVASCRIPT BLOC 1/6
   INITIALISATION GÉNÉRALE
===================================================== */

"use strict";

/* -----------------------------------------------
   1. ATTENDRE LE CHARGEMENT DE LA PAGE
------------------------------------------------ */

document.addEventListener("DOMContentLoaded", function () {

    /* -------------------------------------------
       2. VÉRIFIER LA PAGE INSCRIPTION
    -------------------------------------------- */

    const page = document.querySelector(".registration-page");

    if (!page) {
        return;
    }

    /* -------------------------------------------
       3. RÉCUPÉRER LES ÉLÉMENTS PRINCIPAUX
    -------------------------------------------- */

    const menuToggle = document.getElementById("registrationMenuToggle");

    const navigation = document.getElementById("registrationNav");

    const languageSelect = document.getElementById("languageSelect");

    const currentYear = document.getElementById("currentYear");

    const categories = document.getElementById("registrationCategories");

    const formsContainer = document.getElementById("registrationForms");

    /* -------------------------------------------
       4. RÉCUPÉRER LES SECTIONS
    -------------------------------------------- */

    const formSections = {

        oldMember: document.getElementById("oldMemberSection"),

        newMember: document.getElementById("newMemberSection"),

        visitor: document.getElementById("visitorSection"),

        event: document.getElementById("eventSection"),

        attendance: document.getElementById("attendanceSection"),

        department: document.getElementById("departmentSection")

    };

    /* -------------------------------------------
       5. RÉCUPÉRER LES FORMULAIRES
    -------------------------------------------- */

    const forms = {

        oldMember: document.getElementById("oldMemberForm"),

        newMember: document.getElementById("newMemberForm"),

        visitor: document.getElementById("visitorForm"),

        event: document.getElementById("eventForm"),

        attendance: document.getElementById("attendanceForm"),

        department: document.getElementById("departmentForm")

    };

    const registrationFormElements = Object.values(forms).filter(Boolean);

    /* -------------------------------------------
       6. LANGUES DISPONIBLES
    -------------------------------------------- */

    const supportedLanguages = ["fr", "en", "zh", "hi"];

    const languageStorageKey = "churchLanguage";

    const defaultLanguage = "fr";

    let currentLanguage = defaultLanguage;

    /* -------------------------------------------
       7. RÉCUPÉRER LA LANGUE ENREGISTRÉE
    -------------------------------------------- */

    try {

        const savedLanguage = localStorage.getItem(languageStorageKey);

        if (supportedLanguages.includes(savedLanguage)) {
            currentLanguage = savedLanguage;
        }

    } catch (error) {

        currentLanguage = defaultLanguage;

    }

    /* -------------------------------------------
       8. INITIALISER LE SÉLECTEUR DE LANGUE
    -------------------------------------------- */

    if (languageSelect) {
        languageSelect.value = currentLanguage;
    }

    /* -------------------------------------------
       9. AFFICHER L'ANNÉE ACTUELLE
    -------------------------------------------- */

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    /* -------------------------------------------
       10. ÉTAT DES FORMULAIRES
    -------------------------------------------- */

    let activeForm = null;

    const registrationStatus = {

        oldMember: false,

        newMember: false,

        visitor: false,

        event: false,

        attendance: false,

        department: false

    };

    /* -------------------------------------------
       11. ENREGISTRER LA LANGUE
    -------------------------------------------- */

    function saveCurrentLanguage(language) {

        if (!supportedLanguages.includes(language)) {
            language = defaultLanguage;
        }

        currentLanguage = language;

        try {

            localStorage.setItem(languageStorageKey, language);

        } catch (error) {

            console.warn("Impossible d'enregistrer la langue.");

        }

    }

    /* -------------------------------------------
       FIN DU BLOC 1
       NE PAS FERMER DOMContentLoaded ICI.
       LA FERMETURE SERA DANS LE BLOC 6.
    -------------------------------------------- *//* =====================================================
   CRI D'ESPOIR — INSCRIPTION
   BLOC 2A/2
   TRADUCTIONS FRANÇAIS ET ANGLAIS
===================================================== */

const translations = {

    /* =============================================
       FRANÇAIS
    ============================================== */

    fr: {

        churchName: "Centre Missionnaire Cri d’Espoir",
        churchSubtitle: "Une famille, une vision, une mission",

        openMenu: "Ouvrir le menu",
        closeMenu: "Fermer le menu",

        navHome: "Accueil",
        navAbout: "À propos",
        navPastor: "Notre Pasteur",
        navGenesis: "Genèse",
        navRegistration: "Inscription",
        navContact: "Contact",

        languageLabel: "Langue",

        registrationEyebrow: "ESPACE D'INSCRIPTION",
        registrationTitle: "Bienvenue dans notre famille",
        registrationDescription: "Choisissez la catégorie qui correspond à votre situation.",

        oldMemberTitle: "Ancien membre",
        oldMemberDescription: "Vous êtes déjà membre de notre assemblée.",
        oldMemberButton: "Mettre à jour mes informations",
        oldMemberFormIntro: "Veuillez confirmer et actualiser vos informations.",

        newMemberTitle: "Nouveau membre",
        newMemberDescription: "Vous souhaitez rejoindre notre communauté.",
        newMemberButton: "Devenir membre",
        newMemberFormIntro: "Remplissez ce formulaire pour demander votre intégration.",

        visitorTitle: "Visiteur",
        visitorDescription: "Vous avez participé à un culte ou à une activité.",
        visitorButton: "M'enregistrer comme visiteur",

        eventRegistrationTitle: "Inscription aux événements",
        eventRegistrationDescription: "Participez aux activités organisées par l'église.",
        eventRegistrationButton: "Voir les événements",
        eventFormIntro: "Sélectionnez l'événement auquel vous souhaitez participer.",

        attendanceTitle: "Présence",
        attendanceDescription: "Enregistrez votre arrivée ou votre départ.",
        attendanceButton: "Enregistrer ma présence",

        departmentTitle: "Servir dans un département",
        departmentDescription: "Mettez vos talents au service de l'église.",
        departmentButton: "Rejoindre un département",
        departmentFormIntro: "Indiquez le département dans lequel vous souhaitez servir.",

        memberNumberLabel: "Numéro de membre",
        fullNameLabel: "Nom complet",
        phoneLabel: "Numéro de téléphone",
        phoneOptionalLabel: "Téléphone (facultatif)",
        emailLabel: "Adresse e-mail",
        addressLabel: "Adresse complète",
        locationOptionalLabel: "Lieu de résidence (facultatif)",

        joinDateLabel: "Date d'intégration",
        birthDateLabel: "Date de naissance",
        firstVisitDateLabel: "Date de première visite",
        invitedByLabel: "Invité(e) par",
        currentDepartmentLabel: "Département actuel",
        desiredDepartmentLabel: "Département souhaité",
        functionLabel: "Fonction dans l'église",

        familyDetailsLabel: "Informations familiales",
        familyDetailsPlaceholder: "Précisez les informations utiles concernant votre famille.",

        motivationLabel: "Votre motivation",
        motivationPlaceholder: "Expliquez votre motivation.",

        visitTypeLabel: "Type de visite",
        firstVisit: "Première visite",
        returnVisit: "Visite de retour",

        followUpLabel: "Souhaitez-vous être recontacté(e) ?",
        companionsLabel: "Nombre de personnes accompagnantes",

        chooseOption: "Choisir une option",
        yes: "Oui",
        no: "Non",

        chooseEventLabel: "Choisissez un événement",
        noEventsYet: "Aucun événement disponible pour le moment.",

        qrTokenLabel: "Code QR ou code de présence",
        qrTokenPlaceholder: "Saisissez votre code",

        attendanceActionLabel: "Choisissez votre action",
        arrival: "Arrivée",
        departure: "Départ",
        attendanceSecurityNotice: "La vérification de présence sera activée après la connexion au serveur.",

        skillsLabel: "Compétences et talents",
        skillsPlaceholder: "Présentez vos compétences.",
        experienceLabel: "Expérience",
        experiencePlaceholder: "Décrivez votre expérience.",
        availabilityLabel: "Disponibilités",
        availabilityPlaceholder: "Indiquez vos disponibilités.",

        confirmInformation: "Je confirme que les informations fournies sont exactes.",

        submitUpdate: "Mettre à jour mes informations",
        submitMembership: "Envoyer ma demande d'adhésion",
        submitVisit: "Envoyer mon enregistrement",
        submitEvent: "Envoyer ma demande de participation",
        submitAttendance: "Préparer l'enregistrement",
        submitDepartment: "Envoyer ma demande",
        submitRegistration: "Envoyer",
        cancel: "Annuler",

        privacyTitle: "Protection des informations",
        privacyDescription: "Vos informations sont destinées à la gestion interne de l'église.",
        registrationSecurityNotice: "Vos informations seront traitées par les responsables autorisés.",

        requiredError: "Veuillez remplir tous les champs obligatoires.",
        emailError: "Veuillez saisir une adresse e-mail valide.",
        formError: "Une erreur est survenue. Veuillez vérifier les informations.",
        successMessage: "Votre demande a été préparée avec succès.",
        serverMessage: "Vos informations sont valides. L'enregistrement sera activé après la connexion au serveur.",

        eventValidMessage: "Votre demande de participation est valide. Elle sera enregistrée après la connexion au serveur.",
        attendanceActionError: "Veuillez choisir une action de présence.",
        attName: "Nom complet",
        attKind: "Profil",
        attGrade: "Grade ou équipe (facultatif)",
        attCode: "Code de sortie",
        attInfo: "L’heure de Kinshasa est enregistrée par le serveur. Gardez votre code pour le départ. Accès réservé aux responsables habilités pendant 90 jours.",
        attSubmit: "Enregistrer",
        attDone: "Enregistrement confirmé",
        attKeep: "Conservez votre code de sortie",
        attFail: "Enregistrement non confirmé. Vérifiez les champs, le code et la connexion.",
        attSent: "Demande reçue pour examen.",
        attWait: "Envoi en cours…",

        footerRights: "Tous droits réservés.",
        backToHome: "Retour à l'accueil"

    },


    /* =============================================
       ENGLISH
    ============================================== */

    en: {

        churchName: "Cri d’Espoir Missionary Center",
        churchSubtitle: "One family, one vision, one mission",

        openMenu: "Open menu",
        closeMenu: "Close menu",

        navHome: "Home",
        navAbout: "About",
        navPastor: "Our Pastor",
        navGenesis: "Genesis",
        navRegistration: "Registration",
        navContact: "Contact",

        languageLabel: "Language",

        registrationEyebrow: "REGISTRATION AREA",
        registrationTitle: "Welcome to our family",
        registrationDescription: "Choose the category that matches your situation.",

        oldMemberTitle: "Existing Member",
        oldMemberDescription: "You are already a member of our congregation.",
        oldMemberButton: "Update my information",
        oldMemberFormIntro: "Please confirm and update your information.",

        newMemberTitle: "New Member",
        newMemberDescription: "You would like to join our community.",
        newMemberButton: "Become a member",
        newMemberFormIntro: "Complete this form to request membership.",

        visitorTitle: "Visitor",
        visitorDescription: "You attended a church service or activity.",
        visitorButton: "Register as a visitor",

        eventRegistrationTitle: "Event Registration",
        eventRegistrationDescription: "Take part in activities organized by the church.",
        eventRegistrationButton: "View events",
        eventFormIntro: "Select the event you would like to attend.",

        attendanceTitle: "Attendance",
        attendanceDescription: "Record your arrival or departure.",
        attendanceButton: "Record my attendance",

        departmentTitle: "Serve in a Department",
        departmentDescription: "Use your talents to serve the church.",
        departmentButton: "Join a department",
        departmentFormIntro: "Choose the department in which you would like to serve.",

        memberNumberLabel: "Member number",
        fullNameLabel: "Full name",
        phoneLabel: "Phone number",
        phoneOptionalLabel: "Phone (optional)",
        emailLabel: "Email address",
        addressLabel: "Full address",
        locationOptionalLabel: "Location (optional)",

        joinDateLabel: "Membership date",
        birthDateLabel: "Date of birth",
        firstVisitDateLabel: "First visit date",
        invitedByLabel: "Invited by",
        currentDepartmentLabel: "Current department",
        desiredDepartmentLabel: "Preferred department",
        functionLabel: "Church role",

        familyDetailsLabel: "Family information",
        familyDetailsPlaceholder: "Provide useful information about your family.",

        motivationLabel: "Your motivation",
        motivationPlaceholder: "Explain your motivation.",

        visitTypeLabel: "Type of visit",
        firstVisit: "First visit",
        returnVisit: "Returning visit",

        followUpLabel: "Would you like us to contact you?",
        companionsLabel: "Number of accompanying people",

        chooseOption: "Choose an option",
        yes: "Yes",
        no: "No",

        chooseEventLabel: "Choose an event",
        noEventsYet: "No events are currently available.",

        qrTokenLabel: "QR code or attendance code",
        qrTokenPlaceholder: "Enter your code",

        attendanceActionLabel: "Choose your action",
        arrival: "Arrival",
        departure: "Departure",
        attendanceSecurityNotice: "Attendance verification will be activated after server connection.",

        skillsLabel: "Skills and talents",
        skillsPlaceholder: "Describe your skills.",
        experienceLabel: "Experience",
        experiencePlaceholder: "Describe your experience.",
        availabilityLabel: "Availability",
        availabilityPlaceholder: "Indicate your availability.",

        confirmInformation: "I confirm that the information provided is accurate.",

        submitUpdate: "Update my information",
        submitMembership: "Submit my membership request",
        submitVisit: "Submit my registration",
        submitEvent: "Submit my participation request",
        submitAttendance: "Prepare attendance registration",
        submitDepartment: "Submit my request",
        submitRegistration: "Submit",
        cancel: "Cancel",

        privacyTitle: "Information protection",
        privacyDescription: "Your information is intended for the church's internal administration.",
        registrationSecurityNotice: "Your information will be handled by authorized church leaders.",

        requiredError: "Please complete all required fields.",
        emailError: "Please enter a valid email address.",
        formError: "An error occurred. Please check your information.",
        successMessage: "Your request has been prepared successfully.",
        serverMessage: "Your information is valid. Registration will be activated after server connection.",

        eventValidMessage: "Your event registration is valid. It will be saved after server connection.",
        attendanceActionError: "Please choose an attendance action.",
        attName: "Full name",
        attKind: "Profile",
        attGrade: "Team or grade (optional)",
        attCode: "Exit code",
        attInfo: "The server records Kinshasa time. Keep your exit code. Authorized staff can view entries for 90 days.",
        attSubmit: "Save",
        attDone: "Recorded",
        attKeep: "Keep your exit code",
        attFail: "Not confirmed. Check the form, code and connection.",
        attSent: "Request received for review.",
        attWait: "Sending…",

        footerRights: "All rights reserved.",
        backToHome: "Back to home"

    },

    /* LA SUITE DU DICTIONNAIRE ARRIVE DANS LE BLOC 2B/2 *//* =============================================
       CHINOIS
    ============================================== */

    zh: {

        churchName: "Cri d’Espoir 宣教中心",
        churchSubtitle: "一个家庭，一个异象，一个使命",

        openMenu: "打开菜单",
        closeMenu: "关闭菜单",

        navHome: "首页",
        navAbout: "关于我们",
        navPastor: "我们的牧师",
        navGenesis: "创世",
        navRegistration: "注册",
        navContact: "联系我们",

        languageLabel: "语言",

        registrationEyebrow: "注册专区",
        registrationTitle: "欢迎加入我们的大家庭",
        registrationDescription: "请选择符合您情况的类别。",

        oldMemberTitle: "现有会友",
        oldMemberDescription: "您已经是我们教会的会友。",
        oldMemberButton: "更新我的信息",
        oldMemberFormIntro: "请确认并更新您的个人信息。",

        newMemberTitle: "新会友",
        newMemberDescription: "您希望加入我们的团契。",
        newMemberButton: "成为会友",
        newMemberFormIntro: "请填写此表格以申请加入教会。",

        visitorTitle: "访客",
        visitorDescription: "您参加过教会礼拜或活动。",
        visitorButton: "登记为访客",

        eventRegistrationTitle: "活动报名",
        eventRegistrationDescription: "参加教会组织的活动。",
        eventRegistrationButton: "查看活动",
        eventFormIntro: "请选择您想参加的活动。",

        attendanceTitle: "出席登记",
        attendanceDescription: "登记您的到达或离开。",
        attendanceButton: "登记我的出席",

        departmentTitle: "参与教会部门服事",
        departmentDescription: "运用您的才能服务教会。",
        departmentButton: "加入一个部门",
        departmentFormIntro: "请选择您希望参与服事的部门。",

        memberNumberLabel: "会友编号",
        fullNameLabel: "全名",
        phoneLabel: "电话号码",
        phoneOptionalLabel: "电话（选填）",
        emailLabel: "电子邮箱",
        addressLabel: "详细地址",
        locationOptionalLabel: "居住地点（选填）",

        joinDateLabel: "加入日期",
        birthDateLabel: "出生日期",
        firstVisitDateLabel: "首次访问日期",
        invitedByLabel: "邀请人",
        currentDepartmentLabel: "当前部门",
        desiredDepartmentLabel: "希望加入的部门",
        functionLabel: "教会职务",

        familyDetailsLabel: "家庭信息",
        familyDetailsPlaceholder: "请填写有关家庭的有用信息。",

        motivationLabel: "您的动机",
        motivationPlaceholder: "请说明您的动机。",

        visitTypeLabel: "访问类型",
        firstVisit: "首次访问",
        returnVisit: "再次访问",

        followUpLabel: "您希望我们联系您吗？",
        companionsLabel: "同行人数",

        chooseOption: "请选择",
        yes: "是",
        no: "否",

        chooseEventLabel: "选择活动",
        noEventsYet: "目前没有可报名的活动。",

        qrTokenLabel: "二维码或出席代码",
        qrTokenPlaceholder: "请输入您的代码",

        attendanceActionLabel: "选择操作",
        arrival: "到达",
        departure: "离开",
        attendanceSecurityNotice: "连接服务器后将启用出席验证。",

        skillsLabel: "技能与才能",
        skillsPlaceholder: "请介绍您的技能。",
        experienceLabel: "经验",
        experiencePlaceholder: "请描述您的经验。",
        availabilityLabel: "可服务时间",
        availabilityPlaceholder: "请填写您的可用时间。",

        confirmInformation: "我确认所提供的信息准确无误。",

        submitUpdate: "更新我的信息",
        submitMembership: "提交入会申请",
        submitVisit: "提交访客登记",
        submitEvent: "提交活动报名",
        submitAttendance: "准备出席登记",
        submitDepartment: "提交申请",
        submitRegistration: "提交",
        cancel: "取消",

        privacyTitle: "信息保护",
        privacyDescription: "您的信息仅用于教会内部管理。",
        registrationSecurityNotice: "您的信息将由获授权的教会负责人处理。",

        requiredError: "请填写所有必填项目。",
        emailError: "请输入有效的电子邮箱地址。",
        formError: "发生错误，请检查您填写的信息。",
        successMessage: "您的申请已成功准备。",
        serverMessage: "您的信息有效。连接服务器后将启用登记功能。",

        eventValidMessage: "您的活动报名信息有效。连接服务器后即可保存。",
        attendanceActionError: "请选择出席操作。",
        attName: "姓名",
        attKind: "身份",
        attGrade: "团队或职务（选填）",
        attCode: "离场码",
        attInfo: "使用金沙萨时间。请保存离场码。授权人员可查看记录90天。",
        attSubmit: "登记",
        attDone: "已登记",
        attKeep: "请保存离场码",
        attFail: "未确认。请检查信息、代码和网络。",
        attSent: "已收到申请，待审核。",
        attWait: "发送中…",

        footerRights: "版权所有。",
        backToHome: "返回首页"

    },


    /* =============================================
       हिन्दी
    ============================================== */

    hi: {

        churchName: "क्रि देस्पुआ मिशनरी सेंटर",
        churchSubtitle: "एक परिवार, एक दृष्टि, एक मिशन",

        openMenu: "मेनू खोलें",
        closeMenu: "मेनू बंद करें",

        navHome: "होम",
        navAbout: "हमारे बारे में",
        navPastor: "हमारे पादरी",
        navGenesis: "उत्पत्ति",
        navRegistration: "पंजीकरण",
        navContact: "संपर्क",

        languageLabel: "भाषा",

        registrationEyebrow: "पंजीकरण क्षेत्र",
        registrationTitle: "हमारे परिवार में आपका स्वागत है",
        registrationDescription: "अपनी स्थिति के अनुसार श्रेणी चुनें।",

        oldMemberTitle: "पुराने सदस्य",
        oldMemberDescription: "आप पहले से हमारी कलीसिया के सदस्य हैं।",
        oldMemberButton: "मेरी जानकारी अपडेट करें",
        oldMemberFormIntro: "कृपया अपनी जानकारी की पुष्टि करें और उसे अपडेट करें।",

        newMemberTitle: "नए सदस्य",
        newMemberDescription: "आप हमारे समुदाय में शामिल होना चाहते हैं।",
        newMemberButton: "सदस्य बनें",
        newMemberFormIntro: "कलीसिया में शामिल होने के लिए यह फॉर्म भरें।",

        visitorTitle: "आगंतुक",
        visitorDescription: "आपने कलीसिया की सभा या गतिविधि में भाग लिया है।",
        visitorButton: "आगंतुक के रूप में पंजीकरण करें",

        eventRegistrationTitle: "कार्यक्रम पंजीकरण",
        eventRegistrationDescription: "कलीसिया द्वारा आयोजित गतिविधियों में भाग लें।",
        eventRegistrationButton: "कार्यक्रम देखें",
        eventFormIntro: "जिस कार्यक्रम में भाग लेना चाहते हैं उसे चुनें।",

        attendanceTitle: "उपस्थिति",
        attendanceDescription: "अपने आने या जाने का समय दर्ज करें।",
        attendanceButton: "मेरी उपस्थिति दर्ज करें",

        departmentTitle: "विभाग में सेवा करें",
        departmentDescription: "अपनी प्रतिभा से कलीसिया की सेवा करें।",
        departmentButton: "विभाग में शामिल हों",
        departmentFormIntro: "वह विभाग चुनें जिसमें आप सेवा करना चाहते हैं।",

        memberNumberLabel: "सदस्य संख्या",
        fullNameLabel: "पूरा नाम",
        phoneLabel: "फोन नंबर",
        phoneOptionalLabel: "फोन (वैकल्पिक)",
        emailLabel: "ईमेल पता",
        addressLabel: "पूरा पता",
        locationOptionalLabel: "निवास स्थान (वैकल्पिक)",

        joinDateLabel: "सदस्यता की तारीख",
        birthDateLabel: "जन्म तिथि",
        firstVisitDateLabel: "पहली यात्रा की तारीख",
        invitedByLabel: "किसके द्वारा आमंत्रित",
        currentDepartmentLabel: "वर्तमान विभाग",
        desiredDepartmentLabel: "पसंदीदा विभाग",
        functionLabel: "कलीसिया में भूमिका",

        familyDetailsLabel: "पारिवारिक जानकारी",
        familyDetailsPlaceholder: "अपने परिवार के बारे में उपयोगी जानकारी दें।",

        motivationLabel: "आपकी प्रेरणा",
        motivationPlaceholder: "अपनी प्रेरणा बताएं।",

        visitTypeLabel: "यात्रा का प्रकार",
        firstVisit: "पहली यात्रा",
        returnVisit: "दोबारा यात्रा",

        followUpLabel: "क्या आप चाहते हैं कि हम आपसे संपर्क करें?",
        companionsLabel: "साथ आने वाले लोगों की संख्या",

        chooseOption: "एक विकल्प चुनें",
        yes: "हाँ",
        no: "नहीं",

        chooseEventLabel: "एक कार्यक्रम चुनें",
        noEventsYet: "फिलहाल कोई कार्यक्रम उपलब्ध नहीं है।",

        qrTokenLabel: "QR कोड या उपस्थिति कोड",
        qrTokenPlaceholder: "अपना कोड दर्ज करें",

        attendanceActionLabel: "अपनी कार्रवाई चुनें",
        arrival: "आगमन",
        departure: "प्रस्थान",
        attendanceSecurityNotice: "सर्वर से जुड़ने के बाद उपस्थिति सत्यापन सक्रिय होगा।",

        skillsLabel: "कौशल और प्रतिभाएँ",
        skillsPlaceholder: "अपने कौशल बताएं।",
        experienceLabel: "अनुभव",
        experiencePlaceholder: "अपने अनुभव का वर्णन करें।",
        availabilityLabel: "उपलब्धता",
        availabilityPlaceholder: "अपनी उपलब्धता बताएं।",

        confirmInformation: "मैं पुष्टि करता/करती हूँ कि दी गई जानकारी सही है।",

        submitUpdate: "मेरी जानकारी अपडेट करें",
        submitMembership: "सदस्यता अनुरोध भेजें",
        submitVisit: "अपना पंजीकरण भेजें",
        submitEvent: "कार्यक्रम में भाग लेने का अनुरोध भेजें",
        submitAttendance: "उपस्थिति पंजीकरण तैयार करें",
        submitDepartment: "अपना अनुरोध भेजें",
        submitRegistration: "जमा करें",
        cancel: "रद्द करें",

        privacyTitle: "जानकारी की सुरक्षा",
        privacyDescription: "आपकी जानकारी का उपयोग कलीसिया के आंतरिक प्रबंधन के लिए किया जाएगा।",
        registrationSecurityNotice: "आपकी जानकारी अधिकृत कलीसिया के जिम्मेदार लोगों द्वारा संभाली जाएगी।",

        requiredError: "कृपया सभी आवश्यक फ़ील्ड भरें।",
        emailError: "कृपया सही ईमेल पता दर्ज करें।",
        formError: "एक त्रुटि हुई है। कृपया अपनी जानकारी जाँचें।",
        successMessage: "आपका अनुरोध सफलतापूर्वक तैयार किया गया है।",
        serverMessage: "आपकी जानकारी सही है। सर्वर से जुड़ने के बाद पंजीकरण सक्रिय होगा।",

        eventValidMessage: "आपका कार्यक्रम पंजीकरण सही है। सर्वर से जुड़ने के बाद इसे सहेजा जाएगा।",
        attendanceActionError: "कृपया उपस्थिति की कार्रवाई चुनें।",
        attName: "पूरा नाम",
        attKind: "श्रेणी",
        attGrade: "टीम या पद (वैकल्पिक)",
        attCode: "प्रस्थान कोड",
        attInfo: "समय किंशासा का है। प्रस्थान कोड सुरक्षित रखें। अधिकृत कर्मचारी 90 दिन तक विवरण देख सकते हैं।",
        attSubmit: "दर्ज करें",
        attDone: "दर्ज हुआ",
        attKeep: "प्रस्थान कोड सुरक्षित रखें",
        attFail: "पुष्टि नहीं हुई। जानकारी, कोड और कनेक्शन जाँचें।",
        attSent: "आवेदन समीक्षा के लिए प्राप्त हुआ।",
        attWait: "भेजा जा रहा है…",

        footerRights: "सर्वाधिकार सुरक्षित।",
        backToHome: "होम पर वापस जाएँ"

    }

};


/* =====================================================
   TRADUCTION DE LA PAGE
===================================================== */


/* -----------------------------------------------
   1. TRADUIRE LES TEXTES
------------------------------------------------ */

function translateRegistrationPage(language) {

    if (!supportedLanguages.includes(language)) {
        language = defaultLanguage;
    }

    const dictionary = translations[language];

    /* Textes */

    page.querySelectorAll("[data-i18n]").forEach(function (element) {

        const key = element.getAttribute("data-i18n");

        if (dictionary[key] !== undefined) {
            element.textContent = dictionary[key];
        }

    });

    /* Espaces réservés */

    page.querySelectorAll("[data-i18n-placeholder]").forEach(function (element) {

        const key = element.getAttribute("data-i18n-placeholder");

        if (dictionary[key] !== undefined) {
            element.placeholder = dictionary[key];
        }

    });

    /* Descriptions accessibles */

    page.querySelectorAll("[data-i18n-aria-label]").forEach(function (element) {

        const key = element.getAttribute("data-i18n-aria-label");

        if (dictionary[key] !== undefined) {
            element.setAttribute("aria-label", dictionary[key]);
        }

    });

    document.documentElement.lang = language;

    saveCurrentLanguage(language);

}


/* -----------------------------------------------
   2. RÉCUPÉRER UN TEXTE TRADUIT
------------------------------------------------ */

function getRegistrationText(key) {

    const dictionary = translations[currentLanguage] || translations.fr;

    return dictionary[key] || translations.fr[key] || key;

}


/* -----------------------------------------------
   3. APPLIQUER LA LANGUE AU CHARGEMENT
------------------------------------------------ */

translateRegistrationPage(currentLanguage);


/* -----------------------------------------------
   4. CHANGER DE LANGUE
------------------------------------------------ */

if (languageSelect) {

    languageSelect.addEventListener("change", function () {

        translateRegistrationPage(this.value);

    });

}


/* -----------------------------------------------
   FIN DU BLOC 2B/2
   NE PAS FERMER DOMContentLoaded ICI.
------------------------------------------------ *//* =====================================================
   CRI D'ESPOIR — INSCRIPTION
   JAVASCRIPT BLOC 3/6
   MENU ET GESTION DES FORMULAIRES
===================================================== */


/* -----------------------------------------------
   1. GESTION DU MENU DE NAVIGATION
------------------------------------------------ */

if (menuToggle && navigation) {

    menuToggle.addEventListener("click", function () {

        const isOpen = navigation.classList.toggle("active");

        menuToggle.setAttribute("aria-expanded", String(isOpen));

        const menuText = getRegistrationText(
            isOpen ? "closeMenu" : "openMenu"
        );

        menuToggle.setAttribute("aria-label", menuText);

    });

    /* Fermer le menu après un clic sur un lien */

    navigation.querySelectorAll("a").forEach(function (link) {

        link.addEventListener("click", function () {

            navigation.classList.remove("active");

            menuToggle.setAttribute("aria-expanded", "false");

            menuToggle.setAttribute(
                "aria-label",
                getRegistrationText("openMenu")
            );

        });

    });

}


/* -----------------------------------------------
   2. FERMER TOUS LES FORMULAIRES
------------------------------------------------ */

function closeAllRegistrationForms() {
    const presence=document.getElementById("attendanceForm");
    if(presence)clearFormMessage(presence);

    Object.values(formSections).forEach(function (section) {

        if (!section) return;

        section.classList.remove("active");

        section.hidden = true;

    });

    activeForm = null;

    if (categories) {
        categories.hidden = false;
        categories.classList.remove("hidden");
    }

}


/* -----------------------------------------------
   3. OUVRIR UN FORMULAIRE
------------------------------------------------ */

function openRegistrationForm(sectionId) {

    const selectedSection = document.getElementById(sectionId);

    if (!selectedSection || !page.contains(selectedSection)) {
        console.warn("Section d'inscription introuvable :", sectionId);
        return;
    }

    /* Fermer les autres sections */

    closeAllRegistrationForms();

    /* Masquer les catégories */

    if (categories) {
        categories.hidden = true;
        categories.classList.add("hidden");
    }

    /* Afficher la section sélectionnée */

    selectedSection.hidden = false;

    selectedSection.classList.add("active");

    activeForm = sectionId;

    /* Faire défiler jusqu'au formulaire */

    selectedSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


/* -----------------------------------------------
   4. OUVERTURE DEPUIS LES CARTES
------------------------------------------------ */

page.querySelectorAll("[data-open-form]").forEach(function (button) {

    button.addEventListener("click", function () {

        const sectionId = this.getAttribute("data-open-form");

        openRegistrationForm(sectionId);

    });

});


/* -----------------------------------------------
   5. FERMETURE DEPUIS LES BOUTONS ANNULER
------------------------------------------------ */

page.querySelectorAll("[data-close-form]").forEach(function (button) {

    button.addEventListener("click", function () {

        closeAllRegistrationForms();

        if (categories) {

            categories.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    });

});


/* -----------------------------------------------
   6. FERMETURE AVEC LA TOUCHE ÉCHAP
------------------------------------------------ */

document.addEventListener("keydown", function (event) {

    if (event.key !== "Escape") {
        return;
    }

    /* Fermer le menu */

    if (navigation && navigation.classList.contains("active")) {

        navigation.classList.remove("active");

        if (menuToggle) {

            menuToggle.setAttribute("aria-expanded", "false");

            menuToggle.setAttribute(
                "aria-label",
                getRegistrationText("openMenu")
            );

        }

    }

    /* Fermer le formulaire actif */

    if (activeForm !== null) {
        closeAllRegistrationForms();
    }

});


/* -----------------------------------------------
   7. INITIALISATION
------------------------------------------------ */

closeAllRegistrationForms();


/* -----------------------------------------------
   FIN DU BLOC 3
   NE PAS FERMER DOMContentLoaded ICI.
------------------------------------------------ *//* =====================================================
   CRI D'ESPOIR — INSCRIPTION
   BLOC 4/6 : VALIDATION DES FORMULAIRES
===================================================== */

/* ------------------------------------------
   1. AFFICHER UN MESSAGE DANS UN FORMULAIRE
------------------------------------------ */

function showFormMessage(form, message, type) {

    if (!form) return;

    const messageBox = form.querySelector(".form-message");

    if (!messageBox) return;

    messageBox.hidden=false;
    messageBox.textContent = message;
    messageBox.className = "form-message " + (type || "");
}


/* ------------------------------------------
   2. EFFACER LE MESSAGE D'UN FORMULAIRE
------------------------------------------ */

function clearFormMessage(form) {

    if (!form) return;

    const messageBox = form.querySelector(".form-message");

    if (!messageBox) return;

    messageBox.textContent = "";
    messageBox.className = "form-message";
}


/* ------------------------------------------
   3. EFFACER LES ERREURS DES CHAMPS
------------------------------------------ */

function clearFieldErrors(form) {

    if (!form) return;

    form.querySelectorAll(".field-error").forEach(function (field) {
        field.classList.remove("field-error");
    });
}


/* ------------------------------------------
   4. VÉRIFIER LES CHAMPS OBLIGATOIRES
------------------------------------------ */

function validateRequiredFields(form) {

    if (!form) return false;

    let isValid = true;

    const requiredFields = form.querySelectorAll(
        "input[required], select[required], textarea[required]"
    );

    requiredFields.forEach(function (field) {

        if (field.type === "radio") return;

        if (field.type === "checkbox") {

            if (!field.checked) {
                field.classList.add("field-error");
                isValid = false;
            }

            return;
        }

        if (!field.value.trim()) {

            field.classList.add("field-error");
            isValid = false;

        } else {

            field.classList.remove("field-error");
        }
    });

    return isValid;
}


/* ------------------------------------------
   5. VÉRIFIER LES ADRESSES E-MAIL
------------------------------------------ */

function validateEmailFields(form) {

    if (!form) return false;

    let isValid = true;

    const emailFields = form.querySelectorAll('input[type="email"]');

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    emailFields.forEach(function (field) {

        const email = field.value.trim();

        if (email === "") {
            field.classList.remove("field-error");
            return;
        }

        if (!emailPattern.test(email)) {

            field.classList.add("field-error");
            isValid = false;

        } else {

            field.classList.remove("field-error");
        }
    });

    return isValid;
}


/* ------------------------------------------
   6. VÉRIFIER LES NUMÉROS DE TÉLÉPHONE
------------------------------------------ */

function validatePhoneFields(form) {

    if (!form) return false;

    let isValid = true;

    const phoneFields = form.querySelectorAll(
        'input[type="tel"]'
    );

    const phonePattern = /^[+0-9\s().-]{7,20}$/;

    phoneFields.forEach(function (field) {

        const phone = field.value.trim();

        if (phone === "") {
            field.classList.remove("field-error");
            return;
        }

        if (!phonePattern.test(phone)) {

            field.classList.add("field-error");
            isValid = false;

        } else {

            field.classList.remove("field-error");
        }
    });

    return isValid;
}


/* ------------------------------------------
   7. VALIDATION GÉNÉRALE
------------------------------------------ */

function validateRegistrationForm(form) {

    if (!form) return false;

    clearFieldErrors(form);
    clearFormMessage(form);

    const requiredValid = validateRequiredFields(form);
    const emailValid = validateEmailFields(form);
    const phoneValid = validatePhoneFields(form);

    if (!requiredValid) {

        showFormMessage(
            form,
            getRegistrationText("requiredError"),
            "error"
        );

        return false;
    }

    if (!emailValid) {

        showFormMessage(
            form,
            getRegistrationText("emailError"),
            "error"
        );

        return false;
    }

    if (!phoneValid) {

        showFormMessage(
            form,
            getRegistrationText("formError"),
            "error"
        );

        return false;
    }

    return true;
}


/* ------------------------------------------
   8. EFFACER LES ERREURS PENDANT LA SAISIE
------------------------------------------ */

registrationFormElements.forEach(function (form) {

    form.addEventListener("input", function (event) {

        const field = event.target;

        if (field.matches("input, select, textarea")) {

            field.classList.remove("field-error");
        }
    });

    form.addEventListener("change", function (event) {

        const field = event.target;

        if (field.matches("input, select, textarea")) {

            field.classList.remove("field-error");
        }
    });

});

/* FIN DU BLOC 4/6
   NE PAS FERMER DOMContentLoaded ICI.
   LA FERMETURE FINALE SERA DANS LE BLOC 6.
*//* =====================================================
   CRI D'ESPOIR — INSCRIPTION
   BLOC 5/6 : GESTION DE L'ENVOI DES FORMULAIRES
===================================================== */


/* ------------------------------------------
   1. TRAITER LE FORMULAIRE D'INSCRIPTION
------------------------------------------ */

registrationFormElements.forEach(function (form) {

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        /* Vérification générale */

        if (!validateRegistrationForm(form)) {
            return;
        }


        /* ----------------------------------
           2. FORMULAIRE DE PRÉSENCE
        ---------------------------------- */

        if (["attendanceForm","newMemberForm","oldMemberForm","visitorForm"].includes(form.id)) {
            const fields=Object.fromEntries(new FormData(form));
            const point=form.id==="attendanceForm";
            let payload={...fields,kind:form.id.replace("Form","")};
            if(point) payload=fields.attendanceAction==="arrival"
              ? {action:"arrival",person:fields.person,kind:fields.kind,grade:fields.grade.trim()||"Sans équipe"}
              : {action:"departure",code:fields.code};
            const submit=form.querySelector('[type=submit]');
            submit.disabled=true;
            showFormMessage(form,getRegistrationText("attWait"),"info");
            try {
                const response=await fetch("/api/v1/"+(point?"attendance":"registrations"),{
                    method:"POST",credentials:"omit",cache:"no-store",headers:{"Content-Type":"application/json"},
                    body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)
                });
                if(!response.ok)throw Error();
                const result=point?await response.json():null;
                form.reset();
                if(point) togglePoint();
                let message=getRegistrationText(point?"attDone":"attSent");
                if(result)message+=" · "+result.time.replace("T"," ")+" (Kinshasa)";
                if(result?.code)message+=" — "+getRegistrationText("attKeep")+" · "+result.code;
                showFormMessage(form,message,"success");
            }catch{
                showFormMessage(form,getRegistrationText("attFail"),"error");
            }finally{submit.disabled=false;}
            return;
        }

        /* ----------------------------------
           3. FORMULAIRE DES ÉVÉNEMENTS
        ---------------------------------- */

        if (form.id === "eventForm") {

            const eventSelect = form.querySelector("#eventId");

            if (!eventSelect || !eventSelect.value.trim()) {

                showFormMessage(
                    form,
                    getRegistrationText("chooseEventLabel"),
                    "error"
                );

                return;
            }

            showFormMessage(
                form,
                getRegistrationText("eventValidMessage"),
                "success"
            );

            registrationStatus.event = true;

            return;
        }


        /* ----------------------------------
           4. ANCIEN MEMBRE
        ---------------------------------- */

        if (form.id === "departmentForm") {

            registrationStatus.department = true;

            showFormMessage(
                form,
                getRegistrationText("submitDepartment"),
                "success"
            );

            return;
        }


        /* ----------------------------------
           8. FORMULAIRE NON RECONNU
        ---------------------------------- */

        showFormMessage(
            form,
            getRegistrationText("formError"),
            "error"
        );

    });

});


/* ------------------------------------------
   9. NETTOYER LES MESSAGES APRÈS RÉINITIALISATION
------------------------------------------ */

registrationFormElements.forEach(function (form) {

    form.addEventListener("reset", function () {

        clearFormMessage(form);
        clearFieldErrors(form);

    });

});


/* ------------------------------------------
   10. SÉCURISER LA SAISIE DU NUMÉRO MEMBRE
------------------------------------------ */

const memberNumberFields = document.querySelectorAll(
    "#oldMemberNumber, #departmentMemberNumber"
);

memberNumberFields.forEach(function (field) {

    field.addEventListener("input", function () {

        field.value = field.value.replace(/[^a-zA-Z0-9-]/g, "");

    });

});


/* ------------------------------------------
   11. FIN DU BLOC 5/6
------------------------------------------ */

/* NE PAS FERMER DOMContentLoaded ICI.
   LA FERMETURE FINALE SERA DANS LE BLOC 6.
*//* =====================================================
   CRI D'ESPOIR — INSCRIPTION
   BLOC 6/6 : FINALISATION GÉNÉRALE
===================================================== */


/* ------------------------------------------
   1. VÉRIFICATION DES FORMULAIRES
------------------------------------------ */

const attendanceForm=document.getElementById("attendanceForm");
function togglePoint(){
 const exit=attendanceForm.elements.attendanceAction.value==="departure";
 document.getElementById("entry-fields").hidden=exit;
 document.getElementById("exit-fields").hidden=!exit;
 document.getElementById("att-name").required=!exit;
 const code=document.getElementById("exit-code");
 code.disabled=!exit;
 code.required=exit;
}
attendanceForm.querySelectorAll('input[type=radio]').forEach(r=>r.onchange=()=>{clearFormMessage(attendanceForm);togglePoint()});
togglePoint();
if(location.hash==="#attendanceSection")openRegistrationForm("attendanceSection");
const requiredFormIds = [
    "oldMemberForm",
    "newMemberForm",
    "visitorForm",
    "eventForm",
    "attendanceForm",
    "departmentForm"
];

requiredFormIds.forEach(function (formId) {

    const form = document.getElementById(formId);

    if (!form) {
        console.warn(
            "Formulaire introuvable : " + formId
        );
    }

});


/* ------------------------------------------
   2. VÉRIFICATION DES SECTIONS
------------------------------------------ */

Object.entries(formSections).forEach(function (entry) {

    const sectionName = entry[0];
    const section = entry[1];

    if (!section) {
        console.warn(
            "Section introuvable : " + sectionName
        );
    }

});


/* ------------------------------------------
   3. VÉRIFICATION DE LA LANGUE
------------------------------------------ */

if (!supportedLanguages.includes(currentLanguage)) {

    currentLanguage = defaultLanguage;

    saveCurrentLanguage(defaultLanguage);

    translateRegistrationPage(defaultLanguage);
}


/* ------------------------------------------
   4. INITIALISATION DE L'ANNÉE
------------------------------------------ */

const yearElement = document.getElementById("currentYear");
if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}


/* ------------------------------------------
   5. CONFIRMATION DU CHARGEMENT
------------------------------------------ */

console.info(
    "CRI D'ESPOIR : page d'inscription initialisée."
);


/* ------------------------------------------
   6. FERMETURE FINALE
------------------------------------------ */

}); // Fin de DOMContentLoaded
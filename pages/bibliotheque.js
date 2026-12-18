/* ==========================================
   BIBLIOTHEQUE CRI D'ESPOIR
   BLOC 1 : CONFIGURATION ET 4 LIVRES
   ========================================== */

(function () {
    "use strict";

    if (window.CriEspoirLibrary) {
        return;
    }

    const Library = {
        version: "2.0.0",
        defaultLanguage: "fr",
        supportedLanguages: ["fr", "en", "zh", "hi"],
        languageStorageKey: "churchLanguage",
        selectedBook: null,
        initialized: false,
        books: []
    };

    Library.books = [
        {
            id: "book-1",
            cover: "../images/bibliotheque-1.jpeg",
            title: {
                fr: "Livre",
                en: "Book",
                zh: "书籍",
                hi: "पुस्तक"
            },
            description: {
                fr: "Découvrez cet ouvrage de notre bibliothèque chrétienne.",
                en: "Discover this book from our Christian library.",
                zh: "了解这本基督教图书馆中的书籍。",
                hi: "हमारे ईसाई पुस्तकालय की इस पुस्तक को जानें।"
            }
        },
        {
            id: "book-2",
            cover: "../images/bibliotheque-2.jpeg",
            title: {
                fr: "Livre",
                en: "Book",
                zh: "书籍",
                hi: "पुस्तक"
            },
            description: {
                fr: "Un ouvrage pour approfondir votre connaissance de la Parole de Dieu.",
                en: "A book to deepen your understanding of God's Word.",
                zh: "帮助您深入了解上帝话语的书籍。",
                hi: "परमेश्वर के वचन की समझ को गहरा करने वाली पुस्तक।"
            }
        },
        {
            id: "book-3",
            cover: "../images/bibliotheque-3.jpeg",
            title: {
                fr: "Livre",
                en: "Book",
                zh: "书籍",
                hi: "पुस्तक"
            },
            description: {
                fr: "Un ouvrage pour accompagner votre croissance spirituelle.",
                en: "A book to support your spiritual growth.",
                zh: "帮助您在灵性上成长的书籍。",
                hi: "आपकी आत्मिक उन्नति में सहायक पुस्तक।"
            }
        },
        {
            id: "book-4",
            cover: "../images/bibliotheque-4.jpeg",
            title: {
                fr: "Livre",
                en: "Book",
                zh: "书籍",
                hi: "पुस्तक"
            },
            description: {
                fr: "Explorez les enseignements proposés dans cet ouvrage.",
                en: "Explore the teachings presented in this book.",
                zh: "探索本书所介绍的教导。",
                hi: "इस पुस्तक में दिए गए शिक्षणों को जानें।"
            }
        }
    ];

    for(const n of [5,6])Library.books.push({id:"book-"+n,cover:"../icons/192.png",title:{fr:"Livre "+n,en:"Book "+n,zh:"书籍 "+n,hi:"पुस्तक "+n},description:{fr:"Référence à confirmer",en:"Reference pending",zh:"待确认",hi:"पुष्टि शेष"}})
    Library.getLanguage = function () {
        try {
            const saved = localStorage.getItem(
                Library.languageStorageKey
            );

            if (Library.supportedLanguages.includes(saved)) {
                return saved;
            }
        } catch (error) {
            console.warn("Lecture de la langue impossible.", error);
        }

        return Library.defaultLanguage;
    };

    Library.getBook = function (id) {
        return Library.books.find(function (book) {
            return book.id === id;
        }) || null;
    };

    Library.getBookText = function (book, field, language) {
        if (!book || !book[field]) {
            return "";
        }

        const lang = language || Library.getLanguage();

        return book[field][lang] || book[field].fr || "";
    };

    window.CriEspoirLibrary = Library;

})();/* ==========================================
   BLOC 2 : AFFICHAGE DU CATALOGUE
   ========================================== */

(function () {
    "use strict";

    const Library = window.CriEspoirLibrary;

    if (!Library) {
        console.error("Erreur : le bloc 1 est introuvable.");
        return;
    }

    Library.createBookCard = function (book, language) {
        const title = Library.getBookText(
            book,
            "title",
            language
        );

        const description = Library.getBookText(
            book,
            "description",
            language
        );

        const card = document.createElement("article");
        card.className = "library-book-card";
        card.dataset.bookId = book.id;

        const coverButton = document.createElement("button");
        coverButton.type = "button";
        coverButton.className = "library-cover-button";
        coverButton.dataset.action = "details";
        coverButton.dataset.bookId = book.id;
        coverButton.setAttribute("aria-label", title);

        const image = document.createElement("img");
        image.src = book.cover;
        image.alt = title;
        image.loading = "lazy";

        image.addEventListener("error", function () {
            console.error("Photo introuvable :", book.cover);
            image.alt = "Photo introuvable : " + book.cover;
        });

        coverButton.appendChild(image);
        card.appendChild(coverButton);

        const info = document.createElement("div");
        info.className = "library-book-info";

        const heading = document.createElement("h3");
        heading.textContent = title;

        const summary = document.createElement("p");
        summary.className = "library-book-description";
        summary.textContent = description;

        const orderButton = document.createElement("button");
        orderButton.type = "button";
        orderButton.className = "library-order-button";
        orderButton.dataset.action = "order";
        orderButton.dataset.bookId = book.id;
        orderButton.textContent = Library.getLanguage() === "en"
            ? "Order"
            : Library.getLanguage() === "zh"
                ? "订购"
                : Library.getLanguage() === "hi"
                    ? "ऑर्डर करें"
                    : "Commander";

        info.appendChild(heading);
        info.appendChild(summary);
        info.appendChild(orderButton);
        card.appendChild(info);

        return card;
    };

    Library.renderCatalogue = function () {
        const grid = document.getElementById("library-book-grid");

        if (!grid) {
            console.error(
                "Erreur : élément #library-book-grid introuvable."
            );
            return;
        }

        const language = Library.getLanguage();
        grid.innerHTML = "";

        Library.books.forEach(function (book) {
            const card = Library.createBookCard(book, language);
            grid.appendChild(card);
        });

        console.info(
            "Catalogue affiché : " + Library.books.length + " livres."
        );
    };

    function initializeCatalogue() {
        Library.renderCatalogue();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeCatalogue,
            { once: true }
        );
    } else {
        initializeCatalogue();
    }

})();/* ==========================================
   BLOC 3 : FICHE DETAILLEE DU LIVRE
   ========================================== */

(function () {
    "use strict";

    const Library = window.CriEspoirLibrary;

    if (!Library) {
        console.error("Erreur : bibliothèque non initialisée.");
        return;
    }

    Library.openBook = function (bookId) {
        const book = Library.getBook(bookId);

        if (!book) {
            console.error("Livre introuvable :", bookId);
            return;
        }

        const section = document.getElementById("fiche-livre");
        const cover = document.getElementById("detail-cover");
        const title = document.getElementById("detail-title");
        const description = document.getElementById(
            "detail-description"
        );

        if (!section || !cover || !title || !description) {
            console.error(
                "Vérifie les éléments HTML de la fiche du livre."
            );
            return;
        }

        const language = Library.getLanguage();

        Library.selectedBook = book.id;

        cover.src = book.cover;
        cover.alt = Library.getBookText(book, "title", language);

        title.textContent = Library.getBookText(
            book,
            "title",
            language
        );

        description.textContent = Library.getBookText(
            book,
            "description",
            language
        );

        const amazonButton = document.getElementById(
            "detail-amazon-button"
        );

        if (amazonButton) {
            amazonButton.href =
                "https://www.amazon.com/s?k=" +
                encodeURIComponent(
                    Library.getBookText(book, "title", language)
                );

            amazonButton.target = "_blank";
            amazonButton.rel = "noopener noreferrer";
        }

        const orderBook = document.getElementById("order-book");

        if (orderBook) {
            orderBook.value = book.id;
        }

        const orderPanel = document.getElementById("order-panel");

        if (orderPanel) {
            orderPanel.hidden = true;
        }

        section.hidden = false;

        section.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    };

    Library.closeBook = function () {
        const section = document.getElementById("fiche-livre");
        const orderPanel = document.getElementById("order-panel");

        if (section) {
            section.hidden = true;
        }

        if (orderPanel) {
            orderPanel.hidden = true;
        }

        Library.selectedBook = null;

        const catalogue = document.getElementById("catalogue");

        if (catalogue) {
            catalogue.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    };

    function initializeBookEvents() {
        const grid = document.getElementById("library-book-grid");

        if (grid && !grid.dataset.detailsEventsReady) {
            grid.dataset.detailsEventsReady = "true";

            grid.addEventListener("click", function (event) {
                const target = event.target;

                if (!(target instanceof Element)) {
                    return;
                }

                const button = target.closest(
                    "[data-action='details']"
                );

                if (!button) {
                    return;
                }

                event.preventDefault();

                Library.openBook(button.dataset.bookId);
            });
        }

        const closeButton = document.getElementById(
            "close-book-detail"
        );

        if (closeButton && !closeButton.dataset.closeReady) {
            closeButton.dataset.closeReady = "true";

            closeButton.addEventListener("click", function () {
                Library.closeBook();
            });
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeBookEvents,
            { once: true }
        );
    } else {
        initializeBookEvents();
    }

})();/* ==========================================
   BLOC 4 : FORMULAIRE DE COMMANDE
   ========================================== */

(function () {
    "use strict";

    const Library = window.CriEspoirLibrary;

    if (!Library) {
        console.error("Erreur : bibliothèque non initialisée.");
        return;
    }

    function getElement(id) {
        return document.getElementById(id);
    }

    function getMessage(key) {
        const language = Library.getLanguage();

        const messages = {
            fr: {
                choose: "Choisissez d'abord un livre.",
                missing: "Le formulaire de commande est introuvable.",
                invalid: "Veuillez vérifier les champs obligatoires.",
                notSent: "Envoi non confirmé. Vérifiez les champs et la connexion."
            },
            en: {
                choose: "Please choose a book first.",
                missing: "The order form could not be found.",
                invalid: "Please check the required fields.",
                notSent: "Order not confirmed. Check your details and connection."
            },
            zh: {
                choose: "请先选择一本书。",
                missing: "找不到订购表格。",
                invalid: "请检查所有必填字段。",
                notSent: "订单未确认。请检查网络和表单。"
            },
            hi: {
                choose: "कृपया पहले एक पुस्तक चुनें।",
                missing: "ऑर्डर फ़ॉर्म नहीं मिला।",
                invalid: "कृपया आवश्यक फ़ील्ड जाँचें।",
                notSent: "अनुरोध की पुष्टि नहीं हुई। जानकारी और कनेक्शन जाँचें।"
            }
        };

        const dictionary = messages[language] || messages.fr;

        return dictionary[key] || messages.fr[key];
    }

    function showMessage(message, type) {
        const box = getElement("library-order-message");

        if (!box) {
            alert(message);
            return;
        }

        box.textContent = message;
        box.className = "library-order-message " + (type || "info");
        box.hidden = false;
    }

    function hideMessage() {
        const box = getElement("library-order-message");

        if (box) {
            box.textContent = "";
            box.hidden = true;
        }
    }

    Library.openOrderForm = function (bookId) {
        const id = bookId || Library.selectedBook;
        const book = Library.getBook(id);

        if (!book) {
            showMessage(getMessage("choose"), "error");
            return;
        }

        const panel = getElement("order-panel");
        const form = getElement("library-order-form");
        const bookSelect = getElement("order-book");

        if (!panel || !form || !bookSelect) {
            showMessage(getMessage("missing"), "error");
            return;
        }

        Library.selectedBook = book.id;
        bookSelect.value = book.id;

        if (bookSelect.value !== book.id) {
            const option = document.createElement("option");
            option.value = book.id;
            option.textContent = Library.getBookText(book, "title");
            bookSelect.appendChild(option);
            bookSelect.value = book.id;
        }

        hideMessage();
        panel.hidden = false;

        panel.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    };

    Library.closeOrderForm = function () {
        const panel = getElement("order-panel");

        if (panel) {
            panel.hidden = true;
        }

        hideMessage();
    };

    function initializeOrderEvents() {
        const grid = getElement("library-book-grid");

        if (grid && !grid.dataset.orderEventsReady) {
            grid.dataset.orderEventsReady = "true";

            grid.addEventListener("click", function (event) {
                const target = event.target;

                if (!(target instanceof Element)) {
                    return;
                }

                const button = target.closest(
                    "[data-action='order']"
                );

                if (!button) {
                    return;
                }

                event.preventDefault();

                Library.openOrderForm(button.dataset.bookId);
            });
        }

        const detailOrderButton = getElement("detail-order-button");

        if (
            detailOrderButton &&
            !detailOrderButton.dataset.orderReady
        ) {
            detailOrderButton.dataset.orderReady = "true";

            detailOrderButton.addEventListener("click", function (event) {
                event.preventDefault();
                Library.openOrderForm(Library.selectedBook);
            });
        }

        const closeButton = getElement("close-order-form");

        if (closeButton && !closeButton.dataset.closeOrderReady) {
            closeButton.dataset.closeOrderReady = "true";

            closeButton.addEventListener("click", function () {
                Library.closeOrderForm();
            });
        }

        const form = getElement("library-order-form");

        if (form && !form.dataset.submitReady) {
            form.dataset.submitReady = "true";

            form.addEventListener("submit", async function (event) {
                event.preventDefault();

                const bookSelect = getElement("order-book");

                if (
                    !bookSelect ||
                    !Library.getBook(bookSelect.value)
                ) {
                    showMessage(getMessage("choose"), "error");
                    return;
                }

                if (!form.checkValidity()) {
                    form.reportValidity();
                    showMessage(getMessage("invalid"), "error");
                    return;
                }

                const submit=form.querySelector('[type=submit]');submit.disabled=true
                try{
                const response=await fetch("/api/v1/orders",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))})
                if(!response.ok)throw Error()
                form.reset()
                showMessage(({en:"Request received. No charge.",zh:"已收到请求，未扣款。",hi:"अनुरोध प्राप्त हुआ। कोई भुगतान नहीं।"})[Library.getLanguage()]||"Commande reçue, aucun paiement effectué.","success")
                }catch{showMessage(getMessage("notSent"), "error")}finally{submit.disabled=false}
            });
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeOrderEvents,
            { once: true }
        );
    } else {
        initializeOrderEvents();
    }

})();/* ==========================================
   BLOC 5 : LANGUES ET INITIALISATION FINALE
   Français / English / 中文 / हिन्दी
   ========================================== */

(function () {
    "use strict";

    const Library = window.CriEspoirLibrary;

    if (!Library) {
        console.error("Erreur : bibliothèque non initialisée.");
        return;
    }

    const pageTranslations = {
        fr: {
            heroTitle: "La Bibliothèque de Cri d’Espoir",
            heroText: "Des ouvrages pour nourrir votre foi et approfondir votre connaissance de la Parole de Dieu.",
            heroButton: "Découvrir les livres",
            introTitle: "La connaissance transforme des vies",
            introText: "Découvrez les ouvrages proposés par notre bibliothèque.",
            catalogueTitle: "Nos livres",
            order: "Commander",
            details: "Voir le livre",
            close: "Fermer",
            amazon: "Chercher sur Amazon",
            orderTitle: "Formulaire de commande",
            name: "Nom complet",
            phone: "Téléphone / Mobile Money",
            email: "Adresse e-mail",
            country: "Pays de livraison",
            city: "Ville",
            address: "Adresse de livraison",
            quantity: "Quantité",
            comment: "Commentaire (facultatif)",
            consent: "J'accepte d'être contacté pour confirmer ma commande et les frais de livraison.",
            submit: "Préparer ma commande",
            shipping: "Les frais de livraison et le paiement Mobile Money seront confirmés avant tout paiement.",
            footer: "Centre Missionnaire Cri d’Espoir"
        },

        en: {
            heroTitle: "The Cri d’Espoir Library",
            heroText: "Books to strengthen your faith and deepen your understanding of God's Word.",
            heroButton: "Explore the books",
            introTitle: "Knowledge transforms lives",
            introText: "Discover the books available in our library.",
            catalogueTitle: "Our books",
            order: "Order",
            details: "View book",
            close: "Close",
            amazon: "Search on Amazon",
            orderTitle: "Order form",
            name: "Full name",
            phone: "Phone / Mobile Money",
            email: "Email address",
            country: "Delivery country",
            city: "City",
            address: "Delivery address",
            quantity: "Quantity",
            comment: "Comment (optional)",
            consent: "I agree to be contacted to confirm my order and delivery costs.",
            submit: "Prepare my order",
            shipping: "Delivery costs and Mobile Money payment will be confirmed before payment.",
            footer: "Cri d’Espoir Missionary Center"
        },

        zh: {
            heroTitle: "Cri d’Espoir 图书馆",
            heroText: "通过阅读坚固信仰，更深入地认识上帝的话语。",
            heroButton: "探索书籍",
            introTitle: "知识改变生命",
            introText: "探索我们图书馆提供的书籍。",
            catalogueTitle: "我们的书籍",
            order: "订购",
            details: "查看书籍",
            close: "关闭",
            amazon: "在亚马逊搜索",
            orderTitle: "订购表格",
            name: "姓名",
            phone: "电话 / Mobile Money",
            email: "电子邮箱",
            country: "配送国家",
            city: "城市",
            address: "配送地址",
            quantity: "数量",
            comment: "备注（可选）",
            consent: "我同意工作人员联系我确认订单和配送费用。",
            submit: "准备订单",
            shipping: "配送费用和 Mobile Money 付款方式将在付款前确认。",
            footer: "Cri d’Espoir 宣教中心"
        },

        hi: {
            heroTitle: "Cri d’Espoir पुस्तकालय",
            heroText: "ऐसी पुस्तकें जो आपके विश्वास को मजबूत करें और परमेश्वर के वचन की समझ बढ़ाएँ।",
            heroButton: "पुस्तकें देखें",
            introTitle: "ज्ञान जीवन बदलता है",
            introText: "हमारे पुस्तकालय में उपलब्ध पुस्तकों को देखें।",
            catalogueTitle: "हमारी पुस्तकें",
            order: "ऑर्डर करें",
            details: "पुस्तक देखें",
            close: "बंद करें",
            amazon: "Amazon पर खोजें",
            orderTitle: "ऑर्डर फ़ॉर्म",
            name: "पूरा नाम",
            phone: "फ़ोन / Mobile Money",
            email: "ईमेल पता",
            country: "डिलीवरी का देश",
            city: "शहर",
            address: "डिलीवरी का पता",
            quantity: "मात्रा",
            comment: "टिप्पणी (वैकल्पिक)",
            consent: "मैं अपने ऑर्डर और डिलीवरी शुल्क की पुष्टि के लिए संपर्क किए जाने से सहमत हूँ।",
            submit: "ऑर्डर तैयार करें",
            shipping: "भुगतान से पहले डिलीवरी शुल्क और Mobile Money भुगतान की पुष्टि की जाएगी।",
            footer: "Cri d’Espoir मिशनरी केंद्र"
        }
    };

    function getLanguage() {
        const selector = document.getElementById("library-language");

        if (
            selector &&
            Library.supportedLanguages.includes(selector.value)
        ) {
            return selector.value;
        }

        return Library.getLanguage();
    }

    function setText(selector, text) {
        const element = document.querySelector(selector);

        if (element && text) {
            element.textContent = text;
        }
    }

    function translatePage() {
        const language = getLanguage();
        const texts = pageTranslations[language] || pageTranslations.fr;

        setText(".library-hero h1", texts.heroTitle);
        setText(".library-hero-content > p", texts.heroText);
        setText(
            ".library-hero-content .library-gold-button",
            texts.heroButton
        );
        setText(".library-introduction h2", texts.introTitle);
        setText(".library-introduction p", texts.introText);
        setText(".library-section-heading h2", texts.catalogueTitle);
        setText("#order-panel h2", texts.orderTitle);
        setText("#detail-order-button", texts.order);
        setText("#close-book-detail", texts.close);
        setText("#detail-amazon-button", texts.amazon);

        document.querySelectorAll("[data-i18n]").forEach(function (element) {
            const key = element.getAttribute("data-i18n");

            if (texts[key]) {
                element.textContent = texts[key];
            }
        });

        if (Library.selectedBook) {
            const book = Library.getBook(Library.selectedBook);

            if (book) {
                setText(
                    "#detail-title",
                    Library.getBookText(book, "title", language)
                );

                setText(
                    "#detail-description",
                    Library.getBookText(book, "description", language)
                );

                const cover = document.getElementById("detail-cover");

                if (cover) {
                    cover.alt = Library.getBookText(
                        book,
                        "title",
                        language
                    );
                }
            }
        }

        document.documentElement.lang = language;
    }

    function initializeLanguage() {
        const selector = document.getElementById("library-language");

        if (selector && !selector.dataset.languageReady) {
            selector.dataset.languageReady = "true";
            selector.value = Library.getLanguage();

            selector.addEventListener("change", function () {
                const language = selector.value;

                if (!Library.supportedLanguages.includes(language)) {
                    selector.value = "fr";
                }

                try {
                    localStorage.setItem(
                        Library.languageStorageKey,
                        selector.value
                    );
                } catch (error) {
                    console.warn("Impossible d'enregistrer la langue.", error);
                }

                if (typeof Library.renderCatalogue === "function") {
                    Library.renderCatalogue();
                }

                translatePage();
            });
        }

        translatePage();
    }

    function initializeFinal() {
        initializeLanguage();

        const year = document.getElementById("library-year");

        if (year) {
            year.textContent = new Date().getFullYear();
        }

        console.info(
            "Bibliothèque prête. Nombre de livres :",
            Library.books.length
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeFinal,
            { once: true }
        );
    } else {
        initializeFinal();
    }

})();/* ==========================================
   BLOC 7 : OUVRIR DIRECTEMENT LE FORMULAIRE
   ========================================== */

(function () {
    "use strict";

    document.addEventListener("click", function (event) {
        const target = event.target;

        if (!(target instanceof Element)) {
            return;
        }

        const button = target.closest(".library-order-button");

        if (!button) {
            return;
        }

        event.preventDefault();

        const Library = window.CriEspoirLibrary;

        if (!Library) {
            return;
        }

        const bookId = button.getAttribute("data-book-id");

        if (typeof Library.openOrderForm === "function") {
            Library.openOrderForm(bookId);
        }

        const panel = document.getElementById("order-panel");

        if (panel) {
            panel.hidden = false;

            panel.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }
    }, true);

})();/* ==========================================
   CORRECTIF : OUVERTURE DU FORMULAIRE
   ========================================== */
(function () {
  function activerCommandesBibliotheque() {
    const grille = document.getElementById("library-book-grid");
    const fiche = document.getElementById("fiche-livre");
    const formulaire = document.getElementById("order-panel");
    const selectLivre = document.getElementById("order-book");
    const boutonDetail = document.getElementById("detail-order-button");
    const boutonFermer = document.getElementById("close-book-detail");

    if (!grille || !fiche || !formulaire || !selectLivre) {
      console.error(
        "Bibliothèque : élément manquant.",
        { grille, fiche, formulaire, selectLivre }
      );
      return;
    }

    function ouvrirCommande(idLivre) {
      if (idLivre && selectLivre.querySelector(
        'option[value="' + idLivre + '"]'
      )) {
        selectLivre.value = idLivre;
      }

      fiche.hidden = false;
      formulaire.hidden = false;
      formulaire.style.display = "block";

      formulaire.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }

    grille.addEventListener("click", function (event) {
      const bouton = event.target.closest(
        ".library-order-button, .library-cover-button"
      );

      if (!bouton) return;

      const idLivre = bouton.getAttribute("data-book-id");
      if (!idLivre) return;

      event.preventDefault();

      if (bouton.classList.contains("library-order-button")) {
        ouvrirCommande(idLivre);
        return;
      }

      /* La couverture ouvre d'abord la fiche du livre.
         Le formulaire reste fermé jusqu'au clic sur Commander. */
    });

    if (boutonDetail) {
      boutonDetail.addEventListener("click", function (event) {
        event.preventDefault();
        ouvrirCommande(selectLivre.value);
      });
    }

    if (boutonFermer) {
      boutonFermer.addEventListener("click", function () {
        fiche.hidden = true;
        formulaire.hidden = true;
        formulaire.style.display = "";
      });
    }

    const annee = document.getElementById("library-year");
    if (annee) annee.textContent = new Date().getFullYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      activerCommandesBibliotheque
    );
  } else {
    activerCommandesBibliotheque();
  }
})();/* AFFICHER LE FORMULAIRE SANS FAIRE DÉFILER LA PAGE */
(function () {
  document.addEventListener("click", function (event) {
    const bouton = event.target.closest(
      ".library-order-button, #detail-order-button"
    );

    if (!bouton) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const fiche = document.getElementById("fiche-livre");
    const formulaire = document.getElementById("order-panel");
    const selectLivre = document.getElementById("order-book");

    if (!fiche || !formulaire) return;

    const idLivre = bouton.getAttribute("data-book-id");

    if (idLivre && selectLivre) {
      selectLivre.value = idLivre;
    }

    fiche.hidden = false;
    formulaire.hidden = false;

    /* Le formulaire apparaît au-dessus de la page,
       sans déplacement automatique. */
    formulaire.style.display = "block";
    formulaire.style.position = "fixed";
    formulaire.style.inset = "5% 4%";
    formulaire.style.zIndex = "99999";
    formulaire.style.overflowY = "auto";
    formulaire.style.background = "#ffffff";
    formulaire.style.padding = "24px";
    formulaire.style.border = "3px solid #D4AF37";
    formulaire.style.borderRadius = "14px";
    formulaire.style.boxShadow = "0 10px 40px rgba(0,0,0,.35)";
    formulaire.style.maxHeight = "90vh";
    formulaire.style.width = "auto";
    formulaire.style.boxSizing = "border-box";
  }, true);
})();/* ==========================================
   PAYS ET MOYENS DE PAIEMENT
   ========================================== */
(function () {
  function initialiserPaiements() {
    const pays = document.getElementById("order-country");
    const paiement = document.getElementById("order-payment");

    if (!pays || !paiement) {
      console.error("Champ pays ou paiement introuvable.");
      return;
    }

    const optionsPaiement = {
      CD: [
        { value: "mpesa", label: "M-Pesa" },
        { value: "orange-money", label: "Orange Money" },
        { value: "airtel-money", label: "Airtel Money" },
        { value: "africell", label: "Africell" }
      ],
      CG: [
        { value: "mobile-money", label: "Mobile Money — à confirmer" },
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" }
      ],
      AO: [
        { value: "multicaixa", label: "Multicaixa — à confirmer" },
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" }
      ],
      CM: [
        { value: "mobile-money", label: "Mobile Money — à confirmer" },
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" }
      ],
      ZM: [
        { value: "mobile-money", label: "Mobile Money — à confirmer" },
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" }
      ],
      ZA: [
        { value: "eft", label: "Virement bancaire — à confirmer" },
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" }
      ],
      FR: [
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" },
        { value: "bank-transfer", label: "Virement bancaire — à confirmer" }
      ],
      GB: [
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" },
        { value: "bank-transfer", label: "Virement bancaire — à confirmer" }
      ],
      US: [
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" },
        { value: "bank-transfer", label: "Virement bancaire — à confirmer" }
      ],
      CN: [
        { value: "alipay", label: "Alipay — à confirmer" },
        { value: "wechat-pay", label: "WeChat Pay — à confirmer" },
        { value: "visa", label: "Visa — si disponible" },
        { value: "mastercard", label: "Mastercard — si disponible" }
      ]
    };

    function actualiserPaiements() {
      const codePays = pays.value;
      const liste = optionsPaiement[codePays] || [];

      paiement.replaceChildren();

      const premier = document.createElement("option");
      premier.value = "";
      premier.textContent = "Choisir un moyen de paiement";
      paiement.appendChild(premier);

      liste.forEach(function (option) {
        const element = document.createElement("option");
        element.value = option.value;
        element.textContent = option.label;
        paiement.appendChild(element);
      });

      if (liste.length === 0) {
        const indisponible = document.createElement("option");
        indisponible.value = "";
        indisponible.textContent =
          "Moyens de paiement à confirmer pour ce pays";
        paiement.appendChild(indisponible);
      }
    }

    pays.addEventListener("change", actualiserPaiements);
    actualiserPaiements();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialiserPaiements);
  } else {
    initialiserPaiements();
  }
})();/* CARTES DE PAIEMENT CLIQUABLES */
(function () {
  function initialiserCartesPaiement() {
    const select = document.getElementById("order-payment");
    const pays = document.getElementById("order-country");
    const conteneur = document.getElementById("payment-cards");

    if (!select || !pays || !conteneur) return;

    const logos = {
      "mpesa": { sigle: "M", couleur: "#e5232b" },
      "orange-money": { sigle: "Orange", couleur: "#f58220" },
      "airtel-money": { sigle: "airtel", couleur: "#e32636" },
      "africell": { sigle: "Africell", couleur: "#1464b4" },
      "visa": { sigle: "VISA", couleur: "#173b8e" },
      "mastercard": { sigle: "MC", couleur: "#eb5b27" },
      "alipay": { sigle: "Alipay", couleur: "#1677c8" },
      "wechat-pay": { sigle: "WeChat", couleur: "#16a05d" },
      "mobile-money": { sigle: "MM", couleur: "#1464b4" },
      "multicaixa": { sigle: "MCX", couleur: "#1464b4" },
      "eft": { sigle: "EFT", couleur: "#1464b4" },
      "bank-transfer": { sigle: "BANK", couleur: "#1464b4" }
    };

    function afficherCartes() {
      conteneur.replaceChildren();

      const options = Array.from(select.options).filter(function (option) {
        return option.value !== "";
      });

      options.forEach(function (option) {
        const carte = document.createElement("button");
        carte.type = "button";
        carte.className = "payment-card";
        carte.setAttribute("aria-pressed", "false");

        const logo = document.createElement("span");
        logo.className = "payment-logo";

        const infos = logos[option.value] || {
          sigle: "PAY",
          couleur: "#17233b"
        };

        logo.textContent = infos.sigle;
        logo.style.color = infos.couleur;

        const nom = document.createElement("span");
        nom.className = "payment-name";
        nom.textContent = option.textContent;

        carte.append(logo, nom);

        function actualiserSelection() {
          const selectionnee = select.value === option.value;
          carte.classList.toggle("selected", selectionnee);
          carte.setAttribute("aria-pressed", String(selectionnee));
        }

        carte.addEventListener("click", function () {
          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));

          conteneur.querySelectorAll(".payment-card").forEach(function (element) {
            element.classList.remove("selected");
            element.setAttribute("aria-pressed", "false");
          });

          carte.classList.add("selected");
          carte.setAttribute("aria-pressed", "true");
        });

        conteneur.appendChild(carte);
        actualiserSelection();
      });
    }

    pays.addEventListener("change", function () {
      select.value = "";
      afficherCartes();
    });

    select.addEventListener("change", afficherCartes);

    const observateur = new MutationObserver(afficherCartes);
    observateur.observe(select, { childList: true });

    afficherCartes();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialiserCartesPaiement);
  } else {
    initialiserCartesPaiement();
  }
})();
/* =====================================================
   BOUTIQUE CRI D'ESPOIR
   Langues : Français, English, 中文, हिन्दी
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    /* ================================================
       1. TRADUCTIONS
    ================================================= */

    const translations = {

        fr: {
            subtitle: "Centre Missionnaire",
            home: "Accueil",
            library: "Bibliothèque",
            youth: "Jeunesse",
            language: "Langue :",

            welcome: "Bienvenue dans notre espace",
            title: "Boutique Cri d'Espoir",
            intro: "Découvrez les articles et les produits proposés par le Centre Missionnaire Cri d'Espoir.",
            discover: "Découvrir les articles",

            catalogue: "NOTRE SÉLECTION",
            productsTitle: "Nos articles",
            productsDescription: "Consultez les articles disponibles dans notre boutique.",

            filterLabel: "Catégorie :",
            allCategories: "Toutes les catégories",
            clothing: "Vêtements",
            accessories: "Accessoires",
            others: "Autres articles",

            product1: "Article 1",
            product2: "Article 2",
            product3: "Article 3",
            product4: "Article 4",
            product5: "Article 5",
            product6: "Article 6",
            product7: "Article 7",

            productDescription: "Découvrez cet article de notre boutique.",
            viewDetails: "Voir les détails",
            backToProducts: "← Retour aux articles",

            detailTitle: "Détails de l'article",
            detailText: "Retrouvez ici les informations concernant cet article.",
            contactOrder: "Demander des informations",
            unavailable: "Les informations de cet article seront bientôt disponibles.",

            footerText: "Une communauté de foi, d'espérance et de transformation.",
            rights: "Tous droits réservés."
        },

        en: {
            subtitle: "Missionary Centre",
            home: "Home",
            library: "Library",
            youth: "Youth",
            language: "Language:",

            welcome: "Welcome to our space",
            title: "Cri d'Espoir Shop",
            intro: "Discover the items and products offered by the Cri d'Espoir Missionary Centre.",
            discover: "Discover the items",

            catalogue: "OUR SELECTION",
            productsTitle: "Our Items",
            productsDescription: "Browse the items available in our shop.",

            filterLabel: "Category:",
            allCategories: "All categories",
            clothing: "Clothing",
            accessories: "Accessories",
            others: "Other items",

            product1: "Item 1",
            product2: "Item 2",
            product3: "Item 3",
            product4: "Item 4",
            product5: "Item 5",
            product6: "Item 6",
            product7: "Item 7",

            productDescription: "Discover this item from our shop.",
            viewDetails: "View details",
            backToProducts: "← Back to items",

            detailTitle: "Item details",
            detailText: "Find information about this item here.",
            contactOrder: "Request information",
            unavailable: "Information about this item will be available soon.",

            footerText: "A community of faith, hope and transformation.",
            rights: "All rights reserved."
        },

        zh: {
            subtitle: "宣教中心",
            home: "首页",
            library: "图书馆",
            youth: "青年团契",
            language: "语言：",

            welcome: "欢迎来到我们的空间",
            title: "希望之声商店",
            intro: "欢迎了解希望之声宣教中心提供的商品和产品。",
            discover: "浏览商品",

            catalogue: "精选商品",
            productsTitle: "我们的商品",
            productsDescription: "查看商店中提供的商品。",

            filterLabel: "类别：",
            allCategories: "所有类别",
            clothing: "服装",
            accessories: "配饰",
            others: "其他商品",

            product1: "商品 1",
            product2: "商品 2",
            product3: "商品 3",
            product4: "商品 4",
            product5: "商品 5",
            product6: "商品 6",
            product7: "商品 7",

            productDescription: "了解我们商店的这件商品。",
            viewDetails: "查看详情",
            backToProducts: "← 返回商品",

            detailTitle: "商品详情",
            detailText: "您可以在这里查看该商品的信息。",
            contactOrder: "咨询商品信息",
            unavailable: "该商品的信息即将公布。",

            footerText: "一个充满信仰、希望与改变的团体。",
            rights: "版权所有。"
        },

        hi: {
            subtitle: "मिशनरी केंद्र",
            home: "मुखपृष्ठ",
            library: "पुस्तकालय",
            youth: "युवा",
            language: "भाषा:",

            welcome: "हमारे स्थान में आपका स्वागत है",
            title: "क्रि देस्प्वार दुकान",
            intro: "क्रि देस्प्वार मिशनरी केंद्र द्वारा प्रस्तुत वस्तुओं और उत्पादों को देखें।",
            discover: "वस्तुएँ देखें",

            catalogue: "हमारा चयन",
            productsTitle: "हमारी वस्तुएँ",
            productsDescription: "हमारी दुकान में उपलब्ध वस्तुओं को देखें।",

            filterLabel: "श्रेणी:",
            allCategories: "सभी श्रेणियाँ",
            clothing: "कपड़े",
            accessories: "सहायक वस्तुएँ",
            others: "अन्य वस्तुएँ",

            product1: "वस्तु 1",
            product2: "वस्तु 2",
            product3: "वस्तु 3",
            product4: "वस्तु 4",
            product5: "वस्तु 5",
            product6: "वस्तु 6",
            product7: "वस्तु 7",

            productDescription: "हमारी दुकान की इस वस्तु को देखें।",
            viewDetails: "विवरण देखें",
            backToProducts: "← वस्तुओं पर वापस जाएँ",

            detailTitle: "वस्तु का विवरण",
            detailText: "यहाँ इस वस्तु की जानकारी देखें।",
            contactOrder: "जानकारी के लिए संपर्क करें",
            unavailable: "इस वस्तु की जानकारी जल्द उपलब्ध होगी।",

            footerText: "विश्वास, आशा और परिवर्तन का समुदाय।",
            rights: "सर्वाधिकार सुरक्षित।"
        }
    };


    /* ================================================
       2. LANGUE DU SITE
       Utilise la même clé que le site principal.
    ================================================= */

    const languageSelect = document.getElementById("languageSelect");

    function getSavedLanguage() {
        const savedLanguage = localStorage.getItem("churchLanguage");

        return translations[savedLanguage] ? savedLanguage : "fr";
    }

    let currentLanguage = getSavedLanguage();


    function applyLanguage(language) {

        if (!translations[language]) {
            language = "fr";
        }

        currentLanguage = language;

        document.documentElement.lang = language;

        document.querySelectorAll("[data-i18n]").forEach(element => {

            const key = element.dataset.i18n;
            const translatedText = translations[language][key];

            if (translatedText !== undefined) {
                element.textContent = translatedText;
            }

        });

        if (languageSelect) {
            languageSelect.value = language;
        }

        localStorage.setItem("churchLanguage", language);

        updateProductDetail();
    }


    if (languageSelect) {

        languageSelect.addEventListener("change", event => {
            applyLanguage(event.target.value);
        });

    }


    /* ================================================
       3. FILTRE DES CATÉGORIES
    ================================================= */

    const categoryFilter = document.getElementById("categoryFilter");
    const productCards = document.querySelectorAll(".product-card");

    if (categoryFilter) {

        categoryFilter.addEventListener("change", () => {

            const selectedCategory = categoryFilter.value;

            productCards.forEach(card => {

                const cardCategory = card.dataset.category;

                if (
                    selectedCategory === "all" ||
                    cardCategory === selectedCategory
                ) {
                    card.style.display = "";
                } else {
                    card.style.display = "none";
                }

            });

        });

    }


    /* ================================================
       4. FICHES DES ARTICLES
    ================================================= */

    const productDetail = document.getElementById("productDetail");
    const productDetailContent = document.getElementById("productDetailContent");
    const closeProductDetail = document.getElementById("closeProductDetail");

    const productButtons = document.querySelectorAll(".view-product");

    let selectedProduct = null;

    const products = {

        1: {
            image: "../images/Boutique-1.jpeg",
            titleKey: "product1"
        },

        2: {
            image: "../images/Boutique-2.jpeg",
            titleKey: "product2"
        },

        3: {
            image: "../images/Boutique-3.jpeg",
            titleKey: "product3"
        },

        4: {
            image: "../images/Boutique-4.jpeg",
            titleKey: "product4"
        },

        5: {
            image: "../images/Boutique-5.jpeg",
            titleKey: "product5"
        },

        6: {
            image: "../images/Boutique-6.jpeg",
            titleKey: "product6"
        },

        7: {
            image: "../images/Boutique-7.jpeg",
            titleKey: "product7"
        }

    };


    function updateProductDetail() {

        if (!selectedProduct || !productDetailContent) {
            return;
        }

        const product = products[selectedProduct];
        const language = translations[currentLanguage];

        if (!product) {
            return;
        }

        productDetailContent.innerHTML = `
            <div class="detail-layout">

                <div class="detail-image">
                    <img
                        src="${product.image}"
                        alt="${language[product.titleKey]}"
                    >
                </div>

                <div class="detail-information">

                    <p class="product-category">
                        ${language.detailTitle}
                    </p>

                    <h2>${language[product.titleKey]}</h2>

                    <p>${language.detailText}</p>

                    <p>${language.unavailable}</p>

                    <a
                        class="view-product"
                        href="contact.html"
                    >
                        ${language.contactOrder}
                    </a>

                </div>

            </div>
        `;

    }


    productButtons.forEach(button => {

        button.addEventListener("click", () => {

            selectedProduct = button.dataset.product;

            updateProductDetail();

            if (productDetail) {

                productDetail.hidden = false;

                productDetail.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            }

        });

    });


    if (closeProductDetail) {

        closeProductDetail.addEventListener("click", () => {

            if (productDetail) {
                productDetail.hidden = true;
            }

            selectedProduct = null;

            document.getElementById("products").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        });

    }


    /* ================================================
       5. ANNÉE AUTOMATIQUE
    ================================================= */

    const currentYear = document.getElementById("currentYear");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    /* ================================================
       6. INITIALISATION
    ================================================= */

    applyLanguage(currentLanguage);

});
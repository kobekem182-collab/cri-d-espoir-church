/* =========================================
   CONTACT — JAVASCRIPT
   BLOC 1/2 : NAVIGATION MOBILE
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* MENU DE NAVIGATION */
    const menuToggle = document.querySelector(
        ".contact-menu-toggle"
    );

    const navigation = document.querySelector(
        ".contact-navigation"
    );

    if (menuToggle && navigation) {

        menuToggle.setAttribute("aria-expanded", "false");

        menuToggle.addEventListener("click", function () {

            const isOpen = navigation.classList.toggle("active");

            menuToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Fermer le menu" : "Ouvrir le menu"
            );

        });

        /* FERMER APRÈS UN CLIC SUR UN LIEN */
        navigation.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function () {

                navigation.classList.remove("active");

                menuToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );

            });

        });

    }

});/* =========================================
   CONTACT — JAVASCRIPT
   BLOC 2/2 : CONTACTS FLOTTANTS ET ANNÉE
========================================= */

/* MENU FLOTTANT WHATSAPP, SMS ET APPEL */

document.addEventListener("DOMContentLoaded", function () {

    const contactToggle = document.querySelector(
        ".floating-contact-toggle"
    );

    const contactPanel = document.querySelector(
        ".floating-contact-panel"
    );

    if (contactToggle && contactPanel) {

        contactPanel.hidden = true;

        contactToggle.setAttribute("aria-expanded", "false");

        contactToggle.addEventListener("click", function () {

            const isOpen = contactPanel.hidden;

            contactPanel.hidden = !isOpen;

            contactToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

        });

        /* FERMETURE EN CLIQUANT À L'EXTÉRIEUR */
        document.addEventListener("click", function (event) {

            const clickedInside =
                contactToggle.contains(event.target) ||
                contactPanel.contains(event.target);

            if (!clickedInside) {

                contactPanel.hidden = true;

                contactToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );

            }

        });

    }

    /* FERMETURE AVEC LA TOUCHE ÉCHAP */
    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            if (contactPanel) {
                contactPanel.hidden = true;
            }

            if (contactToggle) {
                contactToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );
            }

            const navigation = document.querySelector(
                ".contact-navigation"
            );

            const menuToggle = document.querySelector(
                ".contact-menu-toggle"
            );

            if (navigation) {
                navigation.classList.remove("active");
            }

            if (menuToggle) {
                menuToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );
            }

        }

    });

    /* ANNÉE AUTOMATIQUE */
    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

});
/* =====================================================
   CRI D'ESPOIR CHURCH — SYSTÈME MÉDIAS
   Fichier : pages/medias.js
   Version : 2.0
   ===================================================== */

(function () {
    "use strict";

    document.addEventListener("DOMContentLoaded", function () {
        const intro = document.getElementById("media-intro");
        const main = document.getElementById("media-main");
        const enterButton = document.getElementById("skip-media-intro");

        let introFinished = false;

        /* ==========================================
           1. ANNÉE AUTOMATIQUE DANS LE PIED DE PAGE
           ========================================== */

        const yearElements = document.querySelectorAll(
            "#media-year, [data-media-year]"
        );

        yearElements.forEach(function (element) {
            element.textContent = new Date().getFullYear();
        });

        /* ==========================================
           2. OUVRIR LA PAGE MÉDIAS
           Aucun défilement automatique
           ========================================== */

        function enterMediaPage() {
            if (introFinished) return;

            introFinished = true;

            if (!intro || !main) {
                if (intro) intro.hidden = true;
                if (main) main.hidden = false;
                return;
            }

            intro.classList.add("media-intro-exit");

            window.setTimeout(function () {
                intro.hidden = true;
                main.hidden = false;
                main.classList.add("media-page-visible");

                // Aucun défilement automatique vers une section.
                // Le visiteur choisit lui-même où cliquer.
            }, 450);
        }

        if (enterButton) {
            enterButton.addEventListener("click", enterMediaPage);
        }

        /* ==========================================
           3. NAVIGATION PAR CLIC
           ========================================== */

        document.querySelectorAll(
            '.media-page a[href^="#"], .media-navbar a[href^="#"]'
        ).forEach(function (link) {
            link.addEventListener("click", function (event) {
                const targetId = link.getAttribute("href");

                if (!targetId || targetId === "#") return;

                const target = document.querySelector(targetId);

                if (!target) return;

                event.preventDefault();

                // Ouvrir la page si le visiteur utilise un lien
                // avant que l'introduction soit terminée.
                if (!introFinished) {
                    enterMediaPage();

                    window.setTimeout(function () {
                        target.scrollIntoView({
                            behavior: "smooth",
                            block: "start"
                        });
                    }, 500);

                    return;
                }

                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            });
        });

        /* ==========================================
           4. CARTES CLIQUABLES
           Les cartes peuvent ouvrir un panneau de détails.
           ========================================== */

        document.querySelectorAll("[data-media-open]").forEach(function (card) {
            card.addEventListener("click", function (event) {
                if (event.target.closest("a, button, audio, video")) return;

                const targetSelector = card.getAttribute("data-media-open");
                if (!targetSelector) return;

                const panel = document.querySelector(targetSelector);
                if (!panel) return;

                const isOpen = !panel.hidden;

                panel.hidden = isOpen;
                card.setAttribute("aria-expanded", String(!isOpen));
            });
        });

        /* ==========================================
           5. BOUTONS POUR OUVRIR / FERMER UN CONTENU
           Utilisation :
           <button data-open-panel="#mon-panel">Ouvrir</button>
           <div id="mon-panel" hidden>...</div>
           ========================================== */

        document.querySelectorAll("[data-open-panel]").forEach(function (button) {
            button.addEventListener("click", function () {
                const selector = button.getAttribute("data-open-panel");
                const panel = selector ? document.querySelector(selector) : null;

                if (!panel) return;

                panel.hidden = false;
                button.setAttribute("aria-expanded", "true");
            });
        });

        document.querySelectorAll("[data-close-panel]").forEach(function (button) {
            button.addEventListener("click", function () {
                const selector = button.getAttribute("data-close-panel");
                const panel = selector ? document.querySelector(selector) : null;

                if (!panel) return;

                panel.hidden = true;
            });
        });

        /* ==========================================
           6. VIDÉOS : LANCEMENT UNIQUEMENT AU CLIC
           ========================================== */

        document.querySelectorAll("[data-media-video]").forEach(function (button) {
            button.addEventListener("click", function () {
                const selector = button.getAttribute("data-media-video");
                const video = selector ? document.querySelector(selector) : null;

                if (!video || video.tagName !== "VIDEO") return;

                video.hidden = false;

                const playResult = video.play();

                if (playResult && typeof playResult.catch === "function") {
                    playResult.catch(function () {
                        // Certains navigateurs peuvent bloquer la lecture.
                        // Le visiteur peut utiliser les commandes du lecteur.
                    });
                }
            });
        });

        /* ==========================================
           7. RADIO : LECTURE UNIQUEMENT AU CLIC
           ========================================== */

        document.querySelectorAll("[data-radio-player]").forEach(function (button) {
            button.addEventListener("click", function () {
                const selector = button.getAttribute("data-radio-player");
                const audio = selector ? document.querySelector(selector) : null;

                if (!audio || audio.tagName !== "AUDIO") return;

                // Arrêter les autres lecteurs audio de la page.
                document.querySelectorAll("audio").forEach(function (otherAudio) {
                    if (otherAudio !== audio) {
                        otherAudio.pause();
                    }
                });

                const playResult = audio.play();

                if (playResult && typeof playResult.catch === "function") {
                    playResult.catch(function () {
                        // La source doit être valide pour que la lecture démarre.
                    });
                }
            });
        });

        /* ==========================================
           8. ÉVITER PLUSIEURS AUDIOS EN MÊME TEMPS
           ========================================== */

        document.querySelectorAll("audio").forEach(function (audio) {
            audio.addEventListener("play", function () {
                document.querySelectorAll("audio").forEach(function (otherAudio) {
                    if (otherAudio !== audio) {
                        otherAudio.pause();
                    }
                });
            });
        });

        /* ==========================================
           9. FONCTIONS POUR L'ADMINISTRATION
           Elles permettent de définir les sources médias.
           ========================================== */

        window.CriEspoirMedias = {
            version: "2.0",

            definirSourceRadio: function (source, selector) {
                const audio = document.querySelector(
                    selector || "#radio-audio"
                );

                if (!audio || !source) return false;

                audio.pause();
                audio.src = source;
                audio.load();

                return true;
            },

            definirSourceTV: function (source, selector) {
                const video = document.querySelector(
                    selector || "#tv-video"
                );

                if (!video || !source) return false;

                video.pause();
                video.src = source;
                video.load();

                // Ne démarre pas automatiquement.
                return true;
            },

            ouvrirPanneau: function (selector) {
                const panel = document.querySelector(selector);

                if (!panel) return false;

                panel.hidden = false;
                return true;
            },

            fermerPanneau: function (selector) {
                const panel = document.querySelector(selector);

                if (!panel) return false;

                panel.hidden = true;
                return true;
            },

            entrerDansMedias: enterMediaPage
        };

        /* ==========================================
           10. RESPECTER LES PANNEAUX MASQUÉS
           ========================================== */

        document.querySelectorAll("[data-media-empty]").forEach(function (element) {
            const hasContent = element.textContent.trim().length > 0;

            if (!hasContent) {
                element.hidden = true;
            }
        });
    });
})();
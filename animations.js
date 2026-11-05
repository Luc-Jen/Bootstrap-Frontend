// Falls GSAP nicht geladen werden konnte, steht der Grund in der Browser-Konsole
if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    console.error("GSAP oder ScrollTrigger wurde nicht geladen (Internet/CDN prüfen).");
} else {
    gsap.registerPlugin(ScrollTrigger);

    // ---------- Header ----------
    // Text wird beim Scrollen grösser, wandert nach oben und blendet aus
    gsap.to(".hero-content", {
        scale: 1.6,
        yPercent: -40,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: ".app-header", start: "top top", end: "bottom top", scrub: true }
    });

    // Der Farbverlauf des Headers wandert mit
    gsap.to(".app-header", {
        backgroundPosition: "100% 100%",
        ease: "none",
        scrollTrigger: { trigger: ".app-header", start: "top top", end: "bottom top", scrub: true }
    });

    // ---------- Fortschrittsbalken ----------
    gsap.to(".scroll-progress", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 }
    });

    // ---------- Szenen: jede Funktion bekommt ihren eigenen Auftritt ----------
    // Jede Szene hat eine eigene Eintritts-Animation. Alle laufen an das Scrollen gekoppelt (scrub).
    // Der Parameter "tl" ist die Timeline der Szene, "card" die Karte darin.
    const entrances = [
        // 01 Katze: Karte klappt wie eine Klappe nach vorne (3D)
        function (tl, card) {
            tl.from(card, {
                rotationX: -100,
                transformPerspective: 900,
                transformOrigin: "50% 100%",
                scale: 0.6,
                y: 120,
                opacity: 0,
                ease: "power3.out"
            });
        },
        // 02 Bitcoin: Karte schiesst schräg von links herein, das Icon dreht sich
        function (tl, card) {
            tl.from(card, { x: "-100vw", skewX: 40, rotation: -12, opacity: 0, ease: "power3.out" })
              .from(card.querySelector(".feature-icon"), { rotation: 720, scale: 0, ease: "back.out(2)" }, 0.3);
        },
        // 03 Wetter: Inhalt öffnet sich wie ein Kreis, die Karte zoomt heran
        function (tl, card) {
            tl.from(card, { scale: 1.5, rotation: 8, opacity: 0, ease: "power2.out" })
              .from(card.querySelector(".card-body"), { clipPath: "circle(0% at 50% 50%)", ease: "none" }, 0);
        },
        // 04 Tankstellen: Karte schwingt wie eine Tür auf (Drehung um die linke Kante)
        function (tl, card) {
            tl.from(card, {
                rotationY: 95,
                transformPerspective: 1000,
                transformOrigin: "0% 50%",
                x: 150,
                opacity: 0,
                ease: "power3.out"
            });
        },
        // 05 Karte: Unschärfe löst sich auf, der Inhalt wird von links nach rechts aufgedeckt
        function (tl, card) {
            tl.from(card, { opacity: 0, filter: "blur(30px)", ease: "power1.out" })
              .from(card.querySelector(".card-body"), { clipPath: "inset(0 100% 0 0)", ease: "none" }, 0);
        }
    ];

    gsap.utils.toArray(".scene").forEach(function (scene, i) {
        const card = scene.querySelector(".feature-card");
        const number = scene.querySelector(".scene-number");

        // Die Eintritts-Animation der Szene (siehe Liste oben)
        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: scene,
                start: "top 70%",   // beginnt, wenn die Szene zu 30% im Bild ist
                end: "top 10%",     // fertig, kurz bevor sie das Fenster ausfüllt
                scrub: 1
            }
        });
        entrances[i](tl, card);

        // Danach erscheinen die Inhalte der Karte nacheinander (stagger)
        tl.from(card.querySelectorAll(".feature-icon, .card-title, .btn, form"), {
            y: 40,
            opacity: 0,
            stagger: 0.15
        }, ">-0.3");

        // Die riesige Zahl im Hintergrund bewegt sich langsamer und dreht sich (Parallax)
        gsap.set(number, { xPercent: -50 });
        gsap.fromTo(number,
            { yPercent: -20, rotation: -8 },
            {
                yPercent: -80,
                rotation: 8,
                ease: "none",
                scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", scrub: true }
            }
        );

        // Der Seitenhintergrund wechselt zur Farbe der aktuellen Szene
        ScrollTrigger.create({
            trigger: scene,
            start: "top 50%",
            end: "bottom 50%",
            onToggle: function (self) {
                if (self.isActive) {
                    gsap.to("body", { backgroundColor: scene.dataset.bg, duration: 0.6 });
                }
            }
        });
    });
}

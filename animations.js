// Falls GSAP nicht geladen werden konnte, steht der Grund in der Browser-Konsole
if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    console.error("GSAP oder ScrollTrigger wurde nicht geladen (Internet/CDN prüfen).");
} else {
    gsap.registerPlugin(ScrollTrigger);

    // 1) Karten fliegen abwechselnd von links und rechts ein, drehen sich dabei
    //    und sind direkt an die Scroll-Position gekoppelt (scrub)
    gsap.utils.toArray(".feature-card").forEach(function (card, i) {
        const fromLeft = i % 2 === 0;
        gsap.from(card, {
            x: fromLeft ? -400 : 400,      // weit von der Seite
            rotation: fromLeft ? -15 : 15, // schräg gedreht
            scale: 0.5,                    // klein
            opacity: 0,
            ease: "power2.out",
            scrollTrigger: {
                trigger: card,
                start: "top 100%",         // beginnt, sobald die Karte unten ins Bild kommt
                end: "top 55%",            // fertig, wenn sie etwa in der Mitte ist
                scrub: 1                   // folgt dem Scrollen (1 Sekunde Nachlauf)
            }
        });
    });

    // 2) Header: Text wird beim Scrollen grösser, wandert nach oben und blendet aus
    gsap.to(".hero-content", {
        scale: 1.6,
        yPercent: -40,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
            trigger: ".app-header",
            start: "top top",
            end: "bottom top",
            scrub: true
        }
    });

    // 3) Header-Hintergrund: Farbverlauf verschiebt sich beim Scrollen
    gsap.to(".app-header", {
        backgroundPosition: "100% 100%",
        ease: "none",
        scrollTrigger: {
            trigger: ".app-header",
            start: "top top",
            end: "bottom top",
            scrub: true
        }
    });

    // 4) Fortschrittsbalken oben
    gsap.to(".scroll-progress", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
            trigger: document.body,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.3
        }
    });
}

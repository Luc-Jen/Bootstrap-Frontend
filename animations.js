// GSAP: das ScrollTrigger-Plugin muss einmal registriert werden
gsap.registerPlugin(ScrollTrigger);

// 1) Karten gleiten beim Scrollen ein
// Jede Karte einzeln, damit jede erst startet, wenn man sie erreicht
gsap.utils.toArray(".feature-card").forEach(function (card) {
    gsap.from(card, {
        opacity: 0,              // Startzustand: unsichtbar ...
        y: 100,                  // ... 100px weiter unten ...
        scale: 0.9,              // ... und etwas kleiner
        duration: 0.9,           // Dauer in Sekunden
        ease: "back.out(1.4)",   // leichtes Überschwingen
        clearProps: "transform", // danach den Transform wieder entfernen
        scrollTrigger: {
            trigger: card,       // dieses Element löst die Animation aus
            start: "top 85%"     // Oberkante der Karte erreicht 85% der Fensterhöhe
        }
    });
});

// 2) Parallax: Der Header-Text wandert langsamer als die Seite und blendet aus
// scrub: true koppelt die Animation direkt an die Scroll-Position (statt einmal abzulaufen)
gsap.to(".hero-content", {
    yPercent: 40,
    opacity: 0,
    ease: "none",                // linear, damit es exakt der Scroll-Bewegung folgt
    scrollTrigger: {
        trigger: ".app-header",
        start: "top top",        // Start: Header-Oberkante am Fensterrand
        end: "bottom top",       // Ende: Header-Unterkante am Fensterrand
        scrub: true
    }
});

// 3) Fortschrittsbalken: wächst mit der Scroll-Position von 0 auf 100%
gsap.to(".scroll-progress", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: {
        trigger: document.body,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.3               // Zahl = Verzögerung in Sekunden, wirkt weicher
    }
});

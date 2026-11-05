// GSAP: das ScrollTrigger-Plugin muss einmal registriert werden
gsap.registerPlugin(ScrollTrigger);

// Jede Karte einzeln animieren, damit jede erst beim Scrollen startet
gsap.utils.toArray(".feature-card").forEach(function (card) {
    gsap.from(card, {
        opacity: 0,              // Startzustand: unsichtbar ...
        y: 60,                   // ... und 60px weiter unten
        duration: 0.8,           // Dauer in Sekunden
        ease: "power3.out",      // schnell starten, sanft abbremsen
        clearProps: "transform", // danach den Transform wieder entfernen
        scrollTrigger: {
            trigger: card,       // dieses Element löst die Animation aus
            start: "top 85%"     // wenn die Oberkante der Karte bei 85% der Fensterhöhe ist
        }
    });
});

// Falls GSAP nicht geladen werden konnte, steht der Grund in der Browser-Konsole
if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    console.error("GSAP oder ScrollTrigger wurde nicht geladen (Internet/CDN prüfen).");
} else {
    gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, SplitText);

    // =====================================================================
    // 1) HERO
    // =====================================================================

    // Titel: Zeichen fahren nacheinander von unten ein (SplitText + stagger)
    const split = SplitText.create(".hero-title", { type: "lines,chars", mask: "lines" });
    const intro = gsap.timeline({ defaults: { ease: "power4.out" } });
    intro
        .from(".hero-kicker", { y: 20, opacity: 0, duration: 0.8 })
        .from(split.chars, { yPercent: 120, duration: 1.1, stagger: 0.04 }, "-=0.5")
        .from(".hero-lead, .scroll-hint", { y: 30, opacity: 0, duration: 0.9, stagger: 0.15 }, "-=0.6")
        .from(".blob", { scale: 0, rotation: -90, duration: 1.2, stagger: 0.12, ease: "back.out(1.6)" }, 0);

    // Die Formen schweben endlos auf und ab (yoyo + repeat: -1)
    gsap.utils.toArray(".blob").forEach(function (blob, i) {
        gsap.to(blob, {
            y: gsap.utils.random(-30, 30),
            x: gsap.utils.random(-25, 25),
            rotation: gsap.utils.random(-25, 25),
            duration: gsap.utils.random(2.5, 4.5),
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
            delay: i * 0.2
        });

        // Beim Scrollen wandern sie mit unterschiedlicher Geschwindigkeit nach oben (Parallax)
        gsap.to(blob, {
            yPercent: -120 * Number(blob.dataset.speed),
            ease: "none",
            scrollTrigger: { trigger: ".app-header", start: "top top", end: "bottom top", scrub: true }
        });
    });

    // Der Text zoomt und blendet aus, während man scrollt
    gsap.to(".hero-content", {
        scale: 1.3,
        yPercent: -30,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: ".app-header", start: "top top", end: "bottom 30%", scrub: true }
    });

    // Fortschrittsbalken oben
    gsap.to(".scroll-progress", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 }
    });

    // =====================================================================
    // 2) PIPELINE: Eine Kugel rollt beim Scrollen durch eine Leitung
    // =====================================================================
    const pipeline = document.getElementById("pipeline");
    const svg = document.getElementById("pipeline-svg");
    const pipePath = document.getElementById("pipe-path");        // der Pfad, dem die Kugel folgt
    const pipeLayers = ["pipe-base", "pipe-path", "pipe-mid", "pipe-core"].map((id) => document.getElementById(id));
    const fillLayers = ["pipe-path", "pipe-mid", "pipe-core"].map((id) => document.getElementById(id));
    const ball = document.getElementById("pipe-ball");
    const scenes = gsap.utils.toArray(".scene");
    let pipeTimeline = null;

    // Pfad aus den Positionen der Szenen berechnen:
    // senkrecht neben den Karten, zwischen den Szenen wechselt die Leitung die Seite.
    function buildPath() {
        const W = pipeline.clientWidth;
        const H = pipeline.clientHeight;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

        // Handy: gerade Leitung am linken Rand
        if (window.innerWidth < 768) {
            return `M 36 0 V ${H}`;
        }

        const xRight = W * 0.8;
        const xLeft = W * 0.2;
        const R = Math.min(60, (xRight - xLeft) / 4);   // Radius der Kurven

        // Grenzen zwischen den Szenen (Mitte der Lücke)
        const borders = scenes.slice(0, -1).map((s) => s.offsetTop + s.offsetHeight);

        let d = `M ${xRight} 0`;
        let onRight = true;
        borders.forEach(function (y) {
            const from = onRight ? xRight : xLeft;
            const to = onRight ? xLeft : xRight;
            const dir = onRight ? -1 : 1;       // -1 = nach links, 1 = nach rechts
            const sweep1 = onRight ? 1 : 0;     // erste Kurve: runter -> seitwärts
            const sweep2 = onRight ? 0 : 1;     // zweite Kurve: seitwärts -> runter
            d += ` V ${y - R}`
               + ` A ${R} ${R} 0 0 ${sweep1} ${from + dir * R} ${y}`
               + ` H ${to - dir * R}`
               + ` A ${R} ${R} 0 0 ${sweep2} ${to} ${y + R}`;
            onRight = !onRight;
        });
        d += ` V ${H}`;
        return d;
    }

    function buildPipeline() {
        if (pipeTimeline) {
            pipeTimeline.scrollTrigger.kill();
            pipeTimeline.kill();
        }

        const d = buildPath();
        pipeLayers.forEach((p) => p.setAttribute("d", d));

        // Die farbige Röhre wird "gezeichnet": Strichmuster so lang wie der Pfad, dann verschieben
        const length = pipePath.getTotalLength();
        fillLayers.forEach(function (p) {
            p.style.strokeDasharray = `${length} ${length}`;
        });

        pipeTimeline = gsap.timeline({
            scrollTrigger: {
                trigger: pipeline,
                start: "top 60%",
                end: "bottom 60%",
                scrub: 0.6
            }
        });

        // Die Kugel folgt dem Pfad (MotionPath) ...
        pipeTimeline.to(ball, {
            motionPath: { path: pipePath, align: pipePath, alignOrigin: [0.5, 0.5] },
            ease: "none",
            immediateRender: true   // Kugel sitzt sofort am Anfang der Leitung
        }, 0);

        // ... und die Röhre füllt sich im gleichen Tempo
        pipeTimeline.fromTo(fillLayers,
            { strokeDashoffset: length },
            { strokeDashoffset: 0, ease: "none" },
            0
        );
    }

    buildPipeline();

    // Wenn sich die Höhe ändert (Fenstergrösse, geladene Ergebnisse), die Leitung neu berechnen
    let resizeTimer;
    new ResizeObserver(function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            buildPipeline();
            ScrollTrigger.refresh();
        }, 150);
    }).observe(pipeline);

    // =====================================================================
    // 3) SZENEN: jede Station bekommt ihren eigenen Auftritt
    // =====================================================================
    // Alle Eintritte sind ans Scrollen gekoppelt (scrub). "tl" ist die Timeline der Szene.
    const entrances = [
        // 01 Katze: Karte klappt wie eine Klappe nach vorne (3D)
        function (tl, card) {
            tl.from(card, {
                rotationX: -100, transformPerspective: 900, transformOrigin: "50% 100%",
                scale: 0.6, y: 120, opacity: 0, ease: "power3.out"
            });
        },
        // 02 Bitcoin: Karte schiesst schräg von rechts herein, das Icon dreht sich
        function (tl, card) {
            tl.from(card, { x: "100vw", skewX: -40, rotation: 12, opacity: 0, ease: "power3.out" })
              .from(card.querySelector(".feature-icon"), { rotation: 720, scale: 0, ease: "back.out(2)" }, 0.3);
        },
        // 03 Wetter: Inhalt öffnet sich wie ein Kreis, die Karte zoomt heran
        function (tl, card) {
            tl.from(card, { scale: 1.5, rotation: 8, opacity: 0, ease: "power2.out" })
              .from(card.querySelector(".card-body"), { clipPath: "circle(0% at 50% 50%)", ease: "none" }, 0);
        },
        // 04 Tankstellen: Karte schwingt wie eine Tür auf
        function (tl, card) {
            tl.from(card, {
                rotationY: 95, transformPerspective: 1000, transformOrigin: "0% 50%",
                x: 150, opacity: 0, ease: "power3.out"
            });
        },
        // 05 Karte: Unschärfe löst sich auf, Inhalt wird von links nach rechts aufgedeckt
        function (tl, card) {
            tl.from(card, { opacity: 0, filter: "blur(30px)", ease: "power1.out" })
              .from(card.querySelector(".card-body"), { clipPath: "inset(0 100% 0 0)", ease: "none" }, 0);
        }
    ];

    scenes.forEach(function (scene, i) {
        const card = scene.querySelector(".feature-card");
        const number = scene.querySelector(".scene-number");

        // Eintritts-Animation der Szene (siehe Liste oben)
        const tl = gsap.timeline({
            scrollTrigger: { trigger: scene, start: "top 70%", end: "top 10%", scrub: 1 }
        });
        entrances[i](tl, card);

        // Danach erscheinen die Inhalte der Karte nacheinander (stagger)
        tl.from(card.querySelectorAll(".feature-icon, .card-title, .btn, form"), {
            y: 40, opacity: 0, stagger: 0.15
        }, ">-0.3");

        // Die riesige Zahl bewegt sich langsamer und dreht sich (Parallax)
        gsap.set(number, { xPercent: -50 });
        gsap.fromTo(number,
            { yPercent: -20, rotation: -8 },
            {
                yPercent: -80, rotation: 8, ease: "none",
                scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", scrub: true }
            }
        );

        // Aktive Station: Die Karte leuchtet in ihrer Farbe
        ScrollTrigger.create({
            trigger: scene,
            start: "top 55%",
            end: "bottom 55%",
            onToggle: (self) => card.classList.toggle("is-active", self.isActive)
        });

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

    // Zurück oben im Header: Hintergrund wieder auf das Standard-Dunkel
    ScrollTrigger.create({
        trigger: ".app-header",
        start: "top top",
        end: "bottom 50%",
        onToggle: function (self) {
            if (self.isActive) {
                gsap.to("body", { backgroundColor: "#0e100f", duration: 0.6 });
            }
        }
    });
}

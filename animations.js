// Falls GSAP nicht geladen werden konnte, steht der Grund in der Browser-Konsole
if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    console.error("GSAP oder ScrollTrigger wurde nicht geladen (Internet/CDN prüfen).");
} else {
    gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, SplitText);

    // =====================================================================
    // HERO
    // =====================================================================

    // Titel: Zeichen fahren nacheinander von unten ein (SplitText + stagger)
    const split = SplitText.create(".hero-title", { type: "lines,chars", mask: "lines" });
    gsap.timeline({ defaults: { ease: "power4.out" } })
        .from(".hero-kicker", { y: 20, opacity: 0, duration: 0.8 })
        .from(split.chars, { yPercent: 120, duration: 1.1, stagger: 0.04 }, "-=0.5")
        .from(".hero-lead, .scroll-hint", { y: 30, opacity: 0, duration: 0.9, stagger: 0.15 }, "-=0.6")
        .from(".blob", { scale: 0, rotation: -90, duration: 1.2, stagger: 0.12, ease: "back.out(1.6)" }, 0);

    gsap.utils.toArray(".blob").forEach(function (blob, i) {
        // Die Formen schweben endlos auf und ab (yoyo + repeat: -1)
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
        // Beim Scrollen wandern sie unterschiedlich schnell nach oben (Parallax)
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
    // HILFSFUNKTIONEN
    // =====================================================================
    const scenes = gsap.utils.toArray(".scene");
    const sceneCards = scenes.map((s) => s.querySelector(".feature-card"));

    // Karte leuchtet, sobald eine Animation weit genug fortgeschritten ist
    function glow(card, from) {
        return (self) => card.classList.toggle("is-active", self.progress >= from);
    }

    // Weicher Pfad durch eine Liste von Punkten (Catmull-Rom -> kubische Kurven)
    function smoothPath(p) {
        let d = `M ${p[0].x} ${p[0].y}`;
        for (let i = 0; i < p.length - 1; i++) {
            const p0 = p[i - 1] || p[i];
            const p1 = p[i];
            const p2 = p[i + 1];
            const p3 = p[i + 2] || p2;
            d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6},`
               + ` ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}`;
        }
        return d;
    }

    // Eine Linie "zeichnen": Strichmuster so lang wie der Pfad, dann den Versatz animieren
    function prepareDraw(paths) {
        const length = paths[0].getTotalLength();
        paths.forEach((p) => { p.style.strokeDasharray = `${length} ${length}`; });
        return length;
    }

    // =====================================================================
    // 01 KATZE: Kugel rollt durch die Röhre in die Karte (MotionPath)
    // =====================================================================
    const pipeScene = scenes[0];
    const pipeCard = pipeScene.querySelector(".scene-inner");
    const pipePath = document.getElementById("pipe-path");
    const pipeLayers = ["pipe-base", "pipe-path", "pipe-mid", "pipe-core"].map((id) => document.getElementById(id));
    const pipeFill = ["pipe-path", "pipe-mid", "pipe-core"].map((id) => document.getElementById(id));
    const pipeBall = document.getElementById("pipe-ball");
    let pipeTl = null;

    function buildPipe() {
        if (pipeTl) {
            pipeTl.scrollTrigger.kill();
            pipeTl.kill();
        }
        const W = pipeScene.clientWidth;
        const H = pipeScene.clientHeight;
        document.getElementById("pipe-svg").setAttribute("viewBox", `0 0 ${W} ${H}`);

        // Ziel: Oberkante der Karte, in der Mitte der Szene
        const cardTop = pipeCard.offsetTop;
        const xStart = W < 768 ? W - 50 : W * 0.82;
        const xEnd = pipeCard.offsetLeft + pipeCard.offsetWidth / 2;
        const bendY = cardTop * 0.4;
        const R = Math.min(60, (xStart - xEnd) / 2, bendY / 2, (cardTop - bendY) / 2);

        // senkrecht runter, Kurve nach links, waagrecht, Kurve nach unten, senkrecht in die Karte
        const d = `M ${xStart} 0 V ${bendY - R}`
            + ` A ${R} ${R} 0 0 1 ${xStart - R} ${bendY}`
            + ` H ${xEnd + R}`
            + ` A ${R} ${R} 0 0 0 ${xEnd} ${bendY + R}`
            + ` V ${cardTop + 10}`;
        pipeLayers.forEach((p) => p.setAttribute("d", d));
        const length = prepareDraw(pipeFill);

        pipeTl = gsap.timeline({
            scrollTrigger: {
                trigger: pipeScene,
                start: "top 70%",
                end: `top+=${cardTop} 60%`,   // fertig, wenn die Kugel an der Karte ankommt
                scrub: 0.6,
                onUpdate: glow(sceneCards[0], 0.97)
            }
        });
        // Die Kugel folgt dem Pfad ...
        pipeTl.to(pipeBall, {
            motionPath: { path: pipePath, align: pipePath, alignOrigin: [0.5, 0.5] },
            ease: "none",
            immediateRender: true
        }, 0);
        // ... und die Röhre füllt sich im gleichen Tempo
        pipeTl.fromTo(pipeFill, { strokeDashoffset: length }, { strokeDashoffset: 0, ease: "none" }, 0);
    }
    buildPipe();

    // =====================================================================
    // 02 BITCOIN: 3D-Münze dreht sich (Pin + 3D-Rotation)
    // =====================================================================
    // Die Münze besteht aus vielen gestapelten Scheiben: das ergibt Dicke
    const coin = document.getElementById("coin");
    const LAYERS = 14;
    for (let i = 0; i < LAYERS; i++) {
        const layer = document.createElement("div");
        layer.className = "coin-layer";
        const z = (i - (LAYERS - 1) / 2) * 3;
        if (i === 0 || i === LAYERS - 1) {
            layer.classList.add("coin-face");
            layer.textContent = "₿";
        }
        // Die Rückseite wird gedreht, damit die Schrift von hinten richtig herum steht
        layer.style.transform = `translateZ(${z}px)` + (i === 0 ? " rotateY(180deg)" : "");
        coin.appendChild(layer);
    }

    // =====================================================================
    // Pin-Szenen (02 und 03) per matchMedia:
    // Auf dem Desktop bleibt die Szene stehen (pin), auf dem Handy läuft sie normal mit.
    // =====================================================================
    const mm = gsap.matchMedia();
    mm.add({ desktop: "(min-width: 992px)", mobile: "(max-width: 991.98px)" }, function (context) {
        const desktop = context.conditions.desktop;

        // ScrollTrigger-Einstellungen: gepinnt oder normal
        function trigger(scene, card, glowFrom) {
            return desktop
                ? { trigger: scene, start: "top top", end: "+=160%", pin: true, scrub: 1, onUpdate: glow(card, glowFrom) }
                : { trigger: scene, start: "top 75%", end: "bottom 50%", scrub: 1, onUpdate: glow(card, glowFrom) };
        }

        // ---- 02: Münze dreht sich viermal, wird grösser, Karte kommt dazu ----
        const coinScene = scenes[1];
        const coinCard = sceneCards[1];
        gsap.timeline({ scrollTrigger: trigger(coinScene, coinCard, 0.45) })
            .fromTo(coin, { rotationY: 0, rotationX: 15, scale: 0.4 },
                          { rotationY: 1440, rotationX: -10, scale: 1, ease: "none", duration: 3 }, 0)
            .from(coinCard, { x: desktop ? 160 : 0, y: desktop ? 0 : 60, opacity: 0, ease: "power3.out", duration: 1 }, 0.8)
            .from(coinCard.querySelectorAll(".feature-icon, .card-title, .btn"),
                  { y: 30, opacity: 0, stagger: 0.2, duration: 0.6 }, 1.3);

        // ---- 03: Windmühle dreht sich, Wolken ziehen vorbei ----
        const windScene = scenes[2];
        const windCard = sceneCards[2];
        gsap.timeline({ scrollTrigger: trigger(windScene, windCard, 0.45) })
            .to("#blades", { rotation: 1440, svgOrigin: "200 200", ease: "none", duration: 3 }, 0)
            .fromTo(".cloud", { x: -120 }, { x: 160, ease: "none", duration: 3, stagger: 0.4 }, 0)
            .from(".windmill .tower", { scaleY: 0, transformOrigin: "50% 100%", duration: 0.8, ease: "power3.out" }, 0)
            .from(windCard, { x: desktop ? 160 : 0, y: desktop ? 0 : 60, opacity: 0, ease: "power3.out", duration: 1 }, 0.8)
            .from(windCard.querySelectorAll(".feature-icon, .card-title, .btn"),
                  { y: 30, opacity: 0, stagger: 0.2, duration: 0.6 }, 1.3);
    });

    // =====================================================================
    // 04 TANKSTELLEN: horizontaler Scroll (Pin + x-Verschiebung)
    // =====================================================================
    const hScene = scenes[3];
    const track = hScene.querySelector(".hscroll-track");
    const hScroll = gsap.to(track, {
        x: () => -(track.scrollWidth - window.innerWidth),   // so weit nach links wie der Track breiter ist
        ease: "none",
        scrollTrigger: {
            trigger: hScene,
            start: "top top",
            end: () => "+=" + (track.scrollWidth - window.innerWidth),
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
            onUpdate: glow(sceneCards[3], 0.35)
        }
    });

    // Der riesige Titel bewegt sich langsamer als das Panel (Parallax innerhalb der horizontalen Bewegung)
    gsap.to(".giant", {
        x: 300,
        ease: "none",
        scrollTrigger: {
            trigger: ".hpanel-1",
            containerAnimation: hScroll,   // misst die Position innerhalb der horizontalen Animation
            start: "left left",
            end: "right left",
            scrub: true
        }
    });

    // Text im dritten Panel erscheint, sobald das Panel ins Bild kommt
    gsap.from(".hpanel-3 .reveal", {
        y: 80,
        opacity: 0,
        stagger: 0.2,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
            trigger: ".hpanel-3",
            containerAnimation: hScroll,
            start: "left 70%",
            toggleActions: "play none none reverse"
        }
    });

    // =====================================================================
    // 05 KARTE: Papierflieger fliegt eine Schleife und landet bei der Karte
    // =====================================================================
    const planeScene = scenes[4];
    const planeCard = planeScene.querySelector(".scene-inner");
    const planeEl = document.getElementById("plane");
    const planePath = document.getElementById("plane-trail");
    let planeTl = null;

    function buildPlane() {
        if (planeTl) {
            planeTl.scrollTrigger.kill();
            planeTl.kill();
        }
        const W = planeScene.clientWidth;
        const cardTop = planeCard.offsetTop;
        document.getElementById("plane-svg").setAttribute("viewBox", `0 0 ${W} ${planeScene.clientHeight}`);

        // Punkte der Flugbahn (als Anteil von Breite und Höhe bis zur Karte): Anflug, Schleife, Landung
        const pts = [
            [-0.06, 0.04], [0.20, 0.02], [0.50, 0.08], [0.78, 0.16],      // von links oben nach rechts
            [0.92, 0.26], [0.84, 0.36], [0.70, 0.32], [0.72, 0.22],       // Schleife
            [0.55, 0.30], [0.30, 0.42], [0.14, 0.58], [0.30, 0.72],       // zurück nach links
            [0.50, 0.86], [0.50, 0.97]                                    // Landeanflug auf die Karte
        ].map(([fx, fy]) => ({ x: fx * W, y: fy * cardTop }));

        planePath.setAttribute("d", smoothPath(pts));
        const length = prepareDraw([planePath]);

        planeTl = gsap.timeline({
            scrollTrigger: {
                trigger: planeScene,
                start: "top 70%",
                end: `top+=${cardTop} 60%`,
                scrub: 0.8,
                onUpdate: glow(sceneCards[4], 0.97)
            }
        });
        // Der Flieger folgt dem Pfad und dreht sich in Flugrichtung (autoRotate)
        planeTl.to(planeEl, {
            motionPath: { path: planePath, align: planePath, alignOrigin: [0.5, 0.5], autoRotate: true },
            ease: "none",
            immediateRender: true
        }, 0);
        // Die Spur hinter dem Flieger wird gezeichnet
        planeTl.fromTo(planePath, { strokeDashoffset: length }, { strokeDashoffset: 0, ease: "none" }, 0);
    }
    buildPlane();

    // Karten der Szenen 01 und 05 kommen von unten
    [sceneCards[0], sceneCards[4]].forEach(function (card) {
        gsap.from(card, {
            y: 80, opacity: 0, ease: "power3.out",
            scrollTrigger: { trigger: card, start: "top 95%", end: "top 70%", scrub: 1 }
        });
    });

    // =====================================================================
    // FÜR ALLE SZENEN: Hintergrundfarbe und Hintergrundzahl
    // =====================================================================
    scenes.forEach(function (scene) {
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

        // Die riesige Zahl bewegt sich langsamer und dreht sich (Parallax)
        const number = scene.querySelector(".scene-number");
        if (number) {
            gsap.set(number, { xPercent: -50 });
            gsap.fromTo(number,
                { yPercent: -20, rotation: -8 },
                {
                    yPercent: -80, rotation: 8, ease: "none",
                    scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", scrub: true }
                }
            );
        }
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

    // Wenn sich die Grösse ändert (Fenster, geladene Ergebnisse), Pfade neu berechnen
    let resizeTimer;
    const observer = new ResizeObserver(function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            buildPipe();
            buildPlane();
            ScrollTrigger.refresh();
        }, 200);
    });
    observer.observe(pipeScene);
    observer.observe(planeScene);

    // Nach dem vollständigen Laden (Schriften, Bilder) alle Positionen neu messen
    window.addEventListener("load", () => ScrollTrigger.refresh());
}

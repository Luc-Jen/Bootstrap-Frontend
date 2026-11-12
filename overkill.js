// ADHS-MODUS (absichtlich viel zu viel). Oben rechts: Normal / ADHS.
// "Normal" = der schöne Stand ohne jeden dieser Effekte. Rückweg auf den Stand ohne Schalter: git switch main
(function () {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
        return;
    }

    const buttons = Array.from(document.querySelectorAll(".mode-btn"));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;
    const STORAGE_KEY = "mode";
    const MODES = ["normal", "adhs"];

    // ---------- Inhalte des ADHS-Modus ----------
    const ADHS_EMOJIS = ["🐱", "₿", "⚡", "☁️", "🗺️", "✈️", "🔥", "✨", "🎉", "💥", "🌀", "🤯", "🍕", "👀", "🦄", "💫"];
    const ADHS_WORDS = ["WOW!", "KRASS!", "ZU VIEL!", "BOOM!", "SCROLL WEITER!!!", "UFF!", "ÜBERTRIEBEN!", "NOCH MEHR!", "LOS LOS LOS!", "HÄ?!", "OHA!"];
    const FLYERS = ["🐿️", "🦄", "🛸", "📱", "🍕", "👀", "🦋", "🚀", "🐸", "🧲"];
    const BUBBLES = ["Ooh, was ist das?!", "Eichhörnchen!", "Wo war ich?", "Moment, was?", "Schau mal da!", "Ach ja, genau… oder?", "Neues Tab? 👀"];
    const PINGS = ["Ping! Hast du das gesehen?", "Neue Katzenbilder verfügbar 🐱", "Du wolltest doch noch was machen…", "47 ungelesene Nachrichten", "Bitcoin ist gerade gestiegen!!!", "Psst. Schau mal nach oben."];


    const rand = gsap.utils.random;
    const pick = (list) => list[Math.floor(Math.random() * list.length)];

    let current = "normal";
    let cleanups = [];
    let emojis = ADHS_EMOJIS;
    let words = ADHS_WORDS;
    const later = (fn) => cleanups.push(fn);

    // Element erzeugen; mit track = true wird es beim Ausschalten entfernt
    function make(tag, className, text, track, parent) {
        const el = document.createElement(tag);
        el.className = className;
        if (text) {
            el.textContent = text;
        }
        (parent || document.body).appendChild(el);
        if (track) {
            later(() => el.remove());
        }
        return el;
    }

    // ------------------------------------------------------------------
    // Gemeinsame Bausteine
    // ------------------------------------------------------------------
    function burst(x, y, count) {
        for (let i = 0; i < count; i++) {
            const p = make("div", "particle", pick(emojis));
            gsap.fromTo(p,
                { x: x, y: y, scale: 0, opacity: 1 },
                {
                    x: x + rand(-420, 420),
                    y: y + rand(-400, 260),
                    rotation: rand(-900, 900),
                    scale: rand(0.8, 2.8),
                    opacity: 0,
                    duration: rand(1, 2.4),
                    ease: "power3.out",
                    onComplete: () => p.remove()
                }
            );
        }
        const ring = make("div", "ring");
        gsap.fromTo(ring, { x: x, y: y, scale: 0, opacity: 1 },
            { scale: 9, opacity: 0, duration: 1, ease: "power2.out", onComplete: () => ring.remove() });
    }

    function toast(text) {
        const t = make("div", "toast", text || pick(words));
        t.style.left = rand(5, 55) + "vw";
        t.style.top = rand(15, 65) + "vh";
        gsap.timeline({ onComplete: () => t.remove() })
            .from(t, { scale: 0, rotation: rand(-40, 40), duration: 0.5, ease: "back.out(3)" })
            .to(t, { y: -90, opacity: 0, duration: 0.7, delay: 0.6, ease: "power2.in" });
    }

    // Wird aufgerufen, sobald eine Karte zu leuchten beginnt
    function watchCards(onActivate) {
        document.querySelectorAll(".feature-card").forEach(function (card, index) {
            let wasActive = card.classList.contains("is-active");
            const observer = new MutationObserver(function () {
                const isActive = card.classList.contains("is-active");
                if (isActive && !wasActive) {
                    onActivate(card, index);
                }
                wasActive = isActive;
            });
            observer.observe(card, { attributes: true, attributeFilter: ["class"] });
            later(() => {
                observer.disconnect();
                card.classList.remove("shake");
            });
        });
    }

    function shake(card) {
        card.classList.add("shake");
        setTimeout(() => card.classList.remove("shake"), 650);
    }

    // Emoji-Regen
    function startRain(count) {
        const rain = make("div", "rain", "", true);
        const tweens = [];
        for (let i = 0; i < count; i++) {
            const item = document.createElement("span");
            item.className = "rain-item";
            item.textContent = pick(emojis);
            item.style.left = rand(0, 100) + "vw";
            item.style.fontSize = rand(22, 90) + "px";
            rain.appendChild(item);
            tweens.push(
                gsap.fromTo(item,
                    { y: "-15vh", rotation: rand(-90, 90) },
                    { y: "115vh", rotation: "+=" + rand(-720, 720), duration: rand(3, 7), delay: rand(0, 5), repeat: -1, ease: "none" }
                ),
                gsap.to(item, { x: rand(-90, 90), duration: rand(0.8, 2), yoyo: true, repeat: -1, ease: "sine.inOut" })
            );
        }
        later(() => tweens.forEach((t) => t.kill()));
    }

    // Laufband (waagrecht oder senkrecht)
    function band(list, className, text, duration, vertical) {
        const el = make("div", "band " + className, "", true);
        const track = document.createElement("span");
        track.className = "band-track";
        const unit = (text + " &nbsp;&bull;&nbsp; ").repeat(10);
        track.innerHTML = unit + unit;
        el.appendChild(track);
        const tween = gsap.to(track, vertical
            ? { yPercent: -50, duration: duration, ease: "none", repeat: -1 }
            : { xPercent: -50, duration: duration, ease: "none", repeat: -1 });
        list.push(tween);
        later(() => tween.kill());
        return tween;
    }

    // Zähler unten links mit Meilensteinen
    function scrollCounter(signal, label, step) {
        const counter = make("div", "counter", "", true);
        let last = Math.floor(window.scrollY / step);
        const update = function () {
            const y = Math.round(window.scrollY);
            counter.textContent = label(y.toLocaleString("de-CH"));
            const milestone = Math.floor(y / step);
            if (milestone > last) {
                burst(innerWidth / 2, innerHeight / 2, 60);
                toast(`${milestone * step} PX!!! 🎉`);
            }
            last = milestone;
        };
        update();
        window.addEventListener("scroll", update, { passive: true, signal: signal });
    }

    // Blinkender Tab-Titel
    function cycleTitle(icons) {
        const base = document.title;
        let i = 0;
        const timer = setInterval(function () {
            document.title = icons[i++ % icons.length] + " " + base + " " + icons[(i + 2) % icons.length];
        }, 450);
        later(() => {
            clearInterval(timer);
            document.title = base;
        });
    }

    // Maus-Schweif
    function mouseTracker(signal) {
        const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
        window.addEventListener("mousemove", function (e) {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        }, { signal: signal });
        return mouse;
    }

    // ------------------------------------------------------------------
    // ADHS-Modus
    // ------------------------------------------------------------------
    function enableAdhs() {
        current = "adhs";
        emojis = ADHS_EMOJIS;
        words = ADHS_WORDS;
        document.documentElement.classList.add("adhs");
        const ac = new AbortController();
        const opts = { signal: ac.signal };
        later(() => ac.abort());
        later(() => document.documentElement.classList.remove("adhs"));

        // Regenbogen: --hue läuft endlos von 0 auf 360
        const hue = gsap.to(document.documentElement, { "--hue": 360, duration: 3, ease: "none", repeat: -1 });
        later(() => {
            hue.kill();
            gsap.set(document.documentElement, { "--hue": 0 });
        });

        startRain(small ? 24 : 80);

        // Maus-Schweif: 28 Punkte + Funken
        const mouse = mouseTracker(ac.signal);
        let lastSpark = 0;
        window.addEventListener("mousemove", function (e) {
            const now = performance.now();
            if (now - lastSpark > 90) {
                lastSpark = now;
                const s = make("div", "particle", pick(["✨", "⭐", "💫", "🔥"]));
                gsap.fromTo(s, { x: e.clientX, y: e.clientY, scale: 1, opacity: 1 },
                    { x: e.clientX + rand(-30, 30), y: e.clientY + rand(30, 120), rotation: rand(-180, 180), scale: 0.3, opacity: 0,
                      duration: 0.8, ease: "power1.in", onComplete: () => s.remove() });
            }
        }, opts);
        const dots = [];
        for (let i = 0; i < 28; i++) {
            const size = 30 - i * 0.9;
            const dot = make("div", "trail-dot", "", true);
            dot.style.width = dot.style.height = size + "px";
            dot.style.background = `hsl(${(i * 14) % 360} 100% 70%)`;
            dots.push({ el: dot, x: mouse.x, y: mouse.y, size: size });
        }
        const follow = function () {
            let px = mouse.x;
            let py = mouse.y;
            dots.forEach(function (d) {
                d.x += (px - d.x) * 0.38;
                d.y += (py - d.y) * 0.38;
                gsap.set(d.el, { x: d.x - d.size / 2, y: d.y - d.size / 2 });
                px = d.x;
                py = d.y;
            });
        };
        gsap.ticker.add(follow);
        later(() => gsap.ticker.remove(follow));

        // Laufbänder
        const bandTweens = [];
        band(bandTweens, "band-top", "Zu viel! Noch mehr! Scroll weiter! Boom!", 12);
        band(bandTweens, "band-bottom", "Katze ⚡ Bitcoin ⚡ Wetter ⚡ Strom ⚡ Karte ⚡", 8);
        if (!small) {
            band(bandTweens, "band-side", "Fokus? ⚡ Welcher Fokus? ⚡ Oh, was ist das? ⚡", 14, true);
        }

        // Scrolltempo: Seite verzerrt sich, Bänder rasen
        const skewTargets = ".scene-inner, .coin-stage, .windmill, .giant, .giant-sm, .scene-number";
        const velocityTrigger = ScrollTrigger.create({
            onUpdate: function (self) {
                const v = self.getVelocity();
                gsap.to(skewTargets, {
                    skewY: gsap.utils.clamp(-28, 28, v / -60),
                    skewX: gsap.utils.clamp(-10, 10, v / 200),
                    duration: 0.12,
                    overwrite: "auto"
                });
                bandTweens.forEach(function (t, i) {
                    t.timeScale(gsap.utils.clamp(-12, 12, (i % 2 ? -1 : 1) * (1 + v / 100)));
                });
            }
        });
        const settle = function () {
            gsap.to(skewTargets, { skewY: 0, skewX: 0, duration: 1.1, ease: "elastic.out(1, 0.3)", overwrite: "auto" });
            bandTweens.forEach((t, i) => gsap.to(t, { timeScale: i % 2 ? -1 : 1, duration: 1.2 }));
        };
        ScrollTrigger.addEventListener("scrollEnd", settle);
        later(() => {
            velocityTrigger.kill();
            ScrollTrigger.removeEventListener("scrollEnd", settle);
            gsap.killTweensOf(skewTargets);
            gsap.set(skewTargets, { skewY: 0, skewX: 0 });
        });

        // Feuerwerk, wenn eine Karte aktiv wird
        watchCards(function (card) {
            const r = card.getBoundingClientRect();
            burst(r.left + r.width / 2, r.top + r.height / 2, small ? 20 : 60);
            toast();
            shake(card);
        });

        // Klicks: überall Konfetti, Buttons wippen und lassen die Karte beben
        document.addEventListener("mouseover", function (e) {
            const b = e.target.closest(".btn");
            if (b && !b.contains(e.relatedTarget)) {
                gsap.to(b, { scale: 1.12, rotation: rand(-6, 6), duration: 0.6, ease: "elastic.out(1, 0.3)", overwrite: "auto" });
            }
        }, opts);
        document.addEventListener("mouseout", function (e) {
            const b = e.target.closest(".btn");
            if (b && !b.contains(e.relatedTarget)) {
                gsap.to(b, { scale: 1, rotation: 0, duration: 0.5, ease: "elastic.out(1, 0.5)", overwrite: "auto" });
            }
        }, opts);
        document.addEventListener("click", function (e) {
            if (e.target.closest(".mode-toggle")) {
                return;
            }
            const b = e.target.closest(".btn");
            burst(e.clientX, e.clientY, b ? 40 : 14);
            if (b && b.closest(".feature-card")) {
                shake(b.closest(".feature-card"));
            }
        }, opts);
        later(() => gsap.set(".btn", { scale: 1, rotation: 0 }));

        // Titel-Buchstaben hüpfen
        document.querySelector(".hero-title").addEventListener("mouseover", function (e) {
            const t = e.target;
            if (t.children.length === 0 && t.textContent.trim().length === 1) {
                gsap.fromTo(t, { y: 0 },
                    { y: -60, rotation: rand(-35, 35), duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out", overwrite: "auto" });
            }
        }, opts);

        // Icons drehen sich, Karten wackeln, Kartentitel machen die Welle
        const spin = gsap.to(".feature-icon", { rotation: 360, duration: 2, ease: "none", repeat: -1 });
        const wobbles = gsap.utils.toArray(".feature-card .card-body").map(function (body, i) {
            return gsap.to(body, { rotation: rand(-1.5, 1.5), y: rand(-8, 8), duration: rand(0.8, 1.6), yoyo: true, repeat: -1, ease: "sine.inOut", delay: i * 0.1 });
        });
        const titleSplits = gsap.utils.toArray(".card-title").map((el) => SplitText.create(el, { type: "chars" }));
        const waves = titleSplits.map((s) => gsap.to(s.chars, { y: -10, duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.06 }));
        later(() => {
            spin.kill();
            gsap.set(".feature-icon", { rotation: 0 });
            wobbles.forEach((w) => {
                w.kill();
                gsap.set(w.targets(), { rotation: 0, y: 0 });
            });
            waves.forEach((w) => w.kill());
            titleSplits.forEach((s) => s.revert());
        });

        // Störenfriede und Benachrichtigungen
        let flyerTimer;
        function flyer() {
            if (ac.signal.aborted) {
                return;
            }
            const holder = make("div", "flyer");
            holder.innerHTML = `<span class="flyer-emoji">${pick(FLYERS)}</span>` + (Math.random() < 0.6 ? `<span class="flyer-bubble">${pick(BUBBLES)}</span>` : "");
            const fromLeft = Math.random() < 0.5;
            const y = rand(10, innerHeight - 120);
            gsap.fromTo(holder,
                { x: fromLeft ? -200 : innerWidth + 200, y: y, rotation: 0 },
                { x: fromLeft ? innerWidth + 200 : -200, y: y + rand(-200, 200), rotation: rand(-540, 540), duration: rand(2.5, 4.5), ease: "none", onComplete: () => holder.remove() });
            flyerTimer = setTimeout(flyer, rand(2200, 4500));
        }
        flyerTimer = setTimeout(flyer, 1200);
        later(() => clearTimeout(flyerTimer));

        let pingTimer;
        function ping() {
            if (ac.signal.aborted) {
                return;
            }
            const n = make("div", "ping", "🔔 " + pick(PINGS));
            gsap.timeline({ onComplete: () => n.remove() })
                .from(n, { xPercent: 120, rotation: 8, duration: 0.6, ease: "back.out(2)" })
                .to(n, { rotation: -3, duration: 0.08, yoyo: true, repeat: 7 })
                .to(n, { xPercent: 130, duration: 0.5, delay: 1.2, ease: "power2.in" });
            pingTimer = setTimeout(ping, rand(4500, 8000));
        }
        pingTimer = setTimeout(ping, 3000);
        later(() => clearTimeout(pingTimer));

        scrollCounter(ac.signal, (y) => `👉 ${y} px gescrollt!!!`, 1500);
        cycleTitle(["🐱", "⚡", "₿", "🌤️", "🗺️", "✈️"]);

        burst(innerWidth / 2, innerHeight / 3, 80);
        toast("ADHS-MODUS AN!!!");
    }

    // ------------------------------------------------------------------
    // Umschalten
    // ------------------------------------------------------------------
    function disable() {
        cleanups.reverse().forEach((fn) => fn());
        cleanups = [];
        document.querySelectorAll(".particle, .ring, .toast, .flyer, .ping").forEach((el) => el.remove());
        current = "normal";
    }

    function setMode(mode, save) {
        if (!MODES.includes(mode)) {
            mode = "normal";
        }
        disable();
        buttons.forEach(function (b) {
            const on = b.dataset.mode === mode;
            b.classList.toggle("is-on", on);
            b.setAttribute("aria-pressed", String(on));
        });
        if (mode === "adhs") {
            enableAdhs();
        }
        if (save) {
            try {
                localStorage.setItem(STORAGE_KEY, mode);
            } catch (e) { /* Speichern nicht möglich: kein Problem */ }
        }
    }

    buttons.forEach(function (b) {
        b.addEventListener("click", () => setMode(b.dataset.mode, true));
    });

    if (reduceMotion) {
        // Bewegung ist im System abgeschaltet: die Spass-Modi bleiben aus
        buttons.filter((b) => b.dataset.mode !== "normal").forEach(function (b) {
            b.disabled = true;
            b.title = "Im Betriebssystem ist Bewegung reduzieren aktiviert";
        });
        setMode("normal", false);
        return;
    }

    let saved = "normal";
    try {
        saved = localStorage.getItem(STORAGE_KEY) || "normal";
    } catch (e) { /* ignorieren */ }
    setMode(saved, false);
})();

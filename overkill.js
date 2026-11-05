// ADHS-MODUS (absichtlich viel zu viel). Oben rechts lässt er sich ein- und ausschalten.
// "Normal" = der schöne Stand ohne jeden dieser Effekte. Rückweg auf den Stand ohne Schalter: git switch main
(function () {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
        return;
    }

    const buttons = Array.from(document.querySelectorAll(".mode-btn"));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;
    const STORAGE_KEY = "mode";

    const EMOJIS = ["🐱", "₿", "⚡", "☁️", "🗺️", "✈️", "🔥", "✨", "🎉", "💥", "🌀", "🤯", "🍕", "👀", "🦄", "💫"];
    const FLYERS = ["🐿️", "🦄", "🛸", "📱", "🍕", "👀", "🦋", "🚀", "🐸", "🧲"];
    const BUBBLES = ["Ooh, was ist das?!", "Eichhörnchen!", "Wo war ich?", "Moment, was?", "Schau mal da!", "Ach ja, genau… oder?", "Neues Tab? 👀"];
    const PINGS = ["Ping! Hast du das gesehen?", "Neue Katzenbilder verfügbar 🐱", "Du wolltest doch noch was machen…", "47 ungelesene Nachrichten", "Bitcoin ist gerade gestiegen!!!", "Psst. Schau mal nach oben."];
    const WORDS = ["WOW!", "KRASS!", "ZU VIEL!", "BOOM!", "SCROLL WEITER!!!", "UFF!", "ÜBERTRIEBEN!", "NOCH MEHR!", "LOS LOS LOS!", "HÄ?!", "OHA!"];

    const rand = gsap.utils.random;
    const pick = (list) => list[Math.floor(Math.random() * list.length)];

    let active = false;
    let cleanups = [];
    const later = (fn) => cleanups.push(fn);

    // Element erzeugen; mit track = true wird es beim Ausschalten entfernt
    function make(tag, className, text, track) {
        const el = document.createElement(tag);
        el.className = className;
        if (text) {
            el.textContent = text;
        }
        document.body.appendChild(el);
        if (track) {
            later(() => el.remove());
        }
        return el;
    }

    // ------------------------------------------------------------------
    // Effekte, die nur im ADHS-Modus laufen
    // ------------------------------------------------------------------
    function burst(x, y, count) {
        for (let i = 0; i < count; i++) {
            const p = make("div", "particle", pick(EMOJIS));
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
        const t = make("div", "toast", text || pick(WORDS));
        t.style.left = rand(5, 55) + "vw";
        t.style.top = rand(15, 65) + "vh";
        gsap.timeline({ onComplete: () => t.remove() })
            .from(t, { scale: 0, rotation: rand(-40, 40), duration: 0.5, ease: "back.out(3)" })
            .to(t, { y: -90, opacity: 0, duration: 0.7, delay: 0.6, ease: "power2.in" });
    }

    function enable() {
        if (active) {
            return;
        }
        active = true;
        document.documentElement.classList.add("adhs");
        const ac = new AbortController();      // alle Event-Listener hängen an diesem Signal
        const opts = { signal: ac.signal };
        later(() => ac.abort());
        later(() => document.documentElement.classList.remove("adhs"));

        // ---------- 1) Regenbogen: --hue läuft endlos von 0 auf 360 (jetzt schneller) ----------
        const hue = gsap.to(document.documentElement, { "--hue": 360, duration: 3, ease: "none", repeat: -1 });
        later(() => {
            hue.kill();
            gsap.set(document.documentElement, { "--hue": 0 });
        });

        // ---------- 2) Emoji-Regen: viel mehr, grösser, schneller ----------
        const rain = make("div", "rain", "", true);
        const rainTweens = [];
        for (let i = 0; i < (small ? 24 : 80); i++) {
            const item = document.createElement("span");
            item.className = "rain-item";
            item.textContent = pick(EMOJIS);
            item.style.left = rand(0, 100) + "vw";
            item.style.fontSize = rand(22, 90) + "px";
            rain.appendChild(item);
            rainTweens.push(
                gsap.fromTo(item,
                    { y: "-15vh", rotation: rand(-90, 90) },
                    { y: "115vh", rotation: "+=" + rand(-720, 720), duration: rand(3, 7), delay: rand(0, 5), repeat: -1, ease: "none" }
                ),
                gsap.to(item, { x: rand(-90, 90), duration: rand(0.8, 2), yoyo: true, repeat: -1, ease: "sine.inOut" })
            );
        }
        later(() => rainTweens.forEach((t) => t.kill()));

        // ---------- 3) Maus-Schweif: 28 Punkte + Funken ----------
        const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
        let lastSpark = 0;
        window.addEventListener("mousemove", function (e) {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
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

        // ---------- 4) Laufbänder: oben, unten und seitlich ----------
        const bandTweens = [];
        function band(className, text, duration, vertical) {
            const el = make("div", "band " + className, "", true);
            const track = document.createElement("span");
            track.className = "band-track";
            const unit = (text + " &nbsp;&bull;&nbsp; ").repeat(10);
            track.innerHTML = unit + unit;
            el.appendChild(track);
            const tween = gsap.to(track, vertical
                ? { yPercent: -50, duration: duration, ease: "none", repeat: -1 }
                : { xPercent: -50, duration: duration, ease: "none", repeat: -1 });
            bandTweens.push(tween);
            return tween;
        }
        band("band-top", "Zu viel! Noch mehr! Scroll weiter! Boom!", 12);
        band("band-bottom", "Katze ⚡ Bitcoin ⚡ Wetter ⚡ Strom ⚡ Karte ⚡", 8);
        if (!small) {
            band("band-side", "Fokus? ⚡ Welcher Fokus? ⚡ Oh, was ist das? ⚡", 14, true);
        }
        later(() => bandTweens.forEach((t) => t.kill()));

        // ---------- 5) Scrolltempo: Seite verzerrt sich stärker, Bänder rasen ----------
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

        // ---------- 6) Feuerwerk, wenn eine Karte aktiv wird ----------
        document.querySelectorAll(".feature-card").forEach(function (card) {
            let wasActive = card.classList.contains("is-active");
            const observer = new MutationObserver(function () {
                const isActive = card.classList.contains("is-active");
                if (isActive && !wasActive) {
                    const r = card.getBoundingClientRect();
                    burst(r.left + r.width / 2, r.top + r.height / 2, small ? 20 : 60);
                    toast();
                    card.classList.add("shake");
                    setTimeout(() => card.classList.remove("shake"), 650);
                }
                wasActive = isActive;
            });
            observer.observe(card, { attributes: true, attributeFilter: ["class"] });
            later(() => {
                observer.disconnect();
                card.classList.remove("shake");
            });
        });

        // ---------- 7) Klicks: überall Konfetti, Buttons wippen und lassen die Karte beben ----------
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
            const card = b && b.closest(".feature-card");
            if (card) {
                card.classList.add("shake");
                setTimeout(() => card.classList.remove("shake"), 650);
            }
        }, opts);
        later(() => gsap.set(".btn", { scale: 1, rotation: 0 }));

        // ---------- 8) Titel-Buchstaben hüpfen, wenn man drüberfährt ----------
        const heroTitle = document.querySelector(".hero-title");
        heroTitle.addEventListener("mouseover", function (e) {
            const t = e.target;
            if (t.children.length === 0 && t.textContent.trim().length === 1) {
                gsap.fromTo(t, { y: 0 },
                    { y: -60, rotation: rand(-35, 35), duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out", overwrite: "auto" });
            }
        }, opts);

        // ---------- 9) Icons drehen sich, Karten wackeln, Kartentitel machen die Welle ----------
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

        // ---------- 10) Störenfriede: Dinge fliegen durchs Bild und Benachrichtigungen poppen auf ----------
        let flyerTimer;
        function flyer() {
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
            const n = make("div", "ping", "🔔 " + pick(PINGS));
            gsap.timeline({ onComplete: () => n.remove() })
                .from(n, { xPercent: 120, rotation: 8, duration: 0.6, ease: "back.out(2)" })
                .to(n, { rotation: -3, duration: 0.08, yoyo: true, repeat: 7 })
                .to(n, { xPercent: 130, duration: 0.5, delay: 1.2, ease: "power2.in" });
            pingTimer = setTimeout(ping, rand(4500, 8000));
        }
        pingTimer = setTimeout(ping, 3000);
        later(() => clearTimeout(pingTimer));

        // ---------- 11) Scroll-Zähler mit Meilensteinen und blinkender Tabs-Titel ----------
        const counter = make("div", "counter", "👉 0 px gescrollt!!!", true);
        let lastMilestone = Math.floor(window.scrollY / 1500);
        window.addEventListener("scroll", function () {
            const y = Math.round(window.scrollY);
            counter.textContent = `👉 ${y.toLocaleString("de-CH")} px gescrollt!!!`;
            const milestone = Math.floor(y / 1500);
            if (milestone > lastMilestone) {
                burst(innerWidth / 2, innerHeight / 2, 70);
                toast(`${milestone * 1500} PX!!! 🎉`);
            }
            lastMilestone = milestone;
        }, { passive: true, signal: ac.signal });

        const baseTitle = document.title;
        const icons = ["🐱", "⚡", "₿", "🌤️", "🗺️", "✈️"];
        let ti = 0;
        const titleTimer = setInterval(() => {
            document.title = icons[ti++ % icons.length] + " " + baseTitle + " " + icons[(ti + 2) % icons.length];
        }, 450);
        later(() => {
            clearInterval(titleTimer);
            document.title = baseTitle;
        });

        // Begrüssung
        burst(innerWidth / 2, innerHeight / 3, 80);
        toast("ADHS-MODUS AN!!!");
    }

    function disable() {
        if (!active) {
            return;
        }
        active = false;
        cleanups.reverse().forEach((fn) => fn());
        cleanups = [];
        document.querySelectorAll(".particle, .ring, .toast, .flyer, .ping").forEach((el) => el.remove());
    }

    // ------------------------------------------------------------------
    // Schalter oben rechts
    // ------------------------------------------------------------------
    function setMode(mode, save) {
        buttons.forEach(function (b) {
            const on = b.dataset.mode === mode;
            b.classList.toggle("is-on", on);
            b.setAttribute("aria-pressed", String(on));
        });
        if (mode === "adhs") {
            enable();
        } else {
            disable();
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
        // Bewegung ist im System abgeschaltet: der Chaos-Modus bleibt aus
        const adhsButton = buttons.find((b) => b.dataset.mode === "adhs");
        if (adhsButton) {
            adhsButton.disabled = true;
            adhsButton.title = "Im Betriebssystem ist Bewegung reduzieren aktiviert";
        }
        setMode("normal", false);
        return;
    }

    let saved = "normal";
    try {
        saved = localStorage.getItem(STORAGE_KEY) || "normal";
    } catch (e) { /* ignorieren */ }
    setMode(saved === "adhs" ? "adhs" : "normal", false);
})();

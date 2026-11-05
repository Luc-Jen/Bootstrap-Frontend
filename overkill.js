// OVERKILL-MODUS: absichtlich viel zu viel. Rückweg: git switch main
(function () {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
        return;
    }
    // Wer Bewegung im Betriebssystem abgeschaltet hat, bekommt den Spass nicht
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    const small = window.innerWidth < 768;
    const EMOJIS = ["🐱", "₿", "⚡", "☁️", "🗺️", "✈️", "🔥", "✨", "🎉", "💥", "🌀", "🤯"];
    const rand = gsap.utils.random;
    const pick = () => EMOJIS[Math.floor(Math.random() * EMOJIS.length)];

    function make(tag, className, text) {
        const el = document.createElement(tag);
        el.className = className;
        if (text) {
            el.textContent = text;
        }
        document.body.appendChild(el);
        return el;
    }

    // ---------- 1) Regenbogen: --hue läuft endlos von 0 auf 360 ----------
    gsap.to(document.documentElement, { "--hue": 360, duration: 6, ease: "none", repeat: -1 });

    // ---------- 2) Emoji-Regen ----------
    const rain = make("div", "rain");
    for (let i = 0; i < (small ? 14 : 36); i++) {
        const item = document.createElement("span");
        item.className = "rain-item";
        item.textContent = pick();
        item.style.left = rand(0, 100) + "vw";
        item.style.fontSize = rand(22, 64) + "px";
        rain.appendChild(item);

        // fällt endlos von oben nach unten und dreht sich dabei
        gsap.fromTo(item,
            { y: "-15vh", rotation: rand(-90, 90) },
            { y: "115vh", rotation: "+=" + rand(-540, 540), duration: rand(4, 10), delay: rand(0, 8), repeat: -1, ease: "none" }
        );
        // schwankt gleichzeitig hin und her
        gsap.to(item, { x: rand(-70, 70), duration: rand(1, 2.5), yoyo: true, repeat: -1, ease: "sine.inOut" });
    }

    // ---------- 3) Maus-Schweif: 16 Punkte, jeder folgt dem vorherigen ----------
    const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
    window.addEventListener("mousemove", function (e) {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });
    const dots = [];
    for (let i = 0; i < 16; i++) {
        const size = 26 - i * 1.3;
        const dot = make("div", "trail-dot");
        dot.style.width = dot.style.height = size + "px";
        dot.style.background = `hsl(${(i * 24) % 360} 100% 70%)`;
        dots.push({ el: dot, x: mouse.x, y: mouse.y, size: size });
    }
    gsap.ticker.add(function () {
        let px = mouse.x;
        let py = mouse.y;
        dots.forEach(function (d) {
            d.x += (px - d.x) * 0.35;
            d.y += (py - d.y) * 0.35;
            gsap.set(d.el, { x: d.x - d.size / 2, y: d.y - d.size / 2 });
            px = d.x;
            py = d.y;
        });
    });

    // ---------- 4) Laufbänder: reagieren aufs Scrolltempo und drehen um ----------
    const bandTweens = [];
    function band(position, text, duration) {
        const el = make("div", "band band-" + position);
        const track = document.createElement("span");
        track.className = "band-track";
        // Text doppelt, damit die Schleife nahtlos ist (xPercent: -50)
        const unit = (text + " &nbsp;&bull;&nbsp; ").repeat(10);
        track.innerHTML = unit + unit;
        el.appendChild(track);
        const tween = gsap.to(track, { xPercent: -50, duration: duration, ease: "none", repeat: -1 });
        bandTweens.push(tween);
        return tween;
    }
    band("top", "Zu viel! Noch mehr! Scroll weiter! Boom!", 14);
    band("bottom", "Katze ⚡ Bitcoin ⚡ Wetter ⚡ Strom ⚡ Karte ⚡", 10);

    // ---------- 5) Scrolltempo: Seite verzerrt sich, Bänder rasen ----------
    const skewTargets = ".scene-inner, .coin-stage, .windmill, .giant, .giant-sm";
    ScrollTrigger.create({
        onUpdate: function (self) {
            const v = self.getVelocity();
            gsap.to(skewTargets, { skewY: gsap.utils.clamp(-18, 18, v / -80), duration: 0.12, overwrite: "auto" });
            bandTweens.forEach(function (t, i) {
                t.timeScale(gsap.utils.clamp(-10, 10, (i ? -1 : 1) * (1 + v / 120)));
            });
        }
    });
    ScrollTrigger.addEventListener("scrollEnd", function () {
        gsap.to(skewTargets, { skewY: 0, duration: 1, ease: "elastic.out(1, 0.35)", overwrite: "auto" });
        bandTweens.forEach((t, i) => gsap.to(t, { timeScale: i ? -1 : 1, duration: 1.2 }));
    });

    // ---------- 6) Konfetti, Ringe und Sprechblasen ----------
    function burst(x, y, count) {
        for (let i = 0; i < (count || 30); i++) {
            const p = make("div", "particle", pick());
            gsap.fromTo(p,
                { x: x, y: y, scale: 0, opacity: 1 },
                {
                    x: x + rand(-380, 380),
                    y: y + rand(-360, 240),
                    rotation: rand(-720, 720),
                    scale: rand(0.8, 2.4),
                    opacity: 0,
                    duration: rand(1, 2.2),
                    ease: "power3.out",
                    onComplete: () => p.remove()
                }
            );
        }
        const ring = make("div", "ring");
        gsap.fromTo(ring, { x: x, y: y, scale: 0, opacity: 1 },
            { scale: 8, opacity: 0, duration: 1, ease: "power2.out", onComplete: () => ring.remove() });
    }

    const WORDS = ["WOW!", "KRASS!", "ZU VIEL!", "BOOM!", "SCROLL WEITER!!!", "UFF!", "ÜBERTRIEBEN!", "NOCH MEHR!", "LOS LOS LOS!"];
    function toast(text) {
        const t = make("div", "toast", text || WORDS[Math.floor(Math.random() * WORDS.length)]);
        t.style.left = rand(5, 55) + "vw";
        t.style.top = rand(15, 65) + "vh";
        gsap.timeline({ onComplete: () => t.remove() })
            .from(t, { scale: 0, rotation: rand(-40, 40), duration: 0.5, ease: "back.out(3)" })
            .to(t, { y: -90, opacity: 0, duration: 0.7, delay: 0.6, ease: "power2.in" });
    }

    // Jedes Mal, wenn eine Karte zu leuchten beginnt: Feuerwerk
    document.querySelectorAll(".feature-card").forEach(function (card) {
        let wasActive = false;
        new MutationObserver(function () {
            const active = card.classList.contains("is-active");
            if (active && !wasActive) {
                const r = card.getBoundingClientRect();
                burst(r.left + r.width / 2, r.top + r.height / 2, small ? 16 : 40);
                toast();
            }
            wasActive = active;
        }).observe(card, { attributes: true, attributeFilter: ["class"] });
    });

    // ---------- 7) Buttons: wippen beim Drüberfahren, Klick = Beben + Konfetti ----------
    document.addEventListener("mouseover", function (e) {
        const b = e.target.closest(".btn");
        if (b && !b.contains(e.relatedTarget)) {
            gsap.to(b, { scale: 1.1, rotation: rand(-5, 5), duration: 0.6, ease: "elastic.out(1, 0.3)", overwrite: "auto" });
        }
    });
    document.addEventListener("mouseout", function (e) {
        const b = e.target.closest(".btn");
        if (b && !b.contains(e.relatedTarget)) {
            gsap.to(b, { scale: 1, rotation: 0, duration: 0.5, ease: "elastic.out(1, 0.5)", overwrite: "auto" });
        }
    });
    document.addEventListener("click", function (e) {
        const b = e.target.closest(".btn");
        if (!b) {
            return;
        }
        burst(e.clientX, e.clientY, 18);
        const card = b.closest(".feature-card");
        if (card) {
            card.classList.add("shake");
            setTimeout(() => card.classList.remove("shake"), 650);
        }
    });

    // ---------- 8) Titel-Buchstaben hüpfen, wenn man drüberfährt ----------
    document.querySelector(".hero-title").addEventListener("mouseover", function (e) {
        const t = e.target;
        if (t.children.length === 0 && t.textContent.trim().length === 1) {
            gsap.fromTo(t, { y: 0 },
                { y: -50, rotation: rand(-30, 30), duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out", overwrite: "auto" });
        }
    });

    // ---------- 9) Icons drehen sich endlos ----------
    gsap.to(".feature-icon", { rotation: 360, duration: 3, ease: "none", repeat: -1 });

    // ---------- 10) Scroll-Zähler mit Meilensteinen ----------
    const counter = make("div", "counter", "👉 0 px gescrollt!!!");
    let lastMilestone = 0;
    window.addEventListener("scroll", function () {
        const y = Math.round(window.scrollY);
        counter.textContent = `👉 ${y.toLocaleString("de-CH")} px gescrollt!!!`;
        const milestone = Math.floor(y / 2000);
        if (milestone > lastMilestone) {
            burst(innerWidth / 2, innerHeight / 2, 50);
            toast(`${milestone * 2000} PX!!! 🎉`);
        }
        lastMilestone = milestone;
    }, { passive: true });
})();

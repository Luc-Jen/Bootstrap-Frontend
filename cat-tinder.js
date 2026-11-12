// ---------- Katzen-Tinder ----------
// Ein Stapel Katzenkarten: nach rechts ziehen = "Miau" (Like), nach links = "Nö".
// GSAP Draggable macht die Karten ziehbar, die Lieblingskatzen merkt sich der Browser (localStorage).
(function () {
    const API = "https://api.thecatapi.com/v1/images/search?limit=10";
    const STORAGE_KEY = "catLikes";
    const SWIPE_DISTANCE = 110;       // so weit muss man ziehen, damit die Karte wegfliegt
    const VISIBLE = 3;                // so viele Karten sieht man gleichzeitig im Stapel

    const NAMES = ["Mauzi", "Felix", "Luna", "Pixel", "Tiger", "Nala", "Garfield 2.0", "Sir Schnurr", "Kekse", "Miezi", "Brötchen", "Wuschel", "Cleo", "Mr. Whiskers", "Schnitzel", "Toast"];
    const BIOS = [
        "Liebt: Lasagne. Hasst: Montage.",
        "Schläft 18 Stunden am Tag, den Rest sind Zoomies.",
        "Sucht: Sonnenplatz am Fenster.",
        "Wirft gerne Dinge vom Tisch. Nur so.",
        "Programmiert nachts heimlich in Rust.",
        "Sucht jemanden, der Thunfisch teilt.",
        "Kann Türen öffnen. Will aber nicht.",
        "Hobby: Laptop-Tastaturen blockieren."
    ];

    const $tinder = $("#tinder");
    const stack = document.getElementById("tinder-stack");
    let cards = [];                   // alle Karten, die noch im Stapel sind (vorne = Index 0)
    let busy = false;                 // während eine Karte wegfliegt, keine weitere Eingabe
    let likes = 0;
    let nopes = 0;
    let loading = false;

    const hasGsap = typeof gsap !== "undefined";
    const hasDraggable = typeof Draggable !== "undefined";
    if (hasGsap && hasDraggable) {
        gsap.registerPlugin(Draggable);
    }

    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const range = (min, max) => Math.floor(min + Math.random() * (max - min + 1));

    // ---------- Gespeicherte Lieblingskatzen ----------
    function getSaved() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch (e) {
            return [];
        }
    }

    function setSaved(list) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        } catch (e) { /* Speichern nicht möglich: kein Problem */ }
    }

    function renderGallery() {
        const saved = getSaved();
        $("#tinder-count").text(`(${saved.length})`);
        $("#tinder-gallery").prop("hidden", saved.length === 0);
        const $thumbs = $("#tinder-thumbs").empty();
        saved.forEach(function (cat) {
            const $btn = $("<button>")
                .attr({ type: "button", title: `${cat.name} entfernen`, "aria-label": `${cat.name} aus den Lieblingen entfernen` })
                .addClass("tinder-thumb")
                .append($("<img>").attr({ src: cat.url, alt: cat.name, loading: "lazy" }))
                .on("click", function () {
                    setSaved(getSaved().filter((c) => c.url !== cat.url));
                    renderGallery();
                });
            $thumbs.append($btn);
        });
        const last = $thumbs.children().last()[0];
        if (last && hasGsap) {
            gsap.from(last, { scale: 0, rotation: -20, duration: 0.5, ease: "back.out(2.5)" });
        }
    }

    // ---------- Karten bauen ----------
    function createCard(cat) {
        const profile = {
            name: pick(NAMES),
            age: range(1, 12),
            km: range(1, 25),
            bio: pick(BIOS)
        };
        const el = document.createElement("div");
        el.className = "tcard";
        el.innerHTML = `
            <img alt="Katze ${profile.name}" draggable="false">
            <span class="tstamp tstamp-like">MIAU!</span>
            <span class="tstamp tstamp-nope">NÖ</span>
            <div class="tcard-info">
                <div class="tcard-name"><b></b><span></span></div>
                <div class="tcard-km"></div>
                <div class="tcard-bio"></div>
            </div>`;
        el.querySelector("img").src = cat.url;
        el.querySelector(".tcard-name b").textContent = profile.name;
        el.querySelector(".tcard-name span").textContent = `, ${profile.age}`;
        el.querySelector(".tcard-km").textContent = `📍 ${profile.km} km entfernt`;
        el.querySelector(".tcard-bio").textContent = profile.bio;
        el._cat = { url: cat.url, name: profile.name };
        return el;
    }

    // Stapel ordnen: die vorderste Karte ganz vorne, die dahinter etwas kleiner und tiefer.
    // Mit skipFirst = true bleibt die vorderste Karte unberührt (sie fliegt gerade weg),
    // die anderen rücken schon nach vorne.
    function layout(animate, skipFirst) {
        cards.forEach(function (card, i) {
            if (skipFirst && i === 0) {
                return;
            }
            const depth = skipFirst ? i - 1 : i;
            card.style.zIndex = String(cards.length - i);
            card.style.display = depth < VISIBLE ? "" : "none";
            if (hasGsap) {
                gsap.to(card, {
                    duration: animate ? 0.4 : 0,
                    ease: "power2.out",
                    x: 0,
                    rotation: 0,
                    scale: 1 - depth * 0.06,
                    y: depth * 14,
                    opacity: depth < VISIBLE ? 1 : 0
                });
            }
            // Nur die vorderste Karte lässt sich ziehen
            if (card._drag && !skipFirst) {
                depth === 0 ? card._drag.enable() : card._drag.disable();
            }
        });
    }

    // ---------- Ziehen und Wischen ----------
    function makeDraggable(card) {
        if (!hasGsap || !hasDraggable) {
            return;
        }
        const likeStamp = card.querySelector(".tstamp-like");
        const nopeStamp = card.querySelector(".tstamp-nope");
        card._drag = Draggable.create(card, {
            type: "x,y",
            onDrag: function () {
                const x = this.x;
                gsap.set(card, { rotation: x / 18 });                       // Karte kippt in Zugrichtung
                gsap.set(likeStamp, { opacity: gsap.utils.clamp(0, 1, x / SWIPE_DISTANCE) });
                gsap.set(nopeStamp, { opacity: gsap.utils.clamp(0, 1, -x / SWIPE_DISTANCE) });
            },
            onRelease: function () {
                if (Math.abs(this.x) > SWIPE_DISTANCE) {
                    swipe(this.x > 0 ? 1 : -1);
                } else {
                    // zu kurz gezogen: federt zurück in die Mitte
                    gsap.to(card, { x: 0, y: 0, rotation: 0, duration: 0.7, ease: "elastic.out(1, 0.55)" });
                    gsap.to([likeStamp, nopeStamp], { opacity: 0, duration: 0.25 });
                }
            }
        })[0];
        card._drag.disable();
    }

    // Die vorderste Karte fliegt nach rechts (dir = 1, Miau) oder links (dir = -1, Nö) weg
    function swipe(dir) {
        if (busy || !cards.length) {
            return;
        }
        busy = true;
        const card = cards[0];
        if (card._drag) {
            card._drag.disable();
        }
        const done = function () {
            cards.shift();
            card.remove();
            busy = false;
            layout(true);
            if (!cards.length) {
                showEmpty();
            }
        };
        if (dir > 0) {
            likes += 1;
            like(card._cat);
        } else {
            nopes += 1;
        }
        $("#tinder-likes").text(likes);
        $("#tinder-nopes").text(nopes);

        if (!hasGsap) {
            done();
            return;
        }
        gsap.set(card.querySelector(dir > 0 ? ".tstamp-like" : ".tstamp-nope"), { opacity: 1 });
        gsap.to(card, {
            x: dir * 520,
            y: "+=40",
            rotation: dir * 28,
            opacity: 0,
            duration: 0.45,
            ease: "power2.in",
            onComplete: done
        });
        layout(true, true);                // die Karten dahinter rücken sofort nach
    }

    // ---------- Miau: speichern und manchmal ein Match ----------
    function like(cat) {
        const saved = getSaved();
        if (!saved.some((c) => c.url === cat.url)) {
            saved.push(cat);
            setSaved(saved);
        }
        renderGallery();
        if (Math.random() < 0.3) {
            showMatch(cat);
        }
    }

    function showMatch(cat) {
        const box = document.createElement("div");
        box.className = "tinder-match";
        box.innerHTML = `<div class="tinder-match-title">It's a match!</div><div>${$("<span>").text(cat.name).html()} mag dich auch 🐱💕</div>`;
        stack.appendChild(box);
        if (!hasGsap) {
            setTimeout(() => box.remove(), 1800);
            return;
        }
        // Herzen steigen auf
        for (let i = 0; i < 14; i++) {
            const heart = document.createElement("span");
            heart.className = "tinder-heart";
            heart.textContent = pickHeart();
            stack.appendChild(heart);
            gsap.fromTo(heart,
                { x: gsap.utils.random(20, stack.clientWidth - 40), y: stack.clientHeight - 20, scale: 0, opacity: 1 },
                {
                    y: gsap.utils.random(-30, 120),
                    x: "+=" + gsap.utils.random(-50, 50),
                    scale: gsap.utils.random(0.8, 2),
                    opacity: 0,
                    rotation: gsap.utils.random(-40, 40),
                    duration: gsap.utils.random(1.2, 2),
                    delay: i * 0.05,
                    ease: "power1.out",
                    onComplete: () => heart.remove()
                }
            );
        }
        gsap.timeline({ onComplete: () => box.remove() })
            .from(box, { scale: 0, rotation: -12, duration: 0.5, ease: "back.out(3)" })
            .to(box, { scale: 1.06, duration: 0.2, yoyo: true, repeat: 3, ease: "sine.inOut" })
            .to(box, { opacity: 0, scale: 0.8, duration: 0.35, delay: 0.3 });
    }

    const pickHeart = () => pick(["💕", "💖", "😻", "💘", "🐾"]);

    // ---------- Leerer Stapel ----------
    function showEmpty() {
        const box = document.createElement("div");
        box.className = "tinder-empty";
        box.innerHTML = '<p>Keine Katzen mehr. 😿</p><button type="button" class="btn btn-primary" id="tinder-more">Mehr Katzen laden</button>';
        stack.appendChild(box);
        box.querySelector("#tinder-more").addEventListener("click", function () {
            box.remove();
            loadCats();
        });
        if (hasGsap) {
            gsap.from(box, { scale: 0.8, opacity: 0, duration: 0.5, ease: "back.out(2)" });
        }
    }

    // ---------- Katzen laden ----------
    function loadCats() {
        if (loading) {
            return;
        }
        loading = true;
        $(stack).find(".tinder-error").remove();
        const status = document.createElement("div");
        status.className = "tinder-empty tinder-loading";
        status.innerHTML = "<p>Lade Katzen … 🐈</p>";
        stack.appendChild(status);

        $.getJSON(API)
            .done(function (data) {
                status.remove();
                // Bilder vorladen, damit die Karten sofort Inhalt zeigen
                data.forEach((cat) => { new Image().src = cat.url; });
                const fresh = data.map(createCard);
                fresh.forEach(function (card) {
                    stack.appendChild(card);
                    makeDraggable(card);
                });
                cards = cards.concat(fresh);
                layout(false);
                if (hasGsap) {
                    gsap.from(fresh.slice(0, VISIBLE), { y: 260, rotation: () => gsap.utils.random(-25, 25), opacity: 0, duration: 0.7, stagger: 0.12, ease: "back.out(1.6)" });
                }
            })
            .fail(function () {
                status.className = "tinder-empty tinder-error";
                status.innerHTML = '<p class="text-danger">Katzen konnten nicht geladen werden.</p><button type="button" class="btn btn-primary" id="tinder-retry">Nochmal versuchen</button>';
                status.querySelector("#tinder-retry").addEventListener("click", function () {
                    status.remove();
                    loadCats();
                });
            })
            .always(function () {
                loading = false;
            });
    }

    // ---------- Öffnen ----------
    function open() {
        const first = $tinder.prop("hidden");
        $tinder.prop("hidden", false);
        $tinder.closest(".feature-card").addClass("tinder-open");
        $("#tinder-btn").text("Katzen-Tinder schliessen ✖");
        if (first && hasGsap) {
            gsap.from($tinder[0], { y: 30, opacity: 0, duration: 0.5, ease: "power3.out" });
        }
        if (!cards.length && !loading && !$(stack).find(".tinder-empty").length) {
            loadCats();
        }
        renderGallery();
        if (typeof ScrollTrigger !== "undefined") {
            setTimeout(() => ScrollTrigger.refresh(), 150);    // Die Karte ist höher geworden
        }
    }

    function close() {
        $tinder.prop("hidden", true);
        $tinder.closest(".feature-card").removeClass("tinder-open");
        $("#tinder-btn").text("Katzen-Tinder starten 🐾");
        if (typeof ScrollTrigger !== "undefined") {
            setTimeout(() => ScrollTrigger.refresh(), 150);
        }
    }

    // ---------- Events ----------
    $(function () {
        $("#tinder-btn").on("click", () => ($tinder.prop("hidden") ? open() : close()));
        $("#tinder-like-btn").on("click", () => swipe(1));
        $("#tinder-nope-btn").on("click", () => swipe(-1));

        // Pfeiltasten, wenn der Stapel den Fokus hat
        $(stack).on("keydown", function (e) {
            if (e.key === "ArrowRight") {
                e.preventDefault();
                swipe(1);
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                swipe(-1);
            }
        });

        renderGallery();
    });
})();

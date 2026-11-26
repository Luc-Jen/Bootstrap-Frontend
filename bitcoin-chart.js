// ---------- Bitcoin-Kursverlauf ----------
// Ein Klick auf "Kursverlauf zeigen" holt die Preise von CoinGecko und zeichnet eine leuchtende Linie.
// GSAP animiert das Zeichnen, eine Münze rollt auf der Linie mit (MotionPath) und der Preis zählt hoch.
(function () {
    const SVG_W = 600;
    const SVG_H = 290;
    const PAD = { l: 14, r: 14, t: 28, b: 34 };
    const MAX_POINTS = 110;                  // Die API liefert bis zu 700 Punkte: wir dünnen auf etwa 110 aus
    const SYMBOL = { usd: "$", chf: "CHF " };
    const RANGE_LABEL = { 1: "24 Stunden", 7: "7 Tage", 30: "30 Tage" };

    const state = { days: 7, cur: "usd" };
    let timeline = null;                     // laufende Animation, damit wir sie beim Neuzeichnen stoppen können

    const $chart = $("#btc-chart");
    const fmt = (v) => Math.round(v).toLocaleString("de-CH");
    const money = (v) => SYMBOL[state.cur] + fmt(v);

    function formatDate(ts) {
        const d = new Date(ts);
        return state.days === 1
            ? d.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })
            : d.toLocaleDateString("de-CH", { day: "2-digit", month: "short" });
    }

    // Aus den vielen Rohdaten höchstens MAX_POINTS Punkte auswählen (den letzten behalten wir immer)
    function downsample(prices) {
        const step = Math.max(1, Math.ceil(prices.length / MAX_POINTS));
        const out = prices.filter((_, i) => i % step === 0);
        if (out[out.length - 1] !== prices[prices.length - 1]) {
            out.push(prices[prices.length - 1]);
        }
        return out;
    }

    // Weicher Pfad durch die Punkte (Catmull-Rom, umgerechnet in Bézier-Kurven)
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

    // ---------- Daten holen ----------
    // CoinGecko erlaubt ohne API-Key nur wenige Anfragen pro Minute. Deshalb speichern wir die Daten im Browser
    // (auch über ein Neuladen hinweg) und machen nach einer Sperre eine Pause, statt weiter anzufragen.
    const MAX_AGE = 5 * 60 * 1000;           // 5 Minuten gelten die Daten als aktuell
    const PAUSE = 60 * 1000;                 // CoinGecko sagt bei einer Sperre: nach 60 Sekunden wieder probieren

    function readStore(key) {
        try {
            return JSON.parse(localStorage.getItem(key));
        } catch (e) {
            return null;
        }
    }

    function writeStore(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) { /* Speichern nicht möglich: kein Problem */ }
    }

    function fetchPrices() {
        const key = `btc-${state.cur}-${state.days}`;
        const saved = readStore(key);
        if (saved && Date.now() - saved.time < MAX_AGE) {
            return $.Deferred().resolve(saved.prices).promise();
        }

        // Gesperrt: gar nicht erst anfragen. Wenn es ältere Daten gibt, zeigen wir diese.
        const blockedUntil = readStore("btc-blocked-until") || 0;
        const fallback = function () {
            return saved
                ? $.Deferred().resolve(saved.prices).promise()
                : $.Deferred().reject({ limit: true }).promise();
        };
        if (Date.now() < blockedUntil) {
            return fallback();
        }

        const url = `https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=${state.cur}&days=${state.days}`;
        return $.getJSON(url).then(
            function (data) {
                writeStore(key, { time: Date.now(), prices: data.prices });
                return data.prices;
            },
            function (xhr) {
                // Bei "429 Too Many Requests" fehlt der CORS-Header: der Browser meldet dann nur Status 0
                if (xhr.status === 429 || xhr.status === 0) {
                    writeStore("btc-blocked-until", Date.now() + PAUSE);
                    return fallback();
                }
                return $.Deferred().reject(xhr).promise();
            }
        );
    }

    // Text am linken oder rechten Rand nach innen ausrichten, damit er nicht abgeschnitten wird
    function anchor(x) {
        return x < 90 ? "start" : (x > SVG_W - 90 ? "end" : "middle");
    }

    // ---------- Zeichnen ----------
    function draw(prices) {
        if (timeline) {
            timeline.kill();
        }
        const raw = downsample(prices);
        const values = raw.map((r) => r[1]);
        const first = values[0];
        const last = values[values.length - 1];
        const lo = Math.min(...values);
        const hi = Math.max(...values);
        const spread = (hi - lo) || 1;
        const t0 = raw[0][0];
        const t1 = raw[raw.length - 1][0];
        const innerW = SVG_W - PAD.l - PAD.r;
        const innerH = SVG_H - PAD.t - PAD.b;
        const toX = (t) => PAD.l + ((t - t0) / (t1 - t0)) * innerW;
        const toY = (v) => PAD.t + (1 - (v - lo) / spread) * innerH;
        const pts = raw.map((r) => ({ x: toX(r[0]), y: toY(r[1]), t: r[0], v: r[1] }));
        const change = ((last - first) / first) * 100;
        const up = change >= 0;
        const lineD = smoothPath(pts);
        const areaD = `${lineD} L ${pts[pts.length - 1].x} ${SVG_H - PAD.b} L ${pts[0].x} ${SVG_H - PAD.b} Z`;
        const iHi = values.indexOf(hi);
        const iLo = values.indexOf(lo);

        // Waagrechte Hilfslinien
        let grid = "";
        for (let i = 0; i <= 3; i++) {
            const y = PAD.t + (innerH / 3) * i;
            grid += `<line class="btc-grid" x1="${PAD.l}" x2="${SVG_W - PAD.r}" y1="${y}" y2="${y}"/>`;
        }

        $chart.prop("hidden", false).html(`
            <div class="btc-head">
                <div>
                    <div class="btc-label">Bitcoin · ${RANGE_LABEL[state.days]} · ${state.cur.toUpperCase()}</div>
                    <div class="btc-price">${money(first)}</div>
                </div>
                <div class="btc-change ${up ? "is-up" : "is-down"}">${up ? "▲" : "▼"} 0.0 %</div>
            </div>
            <svg class="btc-svg" viewBox="0 0 ${SVG_W} ${SVG_H}" role="img"
                 aria-label="Kursverlauf von Bitcoin, ${RANGE_LABEL[state.days]}, ${up ? "gestiegen" : "gefallen"} um ${Math.abs(change).toFixed(1)} Prozent">
                <defs>
                    <linearGradient id="btc-stroke" x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0" stop-color="#ffb067"/>
                        <stop offset="1" stop-color="#ff8ad8"/>
                    </linearGradient>
                    <linearGradient id="btc-fill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stop-color="#ffb067" stop-opacity="0.45"/>
                        <stop offset="1" stop-color="#ffb067" stop-opacity="0"/>
                    </linearGradient>
                    <radialGradient id="btc-coin-fill" cx="35%" cy="30%" r="80%">
                        <stop offset="0" stop-color="#fff3b0"/>
                        <stop offset="0.55" stop-color="#f7b731"/>
                        <stop offset="1" stop-color="#b8860b"/>
                    </radialGradient>
                    <clipPath id="btc-clip"><rect id="btc-clip-rect" x="0" y="0" width="0" height="${SVG_H}"/></clipPath>
                    <filter id="btc-blur" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
                </defs>
                ${grid}
                <g clip-path="url(#btc-clip)"><path id="btc-area" fill="url(#btc-fill)" d="${areaD}"/></g>
                <path id="btc-glow" class="btc-line" stroke="url(#btc-stroke)" filter="url(#btc-blur)" d="${lineD}"/>
                <path id="btc-line" class="btc-line" stroke="url(#btc-stroke)" d="${lineD}"/>
                <g class="btc-mark" id="btc-mark-hi"><circle r="5" cx="${pts[iHi].x}" cy="${pts[iHi].y}"/><text x="${pts[iHi].x}" y="${pts[iHi].y - 12}" text-anchor="${anchor(pts[iHi].x)}">Hoch ${money(hi)}</text></g>
                <g class="btc-mark" id="btc-mark-lo"><circle r="5" cx="${pts[iLo].x}" cy="${pts[iLo].y}"/><text x="${pts[iLo].x}" y="${pts[iLo].y + 22}" text-anchor="${anchor(pts[iLo].x)}">Tief ${money(lo)}</text></g>
                <text class="btc-axis" x="${PAD.l}" y="${SVG_H - 10}">${formatDate(t0)}</text>
                <text class="btc-axis" x="${SVG_W - PAD.r}" y="${SVG_H - 10}" text-anchor="end">${formatDate(t1)}</text>
                <g id="btc-rider"><g class="btc-coin"><circle r="15" fill="url(#btc-coin-fill)" stroke="#e6a919" stroke-width="2.5"/><text class="btc-coin-text" text-anchor="middle" dominant-baseline="central">₿</text></g></g>
                <g id="btc-hover" class="btc-hover" opacity="0">
                    <line id="btc-hover-line" y1="${PAD.t - 8}" y2="${SVG_H - PAD.b}"/>
                    <circle id="btc-hover-dot" r="6"/>
                    <g id="btc-hover-tip">
                        <rect rx="8" width="128" height="44" x="0" y="0"/>
                        <text id="btc-tip-price" x="10" y="19"></text>
                        <text id="btc-tip-date" class="btc-axis" x="10" y="36"></text>
                    </g>
                </g>
            </svg>
        `);

        const lineEl = document.getElementById("btc-line");
        const glowEl = document.getElementById("btc-glow");
        const length = lineEl.getTotalLength();
        [lineEl, glowEl].forEach((p) => {
            p.style.strokeDasharray = `${length} ${length}`;
            p.style.strokeDashoffset = length;
        });
        const priceEl = $chart.find(".btc-price")[0];
        const changeEl = $chart.find(".btc-change")[0];

        // Endzustand ohne Animation (falls GSAP fehlt)
        const finish = function () {
            priceEl.textContent = money(last);
            changeEl.textContent = `${up ? "▲ +" : "▼ "}${change.toFixed(1)} %`;
            [lineEl, glowEl].forEach((p) => { p.style.strokeDashoffset = 0; });
            document.getElementById("btc-clip-rect").setAttribute("width", SVG_W);
            $chart.find(".btc-mark").css("opacity", 1);
            $("#btc-rider").attr("transform", `translate(${pts[pts.length - 1].x} ${pts[pts.length - 1].y})`);
            enableHover(pts);
        };
        if (typeof gsap === "undefined") {
            finish();
            return;
        }

        // ---------- Die Animation ----------
        const counter = { price: first, pct: 0 };
        const DURATION = 2.4;
        gsap.set(".btc-mark", { opacity: 0 });
        gsap.set("#btc-rider", { transformOrigin: "50% 50%" });
        timeline = gsap.timeline({ onComplete: function () {
            enableHover(pts);
        } });

        // Die Linie zeichnet sich, die Fläche darunter wird aufgedeckt
        timeline.to([lineEl, glowEl], { strokeDashoffset: 0, duration: DURATION, ease: "power2.inOut" }, 0)
            .to("#btc-clip-rect", { attr: { width: SVG_W }, duration: DURATION, ease: "power2.inOut" }, 0);

        // Die Münze rollt auf der Linie mit und wird dabei umgedreht
        if (typeof MotionPathPlugin !== "undefined") {
            timeline.to("#btc-rider", {
                motionPath: { path: lineEl, align: lineEl, alignOrigin: [0.5, 0.5] },
                duration: DURATION,
                ease: "power2.inOut",
                immediateRender: true
            }, 0);
        }
        // Beim Rollen wird die Münze wie bei einem Münzwurf immer wieder umgedreht (scaleX 1 -> -1 -> 1 ...)
        const FLIPS = 8;
        timeline.to(".btc-coin", { scaleX: -1, duration: DURATION / FLIPS, ease: "sine.inOut", yoyo: true, repeat: FLIPS - 1 }, 0);

        // Preis und Veränderung zählen hoch
        timeline.to(counter, {
            price: last,
            pct: change,
            duration: DURATION,
            ease: "power2.inOut",
            onUpdate: function () {
                priceEl.textContent = money(counter.price);
                changeEl.textContent = `${counter.pct >= 0 ? "▲ +" : "▼ "}${counter.pct.toFixed(1)} %`;
            }
        }, 0);

        // Am Ende: Hoch und Tief erscheinen nacheinander, die Münze hüpft, die Veränderung pulsiert
        timeline.to(".btc-mark", { opacity: 1, y: 0, duration: 0.5, stagger: 0.2, ease: "power2.out" }, DURATION - 0.2)
            .fromTo(".btc-mark", { y: 8 }, { y: 0, duration: 0.5, stagger: 0.2, ease: "back.out(2)" }, DURATION - 0.2)
            .fromTo(changeEl, { scale: 1 }, { scale: 1.25, duration: 0.25, yoyo: true, repeat: 3, ease: "sine.inOut", transformOrigin: "left center" }, DURATION)
            .fromTo("#btc-rider", { scale: 1 }, { scale: 1.5, duration: 0.3, yoyo: true, repeat: 3, ease: "sine.inOut" }, DURATION);
    }

    // ---------- Fadenkreuz beim Darüberfahren ----------
    function enableHover(pts) {
        const svg = $chart.find(".btc-svg")[0];
        const hover = document.getElementById("btc-hover");
        const line = document.getElementById("btc-hover-line");
        const dot = document.getElementById("btc-hover-dot");
        const tip = document.getElementById("btc-hover-tip");
        const tipPrice = document.getElementById("btc-tip-price");
        const tipDate = document.getElementById("btc-tip-date");
        if (!svg || !hover) {
            return;
        }
        svg.addEventListener("pointermove", function (e) {
            const rect = svg.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * SVG_W;
            let best = pts[0];
            pts.forEach((p) => { if (Math.abs(p.x - x) < Math.abs(best.x - x)) { best = p; } });
            hover.setAttribute("opacity", 1);
            line.setAttribute("x1", best.x);
            line.setAttribute("x2", best.x);
            dot.setAttribute("cx", best.x);
            dot.setAttribute("cy", best.y);
            const tipX = best.x > SVG_W - 150 ? best.x - 138 : best.x + 10;
            tip.setAttribute("transform", `translate(${tipX} ${Math.max(4, best.y - 54)})`);
            tipPrice.textContent = money(best.v);
            tipDate.textContent = state.days === 1
                ? formatDate(best.t)
                : new Date(best.t).toLocaleString("de-CH", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
        });
        svg.addEventListener("pointerleave", () => hover.setAttribute("opacity", 0));
    }

    // ---------- Laden und Fehler ----------
    function show() {
        const $btn = $("#btc-chart-btn");
        $btn.prop("disabled", true).text("Lade Kurs …");
        $chart.prop("hidden", false);
        fetchPrices()
            .done(function (prices) {
                draw(prices);
                if (typeof ScrollTrigger !== "undefined") {
                    setTimeout(() => ScrollTrigger.refresh(), 100);   // Die Höhe der Szene hat sich geändert
                }
            })
            .fail(function (xhr) {
                const msg = xhr.limit
                    ? "CoinGecko erlaubt gerade keine weiteren Anfragen (oder es gibt keine Verbindung). Bitte in einer Minute nochmal klicken."
                    : "Kursverlauf konnte nicht geladen werden.";
                $chart.html(`<p class="text-danger mb-0 p-3">${msg}</p>`);
            })
            .always(function () {
                $btn.prop("disabled", false).text("Kursverlauf neu zeichnen");
            });
    }

    // ---------- Events ----------
    $(function () {
        $("#btc-chart-btn").on("click", show);

        // Zeitraum und Währung: Auswahl merken und, wenn das Diagramm schon da ist, neu zeichnen
        $(".btc-pill").on("click", function () {
            const $b = $(this);
            if ($b.data("days")) {
                state.days = Number($b.data("days"));
            } else {
                state.cur = String($b.data("cur"));
            }
            $b.siblings().removeClass("is-on");
            $b.addClass("is-on");
            if (!$chart.prop("hidden")) {
                show();
            }
        });
    });
})();

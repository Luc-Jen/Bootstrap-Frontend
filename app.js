// ---------- Konstanten ----------
const LAT = 47.3769;        // Zürich (Wetter)
const LON = 8.5417;
const WINT_LAT = 47.4988;   // Winterthur (Tankstellen, Karte)
const WINT_LON = 8.7237;

const CAT_URL = "https://api.thecatapi.com/v1/images/search";
const BITCOIN_URL = "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd,chf";
const BITCOIN_BACKUP_URL = "https://api.coinbase.com/v2/exchange-rates?currency=BTC";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
    + `?latitude=${LAT}&longitude=${LON}`
    + "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum"
    + "&forecast_days=1&timezone=Europe/Zurich";
const CHARGING_URL = "https://data.geo.admin.ch/ch.bfe.ladestellen-elektromobilitaet/data/ch.bfe.ladestellen-elektromobilitaet.json";
const SEARCH_URL = "https://api3.geo.admin.ch/rest/services/api/SearchServer";

// ---------- Hilfsfunktionen ----------
// Ergebnis in einen Output-Bereich schreiben (ersetzt den Platzhalter)
function render($output, $content) {
    $output.addClass("filled").empty().append($content);
}

function showError($output, message) {
    render($output, $("<span>").addClass("text-danger").text(message));
}

// ---------- a) Katzenbild ----------
function loadCat() {
    const $output = $("#cat-output");
    $.getJSON(CAT_URL)
        .done(function (data) {
            render($output, $("<img>").attr({ src: data[0].url, alt: "Zufällige Katze" }));
        })
        .fail(function () {
            showError($output, "Katzenbild konnte nicht geladen werden.");
        });
}

// ---------- b) Bitcoin-Preis ----------
// CoinGecko erlaubt nur wenige Anfragen pro Minute. Klappt es nicht, fragen wir Coinbase.
function loadBitcoin() {
    const $output = $("#bitcoin-output");
    const show = function (usd, chf) {
        const fmt = (value) => Math.round(value).toLocaleString("de-CH");
        render($output, $("<div>").append(
            $("<p>").addClass("mb-1").text(`$ ${fmt(usd)}`),
            $("<p>").addClass("mb-0").text(`CHF ${fmt(chf)}`)
        ));
    };

    $.getJSON(BITCOIN_URL)
        .done(function (data) {
            show(data.bitcoin.usd, data.bitcoin.chf);
        })
        .fail(function () {
            $.getJSON(BITCOIN_BACKUP_URL)
                .done(function (result) {
                    show(Number(result.data.rates.USD), Number(result.data.rates.CHF));
                })
                .fail(function () {
                    showError($output, "Bitcoin-Preis konnte nicht geladen werden.");
                });
        });
}

// ---------- c) Wetter ----------
function loadWeather() {
    const $output = $("#weather-output");
    $.getJSON(WEATHER_URL)
        .done(function (data) {
            const d = data.daily;
            const u = data.daily_units;
            render($output, $("<div>").append(
                $("<p>").addClass("fw-semibold mb-2").text("Zürich heute"),
                $("<p>").addClass("mb-1").text(`Höchstwert: ${d.temperature_2m_max[0]} ${u.temperature_2m_max}`),
                $("<p>").addClass("mb-1").text(`Tiefstwert: ${d.temperature_2m_min[0]} ${u.temperature_2m_min}`),
                $("<p>").addClass("mb-0").text(`Niederschlag: ${d.precipitation_sum[0]} ${u.precipitation_sum}`)
            ));
        })
        .fail(function () {
            showError($output, "Wetter konnte nicht geladen werden.");
        });
}

// ---------- e) Karte (Leaflet) ----------
let map = null;
let marker = null;

function showMap(lat, lon, label) {
    if (!map) {
        render($("#map-output"), $("<div>").attr("id", "leaflet-map"));
        map = L.map("leaflet-map");
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap-Mitwirkende"
        }).addTo(map);
    }
    map.setView([lat, lon], 14);
    if (marker) {
        marker.remove();
    }
    marker = L.marker([lat, lon]).addTo(map);
    if (label) {
        marker.bindPopup($("<span>").text(label)[0]);
    }
}

// Ort über die Suche von geo.admin.ch finden (liefert auch PLZ-Treffer)
function searchLocation(text) {
    return $.getJSON(SEARCH_URL, {
        searchText: text,
        type: "locations",
        sr: 4326,
        limit: 1
    }).then(function (data) {
        if (!data.results.length) {
            return $.Deferred().reject("not found").promise();
        }
        const attrs = data.results[0].attrs;
        return { lat: attrs.lat, lon: attrs.lon, label: $("<div>").html(attrs.label).text() };
    });
}

function searchPlace() {
    const text = $("#map-place").val().trim();
    if (!text) {
        return;
    }
    searchLocation(text)
        .done(function (place) {
            showMap(place.lat, place.lon, place.label);
        })
        .fail(function () {
            showError($("#map-output"), `Ort «${text}» wurde nicht gefunden.`);
        });
}

// ---------- d) Strom-Tankstellen ----------
// Abstand zwischen zwei Koordinaten in km (Haversine-Formel)
function distanceKm(lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180;
    const a = Math.sin((lat2 - lat1) * rad / 2) ** 2
        + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(a));
}

// Die JSON-Datei ist nach Betreibern gruppiert, daher alles in eine Liste zusammenführen
function toStations(data) {
    const seen = new Set();
    const stations = [];
    data.EVSEData.forEach(function (operator) {
        operator.EVSEDataRecord.forEach(function (record) {
            const parts = (record.GeoCoordinates.Google || "").split(" ").map(Number);
            if (parts.length !== 2 || parts.some(isNaN)) {
                return;
            }
            const key = parts.join(",");   // mehrere Ladepunkte am selben Ort nur einmal zählen
            if (seen.has(key)) {
                return;
            }
            seen.add(key);
            // Namen können eine Liste, ein einzelnes Objekt oder null sein
            const names = [].concat(record.ChargingStationNames || []);
            const name = (names.find((n) => n.lang === "de") || names[0] || {}).value || "Ladestation";
            const address = record.Address;
            stations.push({
                name: name,
                address: `${address.Street || ""}, ${address.PostalCode || ""} ${address.City || ""}`,
                lat: parts[0],
                lon: parts[1]
            });
        });
    });
    return stations;
}

function renderStations(stations, lat, lon, title) {
    const $list = $("<div>").addClass("list-group list-group-flush");
    stations
        .map((s) => ({ ...s, km: distanceKm(lat, lon, s.lat, s.lon) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 5)
        .forEach(function (s) {
            // Klick auf eine Tankstelle zentriert die Karte darauf
            $("<button>")
                .attr("type", "button")
                .addClass("list-group-item list-group-item-action bg-transparent")
                .data({ lat: s.lat, lon: s.lon, name: s.name })
                .append(
                    $("<div>").addClass("fw-semibold").text(s.name),
                    $("<small>").addClass("text-body-secondary").text(`${s.address} · ${s.km.toFixed(1)} km`)
                )
                .appendTo($list);
        });
    render($("#charging-output"), $("<div>").append(
        $("<p>").addClass("fw-semibold mb-2").text(title),
        $list
    ));
}

function loadCharging(lat, lon, title) {
    const $output = $("#charging-output");
    render($output, "Lade Tankstellen …");
    $.getJSON(CHARGING_URL)
        .done(function (data) {
            renderStations(toStations(data), lat, lon, title);
        })
        .fail(function () {
            showError($output, "Tankstellen konnten nicht geladen werden.");
        });
}

function loadChargingWinterthur() {
    loadCharging(WINT_LAT, WINT_LON, "Nächste Tankstellen bei Winterthur");
}

function searchChargingByPlz() {
    const plz = $("#charging-plz").val().trim();
    if (!/^\d{4}$/.test(plz)) {
        showError($("#charging-output"), "Bitte eine 4-stellige PLZ eingeben.");
        return;
    }
    searchLocation(plz)
        .done(function (place) {
            loadCharging(place.lat, place.lon, `Nächste Tankstellen bei ${place.label}`);
        })
        .fail(function () {
            showError($("#charging-output"), `PLZ ${plz} wurde nicht gefunden.`);
        });
}

// ---------- f) GET-Request: Google-Bildersuche ----------
function searchHoneyBadgerImages() {
    // GET überträgt die Daten als Key-Value-Paare in der URL (alles nach dem "?")
    const params = new URLSearchParams({
        q: "Honigdachs",  // q = der Suchbegriff
        tbm: "isch"       // tbm=isch = Google soll die Bildersuche zeigen
    });
    // "_blank" = in einem neuen Fenster öffnen; "noopener" = die neue Seite hat keinen Zugriff auf unsere
    window.open(`https://www.google.ch/search?${params}`, "_blank", "noopener");
}

// ---------- Events ----------
$(function () {
    $("#honeybadger-btn").on("click", searchHoneyBadgerImages);
    $("#cat-btn").on("click", loadCat);
    $("#bitcoin-btn").on("click", loadBitcoin);
    $("#weather-btn").on("click", loadWeather);
    $("#charging-btn").on("click", loadChargingWinterthur);
    $("#charging-form").on("submit", function (e) {
        e.preventDefault();
        searchChargingByPlz();
    });
    $("#map-btn").on("click", function () {
        showMap(WINT_LAT, WINT_LON, "Winterthur");
    });
    $("#map-form").on("submit", function (e) {
        e.preventDefault();
        searchPlace();
    });

    // Klick auf eine Tankstelle -> Karte zentrieren
    $("#charging-output").on("click", "button", function () {
        const s = $(this).data();
        showMap(s.lat, s.lon, s.name);
    });
});

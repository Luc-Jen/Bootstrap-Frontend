// ---------- Bewerbungsformular ----------
// Die Regeln selbst stehen im HTML (required, pattern, min, max, minlength, accept ...).
// JavaScript sorgt hier nur für die Anzeige und für die zwei Prüfungen, die HTML allein nicht kann.
const form = document.getElementById("application-form");
const birthdate = document.getElementById("birthdate");
const motivation = document.getElementById("motivation");
const counter = document.getElementById("motivation-counter");
const cv = document.getElementById("cv");
const MAX_PDF_SIZE = 5 * 1024 * 1024;     // 5 MB

// Statt der Sprechblasen des Browsers zeigen wir die Fehler mit Bootstrap an.
// Ohne JavaScript bleibt die normale Browser-Prüfung aktiv, weil novalidate erst hier gesetzt wird.
form.noValidate = true;

// Das späteste erlaubte Geburtsdatum: heute vor 14 Jahren
const latest = new Date();
latest.setFullYear(latest.getFullYear() - 14);
birthdate.max = latest.toLocaleDateString("sv-SE");     // sv-SE liefert das Format JJJJ-MM-TT

// Zeichenzähler beim Motivationsschreiben
motivation.addEventListener("input", function () {
    counter.textContent = `${motivation.value.length} / ${motivation.maxLength} Zeichen (mindestens ${motivation.minLength})`;
});

// accept=".pdf" filtert nur die Dateiauswahl. Typ und Grösse prüfen wir deshalb zusätzlich.
cv.addEventListener("change", function () {
    const file = cv.files[0];
    let error = "";
    if (file && !file.name.toLowerCase().endsWith(".pdf")) {
        error = "Keine PDF-Datei";
    } else if (file && file.size > MAX_PDF_SIZE) {
        error = "Datei zu gross";
    }
    cv.setCustomValidity(error);          // leerer Text = gültig
});

form.addEventListener("submit", function (event) {
    form.classList.add("was-validated");

    if (form.checkValidity()) {
        return;                      // alles gültig: der Browser schickt das Formular ab
    }
    event.preventDefault();          // etwas ist ungültig: nicht senden

    // Zum ersten Fehler springen und ihn kurz wackeln lassen
    const first = form.querySelector(":invalid:not(fieldset)");
    first.focus({ preventScroll: true });
    const box = first.closest("fieldset, .row > div, .form-section");
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    box.classList.remove("shake");
    void box.offsetWidth;                 // startet die Animation auch beim zweiten Mal neu
    box.classList.add("shake");
});

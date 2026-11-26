// Es gibt noch keinen Endpoint zur Speicherung (folgt später). Bis dahin verhindern wir, dass das Formular
// beim Klick auf "Bewerbung senden" abgeschickt wird und die Seite neu lädt.
document.getElementById("application-form").addEventListener("submit", function (event) {
    event.preventDefault();
});

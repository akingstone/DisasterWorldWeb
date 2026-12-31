/* Kleine Helfer für alle UI-Dateien. */

/* Element mit dieser id aus der Seite holen */
function $(id) {
  return document.getElementById(id);
}

/* Neues Element anlegen, zum Beispiel:
   createElement("li", { class: "ok", text: "Fertig" }, liste)
   text = reiner Text, html = Text mit HTML, alles andere wird ein Attribut. */
function createElement(tag, attributes = {}, parent) {
  const svgTags = ["g", "rect", "text", "circle", "polyline", "polygon", "title", "line", "path"];
  const element = svgTags.includes(tag)
    ? document.createElementNS("http://www.w3.org/2000/svg", tag)
    : document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (key === "text") element.textContent = value;
    else if (key === "html") element.innerHTML = value;
    else element.setAttribute(key, value);
  }
  if (parent) parent.appendChild(element);
  return element;
}

/* Text auf Deutsch vorlesen */
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "de-DE";
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function isSpeaking() {
  return "speechSynthesis" in window && window.speechSynthesis.speaking;
}

/* Speicher im Browser: Spielstand und Einstellungen bleiben auf dem Gerät. */
const SaveGame = {
  load(key, fallback) {
    try {
      const value = localStorage.getItem("dw_" + key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  },
  save(key, value) {
    try {
      localStorage.setItem("dw_" + key, JSON.stringify(value));
    } catch { /* im privaten Modus nicht möglich */ }
  },
  /* Alles löschen, was dieses Spiel gespeichert hat */
  clear() {
    try {
      Object.keys(localStorage).filter((key) => key.startsWith("dw_")).forEach((key) => localStorage.removeItem(key));
    } catch { /* im privaten Modus ist nichts gespeichert */ }
  },
};

const signed = (n) => (n > 0 ? "+" + n : String(n));
const date = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const label = (score) =>
  score === 1 ? "Sieg" : score === 0 ? "Niederlage" : "Remis";

function graph(history) {
  const values = [history[0][1], ...history.map((row) => row[2])].map(Number);
  const low = Math.min(...values),
    high = Math.max(...values);
  const mid = (low + high) / 2;
  const span = Math.max(50, high - low);
  const y = (value) => 58 - ((value - mid) * 84) / span;
  const points = values.map((value, i) => [
    8 + (284 * i) / history.length,
    y(value),
  ]);
  const delta = values.at(-1) - values[0];
  return `<div class="eloSummary"><span>${history.length === 1 ? "Letzte Partie" : "Letzte " + history.length + " Partien"}</span><b>${signed(delta)} ${Math.abs(delta) === 1 ? "Punkt" : "Punkte"}</b></div>
    <svg viewBox="0 0 300 116" role="img" aria-label="Von ${values[0]} auf ${values.at(-1)} Elo. Höchststand im Verlauf ${high}.">
      <defs><linearGradient id="eloFill" x2="0" y2="1"><stop stop-color="#68efcf" stop-opacity=".38"/><stop offset="1" stop-color="#68efcf" stop-opacity="0"/></linearGradient></defs>
      <path d="M8 16H292 M8 58H292 M8 100H292" stroke="#ffffff25" stroke-dasharray="4 4"/>
      <polygon points="8,116 ${points.join(" ")} 292,116" fill="url(#eloFill)"/>
      <polyline points="${points.join(" ")}" fill="none" stroke="#68efcf" stroke-width="3" stroke-linejoin="round"/>
      ${points.map(([x, v], i) => `<circle cx="${x}" cy="${v}" r="${i === 0 || i === history.length ? 5 : history.length > 20 ? 1.8 : 3.5}" fill="${i === history.length ? "#ffce60" : "#f4fffb"}"/>`).join("")}
    </svg>
    <div class="eloSummary"><span>Start · ${values[0]}</span><span>Beste Elo · ${high}</span></div>`;
}

export function ratingDialog(modal, player, back) {
  modal(
    "Mein Elo-Verlauf",
    `<section class="eloPanel">
      <div class="eloSummary"><b id="eloName"></b><strong id="eloValue"></strong></div>
      <div id="eloGraph"></div>
    </section>
    <details class="eloHelp">
      <summary>Wie zählen die Punkte?</summary>
      <p>Du startest mit 1000 Elo. Je stärker dein Gegner ist, desto mehr bringt dir ein Sieg. Gegen schwächere Gegner kann auch ein Remis Punkte kosten.</p>
      <p>Bei gleicher Stärke erwartet die Elo-Formel einen halben Punkt. Ein Sieg zählt einen ganzen. Schachburg multipliziert den Unterschied mit 32. So bekommst du 32 × (1 − 0,5) = 16 Elo.</p>
      <p>Es zählen beendete Partien gegen den Computer ohne Trainingshilfen. In einer Spielpause bleibt deine Elo gleich.</p>
      <p>${player.id ? "Spielst du mit demselben Familienprofil auf mehreren Geräten? Beim Abgleich können ältere Partien dazukommen. Die zuletzt gewertete Partie steht oben." : "Als Gast bleibt dein Verlauf in diesem Browser."}</p>
    </details>
    <div class="eloGames" aria-label="Gewertete Partien"></div>
    ${back ? '<button class="quiet" id="eloBack">Zurück</button>' : ""}`,
    () => {
      refreshRating(player);
      if (back) document.querySelector("#eloBack").onclick = back;
    },
  );
}

// A family sync can change the rating while the dialog is open.
export function refreshRating(player) {
  const history = player.eloHistory ?? [];
  document.querySelector("#eloName").textContent = player.name || "Gast";
  document.querySelector("#eloValue").textContent = player.elo + " Elo";
  document.querySelector("#eloGraph").innerHTML = history.length
    ? graph(history)
    : "<p>Hier wächst deine Kurve nach der ersten gewerteten Partie.</p>";
  const list = document.querySelector(".eloGames");
  list.replaceChildren();
  list.hidden = !history.length;
  // Reverse the order of application, even if an offline game ended earlier.
  for (const [time, before, after, opponent, score] of [...history].reverse()) {
    const row = document.createElement("div");
    row.innerHTML =
      "<div><b></b><small></small></div><div><strong></strong><small></small></div>";
    row.querySelector("b").textContent = label(score) + " · Gegner " + opponent;
    row.querySelector("small").textContent = date.format(time * 1000) + " Uhr";
    const delta = after - before;
    const points = row.querySelector("strong");
    points.textContent = signed(delta);
    if (delta) points.className = delta > 0 ? "gain" : "loss";
    points.nextElementSibling.textContent = before + " → " + after;
    list.append(row);
  }
}

const signed = (n) => (n > 0 ? "+" + n : String(n));
const date = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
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
  const history = player.eloHistory ?? [];
  modal(
    "Deine Elo",
    `<section class="eloPanel">
    <div class="eloSummary"><b id="eloName"></b><strong id="eloValue"></strong></div>
    ${history.length ? graph(history) : "<p>Hier wächst deine Kurve nach der ersten gewerteten Partie.</p>"}
    </section>
    <small>Die Schachburg-Elo schätzt deine Spielstärke. Du startest mit 1000 Punkten. Es zählen beendete Partien gegen den Computer ohne Zugtipp, Zuglupe oder Rücknahme.${player.id ? "" : " Als Gast bleibt dein Verlauf auf diesem Gerät."}</small>
    ${history.length ? '<div class="eloGames" aria-label="Gewertete Partien"></div>' : ""}
    ${back ? '<button class="quiet" id="eloBack">Zurück zu den Profilen</button>' : ""}`,
    () => {
      document.querySelector("#eloName").textContent = player.name || "Gast";
      document.querySelector("#eloValue").textContent = player.elo + " Elo";
      const list = document.querySelector(".eloGames");
      for (const [time, before, after, opponent, score] of [
        ...history,
      ].reverse()) {
        const row = document.createElement("div");
        row.innerHTML =
          "<div><b></b><small></small></div><strong></strong><span></span>";
        row.querySelector("b").textContent = label(score);
        row.querySelector("small").textContent =
          date.format(time * 1000) + " · Gegner " + opponent;
        row.querySelector("strong").textContent = after + " Elo";
        row.querySelector("span").textContent = signed(after - before);
        list.append(row);
      }
      if (back) document.querySelector("#eloBack").onclick = back;
    },
  );
}

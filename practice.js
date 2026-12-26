import { explanations } from "./explanations.js";
import { academy, courses } from "./academy.js";
import { icon, patternIcon } from "./symbols.js";
import { Chess } from "chess.js";
import { traps } from "./traps.js";
import { patterns, diagram } from "./patterns.js";
import { openings, openingNotation } from "./openings.js";
import { openingStories } from "./opening-stories.js";
import { advanced } from "./advanced.js";
import { lessons } from "./analysis.js";
export { gameTopic, reviewTopic } from "./game-topics.js";

export const chapters = [
  {
    key: "protect", title: "Figuren sichern",
    rule: "Schau nach jedem Zug kurz nach. Ist eine deiner Figuren in Gefahr? Du kannst sie wegziehen, ihr helfen oder den Angreifer schlagen.",
    example: "Der schwarze Turm auf A8 zielt auf deinen Läufer. Bring ihn auf die lange Diagonale A1–H8 und gib dabei Schach.",
    fen: "r6k/8/8/B7/8/8/8/6K1 w - - 0 1",
    ask: "Dein Läufer auf A5 muss weg! Wo kann er sich retten und dabei Schach geben?",
    hint: "Auf C3 steht dein Läufer sicher und sieht bis zum König.",
    line: ["a5c3"], arrows: [["c3h8"]],
    notes: ["Jetzt greift der Läufer den König an. Schwarz muss auf das Schach reagieren. So hast du beim Retten gleich Zeit gewonnen."],
  },
  {
    ...lessons[0], key: "center",
    rule: "D4, E4, D5 und E5 sind die vier Felder in der Mitte. Von hier aus kommen deine Figuren schnell auf beide Seiten des Bretts.",
    example: "Mit E2–E4 öffnest du Wege für Läufer und Dame. Antwortet Schwarz mit E7–E5, greift Springer G1–F3 den Bauern an. Diese drei Züge beginnen viele offene Partien.",
  },
  {
    ...lessons[1], key: "castle", title: "Die Rochade",
    rule: "Bei der Rochade darfst du zwei Figuren auf einmal bewegen! Dein König geht zwei Felder zum Turm. Der Turm hüpft auf die andere Seite. Zwischen den beiden muss alles frei sein und keiner von ihnen darf schon gezogen haben.",
    example: "Kurz geht der weiße König von E1 nach G1, lang nach C1. Er darf weder im Schach stehen noch über ein angegriffenes Feld ziehen oder dort landen. Der Turm darf angegriffen sein.",
  },
  {
    key: "defend", title: "König schützen",
    rule: "Schach? Schau zuerst, ob du den Angreifer schlagen kannst. Kann jemand dazwischen? Oder kann dein König ausweichen? Bei einem Springer hilft Dazwischenstellen leider nicht.",
    example: "Die schwarze Dame schaut von H4 über G3 und F2 auf E1. Ein Bauer kann die Linie unterbrechen und dabei die Dame angreifen.",
    fen: "rnb1kbnr/pppp1ppp/8/4p3/7q/P4P2/1PPPP1PP/RNBQKBNR w KQkq - 1 3",
    ask: "Schach! Welcher Bauer kann deinen König schützen und dabei die Dame angreifen?",
    hint: "Schau auf den Bauern auf G2.",
    line: ["g2g3"], arrows: [["g3h4"]],
    notes: ["Auf G3 blockiert dein Bauer die Diagonale. Die Dame kann ihn zwar schlagen, aber dann schlägt dein Bauer von H2 zurück."],
  },
  {
    ...lessons[2], key: "tactics",
    rule: "Bei einer Gabel greifst du zwei Ziele auf einmal an. Gibst du dabei Schach, muss dein Gegner erst den König retten. Und was passiert dann mit der anderen Figur?",
    example: "Suche zuerst die beiden Ziele. Hier stehen König und Turm auf E8 und A8. Von welchem Feld erreicht ein Springer beide?",
  },
  {
    key: "pin", title: "Die Fesselung",
    rule: "Dein Läufer zielt auf den König. Nur der Springer steht dazwischen. Der darf jetzt nicht weghüpfen, denn dann stünde sein König im Schach. Das nennt man eine Fesselung.",
    example: "Ein Läufer auf B5 schaut über C6 und D7 nach E8. Solange der schwarze König dort steht, darf der Springer auf C6 nicht wegspringen.",
    fen: "4k3/8/2n5/8/8/8/5P2/4KB2 w - - 0 1",
    ask: "Auf welchem Feld kann dein Läufer den Springer auf C6 an seinen König fesseln?",
    hint: "Verlängere die Linie von E8 über C6 bis B5.",
    line: ["f1b5"], arrows: [["b5c6","c6e8"]],
    notes: ["Der Springer kann nicht ziehen. Sonst stünde sein König im Schach. Anders als beim Spieß steht hier der König hinten."],
  },
  {
    ...lessons[3], key: "skewer",
    rule: "Beim Spieß stehen zwei Figuren hintereinander. Du greifst die wertvollere vorne an. Muss sie zur Seite, kommst du an die hintere heran.",
    example: "Der König steht vor der Dame auf der siebten Reihe. Gib mit dem Turm von der Seite Schach und beobachte, welche Linie frei wird.",
  },
  {
    ...lessons[4], key: "mate",
    rule: "Normalerweise passen die Bauern auf ihren König auf. Beim Grundreihenmatt stehen sie ihm im Weg. Ein Turm oder eine Dame gibt von der Seite Schach.",
    example: "Prüfe vor dem Angriff, ob der König fliehen kann oder eine Figur dazwischenziehen oder deinen Turm schlagen kann. Fehlen alle drei Auswege, ist es Matt.",
  },
  {
    key: "passant", title: "En passant",
    rule: "Ein Bauer läuft gleich zwei Felder und landet direkt neben deinem. Du darfst ihn so schlagen, als wäre er nur ein Feld gelaufen. Aber nur, wenn du es gleich im nächsten Zug machst!",
    example: "Schwarz hat gerade D7–D5 gespielt. Dein Bauer zieht von E5 nach D6. Der schwarze Bauer verschwindet von D5. Wie bei jedem Zug muss dein König sicher bleiben.",
    fen: "6k1/8/8/3pP3/8/8/8/6K1 w - d6 0 2",
    ask: "Der schwarze Bauer ist gerade von D7 nach D5 gezogen. Kannst du ihn im Vorbeigehen schnappen?",
    hint: "Auf D6 ist der schwarze Bauer vorbeigekommen.",
    line: ["e5d6"], arrows: [["e5d6"]],
    notes: ["Dein Bauer steht auf D6. Das leere Zielfeld ist die Besonderheit beim Schlagen en passant."],
  },
  {
    key: "promotion", title: "Die Umwandlung",
    rule: "Dein Bauer hat es bis ans Ende geschafft! Jetzt wählst du eine Dame, einen Turm, einen Läufer oder einen Springer. Du darfst sogar zwei Damen haben.",
    example: "Meistens ist die Dame am stärksten. Hier kann nur ein Springer von C8 aus gleichzeitig König und Turm angreifen.",
    fen: "8/r1P1k3/8/8/8/8/8/6K1 w - - 0 1",
    ask: "Dein Bauer darf sich verwandeln! Wer kann gleich danach König und Turm angreifen?",
    hint: "Wähle auf C8 den Springer.",
    line: ["c7c8n"], arrows: [["c8e7","c8a7"]],
    notes: ["Eine Unterverwandlung! Der Springer gibt Schach und greift zugleich den Turm an. Eine Dame könnte das hier nicht."],
  },
  ...advanced,
  ...openings,
  ...patterns,
  ...traps,
  ...academy,
];

export function topics(saved) {
  return Array.isArray(saved) ? saved.slice(0, 5).map((entry) => {
    const key = entry?.topic ?? entry;
    return chapters.some((c) => c.key === key) ? key : null;
  }) : [];
}

export function recommend(recent, learned, elo = 1000) {
  if (elo >= 1500 || advanced.every(c => learned.includes(c.key))) {
    const target = courses.findLastIndex(([, rating]) => rating <= elo);
    const pending = academy.filter(c => !learned.includes(c.key));
    const pick = pending.find(c => c.course === target) ?? pending[0];
    if (pick) return pick;
  }
  if (elo > 1000) {
    const focus = {
      protect: "defender", tactics: "doubleCheck", mate: "smother",
      defend: "anastasia", center: "opposition", castle: "smother",
    };
    const pending = advanced.filter(c => !learned.includes(c.key));
    const weight = c => recent.filter(t => focus[t] === c.key).length;
    if (pending.length) return pending.sort((a,b) => weight(b) - weight(a))[0];
  }
  const counts = new Map();
  for (const key of recent) {
    if (key && !learned.includes(key)) counts.set(key, (counts.get(key) || 0) + 1);
  }
  const favorite = [...counts].sort((a,b) => b[1] - a[1])[0];
  const key = favorite?.[0] ?? chapters.find((c) => !learned.includes(c.key))?.key ?? recent.find(Boolean) ?? "protect";
  return chapters.find((c) => c.key === key);
}

const prompts = {
  protect: "Wenn dein Gegner zieht, schau kurz nach. Wer ist jetzt in Gefahr?",
  defend: "Bevor du ziehst, schau kurz nach, wo dein Gegner Schach geben könnte.",
  castle: "Wer steht noch zwischen König und Turm? Mach den Weg für die Rochade frei.",
  center: "Hol deine Springer und Läufer raus. Wer kann dir in der Mitte helfen?",
  mate: "Schach! Schau mal, wo der König noch rauskommt.",
  tactics: "Welche zwei Figuren könntest du mit einem Zug angreifen?",
};

const section = c => c.course != null ? "academy" : c.trap ? "traps" : c.pattern ? "patterns" : c.opening ? "openings" : advanced.includes(c) ? "advanced" : "basics";
const color = c => c.fen.split(" ")[1] === "b" ? "Schwarz" : "Weiß";
function variationPreview({ title, moves, focus, text, risk }) {
  const board = new Chess();
  for (const move of moves.split(" ")) board.move(move);
  const pieces = board.board().flat().filter(Boolean);
  const label = title + " · Markierte Felder " + focus.join(", ").toUpperCase();
  return `<details class="variation">
    <summary>Entdecken · ${title}</summary>
    <p>${text}</p>
    ${diagram({ pieces, squares: pieces.map(p => p.square), black: false, focus, label })}
    <p class="notation">${openingNotation(board.history())}</p>
    <p>${risk}</p>
  </details>`;
}

function openingPage(c, onBoard) {
  const { title, story, plan, risk, variation } = openingStories[c.key];
  const tip = `<button id="listenStrategy" class="quiet">${icon("Volume2")}Hugos Tipp anhören</button>
    <details class="transcript" ${onBoard ? "open" : ""}>
      <summary>Hugos Tipp mitlesen</summary>
      <p>${c.rule}</p><p>${explanations[c.key]}</p><p>${c.example}</p>
    </details>`;
  return `<div class="openingPage">
    ${tip}
    <section class="openingStory"><h3>${icon("Castle")}${title}</h3><p>${story}</p></section>
    <h3 class="openingPlan">${icon("Lightbulb")}Dein Plan mit ${color(c)}</h3><p>${plan}</p>
    <h3>${icon("Shield")}Worauf du achten solltest</h3><p>${risk}</p>
    <details class="openingMoves">
      <summary>Zugfolge der Übung</summary>
      <p class="notation">${c.notation}</p>
      <small>S = Springer · L = Läufer · D = Dame · K = König · x = schlägt · + = Schach · O-O = kurze Rochade</small>
    </details>
    ${variation ? variationPreview(variation) : ""}
  </div>`;
}

function strategy(c) {
  return `<button id="listenStrategy" class="quiet">${icon("Volume2")}Anhören</button>
    <p>${c.rule}</p><p>${explanations[c.key]}</p>`;
}

export function chapterText(c, onBoard = false) {
  if (c.opening) return openingPage(c, onBoard);
  if (onBoard) return strategy(c) + `<p>${c.course == null ? c.example : c.ask}</p>`;
  const heading = c.pattern ? `<h3>Zielbild · ${color(c)}</h3>${diagram(c)}` : "<h3>Am Brett</h3>";
  return strategy(c) + heading + `<p>${c.example}</p>`;
}

export function guide(modal, name, recent, learned, elo, play, chapter, bindStrategy, back, suggestion) {
  const next = chapters.find(c => c.key === suggestion?.key) ?? recommend(recent, learned, elo);
  const count = recent.filter((key) => key === next.key).length;
  const why = suggestion ? suggestion.why + " " + (prompts[next.key] || next.rule) : count && prompts[next.key]
    ? "Das Thema passt zu " + count + " von " + recent.length + " deiner letzten Computerpartien. " + prompts[next.key]
    : learned.length === chapters.length
      ? "Wow, du hast alle Kapitel geschafft! Welchen Trick möchtest du noch mal ausprobieren?"
      : advanced.includes(next)
        ? "Probier mal, drei Schritte vorauszudenken. Du ziehst, Schwarz antwortet. Und dann?"
        : "Probier’s doch erst mal selbst. Ich helfe dir, wenn du magst.";
  let course = chapter?.course ?? next.course ?? 0;
  // Open the overview on the section to show, before modal() picks the focus.
  const list = (id = section(chapter ?? next)) => modal("Thema auswählen", `
    ${back ? '<button id="backToLearning" class="quiet">' + icon("ChevronLeft") + 'Lernen</button>' : ""}
    <div class="explanation"><img src="./hugo.svg" alt="Hugo"><p id="guideWelcome"></p></div>
    <button id="suggested">Jetzt üben · ${next.title}</button>
    <div class="guideHead">Nachschlagen <span>${learned.length} / ${chapters.length} gelöst</span></div>
    <div class="guideTabs">
      <button class="quiet" id="basics">Grundlagen</button>
      <button class="quiet" id="patterns">Merkbilder</button>
      <button class="quiet" id="openings">Eröffnungen</button>
      <button class="quiet" id="advanced">Über 1000 Elo</button>
      <button class="quiet" id="traps">Eröffnungsfallen</button>
      <button class="quiet" id="academy">Meisterakademie</button>
    </div>
    <label id="courseChoice" hidden>Trainingsbereich
      <select id="course">${courses.map(([title, rating], i) => {
        const solved = academy.filter(c => c.course === i && learned.includes(c.key)).length;
        return '<option value="' + i + '">' + title + ' · ' + rating + '+ · ' + solved + '/10</option>';
      }).join("")}</select>
    </label>
    <div id="openingIntro" hidden>
      <p>Entdecke die Geschichte hinter jedem Namen. Bei Italienisch, Schottisch und London findest du noch eine zweite Idee mit Brettbild.</p>
    </div>
    <div class="guideList">${chapters.map((c,i) =>
      '<button class="quiet" data-chapter="'+i+'"><span>'+(learned.includes(c.key) ? icon("Check") : c.pattern ? patternIcon(c.key) : c.course != null ? academy.indexOf(c)%10+1 : i+1)+'</span>'+c.title+
      (c.opening || c.pattern || c.trap || c.course != null ? '<small>'+color(c)+'</small>' : '')+'<b>'+icon("ChevronRight")+'</b></button>').join("")}</div>`, () => {
    if (back) document.querySelector("#backToLearning").onclick = back;
    const tabs = document.querySelectorAll(".guideTabs button");
    const select = document.querySelector("#course");
    select.value = String(course);
    select.onchange = () => { course = Number(select.value); group("academy"); };
    function group(id) {
      const master = id === "academy";
      document.querySelector("#courseChoice").hidden = !master;
      tabs.forEach(b => b.setAttribute("aria-pressed", b.id === id));
      document.querySelector("#openingIntro").hidden = id !== "openings";
      const tip = master && suggestion && course === next.course ? why : master ? courses[course][2] : id === "traps"
        ? "Wehr die Falle erst mal ab. Dann tausch die Seiten. Findest du jetzt selbst das Matt?"
        : id === "openings"
        ? "Probiere Italienisch, Spanisch und Schottisch. Was ändert sich beim dritten weißen Zug?"
        : id === "patterns"
          ? "Fang mit den kurzen Hörnern an. Schau vor jedem Zug, ob dein Gegner etwas droht."
          : why;
      document.querySelector("#guideWelcome").textContent = (name ? "Hallo " + name + "! " : "Hallo! ") + tip;
      document.querySelector("#suggested").hidden = (master && !(suggestion && course === next.course)) || id === "openings" || id === "patterns" || id === "traps";
      document.querySelectorAll("[data-chapter]").forEach(b => {
        const item = chapters[Number(b.dataset.chapter)];
        b.hidden = section(item) !== id || (master && item.course !== course);
      });
    }
    tabs.forEach(b => b.onclick = () => group(b.id));
    group(id);

    document.querySelector("#suggested").onclick = () => play(chapters.indexOf(next));
    document.querySelectorAll("[data-chapter]").forEach((button) => {
      button.onclick = () => {
        const i = Number(button.dataset.chapter), c = chapters[i];
        if (c.course != null) {
          const pieces = new Chess(c.fen).board().flat().filter(Boolean);
          const preview = diagram({ pieces, squares: pieces.map(p => p.square), black: color(c) === "Schwarz" });
          modal(c.title, `<div class="guidePage"><h3>${courses[course][0]} · ${color(c)} am Zug</h3>
            ${strategy(c)}${preview}<p>${c.ask}</p>
            <small>Du spielst ${(c.line.length+1)/2} ${c.line.length === 1 ? "Zug" : "Züge"}. Hugo zeigt eine mögliche Antwortfolge. Andere Pläne können ebenfalls gut sein.</small></div>
            <button id="tryChapter">Mit ${color(c)} üben</button>
            <button class="quiet" id="contents">Zur Meisterakademie</button>`, () => {
            const stop = bindStrategy(c);
            document.querySelector("#tryChapter").onclick = () => { stop(); play(i); };
            document.querySelector("#contents").onclick = () => { stop(); list("academy"); };
          });
          return;
        }
        const action = c.trap ? (c.failure ? "Abwehren" : "Angreifen") + " mit " + color(c)
          : openingStories[c.key]?.variation ? c.title + " üben" : "Auf dem Brett ausprobieren";
        modal(c.title, `<div class="guidePage">${chapterText(c)}</div>
          <button id="tryChapter">${action}</button>
          <button class="quiet" id="contents">Zur Kapitelübersicht</button>`, () => {
          const stop = bindStrategy(c);
          document.querySelector("#tryChapter").onclick = () => { stop(); play(i); };
          document.querySelector("#contents").onclick = () => { stop(); list(section(c)); };
        });
      };
    });
  });
  list();
}

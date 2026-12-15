import { explanations } from "./explanations.js";
import { academy, courses } from "./academy.js";
import { icon, patternIcon } from "./symbols.js";
import { Chess } from "chess.js";
import { traps } from "./traps.js";
import { patterns, diagram } from "./patterns.js";
import { openings } from "./openings.js";
import { advanced } from "./advanced.js";
import { lessons } from "./analysis.js";

export const chapters = [
  {
    key: "protect", title: "Figuren sichern",
    rule: "Was greift der letzte Zug an? Suche zuerst die bedrohte Figur. Du kannst sie wegziehen, decken oder den Angreifer schlagen.",
    example: "Der schwarze Turm auf A8 zielt auf deinen Läufer. Bring ihn auf die lange Diagonale A1–H8 und gib dabei Schach.",
    fen: "r6k/8/8/B7/8/8/8/6K1 w - - 0 1",
    ask: "Rette den Läufer auf A5 mit einem Schachgebot.",
    hint: "Auf C3 steht dein Läufer sicher und sieht bis zum König.",
    line: ["a5c3"], arrows: [["c3h8"]],
    notes: ["Jetzt greift der Läufer den König an. Schwarz muss auf das Schach reagieren. So hast du beim Retten gleich Zeit gewonnen."],
  },
  {
    ...lessons[0], key: "center",
    rule: "D4, E4, D5 und E5 sind das Zentrum. Von dort erreichen deine Figuren schnell beide Seiten des Bretts.",
    example: "Mit E2–E4 öffnest du Wege für Läufer und Dame. Antwortet Schwarz mit E7–E5, greift Springer G1–F3 den Bauern an. Diese drei Züge beginnen viele offene Partien.",
  },
  {
    ...lessons[1], key: "castle", title: "Die Rochade",
    rule: "Zieh den König zwei Felder zum Turm. Der Turm springt auf die andere Seite des Königs. Beide dürfen noch nie gezogen haben. Dazwischen muss alles frei sein.",
    example: "Kurz geht der weiße König von E1 nach G1, lang nach C1. Er darf weder im Schach stehen noch über ein angegriffenes Feld ziehen oder dort landen. Der Turm darf angegriffen sein.",
  },
  {
    key: "defend", title: "König schützen",
    rule: "Prüfe bei Schach drei Auswege. Kannst du den Angreifer schlagen, die Angriffslinie blockieren oder mit dem König ausweichen? Gegen ein Springerschach hilft Dazwischenziehen nie.",
    example: "Die schwarze Dame schaut von H4 über G3 und F2 auf E1. Ein Bauer kann die Linie unterbrechen und dabei die Dame angreifen.",
    fen: "rnb1kbnr/pppp1ppp/8/4p3/7q/P4P2/1PPPP1PP/RNBQKBNR w KQkq - 1 3",
    ask: "Schach! Welcher Bauer kann sich vor die Dame stellen und sie gleichzeitig angreifen?",
    hint: "Schau auf den Bauern auf G2.",
    line: ["g2g3"], arrows: [["g3h4"]],
    notes: ["Auf G3 blockiert dein Bauer die Diagonale. Die Dame kann ihn zwar schlagen, aber dann schlägt dein Bauer von H2 zurück."],
  },
  {
    ...lessons[2], key: "tactics",
    rule: "Eine Figur greift zwei Ziele gleichzeitig an. Besonders stark ist eine Gabel mit Schach, weil der Gegner zuerst seinen König retten muss.",
    example: "Suche zuerst die beiden Ziele. Hier stehen König und Turm auf E8 und A8. Von welchem Feld erreicht ein Springer beide?",
  },
  {
    key: "pin", title: "Die Fesselung",
    rule: "Steht eine Figur vor ihrem König in der Angriffslinie, darf sie den König nicht freigeben. Vor der Dame könnte sie wegziehen, aber das kann teuer werden.",
    example: "Ein Läufer auf B5 schaut über C6 und D7 nach E8. Solange der schwarze König dort steht, darf der Springer auf C6 nicht wegspringen.",
    fen: "4k3/8/2n5/8/8/8/5P2/4KB2 w - - 0 1",
    ask: "Fessle den Springer auf C6 mit deinem Läufer an den König.",
    hint: "Verlängere die Linie von E8 über C6 bis B5.",
    line: ["f1b5"], arrows: [["b5c6","c6e8"]],
    notes: ["Der Springer kann nicht ziehen. Sonst stünde sein König im Schach. Anders als beim Spieß steht hier der König hinten."],
  },
  {
    ...lessons[3], key: "skewer",
    rule: "Beim Spieß greifst du die wertvollere Figur vorne an. Weicht sie aus, kannst du die Figur dahinter schlagen.",
    example: "Der König steht vor der Dame auf der siebten Reihe. Gib mit dem Turm von der Seite Schach und beobachte, welche Linie frei wird.",
  },
  {
    ...lessons[4], key: "mate",
    rule: "Beim Grundreihenmatt sperren die eigenen Figuren den König am Brettrand ein. Ein Turm oder eine Dame gibt von der Seite Schach.",
    example: "Prüfe vor dem Angriff, ob der König fliehen kann oder eine Figur dazwischenziehen oder deinen Turm schlagen kann. Fehlen alle drei Auswege, ist es Matt.",
  },
  {
    key: "passant", title: "En passant",
    rule: "Ein gegnerischer Bauer zieht beim ersten Zug zwei Felder und landet direkt neben deinem Bauern. Nur im unmittelbar folgenden Zug darfst du ihn so schlagen, als wäre er nur ein Feld gezogen.",
    example: "Schwarz hat gerade D7–D5 gespielt. Dein Bauer zieht von E5 nach D6. Der schwarze Bauer verschwindet von D5. Wie bei jedem Zug muss dein König sicher bleiben.",
    fen: "6k1/8/8/3pP3/8/8/8/6K1 w - d6 0 2",
    ask: "Schwarz zog gerade D7–D5. Wie schlägst du im Vorbeigehen?",
    hint: "Auf D6 ist der schwarze Bauer vorbeigekommen.",
    line: ["e5d6"], arrows: [["e5d6"]],
    notes: ["Dein Bauer steht auf D6. Das leere Zielfeld ist die Besonderheit beim Schlagen en passant."],
  },
  {
    key: "promotion", title: "Die Umwandlung",
    rule: "Auf der letzten Reihe wird ein Bauer sofort zu Dame, Turm, Läufer oder Springer. Du darfst auch eine zweite Dame wählen.",
    example: "Meistens ist die Dame am stärksten. Hier kann nur ein Springer von C8 aus gleichzeitig König und Turm angreifen.",
    fen: "8/r1P1k3/8/8/8/8/8/6K1 w - - 0 1",
    ask: "Verwandle den Bauern mit einer Gabel gegen König und Turm.",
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

// A training suggestion, never a verdict on a sacrifice.
export function gameTopic(moves, side) {
  const opponent = moves.filter((m) => m.color !== side);
  if (opponent.at(-1)?.san.endsWith("#")) return "defend";
  if (opponent.some((m) => m.captured && m.captured !== "p" &&
    !new Chess(m.after).moves({ verbose: true }).some((r) => r.captured && r.to === m.to)))
    return "protect";
  const opening = moves.filter((m) => m.color === side).slice(0, 10);
  if (opening.length >= 6 && !opening.slice(0, 6).some((m) => ["b","n"].includes(m.piece)))
    return "center";
  if (opening.length === 10 && !opening.some((m) => m.san.startsWith("O-O")))
    return "castle";
  return null;
}

export function reviewTopic(items) {
  const key = items.reduce((best, item) =>
    item.loss >= 100 && (!best || item.loss > best.loss) ? item : best, null);
  if (!key) return null;
  if (key.danger) return "defend";
  if (key.attack) return "mate";
  if (key.consequence?.length >= 2) {
    const board = new Chess(key.fen);
    const move = board.move(key.consequence[0]);
    const reply = board.move(key.consequence[1]);
    if (!move.captured && gameTopic([reply], move.color) === "protect") return "protect";
  }
  return "tactics";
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
  protect: "Frag dich nach jedem gegnerischen Zug, welche deiner Figuren jetzt angegriffen ist.",
  defend: "Bevor du ziehst, schau kurz nach, wo dein Gegner Schach geben könnte.",
  castle: "Schau in der Eröffnung, wie du den Weg für die Rochade frei bekommst.",
  center: "Versuch in den ersten Zügen, mit Springern und Läufern die Mitte anzugreifen.",
  mate: "Prüfe bei jedem Schachgebot, wohin der König noch fliehen kann.",
  tactics: "Welche zwei Figuren könntest du mit einem Zug angreifen?",
};

const section = c => c.course != null ? "academy" : c.trap ? "traps" : c.pattern ? "patterns" : c.opening ? "openings" : advanced.includes(c) ? "advanced" : "basics";
const color = c => c.fen.split(" ")[1] === "b" ? "Schwarz" : "Weiß";
export function strategy(c) {
  return `<button id="listenStrategy" class="quiet">${icon("Volume2")}Anhören</button>
    <p>${c.rule}</p><p>${explanations[c.key]}</p>`;
}

export function guide(modal, name, recent, learned, elo, play, chapter, bindStrategy) {
  const next = recommend(recent, learned, elo);
  const count = recent.filter((key) => key === next.key).length;
  const why = count && prompts[next.key]
    ? "Das Thema passt zu " + count + " von " + recent.length + " deiner letzten Computerpartien. " + prompts[next.key]
    : learned.length === chapters.length
      ? "Du hast alle Kapitel geschafft. Lass uns eine Idee wiederholen."
      : advanced.includes(next)
        ? "Denk drei Halbzüge voraus. Was spielst du, wie antwortet Schwarz und wie geht dein Plan dann weiter?"
        : "Probiere den Zug selbst, bevor du dir die Lösung anschaust.";
  let course = chapter?.course ?? next.course ?? 0;
  const list = () => modal("Hugos Schach-Guide", `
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
      <p>Wer kontrolliert die Mitte? Welche Figur kann mitspielen? Wie kommt mein König in Sicherheit?</p>

    </div>
    <div class="guideList">${chapters.map((c,i) =>
      '<button class="quiet" data-chapter="'+i+'"><span>'+(learned.includes(c.key) ? icon("Check") : c.pattern ? patternIcon(c.key) : c.course != null ? academy.indexOf(c)%10+1 : i+1)+'</span>'+c.title+
      (c.opening || c.pattern || c.trap || c.course != null ? '<small>'+color(c)+'</small>' : '')+'<b>'+icon("ChevronRight")+'</b></button>').join("")}</div>`, () => {
    const tabs = document.querySelectorAll(".guideTabs button");
    const select = document.querySelector("#course");
    select.value = String(course);
    select.onchange = () => { course = Number(select.value); group("academy"); };
    function group(id) {
      const master = id === "academy";
      document.querySelector("#courseChoice").hidden = !master;
      tabs.forEach(b => b.setAttribute("aria-pressed", b.id === id));
      document.querySelector("#openingIntro").hidden = id !== "openings";
      const tip = master ? courses[course][2] : id === "traps"
        ? "Versuche zuerst die Abwehr. Dann wechsle die Seite und finde selbst das Matt."
        : id === "openings"
        ? "Probiere Italienisch, Spanisch und Schottisch. Was ändert sich beim dritten weißen Zug?"
        : id === "patterns"
          ? "Fang mit den kurzen Hörnern an. Schau vor jedem Zug, ob dein Gegner etwas droht."
          : why;
      document.querySelector("#guideWelcome").textContent = (name ? "Hallo " + name + "! " : "Hallo! ") + tip;
      document.querySelector("#suggested").hidden = master || id === "openings" || id === "patterns" || id === "traps";
      document.querySelectorAll("[data-chapter]").forEach(b => {
        const item = chapters[Number(b.dataset.chapter)];
        b.hidden = section(item) !== id || (master && item.course !== course);
      });
    }
    tabs.forEach(b => b.onclick = () => group(b.id));
    group(section(chapter ?? next));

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
            document.querySelector("#contents").onclick = () => { stop(); list(); group("academy"); };
          });
          return;
        }
        modal(c.title, `<div class="guidePage">${strategy(c)}${c.pattern ? `<h3>Zielbild · ${color(c)}</h3>${diagram(c)}` : c.opening ? `<h3>Deine Seite · ${color(c)}</h3>
            <p class="notation">${c.notation}</p>
            <small>S = Springer · L = Läufer · x = schlägt · O-O = kurze Rochade</small>
            <h3>Worauf du achten kannst</h3>` : "<h3>Am Brett</h3>"}<p>${c.example}</p></div>
          <button id="tryChapter">${c.trap ? (c.failure ? "Abwehren" : "Angreifen") + " mit " + color(c) : "Auf dem Brett ausprobieren"}</button>
          <button class="quiet" id="contents">Zur Kapitelübersicht</button>`, () => {
          const stop = bindStrategy(c);
          document.querySelector("#tryChapter").onclick = () => { stop(); play(i); };
          document.querySelector("#contents").onclick = () => { stop(); list(); group(section(c)); };
        });
      };
    });
  });
  list();
}

import { icon } from "./symbols.js";
import { coachText, explainSquares } from "./coaching.js";
import { Chess } from "chess.js";
import {
  lessons,
  analyse,
  review,
  explain,
  label,
  colors,
  contrast,
} from "./analysis.js";

const $ = (s) => document.querySelector(s);
const button = (id, text, disabled = false) =>
  '<button id="' +
  id +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  text +
  "</button>";
const square = (s, flip) => {
  const x = s.charCodeAt(0) - 97,
    y = 8 - Number(s[1]);
  return flip ? [7.5 - x, 7.5 - y] : [x + 0.5, y + 0.5];
};
export function arrows(lines, flip) {
  if (!lines.length) return;
  const svg = lines
    .map((pair, i) => {
      const [x, y] = square(pair.slice(0, 2), flip),
        [a, b] = square(pair.slice(2, 4), flip);
      const angle = (Math.atan2(b - y, a - x) * 180) / Math.PI;
      const len = Math.hypot(a - x, b - y) - 0.21;
      return `<g transform="translate(${x} ${y}) rotate(${angle})" fill="${i ? "#ffba33" : "#18d5c6"}" stroke="#142342" stroke-width=".035" stroke-linejoin="round"><path d="M.23 -.072H${len - 0.33}V-.18L${len} 0L${len - 0.33} .18V.072H.23Z"/></g>`;
    })
    .join("");
  $("#board").insertAdjacentHTML(
    "beforeend",
    '<svg aria-hidden="true" class="arrows" viewBox="0 0 8 8">' +
      svg +
      "</svg>",
  );
}

export function school({
  stars,
  personal,
  remember,
  openGuide,
  explainStrategy,
  mastered,
  solve,
  moves,
  side,
  reviewNow,
  refresh,
  exit,
  sound,
}) {
  const human = side;
  let items = lessons,
    index = 0,
    mode = "line",
    step = 0,
    position,
    feedback = "",
    show = false,
    cancel,
    results,
    loading = false;
  const panel = $("#study");
  const study = {
    start,
    chapter,
    close,
    choose,
    paint,
    get practice() {
      return (items === lessons || items === personal) && !loading;
    },
    get blackBelow() {
      return items === personal && items[index]?.fen.split(" ")[1] === "b";
    },
    get board() {
      return position;
    },
    get canMove() {
      return (
        !loading &&
        step % 2 === 0 &&
        step < items[index].line.length &&
        (step <= 2 || items === personal) &&
        mode === "line"
      );
    },
  };
  const solved = new Set(stars);
  let assisted = false;
  function chapter(i) {
    items = personal;
    select(i);
  }
  function start(initial) {
    document.body.classList.add("learning");
    if (initial !== undefined) chapter(initial);
    else if (reviewNow) loadReview();
    else select(0);
  }
  function close(silent = false) {
    cancel?.();
    document.body.classList.remove("learning");
    if (silent !== true) exit();
  }
  function loadReview() {
    loading = true;
    position = new Chess(moves.at(-1).after);
    refresh();
    const ready = (data) => {
      results = data;
      items = review(moves, data, side);
      if (side === human) remember(items);
      loading = false;
      select(
        items.reduce(
          (best, item, i) => (item.loss > items[best].loss ? i : best),
          0,
        ),
      );
    };
    if (results) return ready(results);
    cancel = analyse(
      moves,
      (i, n) => {
        $("#progress").textContent = "Stellung " + (i + 1) + " von " + n;
        $("#meter").value = i / n;
      },
      ready,
      () => {
        panel.innerHTML =
          '<section class="panel"><h2>Analyse pausiert</h2><p>Ich konnte Stockfish nicht starten. Deine Partie ist gespeichert.</p>' +
          button("retry", "Erneut versuchen") +
          button("classes", "Zu den Übungen") +
          "</section>";
        $("#retry").onclick = loadReview;
        $("#classes").onclick = classes;
      },
    );
  }
  function classes() {
    cancel?.();
    loading = false;
    items = lessons;
    select(0);
  }
  function variation(item, branch) {
    return branch === "failure" ? item.failure.line : item[branch];
  }
  function select(i, branch = "line", n = 0) {
    if (!n) assisted = false;
    index = i;
    mode = branch;
    step = n;
    feedback = "";
    show = false;
    position = new Chess(items[i].fen);
    for (const lan of variation(items[i], branch).slice(0, n)) position.move(lan);
    refresh();
  }
  function choose(lan) {
    const item = items[index];
    if (lan === item.line[step]) {
      if (items === lessons && !show && step === 0) {
        solved.add(index);
        solve(index);
      }
      if (items === personal && !assisted && step + 1 === item.line.length)
        mastered(item.key);
      sound(true);
      select(index, "line", step + 1);
      feedback =
        study.practice ? "Gut gefunden! " : "Das ist auch meine Idee! ";
      refresh();
    } else if (step === 0 && lan === item.failure?.line[0]) {
      select(index, "failure", 1);
    } else if (item.course != null) {
      const attempt = new Chess(position.fen());
      const move = attempt.move(lan);
      const mate = attempt.moves({ verbose: true }).find(m => m.san.endsWith("#"));
      const retry = "Für Hugos Plan ziehe von " + item.line[step].slice(0, 2).toUpperCase() + ".";
      feedback = move.san.endsWith("#") ? "Auch das ist Matt! " + retry
        : mate ? "Vorsicht! " + label(mate) + " wäre matt. " + retry
        : attempt.isStalemate() ? "Das wäre Patt. " + retry : retry;
      refresh();
    } else if (item.opening || item.pattern) {
      feedback = "Auch dieser Zug ist möglich. Für diese Variante suche einen Zug von " +
        item.line[step].slice(0, 2) + ".";
      refresh();
    } else {
      const test = new Chess(position.fen());
      const m = test.move(lan);
      const reply =
        test.moves({ verbose: true }).find((r) => r.san.includes("#")) ||
        test.moves({ verbose: true }).find((r) => r.to === m.to && r.captured);
      if (item.trap && !reply?.san.endsWith("#") && !m.san.endsWith("#")) {
        feedback = "Für diese Variante probiere einen Zug von " +
          item.line[step].slice(0, 2) + ".";
        refresh();
        return;
      }
      feedback = m.san.endsWith("#")
        ? "Auch das ist Matt! Schau dir jetzt meine Lösung an."
        : reply
          ? "Nach " +
            label(m) +
            " kann " +
            colors[test.turn()] +
            " mit " +
            label(reply) +
            (reply.san.includes("#") ? " mattsetzen." : " zurückschlagen.")
          : "Du hast " +
            label(m) +
            " probiert. " +
            (step === 2
              ? "Schau auf " + item.line[2].slice(0, 2) + "."
              : item.hint);
      refresh();
    }
  }
  function paint(flip, selected) {
    const back = button("leave", "Zur Partie");
    const topic = items === personal ? items[index]
      : items === lessons ? personal.find(c => c.line === items[index].line) : null;
    $("#top").innerHTML = '<span class="schoolName">' +
      (topic ? button("why", icon("Volume2") + "Hugo erklärt") : "Hugos Schachschule") +
      "</span>" + back;
    if (topic) $("#why").onclick = () => explainStrategy(topic);
    $("#leave").onclick = close;
    if (loading) {
      $("#bottom").textContent = "Partieanalyse";
      panel.innerHTML =
        '<section class="panel"><h2>Hugo prüft deine Züge</h2><img class="waiting" alt="" src="./hugo.svg"><p id="progress">Stockfish startet …</p><progress id="meter" max="1" value="0"></progress>' +
        button("classes", "Lieber üben") +
        "</section>";
      $("#classes").onclick = classes;
      return;
    }
    const item = items[index],
      custom = items === personal,
      practice = study.practice,
      failure = mode === "failure",
      variationInfo = failure ? item.failure : item,
      guided = item.opening || item.pattern || item.trap || item.course != null,
      seq = variation(item, mode);
    const m = position.history({ verbose: true }).at(-1);
    const note =
      (!practice && step === 1 ? contrast(item, mode) : null) ||
      (m ? explain(position, m) : null);
    let text = step
      ? variationInfo.notes?.[step - 1] || note.text
      : mode === "line"
        ? item.ask
        : "Spiele die Variante Schritt für Schritt ab.";
    if (guided && study.canMove && step) text = "Du bist dran. " + text;
    if (feedback && study.canMove) text = "";
    if (show)
      text =
        label(position.moves({ verbose: true }).find((m) => m.lan === seq[step])) +
        ". " +
        (item.course != null ? item.notes[step] : step === 2
          ? "Schau auf " + item.line[2].slice(0, 2) + "."
          : item.opening || item.pattern ? item.notes[0] : item.hint);
    const lines = show
      ? [seq[step]]
      : step
        ? variationInfo.arrows?.[step - 1] || note.arrows
        : [];
    if (!guided && step === 2 && study.canMove && !feedback)
      text += " Finde den nächsten Zug!";
    if (step && !lines.length && !practice) lines.push(m.lan);
    if (!selected) arrows(lines, practice ? study.blackBelow : flip);
    if (item.pattern && step === item.line.length)
      for (const square of item.squares)
        $('#board [data-s="' + square + '"]').classList.add("patternGoal");
    const title = failure ? "Falle · " + step + "/" + seq.length
      : guided
      ? (study.blackBelow ? "Schwarz" : "Weiß") + " · " + step + "/" + seq.length
      : practice
      ? "Übung " + (index + 1) + " von " + items.length
      : mode === "actual"
        ? "Gespielt"
        : mode === "consequence"
          ? "Mögliche Antwort"
          : "Hugos Idee";
    $("#bottom").innerHTML =
      "<span>" +
      title +
      "</span><span>" +
      (m
        ? colors[m.color] + " · " + coachText(label(m))
        : colors[position.turn()] + " am Zug") +
      "</span>";
    const choices = items
      .map(
        (it, i) =>
          '<option value="' +
          i +
          '" ' +
          (index === i ? "selected" : "") +
          ">" +
          (practice
            ? (!custom && solved.has(i) ? "★ " : "") + (i + 1) + ". "
            : it.loss >= 100
              ? "◆ "
              : "") +
          coachText(it.title) +
          "</option>",
      )
      .join("");
    const final = step === seq.length;
    const controls = !step && mode === "line"
      ? button("clue", show ? "Ausblenden" : "Hinweis") +
        (item.failure ? button("showTrap", "Falle zeigen") : "") +
        button("forward", "Zug zeigen")
      : button("prev", failure && step === 1 ? "Neu versuchen" : icon("ChevronLeft") + "Zurück", !step) +
        button("forward", final ? (failure ? "Abwehren" : "Nochmal")
          : failure && step + 1 === seq.length ? "Matt zeigen"
          : guided && study.canMove ? "Zug zeigen"
          : step ? "Weiter" + icon("ChevronRight") : "Abspielen");
    panel.innerHTML = `
 <section class="panel teaching">
 <div class="row"><h2>${custom ? "Schach-Guide" : practice ? "Übungen" : "Partieanalyse"}</h2>${custom ? "" : practice ? "<strong>★ " + solved.size + " / " + items.length + "</strong>" : '<button id="switch">' + colors[side] + icon("ArrowLeftRight") + "</button>"}</div>
 <select aria-label="${practice ? "Übung" : "Partiezug"}" id="pick">${choices}</select>
 <div class="speech"><img src="./hugo.svg" alt="Hugo"><p aria-live="polite"></p><button class="readMore" aria-label="Hugos Erklärung öffnen">${icon("ChevronRight")}</button></div>
 <div class="pair">${controls}</div>
 </section>
 <section class="panel path">
 ${
   practice
     ? "<h2>" + coachText(item.title) + "</h2>"
     : '<div class="branches">' +
       [
         ["actual", "Partie"],
         ["consequence", "Antwort"],
         ["line", "Hugos Idee"],
       ]
         .map(
           ([key, title]) =>
             '<button data-branch="' +
             key +
             '" aria-pressed="' +
             (mode === key) +
             '">' +
             title +
             "</button>",
         )
         .join("") +
       "</div>"
 }
 <p>${custom ? item.rule : practice ? "Spiele den ersten Zug auf dem Brett. Für eine selbst gefundene Lösung bekommst du einen Stern." : mode === "actual" ? "So habt ihr in der Partie gespielt." : mode === "consequence" ? "So könnte die andere Seite auf den gespielten Zug reagieren." : item.same ? "Dein Zug und Hugos Vorschlag stimmen überein." : item.loss >= 100 ? "◆ Hier sieht Stockfish eine Chance, deine Stellung zu verbessern." : "Vergleiche die beiden Pläne. Auch andere Züge können gut sein."}</p>
 <div class="pair">${button("earlier", icon("ChevronLeft") + "Vorherige" + (practice ? "" : "r Zug"), index === 0)}${button("later", (practice ? "Nächste" : "Nächster Zug") + icon("ChevronRight"), index === items.length - 1)}</div>
 </section>
 ${button("personal", custom && final && !assisted && !failure ? icon("Check") + "Zum Guide" : "Schach-Guide")}
 ${item.trap ? button("otherSide", item.failure ? "Angreifen" : "Abwehren") : custom ? button("classes", "Zu den Übungen") : ""}
 ${practice ? (moves.length ? button("review", "Partie besprechen") : "") : button("classes", "Zu den Übungen")}`;
    explainSquares($(".speech p"), feedback + text, !selected && show);
    $("#pick").onchange = (e) => select(+e.target.value);
    $("#earlier").onclick = () => select(index - 1);
    $("#later").onclick = () => select(index + 1);
    $("#forward").onclick = () => {
      if (study.canMove) assisted = true;
      if (failure && final) select(index);
      else select(index, mode, final ? 0 : step + 1);
    };
    if ($("#prev")) $("#prev").onclick = () =>
      failure && step === 1 ? select(index) : select(index, mode, step - 1);
    if ($("#showTrap")) $("#showTrap").onclick = () => select(index, "failure", 1);
    if ($("#otherSide")) $("#otherSide").onclick = () =>
      chapter(personal.findIndex(c => c.key === item.partner));
    if ($("#clue"))
      $("#clue").onclick = () => {
        assisted = true;
        show = !show;
        feedback = "";
        refresh();
      };
    $("#personal").onclick = () => openGuide(guided ? item : undefined);
    if ($("#classes")) $("#classes").onclick = classes;
    if ($("#review")) $("#review").onclick = loadReview;
    if ($("#switch"))
      $("#switch").onclick = () => {
        side = side === "w" ? "b" : "w";
        loadReview();
      };
    panel
      .querySelectorAll("[data-branch]")
      .forEach(
        (b) =>
          (b.onclick = () =>
            select(
              index,
              b.dataset.branch,
              b.dataset.branch === "line" ? 0 : 1,
            )),
      );
  }
  return study;
}

import "@fontsource/fredoka/latin-600.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import {
  createIcons,
  Palette,
  Settings,
  Volume2,
  VolumeX,
  Undo2,
  RefreshCw,
  ScrollText,
  Lightbulb,
  Swords,
  X,
  Bot,
  UserRound,
  GraduationCap,
  ChevronDown,
} from "lucide";
import { Chess } from "chess.js";
import { piece, landscape } from "./art.js";
import { stop, search, classic, value } from "./engine.js";
const $ = (s) => document.querySelector(s),
  board = $("#board"),
  dialog = $("dialog");
const icons = () =>
  createIcons({
    nameAttr: "data-icon",
    icons: {
      Palette,
      Settings,
      Volume2,
      VolumeX,
      Undo2,
      RefreshCw,
      ScrollText,
      Lightbulb,
      Swords,
      X,
      Bot,
      UserRound,
      GraduationCap,
      ChevronDown,
    },
  });
document.querySelectorAll("button[data-icon],h2[data-icon]").forEach((el) => {
  el.insertAdjacentHTML(
    "afterbegin",
    '<i data-icon="' + el.dataset.icon + '"></i>',
  );
  delete el.dataset.icon;
});
$("#night").innerHTML = landscape();
import {
  current,
  localGame,
  keepGame,
  profilePrefs,
  profiles,
  rememberPrefs,
  record,
  solve,
} from "./profiles.js";
import { avatars } from "./backend/model.js";
import { school } from "./school.js";
import { names, colors } from "./analysis.js";
let study;
const view = () => study?.board || game;
function openSchool(reviewNow = false) {
  dialog.close();
  clear();
  drag = null;
  study = school({
    stars: current().stars,
    solve,
    moves: end() ? history() : [],
    side: prefs.human,
    reviewNow,
    sound: tone,
    refresh() {
      selected = null;
      draw();
    },
    exit() {
      study = null;
      selected = null;
      render();
      respond();
    },
  });
  study.start();
  window.scrollTo(0, 0);
}
$("#school").onclick = () => openSchool(!!end());
const game = new Chess();
let prefs, training, result;
function restore() {
  const saved = localGame();
  prefs = {
    level: "easy",
    human: "w",
    flip: false,
    ...saved.prefs,
    ...profilePrefs(),
  };
  game.reset();
  try {
    for (const move of saved.moves || []) game.move(move);
  } catch {
    game.reset();
  }
  training = !!saved.training;
  result = saved.result || "";
}
restore();
let selected,
  tip,
  busy = false,
  thinking = false,
  delay,
  audio,
  warning = "";
const history = () => game.history({ verbose: true });
const other = (c) => (c === "w" ? "b" : "w");
const friend = () => prefs.level === "two";
const player = () => friend() || game.turn() === prefs.human;
const levelName = () =>
  ({ easy: "Einsteiger", medium: "Fortgeschritten", two: "Zu zweit" })[
    prefs.level
  ] || prefs.level + " Elo";
function save() {
  keepGame({
    moves: game.history(),
    prefs: { level: prefs.level, human: prefs.human, flip: prefs.flip },
    training,
    result,
  });
  rememberPrefs(prefs);
}
function finish() {
  if (!current().id || friend() || result) return;
  if (training) {
    result = "Training · Elo unverändert";
    return;
  }
  const score = game.isCheckmate()
    ? game.turn() === prefs.human
      ? 0
      : 1
    : 0.5;
  const opponent =
    { easy: 600, medium: 1000 }[prefs.level] || Number(prefs.level);
  const before = current().elo;
  record({ kind: "result", score, opponent });
  const delta = current().elo - before;
  result =
    "Schachburg-Elo " +
    current().elo +
    " (" +
    (delta > 0 ? "+" : "") +
    delta +
    ")";
}
function badge() {
  const p = current();
  $("#profiles span").textContent = p.id ? avatars[p.avatar] : "👤";
  $("#profiles b").textContent = p.name || "Profile";
  $("#profiles").setAttribute(
    "aria-label",
    "Familienprofile · " + (p.name || "Gast"),
  );
}
function tone(high = false) {
  if (!prefs.sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume();
  const o = audio.createOscillator(),
    gain = audio.createGain();
  o.frequency.value = high ? 740 : 390;
  o.frequency.exponentialRampToValueAtTime(
    high ? 440 : 120,
    audio.currentTime + 0.12,
  );
  gain.gain.setValueAtTime(0.14, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18);
  o.connect(gain).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + 0.2);
}
function end() {
  if (game.isCheckmate())
    return "Schachmatt! " + colors[other(game.turn())] + " gewinnt.";
  if (game.isStalemate()) return "Patt! Beide Seiten spielen unentschieden.";
  if (game.isThreefoldRepetition()) return "Remis durch Stellungswiederholung.";
  if (game.isInsufficientMaterial())
    return "Remis! Die Figuren reichen nicht mehr für ein Matt.";
  if (game.isDraw()) return "Remis nach der 50-Züge-Regel.";
}
function coach() {
  if (warning) return warning;
  if (end()) return end();
  if (thinking) return "Ich suche einen guten Zug für dich …";
  if (tip) return tip.text;
  if (!player())
    return "Dein Gegner denkt nach … Welche deiner Figuren sind geschützt?";
  if (game.inCheck())
    return "Schach! Kannst du den Angreifer schlagen, den Weg blockieren oder mit dem König fliehen?";
  if (selected)
    return (
      names[game.get(selected).type] +
      " auf " +
      selected +
      ". " +
      {
        p: "Bauern ziehen geradeaus und schlagen schräg.",
        n: "Zwei Felder gerade, eins zur Seite. Du kannst sogar über Figuren springen!",
        b: "Läufer ziehen schräg und bleiben auf ihrer Feldfarbe.",
        r: "Türme ziehen geradeaus oder zur Seite.",
        q: "Die Dame kann gerade und schräg ziehen.",
        k: "Der König darf nie auf ein bedrohtes Feld ziehen.",
      }[game.get(selected).type]
    );
  const last = history().at(-1);
  if (!last)
    return "Hallo! Ich bin Hugo. Versuche, mit deinen Bauern die Mitte zu erobern.";
  const danger = boardSquares()
    .filter(
      (s) =>
        game.get(s)?.color === game.turn() &&
        game.isAttacked(s, other(game.turn())) &&
        !game.isAttacked(s, game.turn()),
    )
    .sort((a, b) => value[game.get(b).type] - value[game.get(a).type])[0];
  if (danger)
    return (
      "Pass auf! " +
      names[game.get(danger).type] +
      " auf " +
      danger +
      " ist angegriffen und ungedeckt. Kannst du helfen?"
    );
  if (last.captured)
    return (
      "Auf " + last.to + " wurde geschlagen. Kannst du sicher zurückschlagen?"
    );
  if (game.moves().includes("O-O"))
    return "Du kannst kurz rochieren! Ziehe den König zwei Felder zum Turm.";
  if (history().length < 10)
    return "Bring Springer und Läufer ins Spiel. Von der Mitte aus erreichen sie viele Felder.";
  return (
    "Welche Felder greift die Figur auf " +
    last.to +
    " an? Prüfe das vor deinem Zug."
  );
}
function boardSquares() {
  const arr = Array.from(
    { length: 64 },
    (_, i) => "abcdefgh"[i % 8] + (8 - Math.floor(i / 8)),
  );
  return prefs.flip && !study?.practice ? arr.reverse() : arr;
}
function draw() {
  const game = view();
  const last = game.history({ verbose: true }).at(-1),
    legal = selected ? game.moves({ square: selected, verbose: true }) : [];
  board.innerHTML = boardSquares()
    .map((s, i) => {
      const p = game.get(s),
        target = legal.find((m) => m.to === s);
      const cls = [
        (i + Math.floor(i / 8)) % 2 ? "dark" : "",
        s === selected ? "selected" : "",
        target ? (p ? "take" : "dot") : "",
        last && [last.from, last.to].includes(s) ? "last" : "",
        tip && [tip.from, tip.to].includes(s) ? "suggest" : "",
        p?.type === "k" && p.color === game.turn() && game.inCheck()
          ? "check"
          : "",
      ].join(" ");
      return `<button data-s="${s}" aria-label="${s} ${p ? colors[p.color] + " " + names[p.type] : ""}" class="${cls}">${i % 8 ? "" : "<small>" + s[1] + "</small>"}${i < 56 ? "" : '<small class="file">' + s[0] + "</small>"}${p ? piece(p) : ""}</button>`;
    })
    .join("");
  if (study) return study.paint(prefs.flip, selected);
  $("#advice").textContent = coach();
  $("#hint").disabled = !!end() || !player() || thinking;
  $("#hint").lastChild.textContent = tip ? "Tipp ausblenden" : "Tipp zeigen";
}
function render() {
  badge();
  save();
  document.body.dataset.theme = prefs.theme;
  document.body.dataset.pieces = prefs.pieces;
  $("#sound").innerHTML =
    '<i data-icon="' + (prefs.sound ? "Volume2" : "VolumeX") + '"></i>';
  $("#sound").setAttribute("aria-pressed", prefs.sound);
  $("#tutor").setAttribute("aria-checked", prefs.tutor);
  $("#coach").classList.toggle("off", !prefs.tutor);
  for (const [id, c] of [
    ["#top", prefs.flip ? "w" : "b"],
    ["#bottom", prefs.flip ? "b" : "w"],
  ]) {
    const bot = !friend() && c !== prefs.human,
      active = c === game.turn();
    $(id).innerHTML =
      `<span class="avatar ${bot ? "bot" : ""}"><i data-icon="${bot ? "Bot" : "UserRound"}"></i></span>${bot ? (+prefs.level ? "Stockfish" : "Computer") : friend() ? colors[c] : "Du"} ${bot ? '<button class="level">' + levelName() + '<i data-icon="ChevronDown"></i></button>' : friend() ? "" : '<span class="color">' + colors[c] + "</span>"}<span class="status">${active ? end() || (game.inCheck() ? "Schach! " : "") + (bot ? "Denkt nach …" : "Am Zug") : ""}</span>`;
  }
  if (current().id && !friend()) {
    const row = $(
      prefs.human === (prefs.flip ? "w" : "b") ? "#top" : "#bottom",
    );
    row.querySelector(".avatar").textContent = avatars[current().avatar];
    const username = document.createElement("span");
    username.className = "playerName";
    username.textContent = current().name;
    row.querySelector(".avatar").nextSibling.replaceWith(username);
    row.querySelector(".color").textContent = current().elo + " Elo";
  }
  const list = game.history();
  $("#count").textContent =
    list.length === 1 ? "1 Halbzug" : list.length + " Halbzüge";
  $("#moves").innerHTML = list.length
    ? list
        .map(
          (m, i) =>
            (i % 2 ? "" : "<b>" + (i / 2 + 1) + ".</b>") +
            "<span>" +
            m.replace(
              /[KQBNR]/g,
              (x) => ({ K: "K", Q: "D", B: "L", N: "S", R: "T" })[x],
            ) +
            "</span>",
        )
        .join("")
    : "<div>Noch keine Züge</div>";
  $("#moves").scrollTop = $("#moves").scrollHeight;
  $("#undo").disabled =
    (!!result && !training) ||
    !list.length ||
    (!friend() && prefs.human === "b" && list.length === 1);
  icons();
  draw();
}
const field = (s) => board.querySelector('[data-s="' + s + '"]');
function play(lan) {
  const m = game.move(lan);
  if (end()) finish();
  selected = tip = null;
  render();
  tone(m.captured || game.inCheck());
  const dest = field(m.to),
    src = field(m.from);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dest.querySelector("svg").animate(
      [
        {
          transform: `translate(${src.offsetLeft - dest.offsetLeft}px,${src.offsetTop - dest.offsetTop}px)`,
        },
        { transform: "scale(1.13)", offset: 0.8 },
        { transform: "none" },
      ],
      { duration: 270, easing: "ease-out" },
    );
    if (m.captured || game.isCheckmate())
      for (let i = 0; i < 16; i++) {
        const star = document.createElement("i");
        star.textContent = "✦";
        dest.append(star);
        star.animate(
          [
            { opacity: 1 },
            {
              transform: `rotate(${i * 22.5}deg) translateY(${40 + Math.random() * 65}px)`,
              opacity: 0,
            },
          ],
          { delay: 190, duration: 620, fill: "both" },
        ).onfinish = () => star.remove();
      }
  }
  if (end())
    delay = setTimeout(
      () =>
        modal(
          "Partie beendet",
          "<p>" +
            end() +
            (result ? "</p><p>" + result : "") +
            '</p><button id="reviewGame">Mit Hugo besprechen</button><button id="again">Neue Partie</button>',
          () => {
            $("#again").onclick = setup;
            $("#reviewGame").onclick = () => openSchool(true);
          },
        ),
      700,
    );
  else respond();
}
function respond() {
  if (player() || end()) return;
  busy = true;
  delay = setTimeout(() => {
    const done = (m) => {
      busy = false;
      if (!m) {
        training = true;
        prefs.level = "medium";
        warning =
          "Stockfish ist nicht verfügbar. Der klassische Gegner übernimmt.";
      }
      play(m || classic(game, "medium"));
    };
    if (+prefs.level) search(game, prefs.level, done);
    else done(classic(game, prefs.level));
  }, 500);
}
function clear() {
  stop();
  clearTimeout(delay);
  busy = thinking = false;
  selected = tip = null;
  warning = "";
}
function submit(lan) {
  if (study) study.choose(lan);
  else play(lan);
}
function choose(s) {
  const game = view();
  if (study ? !study.canMove : busy || !player() || end()) return;
  if (thinking) clear();
  const options = selected
    ? game.moves({ square: selected, verbose: true }).filter((m) => m.to === s)
    : [];
  if (options.length > 1)
    return modal(
      "Bauern umwandeln",
      options
        .map(
          (m) =>
            '<button data-m="' +
            m.lan +
            '">' +
            names[m.promotion] +
            "</button>",
        )
        .join(""),
      () => {
        dialog.querySelectorAll("[data-m]").forEach(
          (b) =>
            (b.onclick = () => {
              dialog.close();
              submit(b.dataset.m);
            }),
        );
      },
    );
  if (options.length) {
    submit(options[0].lan);
    return;
  }
  selected = selected !== s && game.get(s)?.color === game.turn() ? s : null;
  draw();
}
let drag;
board.onpointerdown = (e) => {
  const from = e.target.closest("[data-s]")?.dataset.s;
  if (
    !from ||
    e.button !== 0 ||
    (study ? !study.canMove : busy || !player() || end()) ||
    view().get(from)?.color !== view().turn()
  )
    return;
  drag = { from, x: e.clientX, y: e.clientY, id: e.pointerId };
};
window.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  if (!drag.active) {
    if (Math.hypot(x, y) < 6) return;
    if (thinking) clear();
    drag.active = true;
    board.setPointerCapture(e.pointerId);
    selected = drag.from;
    draw();
  }
  const svg = field(drag.from).querySelector("svg");
  svg.style.zIndex = 6;
  svg.style.transform = "translate(" + x + "px," + y + "px) scale(1.12)";
});
window.addEventListener("pointerup", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const active = drag.active;
  drag = null;
  if (!active) return;
  const to = document
    .elementFromPoint(e.clientX, e.clientY)
    ?.closest("[data-s]")?.dataset.s;
  draw();
  if (to && to !== selected) choose(to);
});
window.addEventListener("pointercancel", () => {
  if (drag) {
    drag = null;
    draw();
  }
});
board.onclick = (e) => {
  const s = e.target.closest("[data-s]")?.dataset.s;
  if (s) choose(s);
};
$("#undo").onclick = () => {
  clear();
  training = true;
  game.undo();
  if (!player()) game.undo();
  render();
};
$("#flip").onclick = () => {
  prefs.flip = !prefs.flip;
  render();
};
$("#sound").onclick = () => {
  prefs.sound = !prefs.sound;
  tone();
  render();
};
$("#tutor").onclick = () => {
  prefs.tutor = !prefs.tutor;
  if (player() && !end()) clear();
  render();
};
$("#hint").onclick = () => {
  if (tip) {
    tip = null;
    draw();
    return;
  }
  selected = null;
  thinking = true;
  warning = "";
  draw();
  search(game, null, (lan) => {
    thinking = false;
    training = true;
    save();
    const best = lan || classic(game, "medium");
    const m = game.moves({ verbose: true }).find((m) => m.lan === best);
    const why = m.san.includes("#")
      ? "Das ist Schachmatt!"
      : m.san.includes("+")
        ? "So gibst du Schach."
        : m.captured
          ? "Damit schlägst du eine Figur."
          : m.isKingsideCastle() || m.isQueensideCastle()
            ? "Bei der Rochade bringst du den König in Sicherheit."
            : ["d4", "d5", "e4", "e5"].includes(m.to)
              ? "Damit besetzt du die Mitte."
              : m.from[1] === (game.turn() === "w" ? "1" : "8") &&
                  ["b", "n"].includes(m.piece)
                ? "So bringst du eine Figur ins Spiel."
                : "Welche Felder kontrollierst du danach?";
    tip = {
      ...m,
      text:
        names[m.piece] +
        " von " +
        m.from +
        " nach " +
        m.to +
        (m.promotion ? " zu " + names[m.promotion] : "") +
        ". " +
        why,
    };
    draw();
  });
};
function modal(title, html, bind) {
  $("#title").textContent = title;
  $("#options").innerHTML = html;
  bind();
  if (!dialog.open) dialog.showModal();
}
function select(id, label, opts, val) {
  return (
    "<label>" +
    label +
    '<select id="' +
    id +
    '">' +
    Object.entries(opts)
      .map(
        ([v, name]) =>
          '<option value="' +
          v +
          '" ' +
          (val === v ? "selected" : "") +
          ">" +
          name +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function setup() {
  modal(
    "Neue Partie",
    select(
      "mode",
      "Gegner",
      {
        easy: "Klassisch · Einsteiger",
        medium: "Klassisch · Fortgeschritten",
        sf: "Stockfish 19 Lite",
        two: "Zu zweit am Gerät",
      },
      +prefs.level ? "sf" : prefs.level,
    ) +
      `<label id="strength">Spielstärke <output></output><input type="range" min="1320" max="3190" step="10" value="${+prefs.level || 1320}"><small>Engine-Richtwert. Die tatsächliche Stärke hängt von Gerät und Bedenkzeit ab.</small></label>` +
      select(
        "side",
        "Deine Farbe",
        { w: "Weiß", b: "Schwarz", random: "Zufällig" },
        prefs.human,
      ) +
      '<label><input id="learn" type="checkbox" ' +
      (prefs.tutor ? "checked" : "") +
      '> Mit Professor Hugo</label><button id="start">Partie starten</button>' +
      (game.history().length && !end()
        ? "<small>Damit ersetzt du die laufende Partie.</small>"
        : ""),
    () => {
      const mode = $("#mode"),
        range = $("#strength input");
      mode.onchange = () => {
        $("#strength").hidden = mode.value !== "sf";
        $("#side").parentNode.hidden = mode.value === "two";
      };
      range.oninput = () => ($("output").textContent = range.value + " Elo");
      mode.onchange();
      range.oninput();
      $("#start").onclick = () => {
        clear();
        game.reset();
        training = false;
        result = "";
        prefs.level = mode.value === "sf" ? range.value : mode.value;
        prefs.human = friend()
          ? "w"
          : $("#side").value === "random"
            ? Math.random() < 0.5
              ? "w"
              : "b"
            : $("#side").value;
        prefs.flip = prefs.human === "b";
        prefs.tutor = $("#learn").checked;
        dialog.close();
        render();
        respond();
      };
    },
  );
}
$("#new").onclick = setup;
$("#arena").onclick = (e) => {
  if (e.target.closest(".level")) setup();
};
$("#style").onclick = () =>
  modal(
    "Brett und Figuren",
    select(
      "theme",
      "Brett",
      { wood: "Honigholz", lake: "Bergsee", moss: "Waldmoos" },
      prefs.theme,
    ) +
      select(
        "pieces",
        "Figuren",
        {
          ink: "Elfenbein und Tinte",
          berry: "Schnee und Brombeere",
          gold: "Gold und Ebenholz",
        },
        prefs.pieces,
      ),
    () => {
      for (const id of ["theme", "pieces"])
        $("#" + id).onchange = (e) => {
          prefs[id] = e.target.value;
          render();
        };
    },
  );
$("#gear").onclick = () =>
  modal(
    "Einstellungen",
    '<button id="manage">Familienprofile</button>' +
      select(
        "volume",
        "Spieltöne",
        { on: "An", off: "Aus" },
        prefs.sound ? "on" : "off",
      ) +
      select(
        "help",
        "Professor Hugo",
        { on: "An", off: "Aus" },
        prefs.tutor ? "on" : "off",
      ) +
      '<p>Die Partie wird auf diesem Gerät gespeichert.</p><small>Schachregeln mit chess.js · <a href="https://github.com/nmrugg/stockfish.js">Stockfish.js 19</a> · <a href="./Copying.txt">GPLv3</a> · <a href="./stockfish-source.tar.gz" download>Engine-Quellcode</a> · <a href="./nn-61e7af4bb97d.nnue" download>Netz</a> · <a href="./Licenses.txt">Lizenzen</a> · <a href="https://github.com/sebastian-software/schachburg">GitHub</a></small>',
    () => {
      $("#manage").onclick = showProfiles;
      $("#volume").onchange = () => $("#sound").click();
      $("#help").onchange = () => $("#tutor").click();
    },
  );
const showProfiles = profiles({
  modal,
  activate() {
    clear();
    drag = null;
    if (study) {
      study.close(true);
      study = null;
    }
    restore();
    render();
    respond();
  },
  apply() {
    Object.assign(prefs, profilePrefs());
    if (!study && !drag) render();
  },
});
render();
respond();

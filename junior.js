import { animal, icon as glyph } from "./symbols.js";
import { ambience, resetEffects, sparkle } from "./effects.js";
import { Chess } from "chess.js";
import {
  skills,
  bonuses,
  taskAt,
  solution,
  evaluate,
  mark,
  recommend,
} from "./tactics.js";
import { arrows } from "./arrows.js";
import { announce, keepFocus } from "./panel.js";
import { lines } from "./narrator.js";

const $ = (s) => document.querySelector(s);
const field = (s) => $('[data-s="' + s + '"]');
const stars = (p, k) =>
  Array.from({ length: 5 }, (_, i) =>
    p.stars.includes(k * 5 + i) ? "★" : "☆",
  ).join("");
export function junior({
  progress,
  voice,
  prefs,
  save,
  refresh,
  exit,
  modal,
  sound,
}) {
  let task,
    index,
    position,
    step,
    hints,
    helped,
    won,
    locked,
    key,
    linesOnBoard,
    timeout,
    repeat = false,
    closed = false;
  const panel = $("#study");
  function say(id, done) {
    key = id;
    if (prefs.sound && prefs.kidsVoice) voice.play(id, lines[id], done);
  }
  function setup(i) {
    clearTimeout(timeout);
    index = i;
    repeat = progress.stars.includes(i);
    task = taskAt(i, repeat);
    const preset = {
      gorilla: ["jungle", "monkeys"],
      banana: ["jungle", "monkeys"],
      stadium: ["stadium", "team"],
    }[task.kind];
    document.body.dataset.theme = preset?.[0] ?? prefs.theme;
    document.body.dataset.pieces = preset?.[1] ?? prefs.pieces;
    resetEffects();
    ambience(document.body.dataset.theme, prefs.effects);
    position = new Chess(task.fen);
    step = hints = 0;
    won = locked = helped = false;
    linesOnBoard = [];
    say(task.kind);
    refresh();
  }
  function record(solved) {
    mark(progress, index, solved, helped);
    save();
  }
  function prompt() {
    key =
      step && ["guard", "fork"].includes(task.kind)
        ? task.kind + "Again"
        : task.kind;
    linesOnBoard = [];
    hints = 0;
    locked = false;
    refresh();
  }
  function win(arrows = [], id = task.kind + "Yes") {
    won = true;
    linesOnBoard = arrows;
    const complete = progress.stars.length === 29 && !repeat && index < 30;
    record(true);
    sound(true);
    say(id, () => {
      if (!closed && won && key === id)
        voice.play(complete ? "finish" : "next");
    });
    refresh();
    const last = position.history({ verbose: true }).at(-1);
    sparkle(
      $("#board"),
      field(last?.from ?? task.focus),
      field(last?.to ?? task.focus),
      true,
      task.kind === "mate",
      task.kind === "stadium",
    );
  }
  function glide(move) {
    if (
      !prefs.effects ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const dest = field(move.to),
      from = field(move.from);
    dest
      .querySelector(".piece")
      ?.animate(
        [
          {
            transform:
              "translate(" +
              (from.offsetLeft - dest.offsetLeft) +
              "px," +
              (from.offsetTop - dest.offsetTop) +
              "px)",
          },
          { transform: "none" },
        ],
        { duration: 380, easing: "ease-out" },
      );
  }
  function miss(id, reply, before) {
    if (!helped) {
      helped = true;
      record(false);
    }
    locked = true;
    linesOnBoard = reply ? [reply.lan] : [];
    say(id);
    refresh();
    const restore = () => {
      position = new Chess(before);
      prompt();
    };
    if (reply) {
      timeout = setTimeout(() => {
        position.move(reply);
        refresh();
        glide(reply);
        timeout = setTimeout(restore, 1600);
      }, 950);
    } else timeout = setTimeout(restore, 1800);
  }
  function choose(lan) {
    if (locked || won) return;
    const result = evaluate(task, position, lan, step);
    const before = position.fen();
    const move = position.move(lan);
    if (!result.ok) {
      const reply = result.reply;
      let id = "again";
      if (reply?.captured)
        id =
          task.kind === "guard" && reply.to === move.to
            ? "safe"
            : move.captured && reply.to === move.to
              ? "trap"
              : "danger";
      else if (task.kind === "mate" && position.inCheck() && reply) id = "miss";
      miss(id, reply, before);
      return;
    }
    if (!step && ["guard", "fork"].includes(task.kind)) {
      locked = true;
      linesOnBoard = result.arrows;
      say(task.kind + "Reply");
      refresh();
      timeout = setTimeout(() => {
        position.move(result.reply);
        step++;
        prompt();
        glide(result.reply);
      }, 2400);
      return;
    }
    if (task.kind === "banana" && step < 2) {
      locked = true;
      linesOnBoard = [result.reply.lan];
      say("bananaMore");
      refresh();
      timeout = setTimeout(() => {
        position.move(result.reply);
        step++;
        prompt();
        glide(result.reply);
      }, 900);
      return;
    }
    win(
      result.arrows,
      ["stadium", "gorilla"].includes(task.kind)
        ? "blockYes"
        : task.kind + "Yes",
    );
  }
  function tap(square) {
    if (task.kind !== "spot") {
      if (
        !won &&
        !locked &&
        position.get(square)?.color === "w" &&
        !$("#board .selected") &&
        !step &&
        !hints &&
        index === 5
      ) {
        say("move");
      }
      return false;
    }
    if (won || locked) return true;
    const threat = solution(task, position);
    if (square === task.focus) win([threat]);
    else {
      if (!helped) {
        helped = true;
        record(false);
      }
      linesOnBoard = [threat];
      say("notSpot");
      refresh();
    }
    return true;
  }
  function hint() {
    if (!helped) {
      helped = true;
      record(false);
    }
    const answer = solution(task, position, step);
    hints++;
    linesOnBoard = hints > 1 ? [answer] : [];
    const brief =
      step && task.kind !== "banana" ? task.kind + "Again" : task.kind + "Hint";
    say(
      hints === 1 && lines[brief]
        ? brief
        : task.kind === "spot"
          ? "spotHint"
          : "show",
    );
    if (!lines[brief]) linesOnBoard = [answer];
    refresh();
  }
  function map() {
    say("map");
    modal(
      "Deine Lernreise",
      '<div id="route">' +
        skills
          .map(
            ([kind, icon, title], k) =>
              '<button data-skill="' +
              k +
              '"><span>' +
              glyph(["Eye","Footprints","Shield","Gift","Zap","Crown"][k]) +
              "</span>" +
              title +
              "<strong>" +
              Array.from(stars(progress, k), star =>
                '<span class="' + (star === "★" ? "won" : "") + '">' + glyph("Star") + "</span>",
              ).join("") +
              "</strong></button>",
          )
          .join("") +
        '</div><div id="adventures">' +
        bonuses
          .map(
            ([, icon, title], k) =>
              '<button data-bonus="' +
              k +
              '" title="' +
              title +
              '">' +
              (k === 0 ? animal(8) : glyph(k === 1 ? "Ball" : "Banana")) +
              "</button>",
          )
          .join("") +
        "</div>",
      () => {
        $("#route").onclick = (e) => {
          const b = e.target.closest("button");
          if (!b) return;
          const start = +b.dataset.skill * 5;
          const group = [0, 1, 2, 3, 4].map((n) => n + start);
          const i =
            group.find((n) => progress.retry.includes(n)) ??
            group.find((n) => !progress.stars.includes(n)) ??
            (group.includes(index) ? start + ((index + 1) % 5) : start);
          $("dialog").close();
          setup(i);
        };
        $("#adventures").onclick = (e) => {
          const b = e.target.closest("button");
          if (!b) return;
          $("dialog").close();
          setup(30 + Number(b.dataset.bonus));
        };
      },
    );
    $("dialog").addEventListener(
      "close",
      () => {
        if (!closed && key === "map") {
          voice.stop();
          key = won ? "next" : task.kind;
          refresh();
        }
      },
      { once: true },
    );
  }
  function paint(flip, selected) {
    keepFocus(() => draw(flip, selected), "#repeat");
  }
  function draw(flip, selected) {
    const points = progress.stars.length;
    $("#top").innerHTML =
      '<span class="schoolName">Hugos Lernreise</span><button id="leave">Zur Partie</button>';
    $("#leave").onclick = () => close();
    $("#bottom").innerHTML =
      "<span>" +
      task.icon +
      " " +
      task.title +
      '</span><span class="earned">★ ' +
      points +
      " / 30</span>";
    if (!selected) arrows(linesOnBoard, false);
    if (!won && !locked && !selected) {
      if (task.kind === "banana")
        field(task.bananas[step]).classList.add("fruit");
      if ((task.kind === "guard" && !step) || hints) {
        const square = hints
          ? solution(task, position, step).slice(0, 2)
          : task.focus;
        field(square).classList.add("beacon");
      }
    }
    panel.innerHTML = `<section class="panel juniorPanel">
    <div class="row"><button id="map" aria-label="Lernreise und Abenteuer" ${locked ? "disabled" : ""}>${glyph("Map")}</button><strong>${index < 30 ? stars(progress, Math.floor(index / 5)) : task.kind === "banana" ? "🍌".repeat(step + 1) : task.icon}</strong><button id="speak" aria-label="Hugos Stimme" aria-pressed="${prefs.kidsVoice && prefs.sound}">${prefs.kidsVoice && prefs.sound ? glyph("Volume2") : glyph("VolumeX")}</button></div>
    <button id="repeat" aria-describedby="repeatHint"><img src="./hugo.svg" alt=""><span>${lines[key]}</span></button><span id="repeatHint" hidden>Noch einmal hören</span>
    <div class="kidActions"><button id="helpKid" aria-label="${won ? "Noch einmal" : "Hinweis"}" ${locked ? "disabled" : ""} class="${won ? "again" : ""}">${won ? glyph("RotateCcw") : glyph("Lightbulb")}</button>
    ${won ? `<button id="continue" aria-label="Weiter" class="won" ${locked ? "disabled" : ""}>${glyph("ArrowRight")}</button>` : `<button id="continue" class="skip" ${locked ? "disabled" : ""}>Überspringen</button>`}</div></section>`;
    announce(lines[key]);
    $("#repeat").onclick = () => {
      if (!prefs.sound || !prefs.kidsVoice) return $("#speak").click();
      say(key);
    };
    $("#speak").onclick = () => {
      prefs.kidsVoice = !(prefs.kidsVoice && prefs.sound);
      if (prefs.kidsVoice) prefs.sound = true;
      save();
      if (prefs.kidsVoice) say(key);
      else voice.stop();
      refresh();
    };
    $("#map").onclick = map;
    $("#helpKid").onclick = () => (won ? setup(index) : hint());
    $("#continue").onclick = () => {
      if (!won) {
        setup(index < 30 ? (index + 1) % 30 : 30 + ((index - 29) % 3));
        return;
      }
      if (
        index >= 30 ||
        (progress.stars.length === 30 && !progress.retry.length)
      )
        return map();
      setup(recommend(progress, index));
    };
  }
  function close(silent = false) {
    resetEffects();
    closed = true;
    clearTimeout(timeout);
    announce("");
    voice.stop();
    document.body.classList.remove("learning", "junior");
    if (!silent) exit();
  }
  return {
    start() {
      document.body.classList.add("learning", "junior");
      setup(recommend(progress));
    },
    close,
    choose,
    tap,
    paint,
    practice: true,
    blackBelow: false,
    get pieces() {
      return document.body.dataset.pieces;
    },
    get board() {
      return position;
    },
    get canMove() {
      return !locked && !won && task.kind !== "spot";
    },
  };
}

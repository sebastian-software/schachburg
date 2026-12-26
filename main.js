import { checkGoal } from "./goal.js";
import { booted } from "./failsafe.js";
import { welcome } from "./welcome.js";
import { animal, icon } from "./symbols.js";
import {
  reaction,
  resultComment,
  thinkingPause,
  highlight,
  matchSpeech,
} from "./commentary.js";
import comments from "./reactions.json";
import { explainSquares } from "./coaching.js";
import { junior } from "./junior.js";
import { lines, narrator } from "./narrator.js";
import { courses as starterCourses, plans, stepKeys, readPlans, guidanceEnabled, gamePlan } from "./game-plans.js";
import { calloutsActive, dangerPause, promptFor } from "./callouts.js";
import { bindOffline } from "./offline.js";
import { gameAudio } from "./soundtrack.js";
import { identifyOpening } from "./openings.js";
import { gameTopic, reviewTopic, readPractice, observeMove, practiceTip } from "./game-topics.js";
import "@fontsource/fredoka/latin-600.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import {
  createIcons,
  Map as MapIcon,
  Settings,
  Volume2,
  VolumeX,
  Undo2,
  ScrollText,
  Lightbulb,
  Swords,
  X,
  UserRound,
  GraduationCap,
  Search,
} from "lucide";
import { Chess } from "chess.js";
import { chessClock, controls, clockText } from "./chess-clock.js";
import { dreamSky, magicNames } from "./aurora.js";
import { animalNames, jungle } from "./jungle.js";
import { gestures, react } from "./gestures.js";
import { piece, landscape } from "./art.js";
import { stop, search, classic, value } from "./engine.js";
const $ = (s) => document.querySelector(s),
  board = $("#board"),
  dialog = $("dialog");
const icons = () =>
  createIcons({
    nameAttr: "data-icon",
    icons: {
      Map: MapIcon,
      Settings,
      Volume2,
      VolumeX,
      Undo2,
      ScrollText,
      Lightbulb,
      Swords,
      X,
      UserRound,
      GraduationCap,
      Search,
    },
  });
document.querySelectorAll("button[data-icon],h2[data-icon]").forEach((el) => {
  el.insertAdjacentHTML(
    "afterbegin",
    '<i data-icon="' + el.dataset.icon + '"></i>',
  );
  delete el.dataset.icon;
});
$("#pauseHint").innerHTML = icon("Lightbulb");
$("#night").innerHTML =
  landscape() +
  jungle() + dreamSky() +
  '<canvas id="stands"></canvas><canvas id="sky"></canvas>';
import { ambience, resetEffects, sparkle } from "./effects.js";
import { mission, preview } from "./discover.js";

import {
  claimResult,
  current,
  gameKey,
  localGame,
  newGameId,
  keepGame,
  profilePrefs,
  profiles,
  rememberPrefs,
  record,
  solve,
  trouble,
} from "./profiles.js";
import { target, strengthLabel } from "./strength.js";
import { ratingDialog, refreshRating } from "./rating.js";
import { evaluatePosition, forecast, standing } from "./standing.js";
import { updateRating } from "./backend/model.js";
import { arrows } from "./arrows.js";
import { names, colors } from "./analysis.js";
let study, plan, lesson, loadingLessons, lessonTicket = 0, schoolPending = 0;
// The school and its chapters load on first use and stay in the offline
// precache. Saved topics are checked against the chapters once they exist.
function lessons() {
  return (loadingLessons ??= Promise.all([
    import("./practice.js"),
    import("./explanations.js"),
    import("./school.js"),
    import("./mates.js"),
    import("./position-training.js"),
    import("./plan-practice.js"),
  ]).then(
    ([practice, { explanations }, { school }, { matePractice }, { positionTraining }, { planPractice }]) => {
      lesson = { ...practice, explanations, school, matePractice, positionTraining, planPractice };
      checkTopics();
      return lesson;
    },
    (error) => {
      loadingLessons = null;
      throw error;
    },
  ));
}
function checkTopics() {
  if (!lesson) return;
  recent = lesson.topics(recent);
  learned = lesson.chapters.filter((c) => learned.includes(c.key)).map((c) => c.key);
}
// Only the latest tap opens the school or guide, and only if nothing else,
// such as the junior journey or a dialog, took over in the meantime.
async function withLessons() {
  const ticket = ++lessonTicket,
    before = study,
    // modal() swaps the content of #options, so a new node means a new dialog.
    covered = () => [dialog.open, $("#welcome").open, $("#options").firstChild];
  const screen = covered();
  try {
    await lessons();
  } catch {
    // Another tab may have installed an update that removed this version's
    // chunks. A reload picks up the matching package.
    location.reload();
    return false;
  }
  return (
    ticket === lessonTicket &&
    study === before &&
    covered().every((value, i) => value === screen[i])
  );
}
const goalTraining = () => prefs.tutor && !friend() && prefs.matchGoal;
const exploring = () => !goalTraining() && prefs.explore && prefs.tutor;
const shownPlan = () => plan?.showBetter ? plan.alternative : plan;

const view = () => study?.board || shownPlan()?.board || game;
function logTopic(key) {
  recent = [key, ...recent].slice(0, 5);
  logged = true;
}
function bindStrategy(c, auto = prefs.narrate) {
  const button = $("#listenStrategy");
  const idle = button.innerHTML;
  let playing = false;
  function reset() {
    playing = false;
    button.innerHTML = idle;
  }
  function stop() {
    if (playing) voice.stop();
    reset();
    document.removeEventListener("visibilitychange", hidden);
    dialog.removeEventListener("close", stop);
  }
  button.onclick = () => {
    if (playing) {
      voice.stop();
      reset();
      return;
    }
    if (!prefs.sound) {
      button.textContent = "Bitte erst den Ton einschalten";
      return;
    }
    matchVoice.cancel();
    playing = true;
    button.innerHTML = icon("VolumeX") + "Stopp";
    const text = [c.rule, lesson.explanations[c.key], c.course == null ? c.example : c.ask].filter(Boolean).join(" ");
    voice.play(null, text, ok => {
      reset();
      if (!ok) button.textContent = "Ton nicht verfügbar · Erneut versuchen";
    });
  };
  function hidden() {
    if (document.hidden) reset();
  }
  document.addEventListener("visibilitychange", hidden);
  dialog.addEventListener("close", stop);
  if (auto && prefs.sound) button.click();
  return stop;
}
async function openGuide(chapter, back) {
  voice.stop();
  if (!(await withLessons())) return;
  lesson.guide(modal, current().name, recent, learned, baseline(), (i) => {
    dialog.close();
    if (!study) openSchool(false, i);
    else study.chapter(i);
  }, chapter, bindStrategy, back, practiceTip(practiceRecord));
}
async function openSchool(reviewNow = false, chapter, mode = "school") {
  pauseClock();
  // syncClock() keeps the clock paused while the school loads.
  schoolPending++;
  const ready = await withLessons().finally(() => schoolPending--);
  if (!ready) return syncClock();
  const { school, chapters, strategy } = lesson;
  dialog.close();
  clear();
  drag = null;
  const createStudy = { positions: lesson.positionTraining, mates: lesson.matePractice, plans: lesson.planPractice, school }[mode];
  study = createStudy({
    progress: solvedPlans, prefs, lines, voice, save, modal,
    stars: current().stars,
    personal: chapters,
    openGuide,
    explainStrategy(c) {
      modal(c.title, `<div class="guidePage">${strategy(c)}<p>${c.course == null ? c.example : c.ask}</p></div>`,
        () => bindStrategy(c, true));
    },
    mastered(key) {
      if (!learned.includes(key)) learned.push(key);
      delete practiceRecord.now[key];
      practiceRecord.games = practiceRecord.games.map(row => row.filter(k => k !== key));
      save();
    },
    remember(items) {
      if (!friend() && !reviewed) {
        const key = reviewTopic(items);
        if (!logged) logTopic(key || gameTopic(history(), prefs.human));
        else if (key && (key !== "tactics" || !recent[0])) recent[0] = key;
        reviewed = true;
        save();
      }
    },
    solve,
    moves: end() && game.history().length >= 2 ? history() : [],
    side: prefs.human,
    reviewNow: reviewNow && game.history().length >= 2,
    sound: tone,
    refresh() {
      selected = null;
      draw();
    },
    exit() {
      voice.stop();
      study = null;
      selected = null;
      render();
      respond();
    },
  });
  study.start(chapter);
  window.scrollTo(0, 0);
}
async function practiceCourse(key) {
  if (!await withLessons()) return;
  const index = lesson.chapters.findIndex(c => c.key === key);
  if (index >= 0) openSchool(false, index);
}
const path = (id, symbol, title, about) =>
  `<button id="${id}" class="quiet learnPath">${icon(symbol)}
    <span><strong>${title}</strong><small>${about}</small></span>${icon("ChevronRight")}</button>`;
function planMenu() {
  modal("Mit Plan spielen", `
    <button id="backToLearning" class="quiet">${icon("ChevronLeft")}Lernen</button>
    <div class="explanation" id="planCourses"><img src="./hugo.svg" alt="Hugo"><p>Was droht mir? Was kann ich selbst angreifen? Und wer könnte noch mitspielen?</p></div>
    ${starterCourses.map((course, i) => {
      const done = course.steps.filter(key => solvedPlans.includes(key)).length;
      return path("course" + i, done === course.steps.length ? "Check" : course.icon,
        course.title + " · " + done + "/" + course.steps.length, course.steps.map(key => plans[key].title).join(" · "));
    }).join("")}
    <small>Jeder Kurs startet bei deiner nächsten offenen Aufgabe. Für ein Häkchen löse sie ohne Hinweis. Deine Partie wartet auf dich.</small>
    ${guidanceChoice()}
    ${speechOptions("speechMode", prefs.tutor)}`, () => {
    $("#backToLearning").onclick = learnMenu;
    starterCourses.forEach(({steps}, i) => {
      $("#course" + i).onclick = () => openSchool(false, steps.find(k => !solvedPlans.includes(k)) ?? steps[0], "plans");
    });
    bindGuidance();
    bindSpeech();
  });
}
function learnMenu() {
  const suggestion = practiceTip(practiceRecord);
  const review = end() && game.history().length >= 2;
  modal("Was möchtest du üben?", [
    suggestion ? path("practiceTip", "Lightbulb", "Hugos Tipp · " + suggestion.title, suggestion.why) : "",
    path("journeyStart", "Map", "Erste Schritte", "Mit Bildern und Ton lernen"),
    path("planStart", "Footprints", "Mit Plan spielen", "Drei Einsteigerkurse · " + solvedPlans.length + " / " + stepKeys.length + " gelöst"),
    path("quickPractice", "Star", "Zugrätsel lösen", "Sterne für gute Züge sammeln"),
    path("mateStart", "Zap", "Mattaufgaben", "Matt in 1, 2 oder 3 Zügen"),
    path("scenarioStart", "Shield", "Stellungstraining", "Angreifen, verteidigen, Remis retten"),
    path("topicStart", "Crown", "Thema auswählen", "Eröffnungen, Fallen und Strategien"),
    review ? path("reviewStart", "RotateCcw", "Partie besprechen", "Mit Hugo die Partie durchgehen") : "",
  ].join(""), () => {
    if (suggestion) $("#practiceTip").onclick = () => practiceCourse(suggestion.key);
    $("#journeyStart").onclick = startJourney;
    $("#planStart").onclick = planMenu;
    $("#quickPractice").onclick = () => openSchool(false);
    $("#mateStart").onclick = () => openSchool(false, undefined, "mates");
    $("#scenarioStart").onclick = () => openSchool(false, undefined, "positions");
    $("#topicStart").onclick = () => openGuide(undefined, learnMenu);
    if (review) $("#reviewStart").onclick = () => openSchool(true);
  });
}
$("#school").onclick = learnMenu;
function musicStatus(state) {
  const button = $("#startMusic");
  if (!button) return;
  const running = prefs.music > 0 && state === "running";
  button.textContent = running
    ? prefs.nativeMusic
      ? "Musik stoppen"
      : "Musik neu starten"
    : "Musik starten";
  button.dataset.playing = String(running);
  $("#musicRange").hidden = prefs.nativeMusic;
  $("#musicStatus").textContent = !prefs.sound
    ? "Ton ist ausgeschaltet."
    : state === "unavailable"
      ? "Wiedergabe fehlgeschlagen. Wechsle den Audioplayer."
      : prefs.nativeMusic && (!prefs.music || running)
        ? "Lautstärke über die Tasten am Gerät regeln."
        : !prefs.music
          ? ""
          : running
            ? "Kein Ton? Prüfe die Medienlautstärke."
            : "Musik pausiert. Tippe auf „Musik starten“.";
}
const audio = gameAudio(musicStatus),
  voice = narrator(audio),
  tone = audio.tone;
const game = new Chess();
let clock, ticker, deferredReply;
let practiceRecord, solvedPlans, currentQuestion, spokenQuestion, lastCall;
let stateKey, gameId, prefs, training, result, guestRating, recent, reviewed, logged, learned, journey, lastRead;
const matchVoice = matchSpeech(voice);
const playedComments = new Map();
function speakComment(kind, final = false) {
  if (document.hidden) return;
  const choices = comments[kind];
  const i = playedComments.get(kind) || 0;
  playedComments.set(kind, (i + 1) % choices.length);
  matchVoice.say(choices[i], null, final);
}
const resetPause = thinkingPause(
  () =>
    prefs.sound &&
    prefs.commentate &&
    prefs.narrate &&
    prefs.tutor &&
    !study &&
    !dialog.open && !$("#welcome").open &&
    !document.hidden &&
    !drag &&
    !plan &&
    !tip &&
    !thinking &&
    player() &&
    !end(),
  () => speakComment("patience"),
);
for (const event of ["pointerdown", "pointerup", "keydown", "visibilitychange"])
  document.addEventListener(event, () => resetPause());
dialog.addEventListener("close", () => resetPause());
for (const modal of [dialog, $("#welcome")]) modal.addEventListener("close", announceShort);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) matchVoice.cancel();
});
function readCoach(text, force = false, requested = false) {
  if (
    !prefs.sound ||
    !(prefs.narrate || ((force || requested) && (prefs.commentate || calloutsActive(prefs)))) ||
    !text ||
    (!force && text === lastRead)
  )
    return;
  matchVoice.cancel();
  lastRead = text;
  voice.play(null, text);
}
function warnAndOfferRetry(pending) {
  voice.play(null, pending.text, ok => {
    if (!ok || pending.invited) return;
    // Let the child look at the arrow first. Only offer help while the
    // very same choice is still on screen and the warning has finished.
    setTimeout(() => {
      if (plan !== pending || pending.invited || study || !prefs.sound || voice.busy ||
          dialog.open || $("#welcome").open || document.hidden) return;
      pending.invited = true;
      voice.play("again");
    }, 1400);
  });
}
function announceShort() {
  if (!calloutsActive(prefs) || !prefs.sound || study || !player() || thinking || (warning && !plan) ||
      selected || tip || drag || end() || document.hidden || dialog.open || $("#welcome").open) return;
  if (plan && !plan.pause) return;
  // Drawing again (for instance after rotating the board) mustn't repeat a cue.
  const position = view().fen();
  if (lastCall === position) return;
  lastCall = position;
  if (plan) return warnAndOfferRetry(plan);
  const cue = promptFor(spokenQuestion);
  if (cue && (spokenQuestion.threatened || spokenQuestion.key === "check" || !voice.busy))
    voice.play(null, cue);
}
function announceAdvice() {
  matchVoice.cancel();
  if (!prefs.tutor || !prefs.sound || !player() || thinking) return;
  const text = $("#advice").textContent;
  if (tip) {
    readCoach(text, false, true);
    return;
  }
  if (calloutsActive(prefs)) return announceShort();
  if (!prefs.narrate || selected || (!game.history().length && !plan) || end())
    return;
  // Tactical explanations remain available on demand, even during blitz.
  if (plan?.cancel) return;
  if (plan) {
    matchVoice.suggest(
      text,
      () => !dialog.open && !$("#welcome").open && !drag && !document.hidden,
      false,
    );
    return;
  }
  const threat = text.match(
    /(Dame|Turm|Springer|Läufer) auf [A-H][1-8] (?:ist angegriffen|steht allein)/,
  );
  const piece =
    threat && Object.keys(names).find((key) => names[key] === threat[1]);
  const short = piece
    ? comments[piece][0]
    : text.endsWith("Kannst du sicher zurückschlagen?")
      ? "Kannst du sicher zurückschlagen?"
      : text;
  matchVoice.suggest(
    short,
    () => !dialog.open && !$("#welcome").open && !drag && !document.hidden,
    !game.inCheck(),
  );
}
function startJourney() {
  dialog.close();
  pauseClock();
  clear();
  drag = null;
  study = junior({
    progress: journey,
    prefs,
    voice,
    modal,
    sound: tone,
    save() {
      save();
      audio.sync(prefs);
    },
    refresh() {
      selected = null;
      draw();
    },
    exit() {
      voice.stop();
      study = null;
      selected = null;
      render();
      respond();
    },
  });
  study.start();
}
const playerRating = () => (current().id ? current() : guestRating);
const baseline = () => playerRating().elo;
const showRating = (back) => ratingDialog(modal, playerRating(), back);
const nextLevel = (mode) => target(mode, baseline());
function restore() {
  voice.stop();
  matchVoice.reset();
  lastCall = lastRead = null;
  stateKey = gameKey();
  const saved = localGame();
  // Two windows showing this game share its id, so only one of them records the result.
  gameId = typeof saved.id === "string" && saved.id ? saved.id : newGameId();
  // A game from before ids stores its new one right away, so another window showing it takes the same.
  if (saved.id !== gameId && Object.keys(saved).length) keepGame({ ...saved, id: gameId }, stateKey);
  practiceRecord = readPractice(saved.practiceRecord);
  solvedPlans = readPlans(saved.solvedPlans);
  journey = saved.journey ?? { stars: [], retry: [] };
  const key = (value) => (typeof value === "string" ? value : null);
  recent = Array.isArray(saved.recent)
    ? saved.recent.slice(0, 5).map((entry) => key(entry?.topic ?? entry))
    : [];
  learned = Array.isArray(saved.learned)
    ? [...new Set(saved.learned.filter(key))]
    : [];
  checkTopics();
  logged = !!saved.logged;
  reviewed = !!saved.reviewed;
  guestRating = {
    elo: saved.guestElo ?? 1000,
    eloHistory: saved.guestHistory ?? [],
  };
  prefs = {
    mode: saved.prefs?.level
      ? +saved.prefs.level
        ? "sf"
        : saved.prefs.level
      : "relaxed",
    level: nextLevel("relaxed"),
    playStyle: "normal",
    nativeMusic:
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    kidsVoice: true,
    narrate: false,
    commentate: saved.prefs?.narrate ?? false,
    music: 0,
    scene: 0,
    cheers: false,
    human: "w",
    flip: false,
    tabletop: true,
    ...saved.prefs,
    ...profilePrefs(),
  };
  game.reset();
  try {
    for (const move of saved.moves || []) game.move(move);
  } catch {
    game.reset();
  }
  training = !!saved.training || !!prefs.matchGoal || prefs.level === "hunter";
  result = saved.result || "";
  // The chosen mode of a game stays local when another device syncs its preferences.
  prefs.tutor = saved.prefs?.tutor ?? prefs.tutor;
  clock = prefs.tutor ? null : chessClock(prefs.timeControl, saved.clock);
}
restore();
let selected,
  tip,
  busy = false,
  thinking = false,
  delay,
  warning = "";
const history = () => game.history({ verbose: true });
const other = (c) => (c === "w" ? "b" : "w");
const friend = () => prefs.level === "two";
const player = () => friend() || game.turn() === prefs.human;
const levelName = () =>
  ({ easy: "Einsteiger", medium: "Fortgeschritten", hunter: "Mattjäger", two: "Zu zweit" })[
    prefs.level
  ] || strengthLabel(prefs.level);
const snapshot = () => ({
  id: gameId,
  practiceRecord,
  solvedPlans,
  clock: clock?.snapshot(),
  journey,
  moves: game.history(),
  recent,
  learned,
  logged,
  reviewed,
  guestElo: guestRating.elo,
  guestHistory: guestRating.eloHistory,
  prefs: {
    tutor: prefs.tutor,
    guidance: prefs.guidance,
    timeControl: prefs.timeControl,
    kidsVoice: prefs.kidsVoice,
    callouts: prefs.callouts,
    narrate: prefs.narrate,
    commentate: prefs.commentate,
    nativeMusic: prefs.nativeMusic,
    music: prefs.music,
    scene: prefs.scene,
    cheers: prefs.cheers,
    mode: prefs.mode,
    level: prefs.level,
    playStyle: prefs.playStyle,
    human: prefs.human,
    flip: prefs.flip,
    partnerId: prefs.partnerId,
    tabletop: prefs.tabletop,
    matchGoal: prefs.matchGoal,
  },
  training,
  result,
});
function save() {
  // Until a profile switch from another tab is shown, the game stays with its own player.
  keepGame(snapshot(), stateKey);
  rememberPrefs(prefs);
}
const opponentRating = () =>
  ({ easy: 600, medium: 1000 }[prefs.level] || Number(prefs.level));
function finish() {
  if (friend() || result) return;
  if (!logged) logTopic(gameTopic(history(), prefs.human));
  if (training) {
    result = "Training · Elo unverändert";
    return;
  }
  const score =
    game.isCheckmate() || (clock?.expired && timeoutWinner())
      ? game.turn() === prefs.human
        ? 0
        : 1
      : 0.5;
  const opponent = opponentRating();
  const event = {
    kind: "result",
    score,
    opponent,
    time: Math.floor(Date.now() / 1000),
  };
  // Another window showing this game may have counted it already.
  if (!claimResult(gameId)) {
    const stored = localGame(stateKey);
    // Keep the guest rating that window stored, so the next save does not undo it.
    if (stored.id === gameId && Number.isInteger(stored.guestElo))
      guestRating = { elo: stored.guestElo, eloHistory: stored.guestHistory ?? [] };
    result =
      (stored.id === gameId && stored.result) ||
      "Partie beendet · Ergebnis in einem anderen Fenster gespeichert";
    return;
  }
  // record() picks up other tabs' changes before applying this game. Read
  // both values from the same entry so their points never count here.
  const named = !!current().id;
  let entry;
  try {
    if (!named) updateRating(guestRating, event);
    const player = named ? record(event) : guestRating;
    entry = player?.eloHistory.at(-1);
  } catch {}
  if (!entry) {
    result = "Partie beendet · Ergebnis nicht gespeichert";
    return;
  }
  const [, before, after] = entry;
  const delta = after - before;
  result =
    (named ? "Deine Elo bei Partieende " : "Gast-Elo ") +
    after +
    " (" +
    (delta > 0 ? "+" : "") +
    delta +
    ")";
  const next = target(prefs.mode, after);
  if (next) result += " · Nächster Gegner " + strengthLabel(next);
}
function badge() {
  const recommended = !!practiceTip(practiceRecord);
  $("#school").classList.toggle("recommended", recommended);
  $("#school").setAttribute("aria-label", recommended ? "Lernen · Hugo hat einen Kurstipp" : "Lernen");
  const p = current();
  $("#profiles span").innerHTML = p.id ? animal(p.avatar) : icon("UserRound");
  $("#profiles b").textContent = p.name || "Profile";
  const issue = trouble();
  $("#profiles").classList.toggle("hasWarning", !!issue);
  $("#profiles").title = "Familienprofile" + (issue && " · " + issue);
  $("#profiles").setAttribute(
    "aria-label",
    // Begin with the visible text so voice control finds the button.
    (p.name ? p.name + " · Familienprofile" : "Profile · Gast") + (issue && " · " + issue),
  );
}
function timeoutWinner() {
  const winner = other(clock.expired);
  // A lone king cannot give mate even with cooperation.
  return game
    .board()
    .flat()
    .some((p) => p?.color === winner && p.type !== "k")
    ? winner
    : null;
}
function outcome() {
  return resultComment(game, prefs, clock?.expired, clock?.expired && timeoutWinner());
}
function end() {
  return comments[outcome()]?.[0];
}
function coach(task) {
  if (plan) return shownPlan().text;
  if (end()) return end();
  if (warning) return warning;
  if (thinking) return "Moment, ich schau mal …";
  if (tip) return tip.text;
  if (!player())
    return "Wir haben kurz Zeit. Wer passt auf deine Figuren auf?";
  if (task) return task.text;
  if (spokenQuestion) return promptFor(spokenQuestion);
  if (game.inCheck()) return "Schach! Wie bringst du deinen König in Sicherheit?";
  if (selected)
    return (
      names[game.get(selected).type] +
      " auf " +
      selected +
      ". " +
      {
        p: "Bauern ziehen geradeaus und schlagen schräg.",
        n: "Zwei Felder gerade, eins zur Seite. Du kannst sogar über Figuren springen!",
        b: "Dein Läufer zieht schräg. Schau mal, er bleibt immer auf derselben Farbe!",
        r: "Türme ziehen geradeaus oder zur Seite.",
        q: "Die Dame kann gerade und schräg ziehen.",
        k: "Dein König darf nur dorthin, wo er sicher ist.",
      }[game.get(selected).type]
    );
  const last = history().at(-1);
  if (!last) return "Hallo, ich bin Hugo! Welcher Bauer darf zuerst in die Mitte?";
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
      " steht allein. Wer kann helfen?"
    );
  if (last.captured)
    return (
      "Auf " + last.to + " hat dein Gegner zugeschlagen. Kannst du sicher zurückschlagen?"
    );
  if (game.moves().includes("O-O")) return "Wie wär’s mit der kurzen Rochade?";
  const ply = game.history().length;
  if (
    ply === (friend() || game.turn() === "w" ? 2 : 3) &&
    game
      .moves({ verbose: true })
      .some(
        (m) =>
          ["n", "b"].includes(m.piece) &&
          m.from[1] === (game.turn() === "w" ? "1" : "8"),
      )
  )
    return "Springer oder Läufer? Wen holst du als Nächstes raus?";
  const prompts = [
    "Was hat dein Gegner im Blick?",
    "Wer hat in der Mitte mehr zu sagen?",
    "Welche deiner Figuren hätte gern mehr Platz?",
    "Was hast du als Nächstes vor?",
  ];
  return prompts[(friend() ? ply : Math.floor(ply / 2)) % prompts.length];
}
function boardSquares() {
  const arr = Array.from(
    { length: 64 },
    (_, i) => "abcdefgh"[i % 8] + (8 - Math.floor(i / 8)),
  );
  return (study?.practice ? study.blackBelow : prefs.flip)
    ? arr.reverse()
    : arr;
}
// The board has one tab stop. Arrow keys move it between the squares.
let cursor;
const pieceName = (p) =>
  (p.color === "w" ? "weiße" : "schwarze") +
  (p.type === "q" ? " " : "r ") +
  names[p.type];
const squareStates = {
  selected: "ausgewählt",
  focusGoal: "Hugos Hinweis",
  testing: "Vorschau",
  take: "kann geschlagen werden",
  dot: "möglicher Zug",
  last: "letzter Zug",
  suggest: "Tipp",
  check: "im Schach",
};
board.addEventListener("focusin", (e) => {
  const s = e.target.dataset?.s;
  if (!s || s === cursor) return;
  for (const b of board.querySelectorAll('[tabindex="0"]')) b.tabIndex = -1;
  e.target.tabIndex = 0;
  cursor = s;
});
board.addEventListener("keydown", (e) => {
  const square = e.target.closest?.("[data-s]");
  if (!square || e.altKey || e.metaKey) return;
  const i = [...board.children].indexOf(square),
    col = i % 8;
  const next = {
    ArrowLeft: col ? i - 1 : i,
    ArrowRight: col < 7 ? i + 1 : i,
    ArrowUp: i > 7 ? i - 8 : i,
    ArrowDown: i < 56 ? i + 8 : i,
    Home: e.ctrlKey ? 0 : i - col,
    End: e.ctrlKey ? 63 : i - col + 7,
  }[e.key];
  if (e.key === "Escape" && selected && !drag) {
    e.preventDefault();
    selected = null;
    draw();
    return;
  }
  if (next == null) return;
  e.preventDefault();
  board.children[next].focus();
});
// Lessons and Hugo mark squares after drawing. Their names say so too.
const marks = {
  fruit: "Banane",
  beacon: "Hinweis",
  patternGoal: "Ziel",
  coachSquare: "Hugo zeigt hierhin",
};
function labelMarks() {
  for (const [mark, text] of Object.entries(marks))
    for (const square of board.querySelectorAll("." + mark))
      square.setAttribute("aria-label", square.getAttribute("aria-label") + ", " + text);
}
// Keep the outer SVG in screen coordinates for dragging and move animations.
function facePlayer(svg, color) {
  if (study || !friend() || !prefs.tabletop || color !== (prefs.flip ? "w" : "b"))
    return;
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.setAttribute("transform", "rotate(180 50 50)");
  group.append(...svg.childNodes);
  svg.append(group);
}

const desktop = matchMedia("(min-width: 1025px) and (min-height: 541px) and (pointer: fine)");
let perspectiveBoard, loadingBoard, preferDepth = false;
try { preferDepth = localStorage.getItem("schachburg.perspective") === "3d"; } catch {}
function setPerspective(enabled) {
  preferDepth = enabled;
  try { localStorage.setItem("schachburg.perspective", enabled ? "3d" : "2d"); } catch {}
  drag = null;
  draw();
}
function unavailable() {
  perspectiveBoard?.hide();
  perspectiveBoard = null;
  setPerspective(false);
  if (!dialog.open && !$("#welcome").open)
    modal("3D nicht verfügbar", "<p>Dein Browser konnte WebGL 2 nicht starten. Du kannst direkt in der Draufsicht weiterspielen.</p>", () => {});
}
function paintPerspective(game, squares, last) {
  const wanted = preferDepth && desktop.matches && !study;
  if (wanted && !perspectiveBoard && !loadingBoard) {
    loadingBoard = true;
    import("./perspective.js").then(({perspective}) => {
      if (!preferDepth || !desktop.matches || study) return;
      perspectiveBoard = perspective($("#frame"), board, unavailable);
      if (!perspectiveBoard) return unavailable();
      draw();
    }).catch(unavailable).finally(() => {
      loadingBoard = false;
      $("#depthView").removeAttribute("aria-busy");
      $("#depthView").textContent = "3D";
    });
    $("#depthView").setAttribute("aria-busy", "true");
    $("#depthView").textContent = "…";
  }
  if (wanted && perspectiveBoard) {
    perspectiveBoard.update(game, squares, last, prefs.effects && !drag && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  } else if (perspectiveBoard?.active) perspectiveBoard.hide();
  $("#flatView").setAttribute("aria-pressed", String(!perspectiveBoard?.active));
  $("#depthView").setAttribute("aria-pressed", String(!!perspectiveBoard?.active));
}
$("#flatView").onclick = () => setPerspective(false);
$("#depthView").onclick = () => setPerspective(true);
desktop.addEventListener("change", () => { drag = null; draw(); });

function draw() {
  const game = view();
  const last = game.history({ verbose: true }).at(-1),
    legal = selected ? game.moves({ square: selected, verbose: true }) : [];
  const ready = !study && !plan && !selected && !tip && !thinking && !warning && player() && !end();
  currentQuestion = ready && guidanceEnabled(prefs, baseline()) ? gamePlan(game, last) : null;
  spokenQuestion = ready && prefs.sound && calloutsActive(prefs) ? currentQuestion ?? gamePlan(game, last) : null;
  const task = currentQuestion || (ready && exploring() ? mission(game) : null);
  const replay = prefs.sound && (plan?.pause || (spokenQuestion && !currentQuestion));
  $("#lesson").classList.toggle("guided", !!currentQuestion || !!replay);
  const more = $("#lesson .readMore");
  more.setAttribute("aria-label", replay ? "Hugo noch mal hören" : "Hugos Erklärung öffnen");
  more.innerHTML = icon(replay ? "Volume2" : "ChevronRight");
  const focus = task?.squares || [];
  const squares = boardSquares();
  // Update the 64 squares in place, so keyboard focus survives every move.
  for (const extra of board.querySelectorAll(":scope > :not(button)"))
    extra.remove();
  if (board.children.length !== 64)
    board.innerHTML = "<button></button>".repeat(64);
  if (!squares.includes(cursor)) cursor = squares[56];
  squares.forEach((s, i) => {
    const p = game.get(s),
      target = legal.find((m) => m.to === s),
      square = board.children[i];
    const state = {
      selected: s === selected,
      focusGoal: focus.includes(s),
      testing: plan && last?.to === s,
      take: target && p,
      dot: target && !p,
      last: last && [last.from, last.to].includes(s),
      suggest: tip && [tip.from, tip.to].includes(s),
      check: p?.type === "k" && p.color === game.turn() && game.inCheck(),
    };
    square.className = [(i + Math.floor(i / 8)) % 2 ? "dark" : ""]
      .concat(Object.keys(state).filter((k) => state[k]))
      .join(" ");
    square.dataset.s = s;
    square.removeAttribute("style");
    square.tabIndex = s === cursor ? 0 : -1;
    square.setAttribute(
      "aria-label",
      [
        s.toUpperCase(),
        p ? pieceName(p) : "leer",
        ...Object.keys(state)
          .filter((k) => state[k] && squareStates[k])
          .map((k) => squareStates[k]),
      ].join(", "),
    );
    // Coordinates come from CSS, so they stay out of the square's name.
    square.innerHTML =
      (i % 8 ? "" : '<small aria-hidden="true" data-c="' + s[1] + '"></small>') +
      (i < 56
        ? ""
        : '<small aria-hidden="true" class="file" data-c="' +
          s[0].toUpperCase() +
          '"></small>') +
      (p ? piece(p, study?.pieces ?? prefs.pieces) : "");
    if (p) facePlayer(square.lastElementChild, p.color);
  });
  if (selected)
    react(board.querySelector('[data-s="' + selected + '"] .piece'));
  if (study) {
    paintPerspective(game, squares, last);
    study.paint(prefs.flip, selected);
    labelMarks();
    if (!study.tap && !study.explain) readCoach($(".speech p")?.textContent);
    return;
  }
  $("#explore").setAttribute("aria-pressed", exploring());
  $("#explore").hidden = !!goalTraining();
  $("#decision").hidden = !plan;
  $("#decision").classList.toggle("paused", !!plan?.pause);
  $("#pauseHint").hidden = !plan?.pause;
  $("#compareMove").hidden = !plan?.alternative;
  $("#compareMove").textContent = plan?.showBetter ? "Dein Zug" : "Besser?";
  $("#confirmMove").hidden = !!(plan?.cancel || plan?.showBetter);
  if (plan?.pause) {
    $("#retryMove").innerHTML = icon("RotateCcw") + "Nochmal";
    $("#confirmMove").innerHTML = icon("ArrowRight") + "Weiter";
  } else {
    $("#confirmMove").textContent = plan?.goal ? "Trotzdem" : "Zug spielen";
    $("#retryMove").textContent = plan?.cancel ? "Abbrechen" : plan?.goal ? "Neu überlegen" : "Ändern";
  }
  $("#assist").hidden = !!plan;
  $("#coach").classList.toggle("risk", !!shownPlan()?.danger);
  $("#coach").classList.toggle("goal", !!goalTraining());
  if (plan) arrows(shownPlan().arrows, prefs.flip);
  else if (tip && (!selected || selected === tip.from))
    arrows([tip.from + tip.to], prefs.flip);
  explainSquares($("#advice"), coach(task), prefs.tutor && !selected && !plan);
  labelMarks();
  paintPerspective(game, squares, last);
  announceAdvice();
  $("#training").hidden = !!end() || !(exploring() || (training && !friend()));
  $("#training").textContent = goalTraining()
    ? "Ziel " + prefs.matchGoal + (plan?.showBetter ? " · Hugos Idee" : plan?.danger ? " · Schau noch mal!" : " · ohne Elo")
    : plan?.pause
    ? "Stopp · ohne Elo"
    : plan
    ? "Vorschau · Noch nicht gezogen"
    : exploring()
      ? "Zuglupe · Üben ohne Elo"
      : "Training · ohne Elo";
  $("#hint").disabled = !!end() || !player() || thinking;
  $("#hint").setAttribute("aria-pressed", !!tip);
  $("#hint").lastChild.textContent = tip ? "Tipp ausblenden" : "Tipp zeigen";
}
function partners() {
  return family.players().filter(p => p.id && p.id !== current().id);
}
function sharedName(side) {
  return side === "w" ? current().name : partners().find(p => p.id === prefs.partnerId)?.name;
}
let cancelStanding;
function paintStanding() {
  cancelStanding?.();
  cancelStanding = null;
  $("#bottom").replaceChildren();
  $("#top").innerHTML = `<button id="gameStatus" aria-haspopup="dialog">
    <span id="turn"></span><span id="balance"></span>${icon("ChevronRight")}</button>`;
  const turn = $("#turn"), balance = $("#balance");
  const side = game.turn(), shared = friend(), finished = end();
  const name = shared && sharedName(side);
  const who = shared ? name || colors[side] : player() ? "Du" : "Computer";
  turn.dataset.side = side;
  turn.textContent = finished ? game.isCheckmate() ? "Schachmatt" : "Partie vorbei"
    : game.inCheck() ? "Schach! " + (name || colors[side]) + " zieht" : who + " am Zug";
  let detail = "";
  function display(text, explanation) {
    balance.textContent = text;
    detail = explanation;
    if (balance.isConnected && dialog.open && $("#evaluation"))
      $("#evaluation").textContent = detail;
  }
  $("#gameStatus").onclick = () => showStanding(detail);
  if (finished) {
    const winner = game.isCheckmate() ? other(side) : clock?.expired ? timeoutWinner() : null;
    const label = !winner ? "Remis" : shared ? (sharedName(winner) || colors[winner]) + " gewinnt"
      : winner === prefs.human ? "Gewonnen" : "Verloren";
    return display(label, label + ". " + (result || ""));
  }
  if (shared) return display(name ? colors[side] : "Zu zweit", "Ihr spielt ohne Wertung am selben Gerät.");
  if (plan?.goal) return display(plan.cancel ? "Prüfe …" : plan.showBetter ? "Hugos Idee" : "Probezug",
    "Hugo vergleicht deinen Zug mit einer Alternative. Je höher das Ziel, desto genauer schaut er hin. Das ist keine Elo-Messung.");
  if (plan?.pause) return display("Stopp!", "Der rote Pfeil zeigt, was der Gegner spielen könnte. Der runde Pfeil nimmt deinen Versuch zurück. Diese Partie bleibt ohne Elo.");
  if (plan) return display("Zuglupe", "Das ist ein Probezug. Deine Elo bleibt gleich.");
  if (!player()) return display("Denkt nach …", "Nach dem Computerzug wird die Stellung neu bewertet.");
  if (!game.history().length) return display("Gleichauf", "Beide Seiten beginnen mit denselben Figuren.");
  if (thinking || study) return display("Spielstand", "Hugo bereitet einen Tipp vor.");
  display("Prüfe …", "Die Stellung wird geprüft.");
  cancelStanding = evaluatePosition(game, score => {
    if (!balance.isConnected || study) return;
    if (score == null) return display("Spielstand", "Gerade ist keine Bewertung verfügbar.");
    const status = standing(score, side, prefs.human);
    display(status.short, status.detail);
  });
}

function showStanding(detail) {
  const rated = !friend() && !training && !end() && !exploring();
  const elo = baseline();
  const style = prefs.level === "hunter" ? "" :
    ({ wild: " · Wild", attack: " · Angriff" }[prefs.playStyle] || "");
  const who = friend() ? `Weiß · ${sharedName("w") || "Gast"} / Schwarz · ${sharedName("b") || "Gast"}` : "Du spielst " + colors[prefs.human] + " · Gegner " + levelName() + style;
  modal("Spielstand", `<div id="positionInfo"><span></span><p id="evaluation"></p></div>
    ${rated ? `<div class="eloPanel"><strong>Deine Elo · ${elo}</strong>
      ${forecast(elo, opponentRating()).map((change, i) =>
        `<div class="row"><span>${["Sieg", "Remis", "Niederlage"][i]}</span><b>${change > 0 ? "+" : ""}${change}</b></div>`).join("")}</div>
      <small>Erst das Ergebnis zählt für deine Elo. Die Einschätzung am Brett kann sich nach jedem Zug ändern.</small>`
    : !end() && !friend() ? "<p>Training · Deine Elo bleibt gleich.</p>" : ""}
    ${friend() ? "" : '<button id="standingHistory" class="quiet">Mein Elo-Verlauf</button>'}`, () => {
    $("#positionInfo span").textContent = who;
    $("#evaluation").textContent = detail;
    if (!friend()) $("#standingHistory").onclick = () => showRating(() => $("#gameStatus").click());
  });
}
function render() {
  save();
  paint();
}
// Showing state never stores it: idle tabs would overwrite newer progress from other tabs.
function paint() {
  badge();
  if (dialog.open && $("#eloValue")) refreshRating(playerRating());
  document.body.dataset.theme = prefs.theme;
  document.body.dataset.pieces = prefs.pieces;
  document.body.dataset.fx = prefs.effects ? "on" : "off";
  ambience(prefs.theme, prefs.effects);
  audio.sync(prefs);
  if (!prefs.effects) resetEffects();
  $("#sound").innerHTML =
    '<i data-icon="' + (prefs.sound ? "Volume2" : "VolumeX") + '"></i>';
  $("#sound").setAttribute("aria-pressed", prefs.sound);
  $("#clock").hidden = prefs.tutor;
  syncClock();
  $("#coach").classList.toggle("off", !prefs.tutor);
  paintStanding();
  const list = game.history();
  $("#notation").innerHTML = list.length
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
  $(".openingName").textContent = identifyOpening(list)?.title || "";
  if (dialog.open && !$("#moves").hidden) showLatestMove();
  $("#undo").disabled =
    !!plan ||
    !!clock?.expired ||
    (!!result && !training) ||
    !list.length ||
    (!friend() && prefs.human === "b" && list.length === 1);
  icons();
  draw();
}
function showLatestMove() {
  const list = $("#moveScroll");
  list.scrollTop = list.scrollHeight;
}
const field = (s) => board.querySelector('[data-s="' + s + '"]');
// Screen readers hear every move in plain words, separate from Hugo's advice.
const announce = (text) => ($("#announce").textContent = text);
function spoken(m) {
  const move = m.isKingsideCastle()
    ? "kurze Rochade"
    : m.isQueensideCastle()
      ? "lange Rochade"
      : names[m.piece] +
        " von " +
        m.from.toUpperCase() +
        " nach " +
        m.to.toUpperCase() +
        (m.captured
          ? ", schlägt " +
            { p: "den Bauern", n: "den Springer", b: "den Läufer", r: "den Turm", q: "die Dame" }[m.captured]
          : "") +
        (m.promotion
          ? ", wird " +
            { q: "zur Dame", r: "zum Turm", b: "zum Läufer", n: "zum Springer" }[m.promotion]
          : "");
  return (
    colors[m.color] +
    ": " +
    move +
    ". " +
    (end() || (game.inCheck() ? "Schach!" : ""))
  ).trim();
}
function play(lan) {
  if (clock && !clock.press(game.turn())) return flagFall();
  const m = game.move(lan);
  if (!friend()) observeMove(practiceRecord, game, m, prefs.human);
  if (prefs.sound && calloutsActive(prefs)) {
    if (m.color === prefs.human) voice.stop();
    const kind = reaction(game, m, prefs);
    // A confirmed move has already been discussed. Don't warn a second time.
    const warned = prefs.callouts === "pause" && ["danger", "q", "r", "b", "n"].includes(kind);
    if (kind && !warned && kind !== "drop") voice.play(null, comments[kind][0]);
  } else if (prefs.sound && prefs.commentate) {
    const kind =
      prefs.tutor && prefs.narrate
        ? reaction(game, m, prefs)
        : highlight(game, m, prefs);
    if (kind) speakComment(kind, !!end());
  }
  if (end()) finish();
  selected = tip = null;
  resetPause(true);
  render();
  announce(spoken(m));
  tone(m.captured || game.inCheck());
  if (
    (friend() || m.color === prefs.human) &&
    (m.captured === "q" || game.isCheckmate())
  )
    audio.celebrate(game.isCheckmate());
  const dest = field(m.to),
    src = field(m.from);
  if (
    !perspectiveBoard?.active &&
    !(goalTraining() && m.color === prefs.human) &&
    prefs.effects &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    sparkle(
      board,
      src,
      dest,
      m.captured,
      game.isCheckmate() && (friend() || m.color === prefs.human),
      prefs.pieces === "team" || prefs.theme === "stadium",
    );
    if (m.captured) {
      const lost = m.isEnPassant() ? field(m.to[0] + m.from[1]) : dest;
      const ghost = document.createElement("div");
      ghost.className = "captured";
      const captured = { color: other(m.color), type: m.captured };
      ghost.innerHTML = piece(captured, prefs.pieces);
      facePlayer(ghost.firstElementChild, captured.color);
      lost.append(ghost);
      ghost.animate(
        [
          { opacity: 1 },
          { opacity: 1, offset: 0.46 },
          {
            transform: "translateY(-42%) scale(.36) rotate(25deg)",
            opacity: 0,
          },
        ],
        { duration: 420, fill: "forwards" },
      ).onfinish = () => ghost.remove();
    }
    if (m.isKingsideCastle() || m.isQueensideCastle()) {
      const short = m.isKingsideCastle();
      const origin = field((short ? "h" : "a") + m.to[1]);
      const rook = field((short ? "f" : "d") + m.to[1]);
      rook.querySelector("svg").animate(
        [
          {
            transform:
              "translateX(" + (origin.offsetLeft - rook.offsetLeft) + "px)",
          },
          { transform: "none" },
        ],
        { duration: 300, easing: "ease-out" },
      );
    }
    react(dest.querySelector(".piece"), 150);
    dest.style.zIndex = "var(--z-raised)";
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
  }
  if (end())
    delay = setTimeout(
      gameOverDialog,
      game.isCheckmate() && prefs.effects ? 1200 : 700,
    );
  else respond();
}
function gameOverDialog() {
  const suggestion = !friend() && practiceTip(practiceRecord);
  const review = game.history().length >= 2;
  modal(
    "Partie beendet",
    '<p id="outcome">' +
      end() +
      (result ? '</p><p id="outcomeElo">' : "") +
      "</p>" +
      (review
        ? '<button id="reviewGame" autofocus>Mit Hugo besprechen</button>'
        : "") +
      '<button id="again"' + (review ? "" : " autofocus") + ">Neue Partie</button>" +
      (!friend() && !training ? '<button id="afterRating" class="quiet">Mein Elo-Verlauf</button>' : "") +
      (suggestion ? '<button id="afterPractice" class="quiet">Hugos Tipp · ' + suggestion.title + '</button>' : "") +
      (friend() ? "" : '<button id="afterGuide" class="quiet">Thema auswählen</button>'),
    () => {
      dialog.setAttribute("aria-describedby", result ? "outcome outcomeElo" : "outcome");
      if (result) $("#outcomeElo").textContent = result;
      $("#again").onclick = () => picker.newGame();
      if ($("#afterRating")) {
        const id = gameId;
        $("#afterRating").onclick = () =>
          showRating(() => id === gameId ? gameOverDialog() : dialog.close());
      }
      if (suggestion) $("#afterPractice").onclick = () => practiceCourse(suggestion.key);
      if ($("#afterGuide")) $("#afterGuide").onclick = () => openGuide();
      if ($("#reviewGame")) $("#reviewGame").onclick = () => openSchool(true);
    },
  );
}
function flagFall() {
  clear();
  drag = null;
  if (prefs.sound && prefs.commentate) speakComment(outcome(), true);
  finish();
  render();
  announce(end());
  gameOverDialog();
}
function paintClock() {
  const times = clock.remaining();
  for (const [side, id] of [
    ["w", "#clockWhite"],
    ["b", "#clockBlack"],
  ]) {
    const face = $(id);
    face.classList.toggle("running", side === clock.running);
    face.classList.toggle("low", times[side] <= 10000);
    const digits = face.querySelector("strong");
    const text = clockText(times[side]);
    if (digits.textContent !== text) digits.textContent = text;
  }
  if (clock.running && times[clock.running] <= 0) {
    clock.pause();
    flagFall();
  }
}
function pauseClock() {
  clearInterval(ticker);
  if (!clock?.running) return;
  clock.pause();
  paintClock();
  // flagFall saves after the result, so it keeps a guest rating another window already recorded.
  if (clock.expired) flagFall();
  else save();
}
function syncClock() {
  clearInterval(ticker);
  if (clock) $("#clockControl").textContent = clock.control.replace("+0", " min");
  if (document.hidden || dialog.open || $("#welcome").open || study || schoolPending || end()) {
    if (clock) {
      pauseClock();
      paintClock();
    }
    return;
  }
  if (clock) {
    clock.resume(game.turn());
    ticker = setInterval(paintClock, 100);
    paintClock();
  }
  if (deferredReply) {
    const run = deferredReply;
    deferredReply = null;
    run();
  }
}
document.addEventListener("visibilitychange", syncClock);
window.addEventListener("pagehide", pauseClock);
window.addEventListener("pageshow", syncClock);
dialog.addEventListener("close", syncClock);
function respond() {
  if (player() || end()) return;
  busy = true;
  delay = setTimeout(() => {
    const done = (m) => {
      // A hidden tab waits, so two tabs showing the same game do not both answer.
      // The reply also waits while a player picks or sets up a new game.
      if ($("#welcome").open || (dialog.open && ($("#start") || $("#evaluation") || $("#standingHistory") || !$("#moves").hidden)) || (clock && !clock.running) || document.hidden) {
        deferredReply = () => done(m);
        return;
      }
      busy = false;
      // Only this move falls back; the next one asks Stockfish again. An
      // engine failure still leaves the current game unrated.
      if (!m) training = true;
      warning = m
        ? ""
        : "Stockfish hat gerade nicht geantwortet. Diesen Zug macht der klassische Gegner, die Partie bleibt ungewertet.";
      play(m || classic(game, "medium"));
    };
    if (+prefs.level || prefs.level === "hunter")
      search(game, prefs.level, done, prefs.playStyle);
    else done(classic(game, prefs.level, prefs.playStyle));
  }, 500);
}
function clear() {
  cancelStanding?.();
  cancelStanding = null;
  deferredReply = null;
  voice.stop();
  matchVoice.cancel();
  lastCall = lastRead = null;
  plan?.cancel?.();
  plan = null;
  resetEffects();
  stop();
  clearTimeout(delay);
  busy = thinking = false;
  selected = tip = null;
  warning = "";
}
function submit(lan) {
  if (study) study.choose(lan);
  else if (goalTraining()) {
    selected = tip = null;
    cancelStanding?.();
    plan = checkGoal(game, lan, prefs.matchGoal, (pending, feedback) => {
      if (plan !== pending) return;
      if (feedback === undefined) {
        plan = null;
        play(lan);
        return;
      }
      delete plan.cancel;
      if (feedback) Object.assign(plan, feedback);
      else plan.text = "Hugo konnte den Zug gerade nicht prüfen. Möchtest du ihn trotzdem spielen?";
      render();
      if (feedback) tone(true);
    });
    render();
  } else if (exploring()) {
    training = true;
    save();
    plan = preview(game, lan);
    selected = tip = null;
    render();
    tone(plan.danger);
  } else if (calloutsActive(prefs) && prefs.callouts === "pause") {
    const caution = dangerPause(game, lan);
    if (!caution) return play(lan);
    selected = tip = null;
    lastCall = null;
    training = true;
    plan = caution;
    render();
  } else play(lan);
}
$("#explore").onclick = () => {
  prefs.explore = !prefs.explore;
  if (player() && !end()) clear();
  render();
};
$("#compareMove").onclick = () => {
  if (!plan?.alternative) return;
  plan.showBetter = !plan.showBetter;
  render();
};
$("#retryMove").onclick = () => {
  if (plan?.pause) {
    lastCall = game.fen();
    voice.stop();
    if (prefs.sound && !plan.invited) voice.play("again");
  }
  plan?.cancel?.();
  plan = null;
  render();
};
$("#pauseHint").onclick = () => {
  if (!plan?.pause) return;
  voice.stop();
  plan = null;
  showHint();
};
$("#confirmMove").onclick = () => {
  if (!plan || plan.cancel || plan.showBetter) return;
  const lan = plan.lan;
  plan = null;
  play(lan);
};
function choose(s) {
  if (plan || study?.tap?.(s)) return;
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
          (m, i) =>
            '<button data-m="' +
            m.lan +
            (i ? '">' : '" autofocus>') +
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
// Leave touch and pointer events intact for taps, dragging and scrolling.
function guardPieces(container) {
  for (const event of ["contextmenu", "selectstart", "dragstart"])
    container.addEventListener(event, (e) => e.preventDefault());
}
guardPieces(board);
// Prevent Safari rubber-banding even when no drag starts. Dialogs still scroll.
$("#frame").addEventListener("touchmove", e => {
  if (e.cancelable) e.preventDefault();
}, { passive: false });
let drag;
function pointerSquare(e) {
  const tile = e.target.closest("[data-s]");
  if (perspectiveBoard?.active && (e.type === "pointerdown" || e.detail !== 0) && !tile?.matches(".dot,.take"))
    return perspectiveBoard.pick(e) || tile?.dataset.s;
  return tile?.dataset.s;
}
$("#frame").onpointerdown = (e) => {
  const from = pointerSquare(e);
  if (
    plan ||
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
  if (perspectiveBoard?.active) return perspectiveBoard.drag(drag.from, e);
  const svg = field(drag.from).querySelector("svg");
  svg.style.zIndex = "var(--z-drag)";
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
$("#frame").onclick = (e) => {
  const s = pointerSquare(e);
  if (s) choose(s);
};
// Before a hint or take-back first makes a rated game unrated, say so once.
const quietKey = () => "schachburg.unratedNotice." + (current().id || "guest");
function unrate(reason, label, go) {
  let quiet = false;
  try {
    quiet = !!localStorage.getItem(quietKey());
  } catch {}
  if (friend() || training || result || quiet) return go();
  const id = gameId;
  modal(
    "Ohne Elo weiterspielen?",
    "<p>" + reason + " zählt die Partie nicht für deine Elo.</p>" +
      '<label><input id="quietUnrated" type="checkbox"> Nicht mehr fragen</label>' +
      '<button id="unrate">' + label + "</button>" +
      '<button id="keepRated" class="quiet">Mit Elo weiterspielen</button>',
    () => {
      const close = (ok) => () => {
        if ($("#quietUnrated").checked)
          try {
            localStorage.setItem(quietKey(), "1");
          } catch {}
        dialog.close();
        // Another tab may have replaced the game while the notice was open.
        if (ok && id === gameId) go();
      };
      $("#unrate").onclick = close(true);
      $("#keepRated").onclick = close(false);
    },
  );
}
$("#undo").onclick = () => unrate("Mit Zurücknehmen", "Zug zurücknehmen", takeBack);
function takeBack() {
  // The opponent may have ended the game while the notice was open.
  if ($("#undo").disabled) return;
  clear();
  training = true;
  if (logged) recent.shift();
  logged = false;
  reviewed = false;
  result = "";
  game.undo();
  clock?.undo();
  if (!player()) {
    game.undo();
    clock?.undo();
  }
  for (const [key, ply] of Object.entries(practiceRecord.now))
    if (ply > game.history().length) delete practiceRecord.now[key];
  render();
  revealTraining();
}
$("#sound").onclick = () => {
  prefs.sound = !prefs.sound;
  if (!prefs.sound) {
    matchVoice.cancel();
    voice.stop();
    lastCall = null;
  }
  render();
  tone();
};
$("#hint").onclick = () => {
  if (tip) {
    tip = null;
    draw();
    return;
  }
  unrate("Mit Tipp", "Tipp zeigen", showHint);
};
function showHint() {
  if (tip || !!end() || !player() || thinking) return;
  selected = null;
  lastRead = null;
  thinking = true;
  warning = "";
  paint();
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
    paintStanding();
    draw();
    revealTraining();
  });
}
// With large text Hugo's panel scrolls: keep the new training label in view.
function revealTraining() {
  const coach = $("#coach").getBoundingClientRect();
  const label = $("#training").getBoundingClientRect();
  if (!label.height) return;
  if (label.top < coach.top) $("#coach").scrollTop -= coach.top - label.top;
  else if (label.bottom > coach.bottom)
    $("#coach").scrollTop += label.bottom - coach.bottom;
}
// Swapping the content of an open dialog drops keyboard focus to <body>.
// Remember the control that led away from each page, so "Zurück" returns there.
// A freshly opened dialog starts a new trail. The close event cannot reset it:
// it fires a task later and may arrive after the dialog has been reopened.
const trail = new Map();
function locate(control) {
  if (control.id) return "#" + CSS.escape(control.id);
  const data = control
    .getAttributeNames()
    .find((name) => name.startsWith("data-") && name !== "data-icon");
  return data && `[${data}="${CSS.escape(control.getAttribute(data))}"]`;
}
function modal(title, html, bind) {
  pauseClock();
  const swap = dialog.open,
    from = document.activeElement;
  if (!swap) trail.clear();
  else if ($("#options").contains(from))
    trail.set($("#title").textContent, locate(from));
  $("#title").textContent = title;
  $("#moves").hidden = true;
  $("#options").innerHTML = html;
  dialog.removeAttribute("aria-describedby");
  bind();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $("#options").scrollTop = 0;
  // Results and promotions start on their main action instead of the close
  // button. A new page in an open dialog starts on its heading, or on the
  // control that led away from it before.
  const back = swap && trail.get(title),
    target =
      $("#options [autofocus]") || (back ? $("#options").querySelector(back) : null);
  if (target?.getClientRects().length && !target.disabled) target.focus();
  else if (swap && !dialog.contains(document.activeElement)) $("#title").focus();
}
$("#history").onclick = () => {
  modal("Zugverlauf", "", () => { $("#moves").hidden = false; });
  showLatestMove();
};
$("main").addEventListener("click", (event) => {
  if (!event.target.closest(".readMore")) return;
  if (study?.explain) return study.explain();
  const message = study ? $(".speech p") : $("#advice");
  if (!study && prefs.sound && (plan?.pause || spokenQuestion)) {
    voice.play(null, plan?.text ?? promptFor(spokenQuestion));
    if (!currentQuestion) return;
  } else readCoach(message.textContent, true);
  if (!study && currentQuestion) {
    const { key, detail } = currentQuestion;
    const idea = plans[key];
    modal(idea.title, `<div class="explanation"><img src="./hugo.svg" alt="Hugo"><p></p></div>
      ${detail ? "<strong>" + detail + "</strong>" : ""}
      <p>${idea.why}</p>
      <button id="keepPlaying">Selbst probieren</button>
      <button class="quiet" id="practicePlan">${icon("Footprints")}An einem Beispiel üben</button>
      <small>Die Partie pausiert während der Übung. Die Frage und die Übung ändern deine Wertung nicht.</small>`, () => {
      explainSquares($(".explanation p"), message.textContent, false);
      $("#keepPlaying").onclick = () => dialog.close();
      $("#practicePlan").onclick = () => openSchool(false, key, "plans");
    });
    return;
  }
  const extra = study ? $(".path p") : null;
  modal(
    "Professor Hugo",
    '<div class="explanation"><img src="./hugo.svg" alt=""><p></p></div>',
    () => {
      explainSquares($(".explanation p"), message.textContent, false);
      if (extra) $("#options").append(extra.cloneNode(true));
    },
  );
});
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
function guidanceChoice() {
  return '<div class="guidanceChoice">' + select("guidance", "Spielplan-Hilfe", {
    auto: "Auto · unter 1000 Elo", on: "Immer", off: "Aus",
  }, prefs.guidance ?? "auto") +
    "<small>Bei „Mit Hugo“ gegen den Computer markiert Hugo wichtige Felder. Tippe auf seine Sprechblase für eine Erklärung.</small></div>";
}
function bindGuidance() {
  $("#guidance").onchange = e => {
    prefs.guidance = e.target.value;
    save();
    draw();
  };
}
function speechOptions(id, tutor) {
  const options = { off: "Aus", highlights: "Nur Highlights" };
  if (tutor)
    Object.assign(options, {
      tips: "Tipps vorlesen",
      both: "Tipps und Kommentare",
      short: "Kurze Zurufe",
      pause: "Zurufe mit Stopp",
    });
  const mode =
    prefs.narrate && tutor
      ? prefs.commentate
        ? "both"
        : "tips"
      : prefs.commentate
        ? "highlights"
        : "off";
  return select(id, "Hugos Stimme", options, (tutor && prefs.callouts) || mode) +
    `<small id="${id}Info" aria-live="polite"></small>`;
}
function speechInfo(id, available) {
  const mode = $("#" + id).value;
  const info = $("#" + id + "Info");
  let text = "";
  if (mode === "highlights") text = "Hugo meldet besondere Momente wie eine Springergabel oder Matt.";
  if (mode === "short" || mode === "pause") {
    text = !available ? "Zurufe gibt es bei „Mit Hugo“ gegen den Computer ohne Zuglupe oder Zieltraining."
      : mode === "pause" ? "Hugo warnt sofort und hält bei drohendem Matt oder Figurenverlust an. Ab dem ersten Stopp spielst du ohne Elo."
      : "Hugo warnt und lobt dich mit kurzen Sätzen. Die Partie läuft weiter.";
    if (!prefs.sound) text += " Für Hugos Stimme schalte den Ton an.";
  }
  info.textContent = text;
  info.hidden = !text;
}
function bindSpeech() {
  const update = () => speechInfo("speechMode", !friend() && !goalTraining() && !exploring());
  $("#speechMode").onchange = (e) => {
    setSpeech(e.target.value);
    update();
    render();
  };
  update();
}
function setSpeech(mode) {
  prefs.commentate = mode === "highlights" || mode === "both";
  prefs.narrate = mode === "tips" || mode === "both";
  prefs.callouts = mode === "short" || mode === "pause" ? mode : undefined;
  if (plan?.pause && mode !== "pause") plan = null;
  voice.stop();
  lastCall = lastRead = null;
  matchVoice.cancel();
}
function pairChoices(selected) {
  const select = $("#partner");
  if (!select) return;
  const list = partners();
  select.replaceChildren(new Option("Gast", ""), ...list.map(p => new Option(p.name, p.id)));
  select.value = list.some(p => p.id === selected) ? selected : "";
  $("#addPartnerHint").hidden = list.length > 0;
}
function tabletopChoice() {
  return `<label class="tabletopChoice"><input type="checkbox" id="tabletop" ${prefs.tabletop ? "checked" : ""}> Wir sitzen uns gegenüber</label>`;
}
function setup() {
  const presets = { relaxed: "Leichter", equal: "Wie ich", challenge: "Schwerer" };
  const computer = Object.hasOwn(presets, prefs.mode) || prefs.mode === "sf";
  let difficulty = computer ? prefs.mode : "relaxed";
  modal(
    "Neue Partie",
    '<div id="gameSetup">' + select(
      "mode",
      "Gegner",
      {
        sf: "Computer",
        two: "Zu zweit am Gerät",
        hunter: "Mattjäger · ohne Limit",
        easy: "Klassisch · Einsteiger",
        medium: "Klassisch · Fortgeschritten",
      },
      computer ? "sf" : prefs.mode,
    ) +
      `<div id="strength">
        <div class="row"><strong>Spielstärke</strong><button class="quiet" id="manual" aria-controls="adjust">Elo einstellen</button></div>
        <div id="presets" role="group" aria-label="Stärke im Vergleich zu dir">
          ${Object.entries(presets).map(([id, name]) =>
            `<button class="quiet" data-strength="${id}">${name}<small>${nextLevel(id)} Elo</small></button>`).join("")}
        </div>
        <div id="adjust" hidden>
          <div class="row"><button id="weaker" class="quiet" aria-label="50 Elo weniger">−</button>
            <output for="ratingRange" aria-live="polite"></output>
            <button id="stronger" class="quiet" aria-label="50 Elo mehr">+</button></div>
          <input id="ratingRange" aria-label="Elo des Computers" type="range" min="400" max="3190" step="10" value="${+prefs.level || baseline()}">
        </div>
      </div>` +
      '<small id="huntInfo" hidden>Stockfish greift deinen König früh an. Wie lange hältst du stand? Training ohne Wertung.</small>' +
      `<div id="pairOptions" hidden>
        <label>Schwarz<select id="partner"></select></label>
        <small id="addPartnerHint">Weitere Profile kannst du unter Einstellungen → Familienprofile anlegen.</small>
        ${tabletopChoice()}
        <small>Das dreht die oberen Figuren um. Eure Elo bleibt gleich.</small>
      </div>` +
      '<div id="opponentOptions">' +
      select("playStyle", "Spielstil", { normal: "Normal", attack: "Angriff", wild: "Wild" }, prefs.playStyle) +
      select(
        "side",
        "Deine Farbe",
        { w: "Weiß", b: "Schwarz", random: "Zufällig" },
        prefs.human,
      ) + '</div><small id="styleInfo" aria-live="polite" hidden></small>' +
      `<div id="gameType" role="radiogroup" aria-label="Spielmodus">
        <label><input type="radio" name="type" id="learn" ${prefs.tutor ? "checked" : ""}> Mit Hugo</label>
        <label><input type="radio" name="type" id="timed" ${!prefs.tutor ? "checked" : ""}> Schachuhr</label>
      </div>` +
      `<div id="goalOptions" hidden>
        <label><input id="goalTraining" type="checkbox" checked> Zieltraining · ${prefs.goalElo} Elo</label>
        <small>Hugo stoppt bei Fehlern und zeigt dir eine Alternative. Ohne Elo-Wertung.</small>
      </div>` +
      select(
        "timeControl",
        "Bedenkzeit pro Seite",
        controls,
        prefs.timeControl ?? "10+0",
      ) +
      '<details id="extras"><summary>Hugos Stimme und Zuglupe</summary>' +
      '<label id="guided"><input id="guide" type="checkbox" ' +
      (prefs.explore ? "checked" : "") +
      "> Zuglupe an <small>Jeden Zug zuerst ausprobieren und erklären lassen. Ohne Elo.</small></label>" +
      '<div id="speechOptions"></div></details></div>' +
      '<div id="startGame">' +
      (game.history().length && !end()
        ? "<small>Damit ersetzt du die laufende Partie.</small>"
        : "") + '<button id="start">Partie starten</button></div>',
    () => {
      const mode = $("#mode"),
        range = $("#strength input");
      pairChoices(prefs.partnerId);
      const modes = new Map();
      function updateExtras() {
        const available = !!current().id && !!prefs.goalElo && mode.value !== "two" && $("#learn").checked;
        $("#goalOptions").hidden = !available;
        const goal = available && $("#goalTraining").checked;
        $("#guided").hidden = !$("#learn").checked || goal;
        const calls = mode.value !== "two" && !goal && $("#learn").checked && !$("#guide").checked;
        speechInfo("matchCommentary", calls);
        $("#extras summary").textContent = goal || !$("#learn").checked ? "Hugos Stimme"
          : $("#guide").checked ? "Hugos Stimme · Zuglupe an · ohne Elo"
          : calls && $("#matchCommentary").value === "pause" ? "Hugos Stimme · ab Stopp ohne Elo"
          : "Hugos Stimme und Zuglupe";
      }
      $("#gameType").onchange = () => {
        const tutor = $("#learn").checked;
        const old = $("#matchCommentary");
        if (old) modes.set(!tutor, old.value);
        $("#speechOptions").innerHTML = speechOptions("matchCommentary", tutor);
        $("#matchCommentary").onchange = updateExtras;
        if (modes.has(tutor)) $("#matchCommentary").value = modes.get(tutor);
        else if (old && ["off", "highlights"].includes(old.value))
          $("#matchCommentary").value = old.value;
        updateExtras();
        $("#timeControl").parentNode.hidden = $("#learn").checked;
      };
      $("#goalTraining").onchange = $("#guide").onchange = updateExtras;
      $("#gameType").onchange();
      const chosen = () => mode.value === "sf"
        ? nextLevel(difficulty) ?? range.value
        : mode.value;
      const presetButtons = document.querySelectorAll("[data-strength]");
      function updateGame() {
        updateExtras();
        const level = chosen();
        const manual = difficulty === "sf";
        $("#strength").hidden = mode.value !== "sf";
        $("#presets").hidden = manual;
        $("#adjust").hidden = !manual;
        $("#manual").textContent = manual ? "Stufen anzeigen" : "Elo einstellen";
        $("#manual").setAttribute("aria-expanded", String(manual));
        for (const button of presetButtons)
          button.setAttribute("aria-pressed", String(button.dataset.strength === difficulty));
        $("#weaker").disabled = +range.value <= +range.min;
        $("#stronger").disabled = +range.value >= +range.max;
        $("#pairOptions").hidden = level !== "two";
        $("#opponentOptions").hidden = level === "two";
        $("#playStyle").parentNode.hidden = level === "hunter";
        $("#huntInfo").hidden = level !== "hunter";
        const style = $("#playStyle").value;
        $("#styleInfo").hidden = level === "two" || level === "hunter" || style === "normal";
        $("#styleInfo").textContent = style === "wild"
          ? "Opfert auch mal eine Figur, um deinen König zu jagen. Traust du dich, sie zu nehmen?"
          : "Sucht Schachgebote und greift deinen König an.";
        $("#strength output").textContent = strengthLabel(range.value) + (+range.value < 1320 ? " Elo" : "");
      }
      let lastPreset = difficulty === "sf" ? "equal" : difficulty;
      let fixedLevel = difficulty === "sf" ? range.value : null;
      for (const button of presetButtons) button.onclick = () => {
        difficulty = button.dataset.strength;
        updateGame();
      };
      $("#manual").onclick = () => {
        if (difficulty === "sf") {
          fixedLevel = range.value;
          difficulty = lastPreset;
        } else {
          lastPreset = difficulty;
          range.value = fixedLevel ?? nextLevel(difficulty);
          difficulty = "sf";
        }
        updateGame();
      };
      for (const [id, delta] of [["weaker", -50], ["stronger", 50]])
        $("#" + id).onclick = () => {
          range.value = +range.value + delta;
          updateGame();
        };
      range.oninput = mode.onchange = $("#playStyle").onchange = updateGame;
      updateGame();
      $("#start").onclick = () => {
        clear();
        if (!friend() && game.history().length > (prefs.human === "b" ? 1 : 0)) {
          practiceRecord.games = [Object.keys(practiceRecord.now), ...practiceRecord.games].slice(0, 7);
        }
        practiceRecord.now = {};
        game.reset();
        gameId = newGameId();
        training = mode.value === "hunter";
        logged = false;
        reviewed = false;
        result = "";
        prefs.mode = mode.value === "sf" ? difficulty : mode.value;
        prefs.level = chosen();
        prefs.playStyle = $("#playStyle").value;
        prefs.human = friend()
          ? "w"
          : $("#side").value === "random"
            ? Math.random() < 0.5
              ? "w"
              : "b"
            : $("#side").value;
        if (friend()) {
          prefs.partnerId = $("#partner").value || null;
          prefs.tabletop = $("#tabletop").checked;
        }
        prefs.flip = prefs.human === "b";
        prefs.tutor = $("#learn").checked;
        prefs.matchGoal = !$("#goalOptions").hidden && $("#goalTraining").checked ? prefs.goalElo : 0;
        if (prefs.matchGoal) training = true;
        prefs.timeControl = $("#timeControl").value;
        setSpeech($("#matchCommentary").value);
        matchVoice.reset();
        resetPause(true);
        clock = prefs.tutor ? null : chessClock(prefs.timeControl);
        prefs.explore = $("#guide").checked;
        dialog.close();
        render();
        respond();
      };
    },
  );
}
$("#new").onclick = () => {
  // Once the game is over, the pending timer only shows the result dialog.
  if (end()) clearTimeout(delay);
  picker.newGame();
};
const designs = () =>
  modal(
    "Brett und Figuren",
    '<div id="looks"><button id="aurora">' + icon("Sparkles") + 'Glitzerreich</button><button id="matchDay">' + icon("Ball") + 'Anpfiff</button><button id="monkeys">' + animal(8) + 'Affenbande</button><button id="standard">' + icon("Castle") + 'Standard</button><button id="festival">' + icon("Rainbow") + 'Farbenfest</button></div><div id="sample"></div><small id="tryGesture">Tippe eine Figur an, um sie in Bewegung zu sehen.</small>' +
      select(
        "theme",
        "Brett",
        {
          wood: "Honigholz",
          lake: "Bergsee",
          moss: "Waldmoos",
          stadium: "Flutlichtstadion",
          jungle: "Dschungel",
          aurora: "Regenbogenlagune",
        },
        prefs.theme,
      ) +
      select(
        "pieces",
        "Figuren",
        {
          team: "Fußball · Stadionelf",
          monkeys: "Tiere · Affenbande",
          festival: "Farbenfest",
          magic: "Glitzerreich",
          ink: "Standard",
          berry: "Schnee und Brombeere",
          gold: "Gold und Ebenholz",
        },
        prefs.pieces === "pals" ? "ink" : prefs.pieces,
      ) +
      '<label><input id="effects" type="checkbox" ' +
      (prefs.effects ? "checked" : "") +
      '> Lichteffekte und Animationen</label><button id="doneStyle">Fertig</button>',
    () => {
      const sample = () =>
        ($("#sample").innerHTML = ["p", "r", "n", "b", "q", "k"]
          .map(
            (type, i) =>
              '<button class="demo" type="button">' +
              piece({ type, color: i % 2 ? "b" : "w" }, prefs.pieces) +
              names[type] +
              (prefs.pieces === "magic" ? "<span>" + magicNames[type] + "</span>" : prefs.pieces === "monkeys"
                ? "<span>" + animalNames[type] + "</span>"
                : "") +
              "</button>",
          )
          .join(""));
      sample();
      guardPieces($("#sample"));
      $("#sample").onclick = (e) =>
        react(e.target.closest(".demo")?.querySelector(".piece"));
      function preset(theme, pieces) {
        prefs.theme = theme;
        prefs.pieces = pieces;
        render();
        dialog.close();
      }
      $("#aurora").onclick = () => preset("aurora", "magic");
      $("#matchDay").onclick = () => preset("stadium", "team");
      $("#monkeys").onclick = () => preset("jungle", "monkeys");
      $("#festival").onclick = () => preset("lake", "festival");
      $("#standard").onclick = () => preset("wood", "ink");
      $("#effects").onchange = (e) => {
        prefs.effects = e.target.checked;
        render();
      };
      $("#doneStyle").onclick = () => dialog.close();
      for (const id of ["theme", "pieces"])
        $("#" + id).onchange = (e) => {
          prefs[id] = e.target.value;
          sample();
          render();
        };
    },
  );
$("#gear").onclick = () =>
  modal(
    "Einstellungen",
    `<div class="settingsLinks">
       <button class="quiet" id="designs">${icon("Palette")}Brett und Figuren${icon("ChevronRight")}</button>
       <button class="quiet" id="flip">${icon("RefreshCw")}Brett drehen</button>
       ${friend() ? tabletopChoice() : ""}
       <button class="quiet" id="manage">${icon("UserRound")}Familienprofile${icon("ChevronRight")}</button>
     </div>` +
      guidanceChoice() +
      `<section class="mixer">
        <label><input id="volume" type="checkbox" ${prefs.sound ? "checked" : ""}> Ton an</label>
        ${speechOptions("speechMode", prefs.tutor)}
        <fieldset id="tracks" ${prefs.sound ? "" : "disabled"}>
        <label><input id="nativeMusic" type="checkbox" ${prefs.nativeMusic ? "checked" : ""}> Musik über Geräteplayer</label>
        <label id="musicRange">Retro-Musik <output for="music"></output><input id="music" type="range" min="0" max="100" step="5" value="${prefs.music}"></label>
        <button id="startMusic" type="button">Musik starten</button>
        <small id="musicStatus" role="status"></small>
        <label>Umgebung <output for="scene"></output><input id="scene" type="range" min="0" max="100" step="5" value="${prefs.scene}"></label>
        <small>Wald, Affenrufe oder Stadion, passend zum Brett.</small>
        <label><input id="cheers" type="checkbox" ${prefs.cheers ? "checked" : ""}> Trommelwirbel und Applaus</label>
        <small>Wenn du die Dame schlägst oder mattsetzt.</small>
        </fieldset>
      </section>` +
      '<section class="offline"><strong id="offlineState" role="status"></strong><button class="quiet" id="offlineRetry" type="button" hidden>Erneut laden</button><div id="offlinePacks" hidden></div><small id="appVersion"></small><small id="updateStatus" role="status"></small><button type="button" class="quiet" id="updateApp" hidden>Auf Updates prüfen</button></section>' +
      '<details class="install"><summary>Auf dem iPhone installieren</summary><p>Tippe in Safari auf „Teilen“ und dann auf „Zu Home-Bildschirm hinzufügen“. Aktiviere „Als Web-App öffnen“ und tippe auf „Hinzufügen“.</p></details>' +
      '<p>Spitznamen, Partien und Fortschritt speichert die Schachburg in diesem Browser. Nur wenn ihr eine Familie verbindet, schickt sie Profile, Einstellungen und Ergebnisse an euren Familienserver. Es gibt keine Tracker, und Hugos Stimme kommt aus Aufnahmen, die zur App gehören.</p><small>Schachburg: <a href="./LICENSE-MIT.txt">MIT</a> oder <a href="./LICENSE-APACHE.txt">Apache 2.0</a>, ohne Hugos Stimme · Schachregeln mit chess.js · <a href="https://github.com/nmrugg/stockfish.js">Stockfish.js 19</a> (<a href="./Copying.txt">GPLv3</a>, <a href="./stockfish-source.tar.gz" download>Engine-Quellcode</a>, <a href="./nn-61e7af4bb97d.nnue" download>Netz</a>) · <a href="./Licenses.txt">Lizenzen</a> · <a href="https://github.com/sebastian-software/schachburg">GitHub</a> · <a href="https://sebastian-software.de/imprint" target="_blank" rel="noopener">Impressum</a> · <a href="https://sebastian-software.de/privacy" target="_blank" rel="noopener">Datenschutz</a></small>',
    () => {
      bindOffline();
      $("#designs").onclick = designs;
      if (friend()) $("#tabletop").onchange = e => {
        prefs.tabletop = e.target.checked;
        render();
      };
      $("#flip").onclick = () => {
        prefs.flip = !prefs.flip;
        dialog.close();
        render();
      };
      $("#manage").onclick = family.menu;
      bindGuidance();
      bindSpeech();
      $("#volume").onchange = () => {
        $("#sound").click();
        $("#tracks").disabled = !prefs.sound;
        speechInfo("speechMode", !friend() && !goalTraining() && !exploring());
      };
      for (const name of ["music", "scene"]) {
        const slider = $("#" + name);
        const label = () =>
          ($(`output[for="${name}"]`).textContent = +slider.value
            ? slider.value + " %"
            : "Aus");
        label();
        slider.oninput = () => {
          prefs[name] = Number(slider.value);
          label();
          audio.sync(prefs, true);
        };
        slider.onchange = save;
      }
      $("#nativeMusic").onchange = (e) => {
        prefs.nativeMusic = e.target.checked;
        audio.sync(prefs, true);
        save();
      };
      $("#startMusic").onclick = () => {
        if (prefs.nativeMusic && $("#startMusic").dataset.playing === "true") {
          $("#music").value = "0";
          $("#music").oninput();
          save();
          return;
        }
        if (!prefs.music) {
          $("#music").value = "50";
          $("#music").oninput();
          save();
        } else audio.restartMusic();
      };
      audio.sync(prefs);
      $("#cheers").onchange = (e) => {
        prefs.cheers = e.target.checked;
        save();
        audio.sync(prefs, true);
        if (prefs.cheers) audio.celebrate(false);
      };
    },
  );
gestures(
  board,
  () =>
    !study &&
    !plan &&
    !drag &&
    !selected &&
    !busy &&
    !thinking &&
    !tip &&
    !end(),
);
let picker;
const family = profiles({
  modal,
  showRating,
  activate() {
    picker?.refresh();
    pairChoices($("#partner")?.value);
    load();
  },
  apply() {
    picker?.refresh();
    pairChoices($("#partner")?.value);
    Object.assign(prefs, profilePrefs(), { tutor: !clock });
    if (!exploring() && !plan?.goal && !(plan?.pause && calloutsActive(prefs))) plan = null;
    if (!study && !drag) paint();
  },
});
function load() {
  clear();
  drag = null;
  if (study) {
    study.close(true);
    study = null;
  }
  restore();
  paint();
  respond();
}
// Another tab saved this player's game, stars or guest Elo: show that instead of keeping a stale copy.
window.addEventListener("storage", (e) => {
  if (
    e.storageArea === localStorage &&
    e.key === stateKey &&
    e.newValue === localStorage.getItem(e.key) &&
    e.newValue !== JSON.stringify(snapshot())
  ) {
    // A promotion choice or an unrated notice belongs to the replaced position.
    if (dialog.querySelector("[data-m], #unrate, #evaluation")) dialog.close();
    load();
  }
});
picker = welcome({ ...family, current, pause: pauseClock, resume: syncClock, setup });
render();
respond();

resetPause(true);
booted();

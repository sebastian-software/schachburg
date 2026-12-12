import { Chess } from "chess.js";
import { value } from "./engine.js";

export const names = {
  p: "Bauer",
  k: "König",
  q: "Dame",
  r: "Turm",
  b: "Läufer",
  n: "Springer",
};
export const colors = { w: "Weiß", b: "Schwarz" };
export const label = (m) =>
  names[m.piece] +
  " " +
  m.from +
  " → " +
  m.to +
  (m.promotion ? " (" + names[m.promotion] + ")" : "");

export const lessons = [
  {
    title: "Die Mitte erobern",
    fen: new Chess().fen(),
    ask: "Zieh den Bauern vor deinem König zwei Felder vor. Welche zwei Figuren bekommen dadurch Platz?",
    hint: "Schau auf die Diagonalen der Dame und des Läufers auf f1.",
    line: ["e2e4", "e7e5", "g1f3"],
    notes: [
      "Jetzt haben Dame und Läufer freie Wege. Der Bauer auf e4 greift außerdem d5 und f5 an.",
      "Schwarz besetzt ebenfalls die Mitte. Wie kannst du den Bauern auf e5 angreifen und dabei eine Figur ins Spiel bringen?",
      "Der Springer greift e5 an und räumt g1 für die Rochade. Suche nach Zügen, die zwei Dinge zugleich schaffen!",
    ],
    arrows: [["d1h5", "f1a6"], ["e5d4", "e5f4"], ["f3e5"]],
  },
  {
    title: "Der König zieht um",
    fen: "r3k2r/ppp2ppp/8/8/8/8/PPP2PPP/R3K2R w KQkq - 0 1",
    ask: "Bring den weißen König hinter die Bauern auf der rechten Seite. Wie ziehen König und Turm in einem Zug?",
    hint: "Bei der kurzen Rochade geht der König zwei Felder in Richtung h1.",
    line: ["e1g1", "e8c8", "f1d1"],
    notes: [
      "Der König steht hinter drei Bauern. Der Turm ist von h1 nach f1 gesprungen. Das ist die kurze Rochade.",
      "Schwarz rochiert lang. Der Turm auf d8 hat jetzt eine freie Bahn. Wie kannst du ihm einen Turm entgegenstellen?",
      "Beide Türme schauen sich auf der offenen d-Linie an. Nach einem Tausch kann dein Turm von a1 zurückschlagen.",
    ],
    arrows: [["h1f1"], ["d8d1"], ["d1d8", "a1d1"]],
  },
  {
    title: "Die Springergabel",
    fen: "r3k3/8/8/3N4/8/8/8/6K1 w - - 0 1",
    ask: "Kannst du mit einem Sprung gleichzeitig den schwarzen König und den Turm angreifen?",
    hint: "Suche ein Feld, von dem der Springer sowohl a8 als auch e8 erreicht.",
    line: ["d5c7", "e8d7", "c7a8"],
    notes: [
      "Eine Gabel! Der König steht im Schach. Schwarz muss das Schach abwehren und hat keine Zeit, den Turm zu retten.",
      "Der König ist ausgewichen. Welche Figur steht noch in Reichweite des Springers?",
      "Der Springer hat den Turm gewonnen. Hier bleibt trotzdem nur ein Remis, denn König und Springer allein können nicht mattsetzen.",
    ],
    arrows: [["c7e8", "c7a8"], ["c7a8"], []],
  },
  {
    title: "Der Spieß",
    fen: "8/4k2q/8/8/8/8/8/R5K1 w - - 0 1",
    ask: "König und Dame stehen in einer Reihe. Wo kann der Turm Schach geben, sodass dahinter die Dame wartet?",
    hint: "Schau auf die siebte Reihe. Der König versperrt seiner Dame den Weg.",
    line: ["a1a7", "e7e6", "a7h7"],
    notes: [
      "Der König steht vor der Dame. Er muss aus der Schusslinie. Dieses Muster heißt Spieß.",
      "Jetzt ist die ganze Reihe frei. Was kann der Turm am anderen Ende schlagen?",
      "Du hast die Dame gewonnen! Wenn zwei wertvolle Figuren auf einer Linie stehen, lohnt sich ein zweiter Blick.",
    ],
    arrows: [["a7e7", "e7h7"], ["a7h7"], []],
  },
  {
    title: "Matt auf der Grundreihe",
    fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
    ask: "Die eigenen Bauern sperren den schwarzen König ein. Findest du das Matt in einem Zug?",
    hint: "Der Turm kann die ganze achte Reihe kontrollieren.",
    line: ["e1e8"],
    notes: [
      "Schachmatt! Der Turm deckt die ganze Reihe ab. Auf f7, g7 und h7 stehen die eigenen Bauern. Darum ist ein Fluchtfeld für den König oft so wichtig.",
    ],
    arrows: [["e8h8"]],
  },
];

// Score each position from the side to move. Keep the actual game history
// so Stockfish can recognize repetitions in the suggested continuation.
export function analyse(moves, progress, complete, fail) {
  const worker = new Worker("./stockfish-19-lite-single.js");
  let timer,
    closed = false,
    latest;
  const results = [];
  function close() {
    closed = true;
    clearTimeout(timer);
    worker.terminate();
  }
  function error() {
    if (!closed) {
      close();
      fail();
    }
  }
  function arm() {
    clearTimeout(timer);
    timer = setTimeout(error, 12000);
  }
  function next() {
    const i = results.length;
    if (i === moves.length) {
      close();
      complete(results);
      return;
    }
    progress(i, moves.length);
    latest = null;
    arm();
    worker.postMessage(
      "position startpos moves " +
        moves
          .slice(0, i)
          .map((m) => m.lan)
          .join(" "),
    );
    worker.postMessage("go depth 12 movetime 145");
  }
  worker.onerror = error;
  worker.onmessage = ({ data }) => {
    if (closed) return;
    if (data === "uciok") return next();
    const info = data.match(/score (cp|mate) (-?\d+) .*?\bpv (.+)/);
    if (info && !/upperbound|lowerbound/.test(data)) {
      const n = Number(info[2]);
      latest = {
        score: info[1] === "cp" ? n : Math.sign(n) * (100000 - Math.abs(n)),
        line: info[3].trim().split(/\s+/).slice(0, 3),
      };
    }
    if (data.startsWith("bestmove")) {
      if (!latest) return error();
      results.push(latest);
      next();
    }
  };
  arm();
  worker.postMessage("uci");
  return close;
}

export function review(moves, results, side) {
  return moves.flatMap((m, i) => {
    if (m.color !== side) return [];
    const best = results[i],
      reply = results[i + 1];
    const same = m.lan === best.line[0];
    const actual = moves.slice(i, i + 3).map((x) => x.lan);
    const after = reply ? -reply.score : m.san.endsWith("#") ? 100000 : 0;
    const loss = same ? 0 : Math.max(0, best.score - after);
    const danger = reply?.line[0] && reply.score > 90000 && best.score > -90000;
    const line = best.line;
    const prompt = m.san.endsWith("#")
      ? "Du hast mattgesetzt! Findest du den letzten Zug noch einmal?"
      : same
        ? "Diesen Zug fand auch Stockfish stark. Erinnerst du dich an die Idee?"
        : danger
          ? "Hier kann der Gegner nach deinem Zug mattsetzen. Wie schützt du deinen König?"
          : best.score > 90000
            ? "Hier ist ein Matt möglich. Mit welchem Zug beginnt der Angriff?"
            : loss >= 100
              ? "Hier lohnt sich ein zweiter Blick. Prüfe Schachgebote, Schlagzüge und Drohungen."
              : "Hier gibt es eine weitere Idee. Welchen Zug würdest du heute spielen?";
    return [
      {
        fen: m.before,
        title: "Zug " + (Math.floor(i / 2) + 1) + " · " + label(m),
        loss,
        danger,
        attack: best.score > 90000,
        ask: prompt,
        line,
        actual,
        consequence: reply ? [m.lan, ...reply.line.slice(0, 2)] : actual,
        hint: "Schau dir die Figur auf " + line[0].slice(0, 2) + " an.",
        same,
      },
    ];
  });
}

export function explain(position, m) {
  const opponent = position.turn();
  const arrows = [];
  const pieces = position.board().flat().filter(Boolean);
  const targets = pieces
    .filter(
      (p) =>
        p.color === opponent &&
        position.attackers(p.square, m.color).includes(m.to),
    )
    .sort(
      (a, b) =>
        (b.type === "k" ? 99 : value[b.type]) -
        (a.type === "k" ? 99 : value[a.type]),
    );
  const king = pieces.find((p) => p.type === "k" && p.color === opponent);
  const attacks = position.attackers(king.square, m.color);
  for (const from of attacks) arrows.push(from + king.square);
  if (!position.isCheckmate())
    for (const p of targets.filter((t) => t.type !== "k").slice(0, 2))
      arrows.push(m.to + p.square);
  const text = [];
  if (m.captured)
    text.push(
      names[m.captured] +
        " auf " +
        (m.isEnPassant() ? m.to[0] + m.from[1] : m.to) +
        " geschlagen.",
    );
  if (m.promotion)
    text.push(
      "Der Bauer verwandelt sich in " +
        (m.promotion === "q" ? "eine Dame" : "einen " + names[m.promotion]) +
        ".",
    );
  if (position.isCheckmate())
    text.push("Matt! Der König kann weder fliehen noch den Angriff abwehren.");
  else if (position.isStalemate())
    text.push(
      "Patt! Kein Zug ist möglich, aber der König steht nicht im Schach.",
    );
  else if (position.isDraw()) text.push("Die Partie endet remis.");
  else if (attacks.length > 1)
    text.push("Doppelschach! Nur ein Königszug kann jetzt helfen.");
  else if (targets.length > 1)
    text.push(
      "Doppelangriff auf " +
        targets[0].square +
        " und " +
        targets[1].square +
        "." +
        (attacks.length
          ? " Das Schach hat Vorrang."
          : " Kann eine Antwort beides schützen?"),
    );
  else if (attacks.length)
    text.push(
      (attacks[0] === m.to ? "Schach" : "Abzugsschach") +
        " von " +
        attacks[0] +
        "! " +
        colors[opponent] +
        " muss sofort reagieren.",
    );
  else if (m.isKingsideCastle() || m.isQueensideCastle())
    text.push(
      "Die Rochade bringt den König aus der Mitte und den Turm ins Spiel.",
    );
  else if (targets.length) {
    const p = targets[0];
    text.push(
      names[p.type] +
        " auf " +
        p.square +
        " ist angegriffen. " +
        (position.isAttacked(p.square, opponent)
          ? "Wer deckt die Figur?"
          : "Keine andere Figur deckt sie."),
    );
  } else {
    const center = ["e4", "e5", "d4", "d5"].filter((s) =>
      position.attackers(s, m.color).includes(m.to),
    );
    const defended = pieces.find(
      (p) =>
        p.color === m.color &&
        position.isAttacked(p.square, opponent) &&
        position.attackers(p.square, m.color).includes(m.to),
    );
    if (defended) {
      arrows.push(m.to + defended.square);
      text.push(
        "Die Figur deckt jetzt " + defended.square + ". Dort droht ein Schlag.",
      );
    } else if (center.length) {
      arrows.push(...center.map((s) => m.to + s));
      text.push(
        "Von hier aus kontrolliert die Figur " +
          center.join(" und ") +
          ". So kämpft sie um die Mitte.",
      );
    } else if (["e4", "e5", "d4", "d5"].includes(m.to))
      text.push(
        "Die Figur besetzt ein Zentrumfeld. Wer kann sie dort vertreiben?",
      );
    else if (m.piece === "k")
      text.push(
        "Der König findet auf " +
          m.to +
          " ein sicheres Feld. Welche Felder bleiben ihm zum Ausweichen?",
      );
    else if (m.piece === "p")
      text.push(
        "Der Bauer räumt " +
          m.from +
          ". Welche Figur kann den freien Weg nutzen?",
      );
    else
      text.push(
        "Schau auf das frei gewordene Feld " +
          m.from +
          ". Welche Wege sind jetzt offen?",
      );
  }
  return { text: text.join(" "), arrows };
}

// Compare the same tactical threat in both positions, using legal moves
// so a pinned defender is never suggested as an escape.
export function contrast(item, mode) {
  const threat = item.consequence[1];
  if (!threat || item.same) return;
  const played = new Chess(item.fen);
  const original = played.move(item.actual[0]);
  const response = played.move(threat);
  const mate = played.isCheckmate();
  if (!mate && (!response.captured || item.loss < 100)) return;
  const better = new Chess(item.fen);
  const alternative = better.move(item.line[0]);
  const tryAgain = better
    .moves({ verbose: true })
    .find((m) => m.lan === threat);
  const target = response.to;
  const attack =
    names[response.piece] + " von " + response.from + " nach " + target;
  if (mode !== "line") {
    return {
      arrows: [threat],
      text: mate
        ? "Jetzt droht Matt! " +
          attack +
          " beendet die Partie. Was fehlt nach dem Zug von " +
          original.from +
          "?"
        : "Achtung! " +
          attack +
          " kann jetzt " +
          {
            q: "die Dame",
            r: "den Turm",
            n: "den Springer",
            b: "den Läufer",
            p: "den Bauern",
          }[response.captured] +
          " schlagen.",
    };
  }
  if (!tryAgain) {
    const why =
      alternative.to === response.from
        ? "Du schlägst die angreifende Figur."
        : alternative.san.includes("+")
          ? "Dein Schach zwingt den Gegner zu einer anderen Antwort."
          : "Damit verhinderst du den Angriff.";
    return {
      text: why + " " + attack + " ist jetzt nicht mehr möglich.",
      arrows: [alternative.lan],
    };
  }
  if (
    !mate &&
    (!tryAgain.captured || value[tryAgain.captured] < value[response.captured])
  )
    return {
      text:
        "Der Angriff auf " +
        target +
        " trifft jetzt eine weniger wertvolle Figur oder geht ins Leere.",
      arrows: [alternative.lan],
    };
  better.move(threat);
  const defense =
    better
      .moves({ verbose: true })
      .find((m) => m.to === target && m.captured) ||
    (mate ? better.moves({ verbose: true })[0] : null);
  if (!defense) return;
  return {
    text:
      "Falls jetzt " +
      attack +
      " kommt, hast du eine Antwort! " +
      label(defense) +
      (defense.captured
        ? " schlägt zurück."
        : defense.piece === "k"
          ? " bringt den König in Sicherheit."
          : " blockiert das Schach."),
    arrows: [threat, defense.lan],
  };
}

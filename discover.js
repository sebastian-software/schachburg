import { Chess } from "chess.js";
import { names } from "./analysis.js";
import { value } from "./engine.js";

const middle = ["e4", "d4", "e5", "d5"];
export function mission(game) {
  const side = game.turn();
  if (game.inCheck())
    return {
      text: "Dein König steht im Schach. Wie kommst du da raus?",
      squares: [],
    };
  const pieces = game
    .board()
    .flat()
    .filter((p) => p?.color === side);
  const rival = side === "w" ? "b" : "w";
  const hanging = pieces
    .filter(
      (p) =>
        game.isAttacked(p.square, rival) && !game.isAttacked(p.square, side),
    )
    .sort((a, b) => value[b.type] - value[a.type])[0];
  if (hanging)
    return {
      text:
        names[hanging.type] +
        " auf " +
        hanging.square +
        " steht allein. Kannst du die Figur retten oder decken?",
      squares: [hanging.square],
    };
  const rank = side === "w" ? 1 : 8;
  const moves = game.moves({ verbose: true });
  if (
    game.history().length < 8 &&
    !pieces.some((p) => middle.includes(p.square)) &&
    moves.some((m) => m.piece === "p" && middle.includes(m.to))
  )
    return {
      text: "Die vier goldenen Felder sind die Mitte. Wie kommst du mit einem Bauern dorthin?",
      squares: middle,
    };
  if (moves.some((m) => m.isKingsideCastle() || m.isQueensideCastle()))
    return {
      text: "Dein König kann jetzt rochieren. Zieh ihn zwei Felder zum Turm.",
      squares: ["e" + rank],
    };
  const home = pieces.filter(
    (p) =>
      ["n", "b"].includes(p.type) &&
      p.square[1] === String(rank) &&
      moves.some((m) => m.from === p.square),
  );
  if (home.length)
    return {
      text: "Welche Figur wartet noch hinten? Schick einen Springer oder Läufer ins Spiel.",
      squares: home.map((p) => p.square),
    };
  return {
    text: "Schau zuerst nach einem Angriff. Welche deiner Figuren kann etwas schlagen?",
    squares: [
      ...new Set(moves.filter((m) => m.captured).map((m) => m.to)),
    ].slice(0, 3),
  };
}

export function preview(game, lan) {
  const board = new Chess(game.fen());
  const m = board.move(lan);
  const reply = board.moves({ verbose: true });
  const info = (text, arrows = [], danger = false) => ({
    board,
    lan,
    text,
    arrows,
    danger,
  });
  if (board.isCheckmate())
    return info("Schachmatt! Der König hat keinen Ausweg mehr.");
  if (board.isStalemate())
    return info(
      "Patt! Der andere König hat keinen Zug und steht nicht im Schach. Das ist ein Remis.",
    );
  if (board.isInsufficientMaterial())
    return info(
      "Danach reichen die Figuren nicht mehr zum Matt. Das ist ein Remis.",
    );
  const mate = reply.find((r) => r.san.endsWith("#"));
  if (mate)
    return info(
      "Vorsicht! " +
        names[mate.piece] +
        " von " +
        mate.from +
        " nach " +
        mate.to +
        " wäre Schachmatt. Findest du Schutz?",
      [mate.lan],
      true,
    );
  const threats = reply
    .filter((r) => r.captured)
    .sort((a, b) => value[b.captured] - value[a.captured]);
  for (const r of threats) {
    const target = r.isEnPassant() ? r.to[0] + r.from[1] : r.to;
    const after = new Chess(board.fen());
    after.move(r.lan);
    const back = after
      .moves({ verbose: true })
      .find((x) => x.captured && x.to === r.to);
    if (!back || value[r.piece] < value[r.captured]) {
      return info(
        names[r.captured] +
          " auf " +
          target +
          " in Gefahr! " +
          names[r.piece] +
          " von " +
          r.from +
          " kann schlagen. " +
          (back
            ? "Der Tausch kostet Material."
            : "Wer könnte die Figur decken?"),
        [r.lan],
        true,
      );
    }
  }
  if (m.isKingsideCastle() || m.isQueensideCastle())
    return info(
      "Gut versteckt! Dein König verlässt die Mitte und der Turm kommt ins Spiel.",
    );
  const hits = board
    .board()
    .flat()
    .filter(
      (p) =>
        p?.color === board.turn() &&
        board.attackers(p.square, m.color).includes(m.to),
    )
    .sort(
      (a, b) =>
        (b.type === "k" ? 99 : value[b.type]) -
        (a.type === "k" ? 99 : value[a.type]),
    );
  if (hits.length > 1)
    return info(
      (board.inCheck() ? "Schach und Gabel! " : "Doppelangriff! ") +
        "Du greifst " +
        hits[0].square +
        " und " +
        hits[1].square +
        " an. Kann der Gegner beide retten?",
      hits.slice(0, 2).map((p) => m.to + p.square),
    );
  if (board.inCheck()) {
    const king = board
      .board()
      .flat()
      .find((p) => p?.type === "k" && p.color === board.turn());
    return info(
      "Schach! Dein Gegner muss zuerst seinen König retten.",
      board.attackers(king.square, m.color).map((s) => s + king.square),
    );
  }
  if (hits.length)
    return info(
      "Von " +
        m.to +
        " greifst du " +
        hits[0].square +
        " an. Wie könnte dein Gegner die Figur schützen?",
      [m.to + hits[0].square],
    );
  const defended = board
    .board()
    .flat()
    .find(
      (p) =>
        p?.color === m.color &&
        board.isAttacked(p.square, board.turn()) &&
        board.attackers(p.square, m.color).includes(m.to),
    );
  if (defended)
    return info(
      "Teamarbeit! Von " +
        m.to +
        " deckst du die Figur auf " +
        defended.square +
        ".",
      [m.to + defended.square],
    );
  const center = middle.filter((s) =>
    board.attackers(s, m.color).includes(m.to),
  );
  if (center.length)
    return info(
      "Du kontrollierst " +
        center.join(" und ") +
        ". So kämpfst du um die Mitte!",
      center.map((s) => m.to + s),
    );
  if (middle.includes(m.to))
    return info(
      "Du besetzt die Mitte. Wer hilft deiner Figur, dort zu bleiben?",
    );
  if (m.captured)
    return info(
      "Du schlägst eine Figur. Was kann dein Gegner als Nächstes tun?",
    );
  return info(
    "Welchen Plan hast du auf " +
      m.to +
      "? Denk an die Mitte, deine Figuren und deinen König.",
  );
}

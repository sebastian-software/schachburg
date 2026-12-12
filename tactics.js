import { Chess } from "chess.js";

// Uppercase pieces play White. The last square is the focus for an early hint.
export const skills = [
  [
    "spot",
    "👀",
    "Gefahr sehen",
    [
      "Kg1 Rd2 Pa3 kh8 rd7 d2",
      "Kh1 Nc3 Ra2 kg8 bg7 c3",
      "Kg1 Be4 Rb1 kh8 pf5 e4",
      "Ka1 Qc4 Ne2 kh8 nd6 c4",
      "Kc1 Rb2 Bg4 ka8 qe4 g4",
    ],
  ],
  [
    "escape",
    "🏃",
    "In Sicherheit",
    [
      "Kg1 Rd3 kh8 rd7 d3",
      "Kh1 Nc3 ka8 bg7 c3",
      "Kg1 Be4 kb8 pf5 e4",
      "Ka1 Rc4 kh8 nd6 c4",
      "Kh1 Qc2 ka8 re2 bf6 c2",
    ],
  ],
  [
    "guard",
    "🛡️",
    "Beschützen",
    [
      "Kh1 Pd4 Ra2 kg8 re4 d4",
      "Kh1 Pc4 Bb1 ka8 rd4 c4",
      "Kh1 Pe4 Nb1 ka8 rd4 e4",
      "Ka1 Rf4 Ba3 kh8 rg4 f4",
      "Kh1 Nb4 Qf1 kg8 bc5 b4",
    ],
  ],
  [
    "take",
    "🎁",
    "Sicher schlagen",
    [
      "Kh1 Rd3 kg8 pd6 d3",
      "Ka1 Nc3 kh8 pd5 pe4 pf5 c3",
      "Kh1 Bd4 kg8 pb6 pf6 pg7 d4",
      "Kg1 Re4 ka8 pe6 pb4 pc5 e4",
      "Kh1 Qc3 kg8 pc6 pf3 rg3 c3",
    ],
  ],
  [
    "fork",
    "⚡",
    "Springergabel",
    [
      "Kg1 Nd5 ke8 ra8 d5",
      "Kh1 Nd5 kc8 rg8 d5",
      "Ka1 Ne4 kh7 rd7 e4",
      "Kh1 Nc4 kb7 rf7 c4",
      "Kg1 Nb4 ke7 ra7 b4",
    ],
  ],
  [
    "mate",
    "👑",
    "Schachmatt",
    [
      "Kg1 Ra2 kg8 pf7 pg7 ph7 a2",
      "Kh2 Qf2 kb8 pa7 pb7 pc7 f2",
      "Kf6 Qg2 kh8 g2",
      "Kc6 Qb3 ka8 b3",
      "Kf7 Ra2 kh8 ph7 a2",
    ],
  ],
];
export const bonuses = [
  ["gorilla", "🦍", "Rette den Gorilla", "Ke1 Ra3 kh8 re8 e1"],
  ["stadium", "⚽", "Halte den Schuss", "Kg1 Bc3 ka8 rg8 g1"],
  ["banana", "🍌", "Bananenjagd", "Kg1 Nb1 kh8 pa7 b1"],
];
export const tasks = skills
  .flatMap(([kind, icon, title, rows]) =>
    rows.map((row) => [kind, icon, title, row]),
  )
  .concat(bonuses);
export function taskAt(index, mirror = false) {
  const [kind, icon, title, row] = tasks[index];
  const fields = row.split(" ");
  const reflect = (s) =>
    mirror ? "hgfedcba"["abcdefgh".indexOf(s[0])] + s[1] : s;
  const focus = reflect(fields.pop());
  const board = new Chess();
  board.clear();
  for (const [letter, file, rank] of fields) {
    const type = letter.toLowerCase();
    board.put(
      { type, color: letter === type ? "b" : "w" },
      reflect(file + rank),
    );
  }
  return {
    kind,
    icon,
    title,
    focus,
    fen: board.fen(),
    bananas: ["c3", "d5", "f6"].map(reflect),
  };
}
export function evaluate(task, board, move, step = 0) {
  const { kind, focus } = task;
  const copy = new Chess(board.fen());
  const m = copy.move(move);
  const replies = copy.moves({ verbose: true });
  const hit = replies.find((r) => r.captured && r.to === m.to);
  const danger = replies.find((r) => r.captured && r.to === focus);
  const result = { ok: false, reply: hit || danger, arrows: [] };
  if (step && (kind === "guard" || kind === "fork")) {
    result.ok =
      kind === "guard"
        ? m.to === focus && !!m.captured
        : m.piece === "n" && m.captured === "r";
    return result;
  }
  if (kind === "escape") result.ok = m.from === focus && !hit;
  if (kind === "guard" && m.from !== focus && danger) {
    copy.move(danger);
    const back = copy
      .moves({ verbose: true })
      .find((r) => r.to === focus && r.captured && r.from === m.to);
    result.ok = !!back && !hit;
    if (back) result.arrows = [back.lan, danger.lan];
  }
  if (kind === "take") result.ok = !!m.captured && !hit;
  if (kind === "fork" && m.piece === "n") {
    const targets = copy
      .board()
      .flat()
      .filter(
        (p) =>
          p?.color === "b" &&
          ["k", "r"].includes(p.type) &&
          copy.attackers(p.square, "w").includes(m.to),
      );
    result.ok = targets.length === 2 && !hit;
    if (result.ok) {
      result.arrows = targets.map((p) => m.to + p.square);
      result.reply = replies.find((r) => r.piece === "k");
    }
  }
  if (kind === "mate") {
    result.ok = copy.isCheckmate();
    if (copy.inCheck() && !result.ok)
      result.reply = replies.find((r) => r.piece === "k") || hit;
  }
  if (["stadium", "gorilla"].includes(kind))
    result.ok = m.piece !== "k" && !m.captured;
  if (kind === "banana") {
    result.ok = m.piece === "n" && m.to === task.bananas[step];
    result.reply = replies.find((r) => r.piece === "p") || replies[0];
  }
  return result;
}
export function solution(task, board, step = 0) {
  if (task.kind === "spot")
    return board.attackers(task.focus, "b")[0] + task.focus;
  return board
    .moves({ verbose: true })
    .find((move) => evaluate(task, board, move, step).ok)?.lan;
}

// A helped solution earns a star but returns for independent practice.
export function mark(progress, i, solved, helped) {
  if (i >= 30) return;
  if (solved && !progress.stars.includes(i)) progress.stars.push(i);
  progress.retry = progress.retry.filter((n) => n !== i);
  if (!solved || helped) progress.retry.push(i);
}
export function recommend(progress, after = -1) {
  const due = progress.retry.find((n) => n !== after);
  const fresh =
    Array.from({ length: 30 }, (_, i) => (i + after + 1) % 30).find(
      (i) => !progress.stars.includes(i) && i !== after,
    ) ?? -1;
  if (due !== undefined && (after < 0 || fresh < 0 || after % 3 === 2))
    return due;
  if (fresh !== -1) return fresh;
  return (after + 1) % 30;
}

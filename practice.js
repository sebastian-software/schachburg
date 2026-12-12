import { Chess } from "chess.js";
const topics = {
  defend: ["König schützen", "Wie kannst du die Mattgefahr abwenden?"],
  mate: ["Matt finden", "Ein Matt ist möglich. Wie beginnt dein Angriff?"],
  protect: [
    "Figuren sichern",
    "Dein damaliger Zug erlaubte einen Schlag ohne direkten Rückschlag. Was kannst du besser spielen?",
  ],
  tactics: [
    "Chancen erkennen",
    "Prüfe Schachgebote, Schlagzüge und Drohungen. Welche Idee findest du?",
  ],
};

export function exercise(items) {
  const key = items.reduce(
    (best, item) =>
      item.loss >= 100 && (!best || item.loss > best.loss) ? item : best,
    null,
  );
  if (!key) return null;
  const { fen, line, consequence, danger, attack } = key;
  let topic = "tactics";
  if (danger) topic = "defend";
  else if (attack) topic = "mate";
  else if (consequence.length >= 2) {
    const board = new Chess(fen);
    const move = board.move(consequence[0]);
    const reply = board.move(consequence[1]);
    if (
      !move.captured &&
      reply.captured &&
      reply.captured !== "p" &&
      !board
        .moves({ verbose: true })
        .some((m) => m.captured && m.to === reply.to)
    )
      topic = "protect";
  }
  return { topic, fen, line: line.slice(0, 3) };
}

export function exercises(recent) {
  const tasks = [];
  for (const item of recent) {
    if (!item || !Object.hasOwn(topics, item.topic)) continue;
    const { fen, topic, line } = item;
    try {
      const board = new Chess(fen);
      if (!Array.isArray(line) || !line.length || line.length > 3) continue;
      for (const lan of line) if (board.move(lan).lan !== lan) throw Error();
      const [title, question] = topics[topic];
      const count = recent.filter((t) => t?.topic === topic).length;
      tasks.push({
        title,
        fen,
        line,
        ask: question,
        hint: "Schau auf " + line[0].slice(0, 2) + ".",
        summary:
          "Schwerpunkt in " +
          count +
          " von " +
          recent.length +
          " besprochenen Partien. Probiere einen Zug auf dem Brett.",
      });
    } catch {
      continue;
    }
  }
  return tasks;
}

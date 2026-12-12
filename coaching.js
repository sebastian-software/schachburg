// Keep chess.js moves and the game log in standard notation.
export function coachText(text) {
  return text.replace(/\b[a-h](?=[1-8]\b|-Linie\b)/g, (file) =>
    file.toUpperCase(),
  );
}

export function explainSquares(bubble, text, highlight) {
  bubble.textContent = "";
  for (const part of coachText(text).split(/\b([A-H][1-8])\b/)) {
    if (!/^[A-H][1-8]$/.test(part)) {
      bubble.append(part);
      continue;
    }
    const mark = document.createElement("mark");
    mark.textContent = part;
    bubble.append(mark);
    if (highlight) {
      document
        .querySelector('[data-s="' + part.toLowerCase() + '"]')
        ?.classList.add("coachSquare");
    }
  }
}

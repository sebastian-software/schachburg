// Plan a complete utterance before playing it. Prefer whole recordings and
// never read out a partial move if a future hint is missing from the pack.
export function normalize(text) {
  return text
    .replace(/\b([a-h][1-8])\s*→\s*([a-h][1-8])\b/gi, "von $1 nach $2")
    .replace(/\((Dame|Turm|Springer|Läufer)\)/g, "zu $1")
    .toLowerCase()
    .replace(/[^a-zäöüß0-9]+/g, " ")
    .trim();
}

export function planSpeech(text, index) {
  const words = normalize(text).split(" ");
  const plans = [];
  plans[words.length] = [];
  for (let i = words.length - 1; i >= 0; i--) {
    for (let j = words.length; j > i; j--) {
      if (!plans[j] || (plans[i] && plans[i].length <= plans[j].length + 1))
        continue;
      const key = words.slice(i, j).join(" ");
      if (Object.hasOwn(index, key)) plans[i] = [index[key], ...plans[j]];
    }
  }
  return plans[0];
}

// Board arrows are shared by the game, the school and the junior journey.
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
  document.querySelector("#board").insertAdjacentHTML(
    "beforeend",
    '<svg aria-hidden="true" class="arrows" viewBox="0 0 8 8">' +
      svg +
      "</svg>",
  );
}

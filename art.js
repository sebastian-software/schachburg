const shapes = {
  p: "M24 73Q25 66 32 64Q41 55 41 46C22 34 31 12 50 12S78 34 59 46Q59 55 68 64Q75 66 76 73Z",
  r: "M24 73L32 62L34 38L24 31V11H36V21H44V11H56V21H64V11H76V31L66 38L68 62L76 73Z",
  n: "M21 73Q23 58 48 44L38 43L25 52Q14 53 13 40L30 19L30 6L46 14Q76 12 79 73Z",
  b: "M23 73Q36 66 39 53Q14 35 46 14A6 6 0 1 1 54 14Q86 35 61 53Q64 66 77 73Z",
  q: "M27 73L13 27L35 45L50 15L65 45L87 27L73 73Z",
  k: "M29 73C22 56 7 28 31 27L44 30V22H34V13H44V4H56V13H66V22H56V30L69 27C93 28 78 56 71 73Z",
};
const details = {
  n: "M48 44Q56 38 55 32M51 23Q68 30 69 60M32 30L36 28",
  p: "M39 47H61",
  b: "M39 53H61M61 21L48 37",
  k: "M50 30V49M28 61H72",
  q: "M27 61H73",
  r: "M34 38H66M32 62H68",
};
export function piece({ type: t, color: c }) {
  return `<svg class="piece ${c}" viewBox="0 0 100 100" aria-hidden="true"><g fill="url(#${c})" stroke="var(--line)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="${shapes[t]}"/>${t === "q" ? '<circle cx="13" cy="24" r="6"/><circle cx="87" cy="24" r="6"/><circle cx="50" cy="14" r="6"/>' : ""}
<path fill="none" stroke="var(--detail)" d="${details[t]}"/>
<path d="M24 72H76Q79 72 79 78L85 85Q88 92 81 92H19Q12 92 15 85L21 78Q21 72 24 72Z"/>
<path stroke="var(--detail)" stroke-width="3" d="M23 80H77"/></g></svg>`;
}
export function landscape() {
  let seed = 21;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let html =
    '<svg width="100%" height="100%"><defs>' +
    ["w", "b"]
      .map(
        (c) =>
          `<linearGradient id="${c}" x2=".32" y2="1"><stop stop-color="var(--${c}1)"/><stop offset=".6" stop-color="var(--${c}2)"/><stop offset="1" stop-color="var(--${c}3)"/></linearGradient>`,
      )
      .join("") +
    "</defs>";
  for (let i = 0; i < 220; i++)
    html += `<circle cx="${rand() * 100}%" cy="${rand() * 70}%" r="${rand() * 1.5}" fill="white" opacity="${rand()}"/>`;
  html += '</svg><div class="moon"></div>';
  for (let side = 0; side < 2; side++) {
    html += `<svg class="hill side${side}" viewBox="0 0 500 800" preserveAspectRatio="none">`;
    for (let j = 0; j < 4; j++) {
      let y = 310 + j * 110 + side * 50,
        color = ["#394e83", "#243968", "#162953", "#0a1735"][j];
      html += `<path fill="${color}" d="M0 ${y} L500 ${y + 150} V850H0Z"/>`;
      if (j === 1 && !side) {
        for (let [x, h, w] of [
          [15, 98, 36],
          [42, 155, 42],
          [80, 116, 32],
          [114, 86, 24],
          [56, 73, 30],
        ]) {
          html += `<g transform="translate(${x} ${y + 30 - h})"><path fill="#142750" d="M0 0h${w}v${h + 40}H0Z M-5 0L${w / 2} -${w * 1.6}L${w + 5} 0Z"/><path fill="#feb95c" d="M7 11h4v11H7zM17 11h4v11H17zM7 34h4v10H7Z"/></g>`;
        }
      }
      if (j > 0)
        for (let i = 0; i < 85; i++) {
          let x = rand() * 500,
            s = (rand() + 0.25) * j * 0.52;
          if (j === 1 && !side && x < 138) continue;
          html += `<path transform="translate(${x} ${y + 6 + x * 0.3}) scale(${s})" fill="${color}" d="M0 -93L-12 -54L-6 -57L-19 -30L-11 -33L-26 0H26L11 -33L19 -30L6 -57L12 -54Z"/>`;
        }
    }
    html += "</svg>";
  }
  return html;
}

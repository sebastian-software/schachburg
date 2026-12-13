import { magicPiece } from "./aurora.js";
import { festival } from "./festival.js";
import { animal } from "./jungle.js";
const shapes = {
  p: "M29 73Q39 66 40 56A18 18 0 1 1 60 56Q61 66 71 73Z",
  r: "M24 73L32 62L34 38L24 31V11H36V21H44V11H56V21H64V11H76V31L66 38L68 62L76 73Z",
  n: "M21 73Q23 58 48 44L38 43L25 52Q14 53 13 40L30 19L30 6L46 14Q76 12 79 73Z",
  b: "M23 73Q36 66 39 53Q14 35 46 14A6 6 0 1 1 54 14Q86 35 61 53Q64 66 77 73Z",
  q: "M27 73L13 27L35 45L50 15L65 45L87 27L73 73Z",
  k: "M29 73C22 56 7 28 31 27L44 30V22H34V13H44V4H56V13H66V22H56V30L69 27C93 28 78 56 71 73Z",
};
const details = {
  n: "M48 44Q56 38 55 32M51 23Q68 30 69 60M32 30L36 28",
  p: "M34 57H66",
  b: "M39 53H61M61 21L48 37",
  k: "M50 30V49M28 61H72",
  q: "M27 61H73",
  r: "M34 38H66M32 62H68",
};
export function piece({ type: t, color: c }, set) {
  if (set === "magic") return magicPiece(t, c);
  if (set === "festival") return festival(t, c);
  if (set === "monkeys") return animal(t, c);
  if (set === "team") return stadiumPiece(t, c);
  const face =
    set === "pals"
      ? `<g transform="translate(${t === "n" ? 40 : 50} ${{ p: 47, r: 50, b: 39, k: 46, q: 52, n: 32 }[t]}) scale(${t === "n" ? 0.62 : t === "q" ? 0.75 : 1})" stroke="none">
 <ellipse cx="-8" rx="6" ry="8" fill="#fff"/><ellipse cx="8" rx="6" ry="8" fill="#fff"/>
 <path fill="#142042" d="M-12 0a4 5 0 1 0 8 0a4 5 0 1 0-8 0 M4 0a4 5 0 1 0 8 0a4 5 0 1 0-8 0"/>
 <circle cx="-9" cy="-2" r="1.8" fill="white"/><circle cx="7" cy="-2" r="1.8" fill="white"/>
 <path fill="none" stroke="${c === "w" ? "#402630" : "#fff"}" stroke-width="2.5" d="M-4 9Q0 14 4 9"/>
 <path stroke="#ef7c91" stroke-width="3.7" d="M-14 7h3m22 0h3"/></g>`
      : "";

  if (set === "pals" && t === "p") {
    const cap = c === "w" ? "#ff9742" : "#a489ff";
    return `<svg class="piece ${c} squire" viewBox="0 0 100 100" aria-hidden="true">
      <g fill="url(#${c})" stroke="var(--line)" stroke-width="4" stroke-linejoin="round">
        <path d="M25 86Q23 70 40 62H60Q77 70 75 86Z"/>
        <g class="figureTop">
          <rect x="27" y="31" width="46" height="34" rx="16"/>${face}
          <path fill="${cap}" d="M24 36Q20 21 41 21H61Q78 21 76 36Z"/>
          <rect x="18" y="33" width="64" height="8" rx="4"/>
          <path stroke="#fff5c3" d="M32 28H46"/>
        </g>
        <rect x="19" y="80" width="62" height="12" rx="6"/>
      </g></svg>`;
  }
  return `<svg class="piece ${c}" viewBox="0 0 100 100" aria-hidden="true"><g fill="url(#${c})" stroke="var(--line)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<g class="${t === "n" ? "horse" : "figureTop"}"><path d="${shapes[t]}"/>${t === "q" ? '<circle cx="13" cy="24" r="6"/><circle cx="87" cy="24" r="6"/><circle cx="50" cy="14" r="6"/>' : ""}
<path fill="none" stroke="var(--detail)" d="${set === "pals" && t === "n" ? "M51 23Q68 30 69 60" : details[t]}"/>${face}</g>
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
      html += `<path fill="${color}" d="M0 ${y} L500 ${y + 150 - side * 50} V850H0Z"/>`;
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
          html += `<path transform="translate(${x} ${y + 6 + x * (0.3 - side * 0.1)}) scale(${s})" fill="${color}" d="M0 -93L-12 -54L-6 -57L-19 -30L-11 -33L-26 0H26L11 -33L19 -30L6 -57L12 -54Z"/>`;
        }
    }
    html += "</svg>";
  }
  return html;
}

export function football(color = "w") {
  return `<g stroke="#0a1935" stroke-width="4" stroke-linejoin="round">
 <circle cx="50" cy="50" r="36" fill="url(#${color})"/>
 <g fill="${color === "w" ? "#153582" : "#70dbff"}" stroke-width="2.4">
 <path d="M50 35L65 46L59 62H41L35 46Z M39 16L50 24L61 16Q50 12 39 16 M15 44L25 39L22 27Z M85 44L75 39L78 27Z M22 72L34 71L38 83Z M78 72L66 71L62 83Z"/>
 <path fill="none" d="M50 24V35M35 46L25 39M75 39L65 46M41 62L34 71M59 62L66 71"/></g>
 <path fill="none" stroke="#fff9" stroke-linecap="round" d="M29 34Q33 27 40 25"/></g>`;
}

// Both sides share an outline. Team colours cover the large surfaces so that
// the pieces remain distinguishable on a small board.
const squad = {
  r: `<g class="net"><path d="M9 29L22 18H79L92 29V82L79 73H22L9 82Z"/>
  <path fill="none" stroke="var(--seam)" stroke-width="3" d="M24 33V72M37 33V72M50 33V72M63 33V72M76 33V72M17 45H83M17 58H83"/>
  </g><g class="shot" opacity="0"><g transform="translate(24 29) scale(.52)">${football("w")}</g></g><path d="M7 83V27H93V83H81V39H19V83Z"/>
  <path fill="none" stroke="var(--stripe)" stroke-width="5" d="M11 68H15M85 68H89M34 33H66"/>`,
  n: `<g class="horse"><path d="${shapes.n}"/>
  <path fill="var(--stripe)" stroke-width="3" d="M47 15Q79 12 86 55L75 50L80 67L68 62Q65 26 47 15Z"/>
  <path fill="none" stroke="var(--seam)" d="M48 44Q56 38 55 32M32 30L36 28M19 41L22 41"/>
  <path fill="none" stroke="var(--stripe)" stroke-width="6" d="M31 19L50 20"/>
  </g><path d="M21 71H78L86 87Q86 91 80 91H18Q13 91 14 86Z"/>
  <path stroke="var(--stripe)" stroke-width="5" d="M24 81H76"/>`,
  b: `<g class="boot"><g transform="rotate(-25 50 50)">
  <path fill="var(--stripe)" d="M13 63H86V78H75L73 70H58L56 79H46L44 70H28L26 78H16Z"/>
  <path d="M7 57Q8 47 24 46L39 42Q48 37 53 20L65 19Q66 33 78 29L89 24Q94 39 92 61L88 68H19Q5 67 7 57Z"/>
  <path stroke="var(--seam)" stroke-width="4" d="M46 35L57 40M39 42L50 47M52 27L62 32"/>
  <path fill="var(--stripe)" stroke="none" d="M54 57Q73 52 85 34L85 47Q73 58 54 57Z"/>
  <path fill="none" stroke-width="4" d="M8 57Q20 64 91 58"/>
  </g></g>`,
  q: `<path fill="none" stroke-width="13" d="M28 22H9Q9 51 35 51M72 22H91Q91 51 65 51"/>
  <path fill="none" stroke="#ffcb4e" stroke-width="6" d="M28 22H9Q9 51 35 51M72 22H91Q91 51 65 51"/>
  <path d="M43 52H57V67L68 76H32L43 67Z"/>
  <path d="M22 13H78C78 47 67 60 50 60S22 47 22 13Z"/>
  <path fill="#ffc632" stroke-width="3" d="M50 22L55 32L66 33L58 41L60 51L50 46L40 51L42 41L34 33L45 32Z"/>
  <path d="M19 10H81V18H19ZM26 75H74L80 90H20Z"/>
  <path stroke="var(--stripe)" d="M37 82H63"/>`,
  k: `<path d="M32 73L10 47Q5 37 15 34Q20 33 29 44L24 19Q23 8 35 11L40 30L39 12Q40 1 52 6L55 29L56 15Q57 5 69 11L69 34L72 23Q76 15 85 21L84 51Q84 61 74 75V88H32Z"/>
  <path fill="none" stroke="var(--stripe)" stroke-width="6" d="M35 42Q52 36 76 41M38 52Q55 46 72 51"/>
  <path fill="none" stroke="var(--seam)" stroke-width="3" d="M28 23L35 22M43 16L50 15M59 19H66M75 30H81"/>
  <rect x="26" y="69" width="54" height="23" rx="5" fill="#ffca43"/>
  <path fill="none" stroke-width="5" d="M59 76A7 7 0 1 0 59 85"/>`,
};
function stadiumPiece(type, color) {
  const shape =
    type === "p"
      ? football(color)
      : `<g fill="url(#${color})" stroke="#091b39" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${squad[type]}</g>`;
  return `<svg class="piece kit ${color}" data-role="${type}" viewBox="0 0 100 100" aria-hidden="true"><g class="playerPart">${shape}</g></svg>`;
}

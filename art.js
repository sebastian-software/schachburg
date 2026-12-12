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
export function piece({ type: t, color: c }, set) {
  if (set === "team") return shirt(t, c);
  const face =
    set === "pals"
      ? `<g transform="translate(${t === "n" ? 40 : 50} ${{ p: 30, r: 50, b: 39, k: 46, q: 52, n: 32 }[t]}) scale(${t === "n" ? 0.62 : t === "q" ? 0.75 : 1})" stroke="none">
 <ellipse cx="-8" rx="6" ry="8" fill="#fff"/><ellipse cx="8" rx="6" ry="8" fill="#fff"/>
 <path fill="#142042" d="M-12 0a4 5 0 1 0 8 0a4 5 0 1 0-8 0 M4 0a4 5 0 1 0 8 0a4 5 0 1 0-8 0"/>
 <circle cx="-9" cy="-2" r="1.8" fill="white"/><circle cx="7" cy="-2" r="1.8" fill="white"/>
 <path fill="none" stroke="${c === "w" ? "#402630" : "#fff"}" stroke-width="2.5" d="M-4 9Q0 14 4 9"/>
 <path stroke="#ef7c91" stroke-width="3.7" d="M-14 7h3m22 0h3"/></g>`
      : "";

  return `<svg class="piece ${c}" viewBox="0 0 100 100" aria-hidden="true"><g fill="url(#${c})" stroke="var(--line)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="${shapes[t]}"/>${t === "q" ? '<circle cx="13" cy="24" r="6"/><circle cx="87" cy="24" r="6"/><circle cx="50" cy="14" r="6"/>' : ""}
<path fill="none" stroke="var(--detail)" d="${set === "pals" && t === "n" ? "M51 23Q68 30 69 60" : details[t]}"/>${face}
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
function shirt(t, c) {
  const edge = c === "b" ? "#80ddff" : "#112b55";
  const trim = c === "b" ? "#54d7ff" : "#ef4444";
  return `<svg class="piece jersey ${c}" viewBox="0 0 100 100" aria-hidden="true">${
    t === "p"
      ? football(c)
      : `
 <g stroke-linejoin="round" stroke-linecap="round">
 <path fill="url(#${c})" stroke="#0c1932" stroke-width="5" d="M35 9Q50 22 65 9L86 17L97 40L80 49L75 40L78 90Q50 95 22 90L25 40L20 49L3 40L14 17Z"/>
 <path stroke="${trim}" fill="none" stroke-width="6" d="M37 12Q50 33 63 12M9 35L19 40M91 35L81 40M26 84Q50 87 74 84"/>
 <path stroke="${trim}" fill="none" stroke-width="3" d="M17 21L31 16M83 21L69 16"/>
 <g transform="translate(21 26) scale(.58)" fill="${t === "k" || t === "q" ? "#ffcd49" : edge}" stroke="${c === "b" ? "#051730" : "#102456"}" stroke-width="5">
 <path d="${shapes[t]}"/><path d="M23 77H77L81 86H19Z"/>
 <path fill="none" stroke="${t === "k" || t === "q" ? "#603600" : c === "b" ? "#173170" : "white"}" d="${details[t]}"/></g></g>`
  }</svg>`;
}

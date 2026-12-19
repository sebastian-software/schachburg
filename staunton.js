// Shared lighting for the turned wood and the round finials. Keep definitions
// in the page once so a moving piece and its temporary clone share the finish.
const wood = {
  w: ["#97643d","#f0c588","#fffbe3","#ffefc2","#e9bc80","#a26b43","#f5d199"],
  b: ["#09080b","#423730","#756658","#322b29","#1c181b","#08080b","#443736"],
};
const stops = colors => colors.map((color,i) =>
  `<stop offset="${[0,12,26,42,66,89,100][i]}%" stop-color="${color}"/>`).join("");

export const finishes = Object.entries(wood).map(([side, colors]) =>
  `<linearGradient id="turned-${side}">${stops(colors)}</linearGradient>
   <radialGradient id="bead-${side}" cx=".31" cy=".22" r=".82">
    ${stops([side === "w" ? "#fff" : "#c2ada0",colors[2],colors[3],colors[4],colors[0],colors[5],colors[6]])}
   </radialGradient>`).join("");

const collar = (y, width) =>
  `<rect x="${50-width}" y="${y}" width="${width*2}" height="6" rx="3"/>
   <path d="M${53-width} ${y+1.6}h${width*2-6}" stroke="white" opacity=".45" stroke-width="1.5"/>`;
const light = d => `<path d="${d}" stroke="#fff9dc" stroke-width="2.6" opacity=".62" fill="none"/>`;
const stem = `<path d="M36 42H64C61 62 67 69 77 76Q50 84 23 76C33 69 39 62 36 42Z"/>
  ${light("M40 53Q40 67 32 73")}`;
const base = `<path d="M24 74H76Q83 75 82 82Q89 85 88 91C87 97 13 97 12 91Q11 85 18 82Q17 75 24 74Z"/>
  <path d="M18 82Q50 86 82 82M14 90Q50 95 86 90" fill="none" stroke-width="2"/>
  ${light("M23 77Q35 79 53 78M18 86Q30 88 44 87")}`;

function carving(t, c) {
  const bead = (x,y,r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bead-${c})"/>`;
  switch (t) {
    case "p": return `<path d="M39 54H61Q60 69 73 79H27Q40 69 39 54Z"/>
      ${bead(50,39,18)}${collar(53,17)}`;
    case "r": return `<path d="M30 33H70L72 66L78 75H22L28 66Z"/>
      <path d="M20 15H33V25H43V15H57V25H67V15H80V34L71 42H29L20 34Z"/>
      <path d="M20 34H80"/>${collar(40,24)}${collar(66,24)}${light("M35 49L34 62")}`;
    case "b": return `${stem}${bead(50,10,6)}
      <path d="M50 14C36 24 20 38 39 51H61Q76 40 62 25L47 40L44 36L58 21Z" fill="url(#bead-${c})"/>
      ${light("M38 31Q35 36 37 40")}${collar(48,21)}`;
    case "n": return `<path d="M25 76C29 59 51 59 49 40L38 44L25 54Q19 57 13 50L10 43L27 23L32 10L45 18L51 9L55 18C77 22 86 50 80 76Z"/>
      <path d="M55 19Q76 38 68 74H81Q86 31 55 19" fill="#160e0b" opacity=".54"/>
      <path d="M50 39Q65 49 43 65M14 49L25 46M30 32L39 29M66 31L74 29M71 41L80 40M73 52L82 51M73 63L82 62" fill="none"/>
      <path d="M34 33l5-2" stroke="${c === "b" ? "#f5dcb4" : "#362116"}" stroke-width="3"/>
      <circle cx="18" cy="42" r="1.8"/>${light("M23 35L31 25L36 24M35 69C44 61 59 58 54 46")}`;
    case "q": return `${stem}<path d="M30 48L12 22L33 36L29 14L43 32L50 9L57 32L71 14L67 36L88 22L70 48Z"/>
      ${bead(12,21,5)}${bead(29,13,5)}${bead(50,9,6)}${bead(71,13,5)}${bead(88,21,5)}
      ${light("M30 40Q49 36 67 40")}${collar(45,23)}${collar(52,19)}`;
    case "k": return `${stem}
      <path d="M45 3H55V11H65V20H55V32H45V20H35V11H45Z"/>
      <path d="M31 49C6 27 31 18 50 30C69 18 94 27 69 49Z"/>
      <path d="M50 30V42" fill="none"/>${light("M30 39Q23 27 41 31M47 6V16")}
      ${collar(45,24)}${collar(52,20)}`;
  }
}

export function staunton(t,c) {
  return `<svg class="piece ${c} staunton" viewBox="0 0 100 100" aria-hidden="true">
   <g fill="url(#turned-${c})" stroke="${c === "w" ? "#58351e" : "#08080b"}" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">
    <g class="${t === "n" ? "horse" : "figureTop"}">${carving(t,c)}</g>
    <g transform="${t === "p" ? "translate(10 4) scale(.8 .95)" : "translate(0 0)"}">${base}</g>
   </g></svg>`;
}

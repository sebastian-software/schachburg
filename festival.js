// The hat identifies the role. The face and pedestal identify the side.
const hats = {
  p: [
    "#ff664d",
    `
    <path d="M25 51Q24 27 50 27T75 51Z"/>
    <path d="M25 46H75Q83 46 79 54H21Q17 46 25 46Z"/>
    <path d="M35 39Q39 34 46 34" stroke="#ffc99a"/>`,
  ],
  r: [
    "#50bdff",
    `
    <path d="M23 43L16 34V10H31V22H42V10H58V22H69V10H84V34L77 43Z"/>
    <path d="M24 37H76V45H24Z"/>
    <path d="M26 30H52" stroke="#baf4ff"/>`,
  ],
  b: [
    "#be8aff",
    `
    <path d="M24 43Q16 25 50 7Q84 25 76 43Z"/>
    <circle cx="50" cy="8" r="6" fill="#ffda59"/>
    <path d="M65 18L49 34" stroke-width="7"/>
    <path d="M35 29L42 23" stroke="#f6dbff"/>
    <rect x="21" y="39" width="58" height="8" rx="4"/>`,
  ],
  q: [
    "#ff63ac",
    `
    <path d="M22 44L10 15L34 28L50 6L66 28L90 15L78 44Z"/>
    <path d="M22 38H78V45H22Z"/>
    <path fill="#fff3bc" d="M50 20L57 29L50 37L43 29Z"/>
    <g fill="#ffda59"><circle cx="10" cy="15" r="5"/><circle cx="90" cy="15" r="5"/><circle cx="50" cy="7" r="5"/></g>`,
  ],
  k: [
    "#ffc324",
    `
    <path d="M43 26V18H34V9H43V3H57V9H66V18H57V26Z"/>
    <path d="M23 44Q-1 14 33 21L50 26L67 21Q101 14 77 44Z"/>
    <path d="M21 39H79V46H21Z"/>
    <path d="M50 26V38M25 28L30 33" stroke="#fff4ae"/>`,
  ],
  n: [
    "#50df95",
    `
    <path d="M31 70Q32 57 49 43L37 39L23 50Q6 51 9 35L30 15L29 3L48 12Q82 9 83 70Z" fill="currentColor"/>
    <path d="M43 13Q69 29 56 68H84Q90 10 43 13Z"/>
    <path d="M20 21L34 44L27 49L14 29Z"/>
    <circle cx="36" cy="25" r="5" stroke="none" fill="var(--eye)"/>
    <path d="M60 22Q73 31 71 50" stroke="#c1ffbd"/>`,
  ],
};

export function festival(type, side) {
  const white = side === "w";
  const [color, hat] = hats[type];
  const body = white ? "#fffaf0" : "#182140";
  const eyes = white ? "#182140" : "#fff";
  const pawn = type === "p";
  const base = white
    ? "M27 67H73Q92 67 92 85Q92 94 82 94H18Q8 94 8 85Q8 67 27 67Z"
    : "M19 67H81L92 78V94H8V78Z";
  return `<svg class="piece festival ${side}" data-role="${type}" viewBox="0 0 100 100" aria-hidden="true">
  <g stroke="#101831" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="${body}">
    <g class="${type === "n" ? "horse" : "figureTop"}">
      ${
        type === "n"
          ? ""
          : `<rect x="24" y="33" width="52" height="42" rx="19"/>
        <path stroke="${eyes}" stroke-width="7" d="M40 ${pawn ? 60 : 54}v4M60 ${pawn ? 60 : 54}v4"/>`
      }
      <g fill="${color}" style="color:${body};--eye:${eyes}">${hat}</g>
    </g>
    <g transform="${pawn ? "translate(10 5) scale(.8 .94)" : "scale(1)"}">
      <path d="${base}"/>
      <path d="${white ? "M17 85Q17 79 23 77" : "M16 79H84"}" stroke="${white ? "#ffe0aa" : "#45537b"}"/>
    </g>
  </g></svg>`;
}

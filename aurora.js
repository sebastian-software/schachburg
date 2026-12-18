export const magicNames = {
  p: "Sternchen", r: "Kristallburg", n: "Einhorn",
  b: "Waldelf", q: "Meerjungfrau", k: "Elfenkönig",
};

const star = "M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12";
const gem = '<path fill="#79fffb" stroke-width="2.6" d="M50 72l7 8-7 9-7-9Z"/>';
const eyes = (x,y) => `<g transform="translate(${x} ${y})" stroke="none">
  <path fill="#291547" d="M-11 0a3.6 5 0 1 0 7.2 0a3.6 5 0 1 0-7.2 0M4 0a3.6 5 0 1 0 7.2 0a3.6 5 0 1 0-7.2 0"/>
  <path stroke="#fff" stroke-width="2.5" d="M-8 -2h.5M7 -2h.5"/>
  <path fill="none" stroke="#712b58" stroke-width="2.4" d="M-4 6q4 5 8 0"/>
  <path stroke="#ff7599" d="M-14 5h2M12 5h2"/></g>`;
const crown = `<g class="coronet"><path fill="#ffbf35" d="M26 30L19 10L39 19L50 4L61 19L81 10L74 30Z"/>
  <path stroke="#fff3a0" stroke-width="3" d="M31 24H69"/>
  <path fill="#ff4686" stroke-width="2.6" d="M50 12l6 9-6 7-6-7Z"/></g>`;
const forms = {
  p: `<path d="M50 18Q54 18 62 39L83 41Q91 43 70 62L75 81Q74 88 50 75Q26 88 25 81L30 62Q9 43 17 41L38 39Q46 18 50 18Z"/>
      <path stroke="var(--magic)" stroke-width="5" d="M38 43L46 39L50 29" fill="none"/>
      <ellipse stroke="none" fill="var(--skin)" cx="50" cy="56" rx="17" ry="13"/>${eyes(50,54)}`,
  r: `<path fill="var(--magic)" d="M7 56L19 23L32 56ZM68 56L81 23L93 56Z"/>
      <path d="M10 51H90V83H10Z"/>
      <path fill="var(--magic)" d="M50 5L68 32L50 52L32 32Z"/>
      <path stroke="white" stroke-width="3" fill="none" d="M43 32L50 16"/>
      <path d="M25 81L29 49L22 44V29H35V38H44V29H56V38H65V29H78V44L71 49L75 81Z"/>
      <path fill="var(--magic)" d="M40 82V66A10 11 0 0 1 60 66V82Z"/>
      <path stroke="#ffd860" d="M17 62v7M83 62v7M29 48H71"/> `,
  n: `<path fill="var(--magic)" d="M40 23Q71 5 83 39L94 50L83 51L96 69L83 67L90 81H59Z"/>
      <path fill="none" stroke="#ffab46" stroke-width="6" d="M53 25Q72 23 84 57"/>
      <path fill="none" stroke="#72fbfc" stroke-width="6" d="M56 35Q68 35 81 70"/>
      <path d="M24 83Q31 67 48 57L39 53L25 63Q12 64 9 50L29 26L39 22L57 9L55 26Q74 35 72 80Z"/>
      <path fill="#ffdc64" d="M27 32L11 5L41 24Z"/>
      <path stroke="#fff" stroke-width="3" d="M24 19l4-2"/>
      <path fill="var(--magic)" d="M48 22Q25 17 20 34Q31 41 48 22Z"/>
      <ellipse cx="40" cy="39" rx="5" ry="7" stroke-width="2" fill="#241437"/>
      <circle cx="39" cy="36" r="2" stroke="none" fill="white"/>
      <path d="M17 51h1" stroke="var(--magic)"/>
      <path fill="var(--magic)" stroke-width="2" transform="translate(57 63) scale(.8)" d="${star}"/>`,
  b: `<g class="wings" fill="var(--magic)">
      <path d="M48 77Q2 90 18 63Q-8 9 39 47L50 63L61 47Q108 9 82 63Q98 90 52 77Z"/>
      <path stroke="#fff" stroke-width="3" d="M17 45l13 16M83 45L70 61"/></g>
      <path d="M25 82L42 52H58L75 82Z"/>
      <path fill="var(--skin)" d="M32 43L18 37Q20 59 32 57Q50 77 68 57Q80 59 82 37L68 43V31H32Z"/>
      ${eyes(50,49)}
      <path d="M25 43Q24 28 51 4Q51 19 67 26L75 43Q62 44 55 33Q43 46 25 43Z"/>
      <path fill="none" stroke="var(--magic)" stroke-width="5" d="M46 32L56 22"/>
      <path fill="#ffe584" stroke-width="2" transform="translate(50 70) scale(.68)" d="${star}"/>`,
  q: `<path d="M12 73Q20 63 17 42Q18 19 42 17Q71 13 70 41L64 61Q71 72 53 80Q19 89 12 73Z"/>
      <path fill="var(--skin)" d="M24 40Q41 41 47 29Q54 38 60 38V47C58 66 25 65 24 47Z"/>
      ${eyes(42,45)}
      <path fill="var(--magic)" d="M28 58Q36 62 52 59Q57 69 70 62L79 59Q81 81 61 84Q33 88 28 58Z"/>
      <path class="fin" fill="var(--magic)" d="M75 64Q61 45 77 32L84 47L96 40Q100 61 75 64Z"/>
      <path stroke="#fff4b6" stroke-width="3" fill="none" d="M40 66q5 9 10 1q5 10 11 4"/>
      <g transform="translate(2 2) scale(.8)">${crown}</g>
      <circle cx="23" cy="52" r="4" fill="white" stroke-width="2"/>`,
  k: `<path d="M12 83Q10 49 32 44H68Q90 49 88 83Z"/>
      <path fill="var(--skin)" d="M27 35L7 29Q12 54 28 55L50 72L72 55Q88 54 93 29L73 35V22H27Z"/>
      <path d="M24 47L38 56L50 51L62 56L76 47Q77 71 50 81Q23 71 24 47Z"/>
      ${eyes(50,42)}
      <path fill="none" stroke="var(--magic)" stroke-width="4" d="M38 62L50 71L62 62"/>
      ${crown}`,
};

export function magicPiece(type, color) {
  return `<svg class="piece magic ${color}" data-role="${type}" viewBox="0 0 100 100" aria-hidden="true">
    <g fill="url(#${color})" stroke="#26123f" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round">
      <g class="${type === "n" ? "horse" : "figureTop"}">${forms[type]}</g>
      <g transform="${type === "p" ? "translate(13 17) scale(.74)" : "translate(0 3)"}">
        <path d="M18 77H82L90 89Q92 94 85 94H15Q8 94 10 89Z"/>
        <path stroke="var(--magic)" stroke-width="4" d="M22 86H78"/>
        ${type === "k" || type === "q" ? gem : ""}
      </g>
    </g></svg>`;
}

// Each star draws its own 5px glow, scaled to its viewBox. As a CSS filter on
// the twinkling element, the glow kept WebKit without a GPU busy for seconds
// after every page load.
const sizes = [6, 10, 14, 18, 22];
const glows = "<defs>" + sizes.map((size, i) =>
  `<filter id="glow${i}" x="-2" y="-2" width="5" height="5" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="0" stdDeviation="${+(60 / size).toFixed(2)}" flood-color="#fff"/></filter>`).join("") + "</defs>";

export function dreamSky() {
  let lights = "";
  for (let i=0; i<56; i++)
    lights += `<svg viewBox="-12 -12 24 24" style="left:${(i*57+3)%99}%;top:${(i*i*11+i*17+2)%97}%;width:${sizes[i%5]}px;animation-delay:-${i*.47}s">${i ? "" : glows}<path fill="${["#fff6b8","#fff","#9effff"][i%3]}" filter="url(#glow${i%5})" d="${star}"/></svg>`;
  return '<div id="dreamSky" aria-hidden="true"><div class="prism"></div><div class="foam"></div>'+lights+'</div>';
}

// SVG parts share a 100 × 100 view box. The groups are also the joints used
// by the small gestures in gestures.js.
export const animalNames = {
  p: "Schimpanse",
  r: "Elefant",
  n: "Hase",
  b: "Schlange",
  q: "Affenchefin",
  k: "Gorilla",
};
function eyes(x, y, d) {
  return `<g class="eyes" stroke="none">${[x - d, x + d].map((cx) => `<ellipse cx="${cx}" cy="${y}" rx="5.6" ry="7" fill="#211935"/><circle cx="${cx - 1.6}" cy="${y - 2.7}" r="2" fill="white"/>`).join("")}</g>`;
}
const crown = `<g class="crown" fill="#ffca34"><path d="M29 36L24 12L40 22L50 5L60 22L76 12L71 36Q48 31 29 36Z"/>
<path stroke="#fff491" stroke-width="3" d="M34 29H66"/><path fill="#f45336" stroke-width="2.5" d="M50 17L56 25L50 31L44 25Z"/></g>`;
function flower(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="flower" fill="#ff537f" stroke="#812643" stroke-width="3">
 <path d="M0 -10C-18 -32 -28 -7 -12 0C-37 14 -6 30 0 12C14 35 33 8 13 0C33 -13 8 -31 0 -10Z"/>
 <circle r="8" fill="#ffdf4a"/></g></g>`;
}
function monkey(t) {
  const baby = t === "p";
  return `<g transform="${baby ? "translate(15 21) scale(.7)" : "translate(0 3)"}">
 <g class="head">
 <g class="ears"><circle cx="18" cy="56" r="15"/><circle cx="82" cy="56" r="15"/>
 <g fill="#f98c77" stroke="none"><circle cx="18" cy="56" r="8"/><circle cx="82" cy="56" r="8"/></g></g>
 <path d="M15 56Q13 30 40 24L34 16Q47 15 54 23L64 17L62 25Q86 30 85 57Q85 89 50 89T15 56Z"/>
 <path fill="var(--face)" stroke="var(--outline)" stroke-width="2.4" d="M50 44C22 23 14 60 26 65Q20 84 50 84T74 65C88 58 76 24 50 44Z"/>
 ${eyes(50, 56, 14)}
 <path stroke="#281832" stroke-width="3.6" fill="none" d="M48 64H52M40 71Q50 81 60 71"/>
 <path stroke="#f78379" stroke-width="5" d="M28 66H34M66 66H72"/>
 ${t === "q" ? `<path fill="#ff75b1" d="M24 33L10 6L36 19L50 0L64 19L90 6L76 33Q50 27 24 33Z"/>
 <path stroke="#fff1b7" stroke-width="4" d="M28 26H72"/>${flower(50, 23, 0.73)}` : ""}
 </g></g>`;
}
function elephant() {
  return `<g class="head">
 <g class="ears"><path d="M49 44Q1 -7 4 50Q6 91 40 68H60Q95 91 96 50Q99 -7 49 44Z"/>
 <path fill="#ef95a3" stroke="none" d="M34 44Q7 17 12 50Q14 71 33 62M66 44Q93 17 88 50Q86 71 67 62"/></g>
 <path d="M20 53Q20 19 50 19T80 53Q80 82 50 82T20 53Z"/>
 <path fill="var(--face)" stroke="none" d="M24 56Q24 38 50 43Q76 38 76 56T50 70T24 56"/>
 ${eyes(50, 55, 15)}
 <path fill="#fffdf3" stroke-width="3" d="M41 64L26 78Q42 83 46 69M59 64L74 78Q58 83 54 69"/>
 <g class="trunk"><path d="M42 65Q39 92 61 88Q77 84 68 74L59 77L58 65"/><path stroke="var(--detail)" stroke-width="3" d="M46 69H53M47 76H54"/></g>
 </g>`;
}
function hare() {
  return `<g class="head">
 <g class="ears">
 <path d="M44 51C-14 3 28 -21 48 36C57 -20 98 0 60 51Z"/>
 <path fill="none" stroke="#fa879d" stroke-width="7" d="M28 16L40 36M68 14L58 36"/>
 </g>
 <path d="M20 65C21 30 77 25 80 65Q84 90 50 90T20 65Z"/>
 <ellipse cx="50" cy="69" rx="26" ry="18" fill="var(--face)" stroke="none"/>
 ${eyes(50, 62, 14)}
 <path fill="#ff8296" stroke-width="2.8" d="M44 70H56L50 76Z"/>
 <path fill="none" stroke="#442138" stroke-width="2.6" d="M41 78Q46 83 50 76Q54 83 59 78"/>
 </g>`;
}
function gorilla() {
  return `<g class="gorilla">
 <path d="M3 86V62Q3 45 30 45H70Q97 45 97 62V86L77 91H23Z"/>
 <g class="head">
 <path d="M15 61Q7 46 21 43Q24 21 50 21T79 43Q93 46 85 61L89 74L77 71Q70 89 50 89T23 71L11 74Z"/>
 <path fill="var(--silver)" stroke-width="3" d="M50 42C16 26 15 64 32 67L68 67C85 64 84 26 50 42Z"/>
 ${eyes(50, 53, 13)}
 <path stroke-width="4" d="M29 40L44 45M71 40L56 45"/>
 <path fill="var(--silver)" stroke-width="3.3" d="M27 72Q24 58 50 57Q76 58 73 72Q72 88 50 88T27 72Z"/>
 <path fill="#211935" stroke="none" d="M36 63Q36 55 50 55T64 63Q64 68 50 70T36 63Z"/>
 <path stroke="#9299a8" stroke-width="3" d="M42 62L46 65M58 62L54 65"/>
 <path fill="none" stroke-width="3.6" d="M40 75Q50 81 60 75"/>
 ${crown}
 </g>
 ${[false, true]
   .map(
     (
       mirror,
     ) => `<g transform="${mirror ? "translate(100 0) scale(-1 1)" : "translate(0 0)"}"><g class="${mirror ? "rightFist" : "leftFist"}">
 <path d="M6 80Q3 67 15 68Q30 66 29 82Q27 91 15 90Q6 89 6 80Z"/>
 <path stroke-width="2.6" d="M13 78V85M20 78V85"/></g></g>`,
   )
   .join("")}
 </g>`;
}
function snake(c) {
  // Leave the two bends open so the S reads even on a phone.
  const coil = "M90 64Q90 82 66 82H35C0 82 15 56 48 53S89 23 56 22";
  return `<g class="snake">
 <g fill="none">
   <path d="${coil}" stroke-width="24"/>
   <path d="${coil}" stroke="url(#${c})" stroke-width="15"/>
   <path d="M31 61L39 69M48 53L54 61M65 45L72 50" stroke="#76db60" stroke-width="6"/>
 </g>
 <g class="head">
   <g class="tongue" fill="none" stroke="#c52d53" stroke-width="4">
     <path d="M27 29L13 39L4 36M13 39L10 47"/>
   </g>
   <path d="M18 22Q20 9 40 7Q63 3 65 21Q65 37 41 38Q13 39 18 22Z"/>
   <path fill="#93e87b" stroke="none" d="M21 25Q40 30 60 22Q57 34 39 35Q22 35 21 25"/>
   <g class="eyes"><ellipse cx="46" cy="18" rx="8" ry="9" fill="#ffdc58" stroke-width="3"/>
   <path d="M46 15V21" stroke-width="5"/></g>
   <circle cx="27" cy="19" r="2.6" fill="var(--detail)" stroke="none"/>
 </g></g>`;
}
export function animal(t, c) {
  const face =
    t === "r"
      ? elephant()
      : t === "n"
        ? hare()
        : t === "b"
          ? snake(c)
          : t === "k"
            ? gorilla()
            : monkey(t);
  return `<svg class="piece animal ${c}" data-role="${t}" viewBox="0 0 100 100" aria-hidden="true">
 <g stroke="var(--outline)" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round" fill="url(#${c})">
 <path d="${t === "p" ? "M28 79H72L79 92H21Z" : "M21 77H79L87 94H13Z"}"/>
 ${face}</g></svg>`;
}

export function jungle() {
  // Layered rainforest cutouts share the same sunlit valley.
  const leaf = `<path id="blade" d="M0 0 Q28 -55 115 -30L96 -26L105 -21L70 -19L76 -12Q28 -16 0 0"/>`;
  const fronds = (
    x,
    y,
    r,
    s,
    col,
  ) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" fill="${col}">
 ${[-60, -30, 0, 33, 66, 100].map((angle) => `<use href="#blade" transform="rotate(${angle})"/>`).join("")}</g>`;
  let layers = "";
  for (let i = 0; i < 3; i++) {
    const y = 390 + i * 108,
      col = ["#63984c", "#286535", "#104328"][i];
    layers += `<path fill="${col}" d="M0 ${y}Q110 ${y + 38} 208 ${y + 150}T535 ${y + 165}T945 ${y + 190}T1440 ${y + 45}V900H0Z"/>`;
    for (let j = 0; j < 12; j++) {
      const x = j * 22;
      layers += `<circle fill="${col}" cx="${x}" cy="${y + x * 0.69 + 18 * Math.sin(j)}" r="40"/><circle fill="${col}" cx="${1440 - x}" cy="${y + 45 + x * 0.45 + 17 * Math.sin(j)}" r="38"/>`;
    }
  }
  const border = `<g>
 <path d="M-50 910Q102 575 -10 280Q154 557 72 910" fill="#0c371d"/>
 ${fronds(-7, 290, 38, 1.5, "#25602f")}${fronds(50, 932, -104, 2.4, "#072d1c")}${fronds(-33, 837, -60, 1.85, "#206239")}${fronds(-13, 920, -24, 1.87, "#0d4021")}
 <path fill="none" stroke="#103e20" stroke-width="7" d="M10 0Q35 358 114 0M51 0Q100 217 238 0M40 0Q0 198 88 269"/>
 ${fronds(-24, 18, 53, 1.7, "#0d3a20")}${fronds(82, -33, 65, 1.4, "#195024")}
 ${[90, 128, 168, 205, 252].map((y, i) => `<use href="#blade" transform="translate(${y * 0.002 * y - 0.42 * y + 64} ${y}) scale(${i % 2 ? 0.34 : -0.35} .42) rotate(-44)" fill="#55a53a"/>`).join("")}
 ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle class="firefly" style="animation-delay:-${i * 0.83}s" cx="${25 + ((i * 59) % 157)}" cy="${470 + 40 * i}" r="3" fill="#ffed86"/>`).join("")}
 </g>`;
  return `<svg id="grove" viewBox="0 0 1440 900" preserveAspectRatio="none"><defs>${leaf}</defs><circle cx="1300" cy="320" r="82" fill="#fff6b8"/>${layers}${border}<g transform="translate(1440) scale(-1 1)">${border}</g></svg>`;
}

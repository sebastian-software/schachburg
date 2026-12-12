// SVG parts share a 100 × 100 view box. The groups are also the joints used
// by the small gestures in gestures.js.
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
  return `<g transform="${baby ? "translate(11 14) scale(.78)" : "translate(0 4)"}">
 <g class="head">
 <g class="ears"><circle cx="18" cy="56" r="15"/><circle cx="82" cy="56" r="15"/>
 <g fill="#f98c77" stroke="none"><circle cx="18" cy="56" r="8"/><circle cx="82" cy="56" r="8"/></g></g>
 <path d="M15 56Q13 30 40 24L34 16Q47 15 54 23L64 17L62 25Q86 30 85 57Q85 89 50 89T15 56Z"/>
 <path fill="var(--face)" stroke="var(--outline)" stroke-width="2.4" d="M50 44C22 23 14 60 26 65Q20 84 50 84T74 65C88 58 76 24 50 44Z"/>
 ${eyes(50, 56, 14)}
 <path stroke="#281832" stroke-width="3.6" fill="none" d="M48 64H52M40 71Q50 81 60 71"/>
 <path stroke="#f78379" stroke-width="5" d="M28 66H34M66 66H72"/>
 ${t === "k" ? crown : t === "q" ? `<path fill="#56dd85" d="M28 33Q17 6 36 7L48 25Q54 4 73 4L65 32Z"/>${flower(32, 29, 0.72)}${flower(71, 29, 0.72)}${flower(52, 21, 0.92)}` : ""}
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
function toucan() {
  return `<g class="head">
 <path d="M26 82Q5 47 26 25L19 15L37 19L34 8Q69 11 71 42Q90 57 74 85Z"/>
 <path fill="var(--face)" stroke-width="3" d="M52 83Q19 50 40 31Q59 17 69 44L66 74Z"/>
 <g class="beak">
 <path fill="#ffb42c" d="M53 39Q95 31 96 69L83 62L55 60Z"/>
 <path fill="#fc6235" stroke-width="3" d="M55 60L83 62L66 71L54 68Z"/>
 <path fill="#201933" d="M86 46Q96 51 96 69L83 62Z"/></g>
 <g class="eyes" stroke="none"><circle cx="45" cy="40" r="6.7" fill="#211935"/><circle cx="43" cy="37" r="2" fill="white"/></g>
 <path class="wing" stroke-width="3.5" d="M33 53Q19 43 7 76Q33 78 39 61"/>
 </g>`;
}
export function animal(t, c) {
  const face =
    t === "r"
      ? elephant()
      : t === "n"
        ? hare()
        : t === "b"
          ? toucan()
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
      col = ["#468e89", "#21645f", "#104448"][i];
    layers += `<path fill="${col}" d="M0 ${y}Q110 ${y + 38} 208 ${y + 150}T535 ${y + 165}T945 ${y + 190}T1440 ${y + 45}V900H0Z"/>`;
    for (let j = 0; j < 12; j++) {
      const x = j * 22;
      layers += `<circle fill="${col}" cx="${x}" cy="${y + x * 0.69 + 18 * Math.sin(j)}" r="40"/><circle fill="${col}" cx="${1440 - x}" cy="${y + 45 + x * 0.45 + 17 * Math.sin(j)}" r="38"/>`;
    }
  }
  const border = `<g>
 <path d="M-50 910Q102 575 -10 280Q154 557 72 910" fill="#103f40"/>
 ${fronds(-7, 290, 38, 1.5, "#155450")}${fronds(50, 932, -104, 2.4, "#0a343c")}${fronds(-33, 837, -60, 1.85, "#176459")}${fronds(-13, 920, -24, 1.87, "#0d4540")}
 <path fill="none" stroke="#104139" stroke-width="7" d="M10 0Q35 358 114 0M51 0Q100 217 238 0M40 0Q0 198 88 269"/>
 ${fronds(-24, 18, 53, 1.7, "#0c373b")}${fronds(82, -33, 65, 1.4, "#105045")}
 ${[90, 128, 168, 205, 252].map((y, i) => `<use href="#blade" transform="translate(${y * 0.002 * y - 0.42 * y + 64} ${y}) scale(${i % 2 ? 0.34 : -0.35} .42) rotate(-44)" fill="#2a9265"/>`).join("")}
 ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle class="firefly" style="animation-delay:-${i * 0.83}s" cx="${25 + ((i * 59) % 157)}" cy="${470 + 40 * i}" r="3" fill="#ffed86"/>`).join("")}
 </g>`;
  return `<svg id="grove" viewBox="0 0 1440 900" preserveAspectRatio="none"><defs>${leaf}</defs><circle cx="1300" cy="320" r="82" fill="#fff6b8"/>${layers}${border}<g transform="translate(1440) scale(-1 1)">${border}</g></svg>`;
}

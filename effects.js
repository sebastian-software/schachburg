// The sky runs at a deliberately low resolution. The board remains crisp SVG.
const fragment = `
precision mediump float;
varying vec2 uv;
uniform float time;
uniform float skyMode;
uniform float hue;
void main(){
 vec2 p=uv; float t=time*.36;
 float x=p.x*8.+.23*sin(4.*p.y+t);
 float h=p.y-.60-.095*sin(x+t)-.045*sin(x*2.7-t*.85);
 float veil=exp(-abs(h)*mix(5.,20.,step(h,0.)));
 // Fade the narrow rays out at the top, where they look like streaks.
 float rays=.72+(1.-smoothstep(.68,.88,p.y))*(.13*sin(42.*x+5.*sin(4.*x+t))+.10*sin(96.*x-t));
 vec3 glow=mix(vec3(.12,.95,.71),vec3(.50,.28,1.),.5+.5*sin(x+t))*veil*rays;
 if(skyMode>1.5){
   glow=mix(vec3(.08,.78,1.),vec3(.16,.42,1.),.5+.5*sin(x+t))*veil*rays;
 } else if(skyMode>.5){
   vec2 v=vec2(min(p.x,1.-p.x)-.066,.74-p.y);
   float a=atan(v.x,v.y+.00001);
   float b=.36+.23*sin(t);
   float d=max(.0,v.y);
   float beam=exp(-10.*abs(a-b))+exp(-9.*abs(a-b-.42));
   glow=vec3(.47,.79,1.)*(beam*exp(-d*2.)+.5*exp(-length(v)*10.));
 }
 // CSS hue-rotate(), computed here: as a CSS filter it costs a full-screen
 // pass on every repaint of the page when there is no GPU.
 vec3 c=clamp(glow,0.,1.),l=vec3(.213,.715,.072);
 float k=cos(hue),s=sin(hue);
 gl_FragColor=vec4(clamp(vec3(
   dot(c,l+k*vec3(.787,-.715,-.072)+s*vec3(-.213,-.715,.928)),
   dot(c,l+k*vec3(-.213,.285,-.072)+s*vec3(.143,.140,-.283)),
   dot(c,l+k*vec3(-.213,-.715,.928)+s*vec3(-.787,.715,.072))),0.,1.),1.);
}`;
function createSky(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl) return;
  const prog = gl.createProgram();
  for (const [type, src] of [
    [
      gl.VERTEX_SHADER,
      "attribute vec2 pos; varying vec2 uv; void main(){uv=.5+.5*pos;gl_Position=vec4(pos,0.,1.);}",
    ],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const attr = gl.getAttribLocation(prog, "pos");
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
  const time = gl.getUniformLocation(prog, "time"),
    mode = gl.getUniformLocation(prog, "skyMode"),
    turn = gl.getUniformLocation(prog, "hue");
  return (t, skyMode, hue) => {
    gl.uniform1f(time, t);
    gl.uniform1f(mode, skyMode);
    gl.uniform1f(turn, (hue * Math.PI) / 180);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function stands(canvas) {
  const ctx = canvas.getContext("2d");
  const w = (canvas.width = innerWidth),
    h = (canvas.height = innerHeight);
  const rect = (color, x, y, a, b) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, a, b);
  };
  rect("#153558", 0, h * 0.4, w, h * 0.6);
  for (let row = 0; row < 3; row++) {
    const y = h * (0.41 + row * 0.108);
    rect("#081b3c", 0, y, w, h * 0.095);
    for (let i = 0; i < w * h * 0.0016; i++) {
      const color = ["#2684c9", "#ec5275", "#fcda7b", "#ddecff", "#205086"][
        Math.floor(Math.random() * 5)
      ];
      ctx.globalAlpha = Math.random() * 0.7 + 0.2;
      rect(
        color,
        Math.random() * w,
        y + Math.random() * h * 0.086,
        2 + row,
        3 + row,
      );
    }
    ctx.globalAlpha = 1;
    rect(row === 1 ? "#ff7575" : "#53e4ff", 0, y + h * 0.09, w, 3);
  }
  const grass = ctx.createLinearGradient(0, 0.72 * h, 0, h);
  grass.addColorStop(0, "#168467");
  grass.addColorStop(1, "#041e33");
  rect(grass, 0, 0.72 * h, w, h * 0.28);
  for (let i = 0; i < 6; i++)
    rect("#042a3e33", 0, h * (0.735 + i * i * 0.008), w, h * (i + 1) * 0.008);
  rect("#c1ffed99", 0, 0.757 * h, w, 2);
  for (let i = 0; i < 2; i++) {
    ctx.save();
    if (i) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.translate(0.066 * w, 0.26 * h);
    ctx.scale(Math.min(w / 1320, 1.4), Math.min(w / 1320, 1.4));
    rect("#162946", -8, 0, 16, (h * 0.14) / Math.min(w / 1320, 1.4));
    ctx.rotate(0.17);
    rect("#435884", -68, -35, 136, 70);
    rect("#081735", -64, -31, 128, 62);
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#94eaff";
    for (let j = -1; j < 2; j++)
      for (let k = -3; k <= 3; k++)
        rect("#f1ffff", k * 18 - 6, j * 19 - 7, 13, 14);
    ctx.restore();
  }
}

const motion = matchMedia("(prefers-reduced-motion: reduce)");
// Rest the sky behind dialogs and while nobody touches the device. A child
// may think about a move for minutes; the last frame simply stays visible.
// The stars, fireflies and glints in style.css rest with it via data-rest.
const restAfter = 45000;
// Glitzerreich and Dschungel already twinkle with stars and fireflies, so
// their sky holds still. Without a GPU, WebKit managed only about 10 and 25
// fps at 1440x900 while both moved. The sky's light is faint in both themes.
const calm = ["aurora", "jungle"];
let scene,
  sport = false,
  blueSky = false,
  still = false,
  hue = 0,
  enabled = true,
  sky,
  timer,
  loop,
  idle,
  covered = false,
  lost = false,
  lastInput = performance.now();
const moving = () =>
  !!sky &&
  !lost &&
  enabled &&
  !still &&
  !document.hidden &&
  !motion.matches &&
  !covered &&
  performance.now() - lastInput < restAfter;
function halt() {
  cancelAnimationFrame(loop);
  clearTimeout(timer);
  loop = timer = 0;
}
function paint() {
  halt();
  if (document.hidden || !enabled || !sky || lost) return;
  const start = performance.now();
  sky((start / 1000) % 600, sport ? 1 : blueSky ? 2 : 0, hue);
  if (!moving()) return;
  // A timer keeps the frame rate low, the next draw waits for the display.
  const budget = innerWidth > 800 ? 55 : 110;
  timer = setTimeout(
    () => (loop = requestAnimationFrame(paint)),
    Math.max(0, budget - (performance.now() - start) - 8),
  );
}
function wake() {
  if (!timer && !loop && moving()) paint();
}
// Marks the page as resting once nobody touched it for restAfter.
function rest() {
  const left = restAfter - (performance.now() - lastInput);
  idle = left > 0 ? setTimeout(rest, left) : 0;
  document.body.toggleAttribute("data-rest", !idle);
}
export function ambience(theme, fx) {
  if (scene === theme && enabled === fx) return;
  scene = theme;
  sport = theme === "stadium";
  blueSky = theme === "wood";
  still = calm.includes(theme);
  enabled = fx;
  const canvas = document.querySelector("#sky");
  const stadium = document.querySelector("#stands");
  hue = parseFloat(getComputedStyle(canvas).getPropertyValue("--sky-hue")) || 0;
  if (sport) stands(stadium);
  const frame = () => {
    halt();
    if (document.hidden || !enabled) return;
    canvas.width = innerWidth > 800 ? 720 : 320;
    canvas.height = Math.round((canvas.width * innerHeight) / innerWidth);
    if (!sky) {
      sky = createSky(canvas);
      canvas.classList.toggle("fallback", !sky);
    }
    const gl = canvas.getContext("webgl");
    gl?.viewport(0, 0, canvas.width, canvas.height);
    paint();
  };
  if (!canvas.dataset.bound) {
    canvas.dataset.bound = "1";
    document.addEventListener("visibilitychange", frame);
    motion.addEventListener("change", frame);
    let resizing;
    addEventListener("resize", () => {
      clearTimeout(resizing);
      resizing = setTimeout(() => {
        if (sport) stands(stadium);
        frame();
      }, 150);
    });
    const cover = () => {
      covered = !!document.querySelector("dialog[open]");
      wake();
    };
    new MutationObserver(cover).observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    });
    cover();
    const input = () => {
      lastInput = performance.now();
      if (!idle) rest();
      wake();
    };
    rest();
    for (const type of ["pointerdown", "pointermove", "keydown", "wheel"])
      addEventListener(type, input, { capture: true, passive: true });
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      lost = true;
      halt();
      canvas.classList.add("fallback");
    });
    canvas.addEventListener("webglcontextrestored", () => {
      sky = null;
      lost = false;
      frame();
    });
  }
  frame();
}

let animation;
export function resetEffects() {
  cancelAnimationFrame(animation);
  const canvas = document.querySelector("#sparks");
  canvas.hidden = true;
}
export function sparkle(board, from, to, hit, mate, ball) {
  if (!enabled || motion.matches) return;
  resetEffects();
  const canvas = document.querySelector("#sparks"),
    ctx = canvas.getContext("2d");
  const size = board.clientWidth,
    unit = size / 8,
    pad = unit * 1.6;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.hidden = false;
  canvas.width = canvas.height = (size + pad * 2) * scale;
  ctx.scale(scale, scale);
  const coord = (e) => [
    e.offsetLeft + unit / 2 + pad,
    e.offsetTop + unit / 2 + pad,
  ];
  const [x, y] = coord(from),
    [a, b] = coord(to);
  const start = performance.now();
  const count = mate ? 95 : hit ? 38 : 14;
  const sparks = Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count;
    const power =
      (0.35 + Math.random()) * unit * (mate ? 3.7 : hit ? 1.7 : 0.85);
    return {
      dx: Math.cos(angle) * power,
      dy: Math.sin(angle) * power,
      r: unit * (0.025 + Math.random() * 0.065),
      angle,
      color: (sport
        ? ["#fff", "#61eeff", "#ff4365", "#ffd552"]
        : ["#fff", "#ffe976", "#ff9c40", "#73fff5"])[i % 4],
    };
  });
  function paint(now) {
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, size + 2 * pad, size + 2 * pad);
    const u = Math.min(1, t / 0.23);
    if (t < 0.44) {
      const px = x + (a - x) * u,
        py = y + (b - y) * u;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (0.44 - t) * 5);
      const trail = ctx.createLinearGradient(x, y, px, py);
      trail.addColorStop(0, "#40fdff00");
      trail.addColorStop(1, "#fff9a8");
      ctx.strokeStyle = trail;
      ctx.lineWidth = unit * 0.1;
      ctx.lineCap = "round";
      ctx.shadowColor = "#58eeff";
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(px, py);
      ctx.stroke();
      if (ball && t < 0.27) {
        ctx.translate(px, py - unit * 0.6 * Math.sin(u * Math.PI));
        ctx.rotate(u * 6);
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(0, 0, unit * 0.195, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#101e42";
        for (let i = 0; i < 5; i++) {
          ctx.rotate(Math.PI * 0.4);
          ctx.fillRect(-unit * 0.04, -unit * 0.18, unit * 0.08, unit * 0.07);
        }
        ctx.beginPath();
        ctx.arc(0, 0, unit * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    const q = Math.max(0, (t - 0.18) / (mate ? 1.45 : hit ? 0.83 : 0.42));
    if (q > 0 && q < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - q;
      ctx.strokeStyle = sport ? "#95feff" : "#ffdc62";
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 10;
      ctx.lineWidth = unit * 0.07 * (1 - q);
      ctx.beginPath();
      ctx.arc(
        a,
        b,
        unit * (0.24 + Math.sqrt(q) * (hit ? 1.1 : 0.58)),
        0,
        2 * Math.PI,
      );
      ctx.stroke();
      for (const s of sparks) {
        ctx.save();
        const f = 1 - (1 - q) ** 3;
        ctx.translate(
          a + s.dx * f,
          b + s.dy * f + q * q * unit * (mate ? 3 : hit ? 1 : 0.32),
        );
        ctx.rotate(s.angle + q * 5);
        ctx.fillStyle = s.color;
        if (sport || mate) ctx.fillRect(-s.r / 2, -s.r, s.r, s.r * 2);
        else {
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const r = j % 2 ? s.r * 0.34 : s.r * 1.6;
            ctx.lineTo(
              Math.cos((j * Math.PI) / 4) * r,
              Math.sin((j * Math.PI) / 4) * r,
            );
          }
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    if (q < 1) animation = requestAnimationFrame(paint);
    else resetEffects();
  }
  animation = requestAnimationFrame(paint);
}

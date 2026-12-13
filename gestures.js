const motion = matchMedia("(prefers-reduced-motion: reduce)");
const active = () =>
  document.body.dataset.fx === "on" && !motion.matches && !document.hidden;
// Animate only nested parts. The outer SVG stays under the board's drag
// and move controller. Pivot points use the original 100-unit SVG viewBox.
export function react(svg, delay = 0) {
  if (!svg || !active()) return;
  function perform(selector, origin, duration, frames) {
    const part = svg.querySelector(selector);
    if (!part) return;
    part.getAnimations().forEach((a) => a.cancel());
    part.style.transformBox = "view-box";
    part.style.transformOrigin = origin;
    part.animate(frames, { duration, delay, easing: "ease-in-out" });
  }
  const tilt = (part, pivot, degrees, duration = 700) =>
    perform(
      part,
      pivot,
      duration,
      degrees.map((d) => ({ transform: "rotate(" + d + "deg)" })),
    );
  const jump = (part, height, duration) =>
    perform(part, "50% 90%", duration, [
      { transform: "none" },
      { transform: "scale(1.09,.85)" },
      { transform: "translateY(-" + height + "px) scale(.94,1.05)" },
      { transform: "scale(1.06,.92)" },
      { transform: "none" },
    ]);
  const type = svg.dataset.role;
  if (svg.classList.contains("magic")) {
    if (type === "n") tilt(".horse", "58% 76%", [0,-14,9,-4,0]);
    else if (type === "b") perform(".wings", "50% 62%", 660,
      [1,.44,1,.48,1].map(s => ({ transform: "scaleX(" + s + ")" })));
    else if (type === "q") tilt(".fin", "77% 63%", [0,-32,8,-21,0]);
    else if (type === "k") tilt(".coronet", "50% 29%", [0,-15,14,-4,0]);
    else jump(".figureTop", type === "p" ? 11 : 4, 570);
    return;
  }
  if (svg.classList.contains("animal")) {
    const eye = svg.querySelector(".eyes");
    if (eye) {
      eye.style.transformBox = "fill-box";
      eye.style.transformOrigin = "center";
      eye.getAnimations().forEach((a) => a.cancel());
      eye.animate(
        [
          { transform: "scaleY(1)" },
          { transform: "scaleY(.07)" },
          { transform: "scaleY(1)" },
        ],
        { duration: 170, delay: delay + 260 },
      );
    }
    if (type === "r") {
      tilt(".trunk", "50% 65%", [0, -38, -66, -18, 0], 820);
      perform(".ears", "50% 50%", 760, [
        { transform: "none" },
        { transform: "scaleX(.77)" },
        { transform: "none" },
        { transform: "scaleX(.84)" },
        { transform: "none" },
      ]);
    } else if (type === "n") {
      jump(".head", 11, 610);
      tilt(".ears", "50% 43%", [0, -14, 10, -7, 0], 630);
    } else if (type === "b") {
      tilt(".head", "57% 23%", [0, -9, 7, 0], 760);
      perform(
        ".tongue",
        "27% 29%",
        720,
        [1, 0.25, 1.24, 0.3, 1.15, 1].map((s) => ({
          transform: "scale(" + s + ")",
        })),
      );
    } else {
      tilt(
        ".head",
        "50% 72%",
        type === "k" ? [0, 8, 0, -8, 0] : [0, -11, 6, -5, 0],
        820,
      );
      if (type === "k") {
        jump(".crown", 5, 700);
        tilt(".leftFist", "19% 91%", [0, 48, 0, 48, 0, 0], 820);
        tilt(".rightFist", "81% 91%", [0, 0, -48, 0, -48, 0], 820);
      }
      if (type === "q") tilt(".flower", "0% 0%", [0, -34, 27, 0], 740);
      if (type === "p")
        perform(".ears", "50% 55%", 580, [
          { transform: "none" },
          { transform: "scale(1.12,1.15)" },
          { transform: "none" },
        ]);
    }
    return;
  }
  if (svg.querySelector(".horse")) {
    tilt(".horse", "58% 71%", [0, -12, 8, -9, 4, 0], 740);
    return;
  }
  if (!svg.classList.contains("kit")) {
    tilt(".figureTop", "50% 73%", [0, -6, 6, 0], 550);
    return;
  }
  if (type === "r") {
    perform(".shot", "50% 55%", 950, [
      { opacity: 0, transform: "translate(18px,26px) scale(1.4)" },
      {
        opacity: 1,
        transform: "translate(12px,22px) scale(1.25)",
        offset: 0.15,
      },
      {
        opacity: 1,
        transform: "translate(0,-6px) scale(.68) rotate(-160deg)",
        offset: 0.45,
      },
      {
        opacity: 1,
        transform: "translate(0,5px) scale(.84) rotate(-200deg)",
        offset: 0.71,
      },
      {
        opacity: 0,
        transform: "translate(-6px,9px) scale(.9) rotate(-240deg)",
      },
    ]);
    perform(".net", "50% 78%", 950, [
      { transform: "none", offset: 0.38 },
      { transform: "translateY(-6px) scaleX(.86)", offset: 0.5 },
      { transform: "scaleX(1.06)", offset: 0.67 },
      { transform: "none" },
    ]);
  } else if (type === "b") {
    perform(
      ".boot",
      "48% 68%",
      820,
      [0, 1, 2]
        .flatMap(() => [
          { transform: "translate(0,0) rotate(0deg)" },
          { transform: "translate(6px,-8px) rotate(20deg)" },
          { transform: "translate(-6px,-6px) rotate(-18deg)" },
        ])
        .concat({ transform: "none" }),
    );
  } else if (type === "k")
    tilt(".playerPart", "50% 82%", [0, -13, 14, -9, 6, 0], 860);
  else if (type === "q") jump(".playerPart", 9, 730);
  else
    perform(".playerPart", "50% 50%", 760, [
      { transform: "none" },
      { transform: "translateY(-13px) rotate(80deg)" },
      { transform: "translateY(4px) rotate(165deg)" },
      { transform: "translateY(-4px) rotate(205deg)" },
      { transform: "rotate(360deg)" },
    ]);
}

export function gestures(board, quiet) {
  let previous;
  function cancel() {
    for (const part of document.querySelectorAll(".piece g"))
      part.getAnimations().forEach((a) => a.cancel());
  }
  motion.addEventListener("change", cancel);
  document.addEventListener("change", (e) => {
    if (e.target.id === "effects" && !e.target.checked) cancel();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancel();
  });
  setInterval(() => {
    if (
      !active() ||
      document.querySelector("dialog[open]") ||
      !board.querySelector(".animal,.kit,.magic") ||
      !quiet()
    )
      return;
    const figures = [...board.querySelectorAll(".animal,.kit,.magic")].filter(
      (p) => p !== previous,
    );
    if (!figures.length) return;
    const leaders = figures.filter((p) => p.dataset.role !== "p");
    const pool = leaders.length && Math.random() < 0.65 ? leaders : figures;
    previous = pool[Math.floor(Math.random() * pool.length)];
    react(previous);
  }, 3300);
}

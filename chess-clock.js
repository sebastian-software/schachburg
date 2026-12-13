export const controls = {
  "1+0": "1 Minute",
  "3+0": "3 Minuten",
  "3+2": "3 Minuten + 2 s pro Zug",
  "5+0": "5 Minuten",
  "5+3": "5 Minuten + 3 s pro Zug",
  "10+0": "10 Minuten",
  "10+5": "10 Minuten + 5 s pro Zug",
  "15+0": "15 Minuten",
  "30+0": "30 Minuten",
};

export function clockText(ms) {
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

// Persist elapsed times, never the timestamp of a different document.
// Repainting late must not buy a player extra time.
export function chessClock(control, saved, now = () => performance.now()) {
  if (!Object.hasOwn(controls, control)) control = "10+0";
  const [minutes, increment] = control.split("+").map(Number);
  const initial = minutes * 60000;
  let bank = { w: initial, b: initial };
  let history = [];
  if (
    saved?.control === control &&
    ["w", "b"].every(
      (side) => Number.isFinite(saved.bank?.[side]) && saved.bank[side] >= 0,
    )
  ) {
    bank = { ...saved.bank };
    history = saved.history?.slice() || [];
  }
  let active, since;
  function remaining() {
    const times = { ...bank };
    if (active) times[active] = Math.max(0, bank[active] - (now() - since));
    return times;
  }
  function pause() {
    bank = remaining();
    active = null;
  }
  function resume(side) {
    if (side === active) return;
    pause();
    active = side;
    since = now();
  }
  function press(side) {
    pause();
    if (bank[side] <= 0) return false;
    history.push({ ...bank });
    bank[side] += increment * 1000;
    return true;
  }
  function undo() {
    pause();
    bank = history.pop() || bank;
  }
  return {
    control,
    remaining,
    resume,
    pause,
    press,
    undo,
    snapshot: () => ({ control, bank: remaining(), history: history.slice() }),
    get expired() {
      return bank.w === 0 ? "w" : bank.b === 0 ? "b" : null;
    },
    get running() {
      return active;
    },
  };
}

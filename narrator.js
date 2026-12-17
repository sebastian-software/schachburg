import lines from "./hugo.json";
import coach from "./voice-index.json";
import { planSpeech } from "./speech-plan.js";
export { lines };

const sizes = new Map();
function measure(phrases) {
  for (const [, end, bank = "coach"] of Object.values(phrases))
    sizes.set(bank, Math.max(sizes.get(bank) ?? 0, end));
}
measure(coach);
// The school phrases are large. Fetch them with the first free-form speech.
// Without them, Hugo still speaks everything the coach recordings cover.
let index;
function phrases() {
  return (index ??= import("./school-index.json").then(
    ({ default: school }) => {
      measure(school);
      return { ...coach, ...school };
    },
    () => {
      index = null;
      return coach;
    },
  ));
}

// A chained Ogg file can stop at the first stream on mobile. Decode
// fragments and give the system player one temporary mono PCM recording.
let decoder;
async function join(parts) {
  if (parts.length === 1) return parts[0];
  const rate = 24000;
  decoder ??= new OfflineAudioContext(1, 1, rate);
  const clips = await Promise.all(parts.map(async part =>
    decoder.decodeAudioData(await part.arrayBuffer())));
  const size = clips.reduce((total, clip) => total + clip.length * 2, 0);
  const pcm = new DataView(new ArrayBuffer(44 + size));
  const tag = (at, text) => [...text].forEach((c, i) => pcm.setUint8(at + i, c.charCodeAt(0)));
  const u32 = (at, n) => pcm.setUint32(at, n, true);
  tag(0, "RIFF");
  u32(4, size + 36);
  tag(8, "WAVEfmt ");
  u32(16, 16);
  pcm.setUint16(20, 1, true);
  pcm.setUint16(22, 1, true);
  u32(24, rate);
  u32(28, rate * 2);
  pcm.setUint16(32, 2, true);
  pcm.setUint16(34, 16, true);
  tag(36, "data");
  u32(40, size);
  let at = 44;
  for (const clip of clips)
    for (const value of clip.getChannelData(0)) {
      pcm.setInt16(at, Math.max(-1, Math.min(1, value)) * 32767, true);
      at += 2;
    }
  return new Blob([pcm], { type: "audio/wav" });
}

const banks = new Map();
function load(bank) {
  if (banks.has(bank)) return banks.get(bank);
  const name = bank === "coach" ? bank : "school-" + bank;
  const request = fetch("./hugo-" + name + ".bin").then(async response => {
    if (!response.ok) throw Error("Audio unavailable");
    const data = await response.blob();
    if (data.size !== sizes.get(bank)) throw Error("Incomplete audio");
    return data;
  }).catch(error => {
    if (banks.get(bank) === request) banks.delete(bank);
    throw error;
  });
  if (banks.size >= 3) banks.delete(banks.keys().next().value);
  banks.set(bank, request);
  return request;
}

export function narrator(audio) {
  let clip,
    url,
    after,
    busy = false,
    token = 0;
  function release() {
    busy = false;
    if (url) URL.revokeObjectURL(url);
    url = null;
    document.body.classList.remove("speaking");
    audio.duck(false);
  }
  function stop() {
    after = null;
    token++;
    if (clip) {
      clip.onended = clip.onerror = null;
      clip.pause();
    }
    release();
  }
  async function play(key, text = lines[key], done) {
    stop();
    if (document.hidden) return;
    busy = true;
    const id = token;
    function finish(ok = false) {
      if (id !== token) return;
      token++;
      release();
      const next = after;
      after = null;
      done?.(ok);
      if (!busy) next?.();
    }
    try {
      let remaining = [];
      if (!key) {
        const known = await phrases();
        if (id !== token) return;
        const parts = planSpeech(text, known);
        if (!parts) return finish();
        remaining = await Promise.all(parts.map(async ([a, b, bank = "coach"]) =>
          (await load(bank)).slice(a, b, "audio/ogg")));
        if (id !== token) return;
        try {
          remaining = [await join(remaining)];
        } catch {
          // A browser may support Opus only in its media player.
        }
      }
      if (id !== token) return;
      audio.duck(true);
      document.body.classList.add("speaking");
      clip ??= new Audio();
      function next() {
        if (id !== token) return;
        if (url) URL.revokeObjectURL(url);
        url = key ? null : URL.createObjectURL(remaining.shift());
        clip.onended = () => remaining.length ? next() : finish(true);
        clip.onerror = () => finish();
        clip.src = url ?? "./hugo-" + key + ".ogg";
        clip.play().catch(() => finish());
      }
      next();
    } catch {
      finish();
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  return {
    play,
    stop,
    whenFinished(callback) {
      after = callback;
    },
    get busy() {
      return busy;
    },
  };
}

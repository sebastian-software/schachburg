import lines from "./hugo.json";
import index from "./voice-index.json";
import { planSpeech } from "./speech-plan.js";
export { lines };

export function narrator(audio) {
  let clip,
    bank,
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
    function finish() {
      if (id !== token) return;
      token++;
      release();
      const next = after;
      after = null;
      done?.();
      if (!busy) next?.();
    }
    try {
      let source;
      if (key) source = "./hugo-" + key + ".mp3";
      else {
        const parts = planSpeech(text, index);
        if (!parts) return finish();
        bank ??= fetch("./hugo-coach.bin")
          .then(async (r) => {
            if (!r.ok) throw Error("Audio unavailable");
            const data = await r.blob();
            if (
              data.size !==
              Math.max(...Object.values(index).map((pair) => pair[1]))
            )
              throw Error("Incomplete audio");
            return data;
          })
          .catch((error) => {
            bank = null;
            throw error;
          });
        const data = await bank;
        if (id !== token) return;
        url = URL.createObjectURL(
          new Blob(
            parts.map(([a, b]) => data.slice(a, b)),
            { type: "audio/mpeg" },
          ),
        );
        source = url;
      }
      audio.duck(true);
      document.body.classList.add("speaking");
      clip ??= new Audio();
      clip.onended = clip.onerror = finish;
      clip.src = source;
      await clip.play();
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

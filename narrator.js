import lines from "./hugo.json";
export { lines };

export function narrator(audio) {
  let clip,
    utterance,
    token = 0;
  const speech = window.speechSynthesis;
  function local() {
    return speech
      ?.getVoices()
      .find((v) => v.localService && /^de(-|_|$)/i.test(v.lang));
  }
  function stop() {
    token++;
    clip?.pause();
    if (utterance) {
      utterance = null;
      speech.cancel();
    }
    document.body.classList.remove("speaking");
    audio.duck(false);
  }
  function play(key, text = lines[key], done) {
    stop();
    if (document.hidden) return;
    const id = token;
    function finish() {
      if (id !== token) return;
      utterance = null;
      document.body.classList.remove("speaking");
      audio.duck(false);
      done?.();
    }
    function read() {
      if (id !== token) return;
      const voice = local();
      if (!voice) return finish();
      utterance = new SpeechSynthesisUtterance(
        text.replace(/([a-h])([1-8])/gi, "$1 $2").replaceAll("→", " nach "),
      );
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.88;
      utterance.onend = utterance.onerror = finish;
      speech.speak(utterance);
    }
    audio.duck(true);
    document.body.classList.add("speaking");
    if (!key) return read();
    clip ??= new Audio();
    clip.onended = finish;
    clip.src = "./hugo-" + key + ".mp3";
    clip.play().catch(read);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  return { play, stop, local };
}

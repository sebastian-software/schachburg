// One bar at a time, scheduled on the audio clock. All pitches are MIDI notes.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const chords = [
  [48, 55, 59, 64],
  [45, 52, 55, 60],
  [41, 48, 52, 57],
  [43, 50, 53, 59],
  [48, 55, 59, 64],
  [40, 47, 50, 55],
  [41, 48, 52, 57],
  [43, 50, 57, 62],
  [45, 52, 55, 60],
  [40, 47, 50, 55],
  [41, 48, 52, 57],
  [48, 55, 59, 64],
  [38, 45, 48, 53],
  [43, 50, 53, 59],
  [48, 55, 59, 64],
  [43, 50, 57, 62],
];
// Eighth-note steps. Space at the ends of phrases leaves room for move sounds.
const melody = [
  [76, , , 79, , 81, 79],
  [72, , , 76],
  [, 69, 72, , 76, , 72],
  [71, , , 67, , 69, 71],
  [72, , 76, , , 79],
  [74, , 71, , , 67],
  [, 69, 72, , 76, 74],
  [74],
  [81, , 79, , 76, , 72],
  [71, , , 74, , 76],
  [77, , 76, , 72],
  [67, , , 72],
  [, 69, 74, , 77, , 76],
  [74, , 71, , , 67, 71],
  [72, , , , 76, 74, 72],
  [67],
];
const keys = { wood: 0, jungle: 5, stadium: 2, lake: -3, moss: -5 };
export const beats = { wood: 82, jungle: 88, stadium: 98, lake: 72, moss: 76 };

export function instruments(ctx) {
  // Fill the noise only when the first rustle needs it.
  let noise;
  function hiss() {
    if (noise) return noise;
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    return noise;
  }
  function envelope(source, out, t, length, level, attack) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(level * 0.06, t + length * 0.82);
    gain.gain.linearRampToValueAtTime(0, t + length);
    source.connect(gain).connect(out);
  }
  function note(out, t, type, start, end, length, level, attack = 0.012) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length * 0.5);
    if (start < end)
      osc.frequency.exponentialRampToValueAtTime(start * 0.95, t + length);
    envelope(osc, out, t, length, level, attack);
    osc.start(t);
    osc.stop(t + length);
  }
  function rustle(out, t, center, length, level, attack = 0.004) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = hiss();
    filter.type = "bandpass";
    filter.frequency.value = center;
    filter.Q.value = 0.75;
    source.connect(filter);
    envelope(filter, out, t, length, level, attack);
    source.start(t, Math.random() * 0.25, length);
  }
  function music(out, t, theme, bar, beat) {
    const key = keys[theme],
      chord = chords[bar % 16];
    const play = (step, n, type, len, level) => {
      const f = hz(n + key);
      note(out, t + (step * beat) / 2, type, f, f, beat * len, level);
    };
    play(0, chord[0], "triangle", 3, 0.13);
    play(4, chord[1], "triangle", 2.4, 0.09);
    for (const [i, index] of [1, 2, 3, 2].entries())
      play(i * 2 + 0.08, chord[index] + 12, "triangle", 1.9, 0.062);
    melody[bar % 16].forEach((n, i) => {
      play(i, n, "square", 1.3, 0.042);
      play(i + 0.75, n, "triangle", 1.4, 0.026);
    });
    if (theme === "stadium" || theme === "jungle") {
      for (const i of [0, 2])
        note(out, t + i * beat, "sine", 145, 54, 0.28, 0.11);
      for (const i of [1, 3])
        rustle(
          out,
          t + i * beat,
          theme === "jungle" ? 4600 : 2100,
          0.14,
          0.064,
        );
    }
  }
  function scene(out, t, theme, bar, beat) {
    const stadium = theme === "stadium";
    for (let i = 0; i < 4; i++) {
      const at = t + i * beat;
      rustle(out, at, stadium ? 730 : 460, 2.7, stadium ? 0.16 : 0.085, 0.65);
      rustle(out, at, stadium ? 1600 : 2900, 2.6, 0.035, 0.8);
    }
    if (stadium) {
      if (bar % 5 === 1) {
        rustle(out, t, 900, 2.7, 0.32, 0.72);
        for (let i = 0; i < 18; i++)
          rustle(
            out,
            t + 0.3 + Math.random() * 1.35,
            1200 + Math.random() * 1500,
            0.15,
            0.1,
          );
      }
    } else if (theme === "jungle" && bar % 6 === 0) {
      // A low call followed by a higher answering call.
      for (const [delay, f] of [
        [0.28, 315],
        [0.57, 375],
        [0.84, 340],
        [1.55, 490],
        [1.83, 440],
      ]) {
        note(out, t + delay, "sine", f, f * 1.52, 0.31, 0.095, 0.105);
        note(out, t + delay, "triangle", f * 2, f * 3, 0.27, 0.027, 0.1);
      }
    } else if (bar % 4 === 2) {
      const f = theme === "lake" ? 1100 : 1770;
      for (const delay of [0.16, 0.42, 0.55])
        note(
          out,
          t + delay,
          "sine",
          f * (0.92 + Math.random() * 0.2),
          f * 1.65,
          0.21,
          0.036,
          0.035,
        );
    }
  }
  function celebrate(out, t, mate) {
    for (let i = 0; i < 10; i++) {
      const at = t + i * 0.052;
      rustle(out, at, 1300, 0.12, 0.038 + i * 0.009);
      note(out, at, "triangle", 170, 95, 0.12, 0.035 + i * 0.005);
    }
    (mate ? [60, 64, 67, 72, 76] : [67, 72, 76]).forEach((n, i) =>
      note(out, t + 0.51 + i * 0.1, "triangle", hz(n), hz(n), 0.85, 0.14),
    );
    rustle(out, t + 0.51, 830, 2.6, 0.19, 0.3);
    for (let i = 0; i < 54; i++)
      rustle(
        out,
        t + 0.53 + Math.random() * 1.45,
        1000 + Math.random() * 1800,
        0.13,
        0.055 + Math.random() * 0.07,
      );
  }
  return { music, scene, celebrate, note };
}

export function gameAudio(onState) {
  let ctx,
    synth,
    master,
    timer,
    rest,
    theme,
    enabled = false;
  const tracks = {};
  // Keep the music element separate from Web Audio. An interruption to
  // the synth must not take the whole soundtrack with it.
  const player = new Audio();
  let ducked = false;
  player.loop = true;
  player.preload = "none";
  let mediaTheme,
    started = false,
    pending = false;
  function report() {
    if (settings?.nativeMusic) {
      onState(
        player.error ? "unavailable" : player.paused ? "paused" : "running",
      );
    } else onState(ctx?.state);
  }
  for (const event of ["playing", "pause", "error"])
    player.addEventListener(event, report);
  function media() {
    if (ducked || !started || !settings?.nativeMusic || !wantsMusic()) {
      if (!player.paused) player.pause();
      return;
    }
    if (mediaTheme !== settings.theme || player.error) {
      mediaTheme = settings.theme;
      player.src = "./" + mediaTheme + ".ogg";
      pending = false;
    }
    if (player.paused && !pending) {
      pending = true;
      player
        .play()
        .catch(report)
        .finally(() => {
          pending = false;
          report();
        });
    }
  }
  let settings,
    ownsSession = false;
  function wantsMusic() {
    return enabled && settings.music > 0 && !document.hidden;
  }
  // Request media playback only for opted-in music. Leave ordinary game
  // sounds alone so moving a piece doesn't interrupt other media on iOS.
  function playback(active) {
    if (active === ownsSession) return;
    try {
      const session = navigator.audioSession;
      if (!session) return;
      session.type = active ? "playback" : "auto";
      ownsSession = active;
    } catch {
      // The Audio Session API is optional.
    }
  }
  function unlock() {
    if (!enabled || document.hidden) return;
    started = true;
    media();
    if (!window.AudioContext)
      return settings.nativeMusic ? report() : onState("unavailable");
    playback(wantsMusic());
    if (!ctx || ctx.state === "closed") {
      try {
        ctx = new AudioContext();
        synth = instruments(ctx);
        master = ctx.createGain();
        master.connect(ctx.destination);
        ctx.onstatechange = update;
      } catch {
        playback(false);
        return onState("unavailable");
      }
    }
    if (ctx.state !== "running") ctx.resume().catch(update);
    update();
  }
  function retry(event) {
    if (event?.target?.closest?.("#startMusic,#volume,#sound,#nativeMusic"))
      return;
    // Native music plays without Web Audio, so it doesn't wake the context.
    const synth = settings.scene || (settings.music && !settings.nativeMusic);
    if (
      enabled &&
      ((synth && ctx?.state !== "running") ||
        (settings.nativeMusic && settings.music && player.paused && !ducked))
    )
      unlock();
  }
  for (const event of ["touchend", "pointerup", "keydown", "click"])
    document.addEventListener(event, retry, { capture: true, passive: true });
  function schedule() {
    const beat = 60 / beats[theme],
      now = ctx.currentTime;
    for (const [name, track] of Object.entries(tracks)) {
      if (track.next < now + 0.35) {
        track.next = Math.max(now + 0.025, track.next);
        synth[name](track.out, track.next, theme, track.bar++, beat);
        track.next += 4 * beat;
      }
    }
  }
  function remove(name) {
    const { out } = tracks[name];
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
    setTimeout(() => out.disconnect(), 130);
    delete tracks[name];
  }
  function update() {
    media();
    report();
    if (!master) return;
    const audible = enabled && !document.hidden && ctx.state === "running";
    playback(
      wantsMusic() &&
        (settings.nativeMusic || audible || ctx.state === "suspended"),
    );
    master.gain.setTargetAtTime(
      audible ? (ducked ? 0.18 : 1) : 0,
      ctx.currentTime,
      0.03,
    );
    for (const name of ["music", "scene"]) {
      const level =
        audible && !(name === "music" && settings.nativeMusic)
          ? settings[name]
          : 0;
      if (tracks[name] && (!level || theme !== settings.theme)) remove(name);
      if (!level) continue;
      if (!tracks[name]) {
        const out = ctx.createGain();
        out.gain.value = 0;
        out.connect(master);
        tracks[name] = { out, next: ctx.currentTime + 0.03, bar: 0 };
      }
      tracks[name].out.gain.setTargetAtTime(
        level / 100,
        ctx.currentTime,
        0.045,
      );
    }
    theme = settings.theme;
    clearInterval(timer);
    if (Object.keys(tracks).length) {
      schedule();
      timer = setInterval(schedule, 200);
    }
    settle();
  }
  // A running context keeps the audio thread busy even at zero gain. Suspend
  // it once the last sound has faded; the next tone or track resumes it.
  function settle() {
    clearTimeout(rest);
    if (ctx?.state !== "running" || !quiet()) return;
    const idle = ctx;
    rest = setTimeout(() => {
      if (ctx === idle && ctx.state === "running" && quiet())
        ctx.suspend().catch(() => {});
    }, 4000);
  }
  function quiet() {
    return !enabled || document.hidden || !Object.keys(tracks).length;
  }
  function restore() {
    if (!document.hidden && started) retry();
    update();
  }
  document.addEventListener("visibilitychange", restore);
  window.addEventListener("pageshow", restore);
  return {
    duck(on) {
      if (ducked === on) return;
      ducked = on;
      update();
    },
    restartMusic() {
      if (settings.nativeMusic) {
        unlock();
        return;
      }
      // iOS can report a running context after losing its audio output.
      // An explicit retry rebuilds the graph inside the user's tap.
      if (ctx) {
        clearInterval(timer);
        for (const name of Object.keys(tracks)) remove(name);
        ctx.onstatechange = null;
        master?.disconnect();
        ctx.close().catch(() => {});
        master = ctx = null;
        playback(false);
      }
      unlock();
    },
    sync(prefs, gesture = false) {
      settings = prefs.theme === "aurora" ? { ...prefs, theme: "lake" } : prefs;
      enabled = prefs.sound;
      if (gesture && enabled) unlock();
      else update();
    },
    tone(high = false) {
      if (!enabled || document.hidden) return;
      unlock();
      if (master)
        synth.note(
          master,
          ctx.currentTime,
          "sine",
          high ? 740 : 390,
          high ? 440 : 120,
          0.2,
          0.14,
          0.003,
        );
    },
    celebrate(mate) {
      if (!enabled || !master || !settings.cheers || document.hidden) return;
      if (ctx.state === "suspended") ctx.resume().catch(update);
      synth.celebrate(master, ctx.currentTime + 0.08, mate);
      settle();
    },
  };
}

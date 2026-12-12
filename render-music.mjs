// Rebuild the optional media-player loops from our Web Audio score.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { beats } from "./soundtrack.js";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage();
  await page.addScriptTag({
    type: "module",
    content:
      readFileSync("soundtrack.js", "utf8") +
      "\nwindow.instruments=instruments;",
  });
  await page.waitForFunction(() => window.instruments);
  for (const [theme, bpm] of Object.entries(beats)) {
    const data = await page.evaluate(
      async ({ theme, bpm }) => {
        const rate = 24000,
          beat = 60 / bpm;
        const frames = Math.round(64 * beat * rate);
        const ctx = new OfflineAudioContext(1, frames + 3 * rate, rate);
        const synth = window.instruments(ctx);
        for (let bar = 0; bar < 16; bar++)
          synth.music(ctx.destination, 4 * bar * beat, theme, bar, beat);
        const x = (await ctx.startRendering()).getChannelData(0);
        const pcm = new Int16Array(frames);
        for (let i = 0; i < frames; i++)
          pcm[i] = Math.round(23000 * (x[i] + (x[i + frames] || 0)));
        let bytes = "";
        const view = new Uint8Array(pcm.buffer);
        for (let i = 0; i < view.length; i += 8192)
          bytes += String.fromCharCode(...view.subarray(i, i + 8192));
        return btoa(bytes);
      },
      { theme, bpm },
    );
    execFileSync(
      "ffmpeg",
      [
        "-loglevel",
        "error",
        "-y",
        "-f",
        "s16le",
        "-ar",
        "24000",
        "-ac",
        "1",
        "-i",
        "pipe:0",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "64k",
        "public/" + theme + ".mp3",
      ],
      { input: Buffer.from(data, "base64") },
    );
  }
} finally {
  await browser.close();
}

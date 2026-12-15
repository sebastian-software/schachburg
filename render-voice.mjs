import { schoolPhrases } from "./school-speech.js";
import { normalize, planSpeech } from "./speech-plan.js";
// Offline production only. No account data or API code belongs in the game.
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  renameSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { parseEnv } from "node:util";
import { lessons, names } from "./analysis.js";

const junior = JSON.parse(readFileSync("hugo.json"));
const phrases = new Set(JSON.parse(readFileSync("coach-lines.json")));
for (const line of Object.values(
  JSON.parse(readFileSync("reactions.json")),
).flat())
  phrases.add(line);
for (const lesson of lessons)
  for (const text of [lesson.ask, lesson.hint, ...lesson.notes])
    phrases.add(text);
for (const name of Object.values(names)) {
  for (const word of ["auf", "von"]) phrases.add(name + " " + word);
}
for (const name of ["Dame", "Läufer", "Turm", "Springer"]) {
  phrases.add("zu " + name);
  phrases.add(
    "Der Bauer verwandelt sich in " +
      (name === "Dame" ? "eine " : "einen ") +
      name +
      ".",
  );
}
const files = ["Ah", "Beh", "Zeh", "Deh", "Eh", "Eff", "Geh", "Ha"];
const numbers = [
  "eins",
  "zwei",
  "drei",
  "vier",
  "fünf",
  "sechs",
  "sieben",
  "acht",
];
for (const file of "ABCDEFGH")
  for (let rank = 1; rank <= 8; rank++) {
    phrases.add(file + rank);
    phrases.add("nach " + file + rank);
  }
const speak = (text) =>
  text
    .replace(
      /\b([A-H])([1-8])\b/gi,
      (_, f, r) =>
        files[f.toUpperCase().charCodeAt(0) - 65] + " " + numbers[r - 1],
    )
    .replace("d-Linie", "Deh-Linie")
    .replace("50-Züge", "Fünfzig-Züge");
const school = process.argv.includes("--school");
const speakSchool = text => speak(text
  .replace("Kxf2 oder Dxf2", "König schlägt F2 oder Dame schlägt F2")
  .replace(/([a-h][1-8])–([a-h][1-8])/gi, "$1 bis $2")
  .replace(/\b([A-H])-(?=Linie|Bauer|Turm|Flügel)/g, (_, file) => files[file.charCodeAt(0)-65] + " ")
  .replaceAll(" · ", ". "));
const voice = process.env.HUGO_VOICE || "VatflTWtrbEh3nBzvwpy";
if (!/^[a-zA-Z0-9]{20}$/.test(voice)) throw Error("Invalid voice ID");
const cache = ".voice-cache";
mkdirSync(cache, { recursive: true });
const known = Object.fromEntries([...phrases].map(text => [normalize(text), true]));
const extra = new Map();
for (const text of schoolPhrases)
  if (!planSpeech(text, known)) extra.set(normalize(text), text);
const catalog = (school ? Array.from(extra.values(), text => [null, text]) : [
  ...Object.entries(junior),
  ...Array.from(phrases, (text) => [null, text]),
]).map(([key, line]) => {
  const body = {
    model_id: "eleven_multilingual_v2",
    language_code: "de",
    text: school ? speakSchool(line) : speak(line),
    voice_settings: { stability: 0.6, similarity_boost: 0.8, speed: 0.94 },
  };
  const id = createHash("sha256")
    .update(voice + JSON.stringify(body))
    .digest("hex");
  return { key, line, body, path: cache + "/" + id + ".mp3" };
});
const sample = process.argv.includes("--sample");
if (sample && school) throw Error("Use --sample without --school");
const entries = sample
  ? planSpeech(
      "Springer von D5 nach C7. So gibst du Schach.",
      Object.fromEntries(
        catalog.filter((e) => !e.key).map((e) => [normalize(e.line), e]),
      ),
    )
  : catalog;
const limit = Number(process.env.HUGO_MAX_CHARS || 0);
const missing = entries.filter((e) => !existsSync(e.path));
const count = (list) => list.reduce((sum, e) => sum + e.body.text.length, 0);
console.log(
  entries.length,
  "clips,",
  count(entries),
  "characters;",
  missing.length,
  "missing,",
  count(missing),
  "characters remaining",
);
if (process.argv.includes("--plan")) {
  writeFileSync(
    cache + "/script.json",
    JSON.stringify(
      entries.map(({ key, line, body, path }) => ({
        key,
        line,
        text: body.text,
        path,
      })),
      null,
      2,
    ),
  );
  process.exit();
}
if (process.argv.includes("--generate") && missing.length) {
  if (!(limit >= count(missing)))
    throw Error("Set HUGO_MAX_CHARS to approve remaining character count.");
  const key =
    process.env.ELEVENLABS_API_KEY ||
    parseEnv(readFileSync(process.env.HUGO_ENV, "utf8")).ELEVENLABS_API_KEY;
  if (!key) throw Error("Missing ELEVENLABS_API_KEY");
  let charged = 0;
  let next = 0,
    failed = false;
  async function render() {
    while (!failed && next < missing.length) {
      const i = next++,
        e = missing[i];
      try {
        let res;
        for (let attempt = 0; attempt < 6; attempt++) {
          res = await fetch(
          "https://api.elevenlabs.io/v1/text-to-speech/" + voice,
          {
            method: "POST",
            headers: { "xi-api-key": key, "content-type": "application/json" },
            body: JSON.stringify(e.body),
            signal: AbortSignal.timeout(90000),
          },
        );
          if (res.status !== 429) break;
          await new Promise(resolve => setTimeout(resolve, 2000 * (attempt + 1)));
        }
        if (!res.ok)
          throw Error(res.status + " " + (await res.json()).detail?.status);
        charged += Number(res.headers.get("character-cost") || 0);
        const data = Buffer.from(await res.arrayBuffer());
        if (
          !res.headers.get("content-type")?.startsWith("audio/") ||
          data.length < 1300
        )
          throw Error("Invalid audio");
        writeFileSync(e.path + ".part", data);
        renameSync(e.path + ".part", e.path);
        if (i % 10 === 0) console.log(i + 1, missing.length, e.line);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  }
  const jobs = await Promise.allSettled(Array.from({ length: 4 }, render));
  console.log("Total reported character-cost:", charged);
  for (const job of jobs) if (job.status === "rejected") throw job.reason;
}
if (!process.argv.includes("--pack")) process.exit();
if (entries.some((e) => !existsSync(e.path)))
  throw Error("Incomplete recordings");

// Each range is an independently decodable Ogg stream. Keep the match
// recordings in their own bank so editing a lesson does not invalidate it.
const index = {};
let bank = 0, offset = 0, chunks = [];
function flush() {
  const name = "public/" + (school ? "hugo-school-" + bank : "hugo-coach") + ".bin";
  writeFileSync(name, Buffer.concat(chunks));
  console.log(name, chunks.length, "clips,", offset, "bytes");
  bank++;
  offset = 0;
  chunks = [];
}
for (const { key, line, path } of entries) {
  const bytes = execFileSync("ffmpeg", [
    "-loglevel", "error", "-i", path, "-map_metadata", "-1",
    "-af", "silenceremove=start_periods=1:start_threshold=-53dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-53dB:start_silence=0.12,areverse",
    "-ac", "1", "-ar", "24000", "-c:a", "libopus", "-application", "voip",
    "-b:a", "22k", "-vbr", "on", "-fflags", "+bitexact", "-f", "ogg", "-",
  ]);
  if (bytes.length < 400 || !bytes.includes("OpusHead")) throw Error("Invalid Opus: " + line);
  if (key) writeFileSync("public/hugo-" + key + ".ogg", bytes);
  else {
    if (school && offset + bytes.length > 1500000) flush();
    index[normalize(line)] = school ? [offset, offset + bytes.length, bank] : [offset, offset + bytes.length];
    chunks.push(bytes);
    offset += bytes.length;
  }
}
if (sample) {
  // A probe should play through even on players that only read one stream.
  execFileSync("ffmpeg", ["-loglevel", "error", "-y",
    ...entries.flatMap(e => ["-i", e.path]),
    "-filter_complex", "concat=n=" + entries.length + ":v=0:a=1",
    "-ac", "1", "-ar", "24000", "-c:a", "libopus", "-application", "voip",
    "-b:a", "22k", cache + "/sample-" + voice + ".ogg"]);
  process.exit();
}
if (chunks.length) flush();
writeFileSync(school ? "school-index.json" : "voice-index.json", JSON.stringify(index, null, 2) + "\n");

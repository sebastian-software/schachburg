import { chapters } from "./practice.js";
import { courses } from "./academy.js";
import { explanations } from "./explanations.js";

// Only fixed course content goes into the offline production catalogue.
export const schoolPhrases = [
  "Du bist dran.", "Wie geht’s weiter?", "Schauen wir uns die Züge zusammen an.",
  "Probier’s mal mit der Figur auf", "Auch das ist Matt!", "wäre matt.", "Das wäre Patt.",
  "Das geht auch! Probier’s mal von",
  "Versuch’s mal von", "Weiß am Zug.", "Schwarz am Zug.",
  "Wehr die Falle erst mal ab. Dann tausch die Seiten. Findest du jetzt selbst das Matt?",
  "Probiere Italienisch, Spanisch und Schottisch. Was ändert sich beim dritten weißen Zug?",
  "Fang mit den kurzen Hörnern an. Schau vor jedem Zug, ob dein Gegner etwas droht.",
  "Wow, du hast alle Kapitel geschafft! Welchen Trick möchtest du noch mal ausprobieren?",
  "Probier mal, drei Schritte vorauszudenken. Du ziehst, Schwarz antwortet. Und dann?",
  "Probier’s doch erst mal selbst. Ich helfe dir, wenn du magst.",
  ...courses.map(c => c[2]),
  // Titles and the notation are displayed only. Hugo reads the explanation
  // and the prompts on the board, including each side's move notes.
  ...chapters.flatMap(c => [
    c.rule, c.example, c.ask, c.hint, ...c.notes, ...(c.failure?.notes ?? []),
  ]).filter(Boolean),
  ...Object.values(explanations),
];

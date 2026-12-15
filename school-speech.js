import { chapters } from "./practice.js";
import { courses } from "./academy.js";
import { explanations } from "./explanations.js";

// Only fixed course content goes into the offline production catalogue.
export const schoolPhrases = [
  "Du bist dran.", "Finde den nächsten Zug!", "Spiele die Variante Schritt für Schritt ab.",
  "Für Hugos Plan ziehe von", "Auch das ist Matt!", "wäre matt.", "Das wäre Patt.",
  "Auch dieser Zug ist möglich. Für diese Variante suche einen Zug von",
  "Für diese Variante probiere einen Zug von", "Weiß am Zug.", "Schwarz am Zug.",
  "Versuche zuerst die Abwehr. Dann wechsle die Seite und finde selbst das Matt.",
  "Probiere Italienisch, Spanisch und Schottisch. Was ändert sich beim dritten weißen Zug?",
  "Fang mit den kurzen Hörnern an. Schau vor jedem Zug, ob dein Gegner etwas droht.",
  "Du hast alle Kapitel geschafft. Lass uns eine Idee wiederholen.",
  "Denk drei Halbzüge voraus. Was spielst du, wie antwortet Schwarz und wie geht dein Plan dann weiter?",
  "Probiere den Zug selbst, bevor du dir die Lösung anschaust.",
  ...courses.map(c => c[2]),
  ...chapters.flatMap(c => [
    c.title, c.rule, c.example, c.ask, c.hint, ...c.notes, ...(c.failure?.notes ?? []),
  ]).filter(Boolean),
  ...Object.values(explanations),
];

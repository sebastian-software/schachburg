import {
  createElement, Map, Palette, RefreshCw, ArrowRight, RotateCcw, Volume2, VolumeX, Lightbulb,
  X, Plus, UserRound, UserRoundPlus, ChevronRight, ChevronLeft, Sparkles,
  Castle, Rainbow, Eye, Shield, Gift, Zap, Crown, Footprints, Banana, Star,
  BrickWall, ArrowLeftRight, Check,
} from "lucide";

const symbols = {
  Map, Palette, RefreshCw, ArrowRight, RotateCcw, Volume2, VolumeX, Lightbulb, X, Plus,
  UserRound, UserRoundPlus, ChevronRight, ChevronLeft, Sparkles, Castle,
  Rainbow, Eye, Shield, Gift, Zap, Crown, Footprints, Banana, Star, BrickWall,
  ArrowLeftRight, Check,
};
const line = d => [["path", { d }]];
symbols.Ball = line("M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7l5 4-2 5H9l-2-5zM12 7V2M7 11 3 9m14 2 4-2M9 16l-3 4m9-4 3 4");

// Same order as the persistent avatar IDs in backend/model.js.
const face = "M8 12v1m8-1v1m-5 3h2l-1 1z";
const round = "M21 13a9 8 0 1 1-18 0 9 8 0 1 1 18 0";
const bears = "M4 10Q0 6 4 3q4-2 5 3m6 0q1-5 5-3 4 3 0 7";
const animals = [
  ["Fuchs", "M2 3l7 4h6l7-4-2 10-8 8-8-8zM3 11q6 0 9 9 3-9 9-9M9 11v1m6-1v1"],
  ["Panda", round+bears+face+"M6 14q-1-4 3-4m6 0q4 0 3 4"],
  ["Bär", round+bears+face+"M8 18q0-8 8-2v2"],
  ["Tiger", round+bears+face+"M12 5v4M8 6l1 2m7-2-1 2M4 14l2 1m14-1-2 1"],
  ["Eule", "M3 3l6 3h6l6-3v10q-1 8-9 8t-9-8zM12 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M8 12v.2m8 0V12m-5 4 1 1 1-1"],
  ["Frosch", "M3 10a4 4 0 0 1 7-4h4a4 4 0 0 1 7 4q5 11-9 11T3 10M6.5 8v.5m11-.5v.5M6 14q6 6 12 0"],
  ["Pinguin", "M3 16Q4 2 12 2t9 14q0 6-9 6t-9-6M5 16q0-13 7-7 7-6 7 7M9 12v.2m6 0V12m-5 3h4l-2 2z"],
  ["Katze", "M3 3l6 4h6l6-4v12q-1 6-9 6t-9-6zM2 14l3 1m14 0 3-1"+face],
  ["Affe", "M5 10q0-8 7-8t7 8c5-3 5 6 0 5q0 7-7 7t-7-7c-5 1-5-8 0-5M6 12q0-7 6-4 6-3 6 4M9 12v.4m6 0V12M9 16q3 3 6 0"],
  ["Elefant", "M6 15V9a6 6 0 0 1 12 0v6M6 7C0 2 0 21 6 17M18 7c6-5 6 14 0 10M9 11v1m6-1v1m-5 3v4a3 3 0 0 0 6 0m-2-4v2"],
  ["Hase", "M7 10C-2-1 10-2 10 9h4c0-11 12-10 3 1 8 4 3 12-5 12S-1 14 7 10M8 14v1m8-1v1m-5 3h2"],
  ["Vogel", "M4 18q-1-5 2-6l2-2a6 6 0 0 1 12-1l2 2-4 1q-2 10-14 8l-2 2M15 8v.3M7 16q4 1 6-3"],
];
// Unknown IDs from damaged or newer data fall back to the fox instead of breaking the page.
const pick = id => animals[id] || animals[0];
export const animalName = id => pick(id)[0];
export const animal = id => svg(line(pick(id)[1]));
const svg = node => createElement(node, { "aria-hidden": "true", class: "symbol" }).outerHTML;
export const icon = name => svg(symbols[name]);

symbols.Bull = line("M7 8Q3 9 2 3q-2 8 4 9l2 7q4 5 8 0l2-7q6-1 4-9-1 6-5 5Q12 4 7 8M9 12v1m6-1v1m-6 4q3-2 6 0");
symbols.Hippo = line("M5 13Q1 2 7 5q5-2 10 0 6-3 2 8M9 9v1m6-1v1M7 12h10a5 5 0 0 1 0 10H7a5 5 0 0 1 0-10M8 16v1m8-1v1");
symbols.Hedgehog = line("M2 17l3-3-3-2 4-2-2-4 5 1 1-4 3 3 4-2 1 6 4 5-2 3H4zM10 17q1-7 8-7m-2 3v.2");
export const patternIcon = key => icon(({ stonewall: "BrickWall", hedgehog: "Hedgehog", hippo: "Hippo" })[key] || "Bull");

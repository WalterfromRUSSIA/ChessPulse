// src/data/puzzles.js
import { BEGINNER_PUZZLES } from "./beginnerPuzzles";
import { ADVANCED_PUZZLES } from "./advancedPuzzles";

export const PUZZLES = {
  ...BEGINNER_PUZZLES,
  ...ADVANCED_PUZZLES,
};
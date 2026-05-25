import { Chess } from "chess.js";
import fs from "fs";

const content = fs.readFileSync("src/data/masterGames.js", "utf8");

// Extract the PGN string for the Lasker-Capablanca game
// It's in the "masters-outpost" section
const match = content.match(/title: "Ласкер — Капабланка, 1914".*?pgn: '([^']+)'/s);
if (!match) {
  console.log("Could not extract PGN, trying different approach");
  // Read the actual PGN string value from the parsed module
  const { MASTER_GAMES } = await import("./src/data/masterGames.js");
  const game = MASTER_GAMES["masters-outpost"][1];
  if (!game) { console.log("Game not found"); process.exit(1); }
  const c = new Chess();
  try {
    c.loadPgn(game.pgn);
    console.log("loadPgn OK, moves:", c.history().length);
  } catch(e) {
    console.log("loadPgn error:", e.message);
  }
} else {
  const rawPgn = match[1];
  // Replace escaped newlines with actual newlines
  const pgnString = rawPgn.replace(/\\n/g, "\n");
  const c = new Chess();
  try {
    c.loadPgn(pgnString);
    console.log("loadPgn OK, moves:", c.history().length);
    console.log("FEN:", c.fen());
  } catch(e) {
    console.log("loadPgn error:", e.message);
  }
}

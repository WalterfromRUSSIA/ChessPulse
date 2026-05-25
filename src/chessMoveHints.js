/**
 * Подсказки ходов в стиле Lichess: точка на пустых полях, кольцо на взятии.
 * @param {{ get: Function, turn: Function, moves: Function }} game — экземпляр chess.js
 * @param {string | null} fromSquare
 */
export function buildMoveHintSquareStyles(game, fromSquare) {
  if (!fromSquare) return {};

  const piece = game.get(fromSquare);
  if (!piece || piece.color !== game.turn()) return {};

  const moves = game.moves({ square: fromSquare, verbose: true });
  const out = {
    [fromSquare]: { boxShadow: "inset 0 0 0 3px rgba(212, 160, 23, 0.95)" },
  };

  for (const m of moves) {
    const capture = Boolean(m.captured);
    out[m.to] = capture
      ? {
          background:
            "radial-gradient(circle at center, transparent 58%, rgba(26, 8, 0, 0.42) 59%, rgba(26, 8, 0, 0.42) 78%, transparent 79%)",
        }
      : {
          background:
            "radial-gradient(circle at center, rgba(26, 8, 0, 0.34) 0%, rgba(26, 8, 0, 0.34) 20%, transparent 21%)",
        };
  }

  return out;
}

/* Фигурная нотация — ♔♕♖♗♘♙ / ♚♛♜♝♞♟ вместо KQRNB */
const FIGURINE = {
  white: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' },
  black: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞' },
};

export function toFigurineNotation(san, isWhite) {
  const sym = isWhite ? FIGURINE.white : FIGURINE.black;
  return san
    .replace(/^([NBRQK])/, (_, p) => sym[p])
    .replace(/=([NBRQK])$/, (_, p) => '=' + sym[p]);
}

import { useState, useCallback, useMemo, useEffect, useContext } from "react";
import { useParams, Link } from "react-router-dom";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { AuthContext } from "../context/AuthContext";
import { buildMoveHintSquareStyles } from "../chessMoveHints";
import axios from "axios";
import useMobile from "../useMobile";

const API = 'http://localhost:3001';

export default function OpeningPlayer() {
  const { openingName } = useParams();
  const { user } = useContext(AuthContext);
  const decoded = decodeURIComponent(openingName || '');
  const { isMobile } = useMobile();

  const [puzzles, setPuzzles] = useState([]);
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [game, setGame] = useState(null);
  const [solutionMoves, setSolutionMoves] = useState([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [status, setStatus] = useState("idle");
  const [feedback, setFeedback] = useState("");
  const [moveFrom, setMoveFrom] = useState(null);
  const [solvedIds, setSolvedIds] = useState(new Set());

  const puzzle = puzzles[puzzleIndex];

  // Загрузка задач по дебюту
  useEffect(() => {
    if (!decoded) { setLoading(false); return; }
    setLoading(true);

    const params = { opening: decoded, limit: 15 };
    if (user) { params.excludeSolved = 'true'; params.userId = user.id; }

    axios.get(`${API}/api/puzzles`, { params })
      .then(res => {
        setPuzzles(res.data);
        if (res.data.length > 0) {
          const p = res.data[0];
          setGame(new Chess(p.fen));
          setSolutionMoves(p.solution.split(' '));
        }
        setLoading(false);
      })
      .catch(() => {
        setError('Ошибка загрузки задач');
        setLoading(false);
      });
  }, [decoded, user]);

  // Загрузка прогресса
  useEffect(() => {
    if (!user) return;
    axios.get(`${API}/api/puzzles/progress/${user.id}`).then(res => {
      const solved = new Set(Object.entries(res.data).filter(([,v]) => v).map(([k]) => Number(k)));
      setSolvedIds(solved);
    }).catch(() => {});
  }, [user]);

  // Сброс при смене задачи
  useEffect(() => {
    if (!puzzle) return;
    setGame(new Chess(puzzle.fen));
    setSolutionMoves(puzzle.solution?.split(' ') || []);
    setStepIdx(0);
    setStatus("idle");
    setFeedback("");
    setMoveFrom(null);
  }, [puzzleIndex, puzzle]);

  const handleMove = useCallback((sourceSquare, targetSquare) => {
    if (status !== "idle" || !puzzle || !targetSquare) return false;
    if (!game) return false;

    const moveUci = sourceSquare + targetSquare;
    const expectedUci = solutionMoves[stepIdx];
    if (!expectedUci) return false;

    const g = new Chess(game.fen());
    const move = g.move({ from: sourceSquare, to: targetSquare, promotion: 'q' });
    if (!move) return false;

    if (moveUci === expectedUci) {
      setGame(g);
      setMoveFrom(null);
      const next = stepIdx + 1;

      if (next >= solutionMoves.length) {
        setStatus("success");
        setFeedback("✅ Отлично!");
        if (user && puzzle.id) {
          axios.post(`${API}/api/puzzles/progress`, { userId: user.id, puzzleId: puzzle.id, solved: true });
        }
      } else {
        setStepIdx(next);
        setStatus("opponent");
        const opponentUci = solutionMoves[next];
        setTimeout(() => {
          const g2 = new Chess(g.fen());
          g2.move({ from: opponentUci.slice(0, 2), to: opponentUci.slice(2, 4), promotion: 'q' });
          setGame(g2);
          setStepIdx(next + 1);
          setStatus("idle");
        }, 400);
      }
      return true;
    }

    setStatus("fail");
    setFeedback("❌ Неверный ход");
    setTimeout(() => {
      setStatus("idle");
      setFeedback("");
      setMoveFrom(null);
    }, 1200);
    return false;
  }, [puzzle, game, solutionMoves, stepIdx, status, user]);

  const handleSquareClick = useCallback(({ square }) => {
    if (status !== "idle" || !game) return;
    const piece = game.get(square);
    if (piece && piece.color === game.turn()) {
      setMoveFrom(prev => prev === square ? null : square);
      return;
    }
    if (moveFrom) handleMove(moveFrom, square);
  }, [game, moveFrom, status, handleMove]);

  const nextPuzzle = () => {
    if (puzzleIndex < puzzles.length - 1) {
      setPuzzleIndex(i => i + 1);
    } else {
      window.history.back();
    }
  };

  const fen = game?.fen() || '';
  const boardOrientation = useMemo(() => {
    if (!puzzle) return "white";
    return fen ? (fen.split(' ')[1] === 'b' ? 'black' : 'white') : 'white';
  }, [puzzle, fen]);

  const squareStyles = useMemo(() =>
    buildMoveHintSquareStyles(game || new Chess(), moveFrom),
    [game, moveFrom]
  );

  const chessboardOptions = useMemo(() => ({
    position: fen,
    onPieceDrop: ({ sourceSquare, targetSquare }) => {
      if (!targetSquare) return false;
      const ok = handleMove(sourceSquare, targetSquare);
      if (ok) setMoveFrom(null);
      return ok;
    },
    onSquareClick: handleSquareClick,
    squareStyles,
    darkSquareStyle: { backgroundColor: "#9B6B3A" },
    lightSquareStyle: { backgroundColor: "#EED9A8" },
    dropSquareStyle: { boxShadow: "inset 0 0 0 4px #D4A017" },
    animationDurationInMs: 200,
    allowDragging: status === "idle",
    boardOrientation,
    boardStyle: {
      width: Math.min(window.innerWidth - 64, 560),
      maxWidth: "100%",
    },
  }), [fen, squareStyles, handleMove, handleSquareClick, status, boardOrientation]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "var(--ink-light)" }}>Загрузка задач...</p>
      </div>
    );
  }

  if (error || !puzzle) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "var(--ink-light)" }}>{error || 'Нет задач для этого дебюта'}</p>
        <Link to="/openings" style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, color: "var(--gold)", textDecoration: "none" }}>← Все дебюты</Link>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: isMobile ? "16px" : "20px" }}>
      <Link to="/openings" style={{ position: "absolute", top: isMobile ? 16 : 24, left: isMobile ? 16 : 24, fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 11 : 12, color: "var(--ink-muted)", textDecoration: "none" }}>← Все дебюты</Link>

      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, color: "var(--brown-dark)", marginBottom: 8 }}>
          {decoded.replace(/_/g, ' ')}
        </h2>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontStyle: "italic", color: "var(--ink-light)" }}>
          Задача {puzzleIndex + 1} из {puzzles.length}
        </p>
        {puzzle.opening && (
          <div style={{ marginTop: 6, fontFamily: "'Jost', sans-serif", fontSize: 11, color: "var(--gold)", letterSpacing: "0.05em" }}>
            {puzzle.opening.replace(/_/g, ' ')}
          </div>
        )}
      </div>

      <div style={{ border: "3px solid var(--gold)", borderRadius: 6, overflow: "hidden", background: "var(--cream-deep)", padding: 4, boxShadow: "0 20px 60px rgba(26,8,0,0.2)" }}>
        <Chessboard options={chessboardOptions} />
      </div>

      {status === "opponent" && (
        <div style={{ marginTop: 16, fontFamily: "'Jost', sans-serif", fontSize: 13, color: "var(--gold)" }}>
          Ответ соперника...
        </div>
      )}

      <div style={{ marginTop: 24, minHeight: 60, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        {status === "success" ? (
          <button onClick={nextPuzzle} style={{
            padding: "12px 32px", background: "var(--gold)", color: "var(--brown-dark)",
            border: "none", borderRadius: 4, cursor: "pointer", fontFamily: "'Jost', sans-serif",
            fontSize: 14, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase",
          }}>
            {puzzleIndex < puzzles.length - 1 ? "Следующая задача →" : "Вернуться к дебютам"}
          </button>
        ) : status === "fail" ? (
          <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "#E05555" }}>
            {feedback || "Неверный ход"}
          </div>
        ) : (
          <div style={{ fontFamily: "'Jost', sans-serif', serif", fontSize: 14, color: "var(--ink-muted)" }}>
            {game?.turn() === 'w' ? "Ход белых ♔" : "Ход чёрных ♚"}
          </div>
        )}
      </div>
    </div>
  );
}

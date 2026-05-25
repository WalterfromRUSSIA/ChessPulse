import { useState, useCallback, useMemo, useEffect, useContext, Component, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { AuthContext } from "../context/AuthContext";
import { buildMoveHintSquareStyles, toFigurineNotation } from "../chessMoveHints";
import { TRACKS } from "../data/learnData";
import { PUZZLES } from "../data/puzzles";
import { MASTER_GAMES } from "../data/masterGames";
import axios from "axios";
import useMobile from "../useMobile";

const API = 'http://localhost:3001';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error: error.message || String(error) };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 40, textAlign: "center" }}>
          <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "#E05555" }}>Ошибка: {this.state.error}</p>
          <Link to="/learn" style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, color: "var(--gold)", textDecoration: "none" }}>← Вернуться</Link>
        </div>
      );
    }
    return this.props.children;
  }
}

function LessonPlayerInner() {
  const { lessonId } = useParams();
  const { user, updateLessonStatus } = useContext(AuthContext);
  const navigate = useNavigate();
  const { isMobile } = useMobile();

  const [trackKey, lessonKey] = (lessonId || '').split('-');
  const track = TRACKS[trackKey];
  const lesson = track?.categories?.flatMap(c => c.lessons)?.find(l => l.key === lessonKey);

  const [puzzles, setPuzzles] = useState([]);
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const [game, setGame] = useState(null);
  const [solutionMoves, setSolutionMoves] = useState([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [status, setStatus] = useState("idle");
  const [feedback, setFeedback] = useState("");
  const [moveFrom, setMoveFrom] = useState(null);
  const [error, setError] = useState("");

  const [games, setGames] = useState([]);
  const [gameIdx, setGameIdx] = useState(0);
  const [moveIndex, setMoveIndex] = useState(0);
  const [gameMoves, setGameMoves] = useState([]);
  const [gameFenHistory, setGameFenHistory] = useState([]);
  const isMasterLesson = trackKey === "masters";
  const [solvedIds, setSolvedIds] = useState(new Set());

  const puzzle = puzzles[puzzleIndex];

  const [moveHistory, setMoveHistory] = useState([]);
  const workerRef = useRef(null);
  const gameTurnRef = useRef("w");
  const [engineLoaded, setEngineLoaded] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [bestMoveSet, setBestMove] = useState("");

  useEffect(() => {
    gameTurnRef.current = game?.turn() || "w";
  }, [game]);

  const initStockfish = useCallback(() => {
    if (workerRef.current) return;
    try {
      const w = new Worker("/stockfish-18-lite.js");
      w.postMessage("uci");
      w.postMessage("isready");
      w.postMessage("setoption name MultiPV value 1");
      w.postMessage("setoption name Skill Level value 20");
      w.onmessage = (e) => {
        const raw = typeof e.data === "string" ? e.data : String(e.data ?? "");
        for (const part of raw.split(/\r?\n/)) {
          const line = part.trim();
          if (!line) continue;
          if (line === "readyok") setEngineLoaded(true);
          if (line.includes("score cp") || line.includes("score mate")) {
            const m = line.match(/score (cp|mate) (-?\d+)/);
            if (m) {
              const [, type, val] = m;
              const sc = parseInt(val, 10);
              const ns = gameTurnRef.current === "b" ? -sc : sc;
              if (type === "cp") setEvaluation({ score: ns, mate: null });
              else setEvaluation({ score: ns, mate: ns });
            }
          }
          if (line.startsWith("bestmove") && line.includes(" ")) {
            const mv = line.split(" ")[1];
            if (mv && mv !== "(none)") setBestMove(mv);
          }
        }
      };
      workerRef.current = w;
    } catch (err) {
      console.error("Stockfish error:", err);
    }
  }, []);

  useEffect(() => {
    return () => { if (workerRef.current) { workerRef.current.terminate(); workerRef.current = null; } };
  }, []);

  const initGame = useCallback((g) => {
    const c = new Chess();
    c.loadPgn(g.pgn);
    const history = c.history({ verbose: true });
    setGameMoves(history);
    const fens = [new Chess().fen()];
    const tmp = new Chess();
    for (const m of history) {
      tmp.move(m.san);
      fens.push(tmp.fen());
    }
    setGameFenHistory(fens);
    setMoveIndex(0);
    setGame(new Chess(fens[0]));
  }, []);

  const goToMove = useCallback((idx) => {
    if (idx < 0 || idx >= gameFenHistory.length) return;
    setMoveIndex(idx);
    setGame(new Chess(gameFenHistory[idx]));
  }, [gameFenHistory]);

  useEffect(() => {
    if (isMasterLesson) {
      const localGames = MASTER_GAMES[lessonId];
      if (localGames && localGames.length > 0) {
        setGames(localGames);
        initGame(localGames[0]);
      }
      setLoading(false);
      return;
    }

    if (!lesson || lesson.local) {
      const localPuzzles = PUZZLES[lessonId];
      if (localPuzzles) {
        setPuzzles(localPuzzles);
        const p = localPuzzles[0];
        if (p) {
          setGame(new Chess(p.fen));
          setSolutionMoves(p.solution ? [p.solution] : []);
        }
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    const themes = lesson.themes?.join(',');
    if (!themes) { setLoading(false); return; }

    const params = { themes, limit: lesson.count || 10, minRating: lesson.minRating || 0, maxRating: lesson.maxRating || 3000 };
    if (user) { params.excludeSolved = 'true'; params.userId = user.id; }

    axios.get(`${API}/api/puzzles`, { params })
      .then(res => {
        if (res.data.length > 0) {
          setPuzzles(res.data);
          const p = res.data[0];
          setGame(new Chess(p.fen));
          setSolutionMoves(p.solution.split(' '));
        } else {
          const localPuzzles = PUZZLES[lessonId];
          if (localPuzzles && localPuzzles.length > 0) {
            setPuzzles(localPuzzles);
            setGame(new Chess(localPuzzles[0].fen));
            setSolutionMoves(localPuzzles[0].solution ? [localPuzzles[0].solution] : []);
          }
        }
        setLoading(false);
      })
      .catch(() => {
        const localPuzzles = PUZZLES[lessonId];
        if (localPuzzles && localPuzzles.length > 0) {
          setPuzzles(localPuzzles);
          setGame(new Chess(localPuzzles[0].fen));
          setSolutionMoves(localPuzzles[0].solution ? [localPuzzles[0].solution] : []);
          setLoading(false);
        } else {
          setError('Ошибка загрузки задач');
          setLoading(false);
        }
      });
  }, [lessonId, user]);

  useEffect(() => {
    if (!user) return;
    axios.get(`${API}/api/puzzles/progress/${user.id}`).then(res => {
      const solved = new Set(Object.entries(res.data).filter(([,v]) => v).map(([k]) => Number(k)));
      setSolvedIds(solved);
    }).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!puzzle) return;
    setGame(new Chess(puzzle.fen));
    setSolutionMoves(puzzle.solution?.split(' ') || []);
    setStepIdx(0);
    setStatus("idle");
    setFeedback("");
    setMoveFrom(null);
    setMoveHistory([]);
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
      setMoveHistory(prev => [...prev, { san: move.san, color: move.color }]);

      const comment = puzzle?.moveComments?.[moveUci];
      if (comment) setFeedback(comment);

      const next = stepIdx + 1;

      if (next >= solutionMoves.length) {
        setStatus("success");
        setFeedback("✅ Отлично! Задача решена.");
        if (user && puzzle.id) {
          axios.post(`${API}/api/puzzles/progress`, { userId: user.id, puzzleId: puzzle.id, solved: true });
        }
      } else {
        setStepIdx(next);
        setStatus("opponent");
        const opponentUci = solutionMoves[next];
        setTimeout(() => {
          const g2 = new Chess(g.fen());
          const oppMove = g2.move({ from: opponentUci.slice(0, 2), to: opponentUci.slice(2, 4), promotion: 'q' });
          setGame(g2);
          setMoveHistory(prev => [...prev, { san: oppMove.san, color: oppMove.color }]);
          const newStep = next + 1;
          if (newStep >= solutionMoves.length) {
            setStatus("success");
            setFeedback("✅ Отлично! Задача решена.");
          } else {
            setStepIdx(newStep);
            setStatus("idle");
          }
        }, 400);
      }
      return true;
    }

    setStatus("fail");
    setFeedback("❌ Неверный ход. Попробуйте ещё раз.");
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
      setFeedback("");
      return;
    }
    if (moveFrom) handleMove(moveFrom, square);
  }, [game, moveFrom, status, handleMove]);

  const nextPuzzle = () => {
    if (puzzleIndex < puzzles.length - 1) {
      setPuzzleIndex(i => i + 1);
    } else {
      updateLessonStatus(lessonId, "done");
      navigate(`/learn/${trackKey}`);
    }
  };

  const resetPuzzle = () => {
    if (!puzzle) return;
    setGame(new Chess(puzzle.fen));
    setSolutionMoves(puzzle.solution?.split(' ') || []);
    setStepIdx(0);
    setStatus("idle");
    setFeedback("");
    setMoveFrom(null);
    setMoveHistory([]);
  };

  const fen = game?.fen() || '';
  const boardOrientation = useMemo(() => {
    if (!puzzle) return "white";
    if (lesson?.local && puzzle.orientation) return puzzle.orientation;
    return fen ? (fen.split(' ')[1] === 'b' ? 'black' : 'white') : 'white';
  }, [puzzle, fen, lesson]);

  const squareStyles = useMemo(() => {
    const styles = buildMoveHintSquareStyles(game || new Chess(), moveFrom);
    if (puzzle?.highlightSquares) {
      for (const sq of puzzle.highlightSquares) {
        styles[sq] = {
          ...styles[sq],
          background: "radial-gradient(circle at center, rgba(196,152,79,0.35) 0%, rgba(196,152,79,0.35) 25%, transparent 26%)",
        };
      }
    }
    return styles;
  }, [game, moveFrom, puzzle]);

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
      width: typeof window !== "undefined" ? Math.min(window.innerWidth - 64, 560) : 560,
      maxWidth: "100%",
    },
  }), [fen, squareStyles, handleMove, handleSquareClick, status, boardOrientation]);

  useEffect(() => {
    if (showAnalysis && engineLoaded && workerRef.current && fen) {
      workerRef.current.postMessage(`position fen ${fen}`);
      workerRef.current.postMessage("go depth 15");
    }
  }, [fen, showAnalysis, engineLoaded]);

  const movePairs = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      pairs.push({ num: Math.floor(i / 2) + 1, white: moveHistory[i], black: moveHistory[i + 1] || null });
    }
    return pairs;
  }, [moveHistory]);

  const masterMovePairs = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < gameMoves.length; i += 2) {
      pairs.push({ num: Math.floor(i / 2) + 1, white: gameMoves[i], black: gameMoves[i + 1] || null, whiteIdx: i, blackIdx: i + 1 });
    }
    return pairs;
  }, [gameMoves]);

  const displayEvaluation = useMemo(() => {
    if (!evaluation) return "0.0";
    if (evaluation.mate !== null) {
      const s = evaluation.mate > 0 ? "+" : "";
      return `M${s}${Math.abs(evaluation.mate)}`;
    }
    const sc = evaluation.score / 100;
    return `${sc > 0 ? "+" : ""}${sc.toFixed(2)}`;
  }, [evaluation]);

  const advantagePercent = useMemo(() => {
    if (!evaluation || evaluation.mate !== null) return 50;
    return 50 + Math.max(-500, Math.min(500, evaluation.score)) / 10;
  }, [evaluation]);

  const toggleAnalysis = () => {
    if (!showAnalysis) initStockfish();
    setShowAnalysis(p => !p);
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "var(--ink-light)" }}>Загрузка задач...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "var(--ink-light)" }}>{error}</p>
        <Link to={`/learn/${trackKey}`} style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, color: "var(--gold)", textDecoration: "none" }}>← Вернуться</Link>
      </div>
    );
  }

  const navBtnStyle = {
    width: 36, height: 36, display: "inline-flex", alignItems: "center", justifyContent: "center",
    border: "1px solid var(--gold)", borderRadius: 4, background: "transparent",
    color: "var(--brown-dark)", cursor: "pointer", fontFamily: "'Jost', sans-serif", fontSize: 14,
    transition: "0.15s", opacity: 1,
  };

  if (isMasterLesson) {
    const currentGame = games[gameIdx];
    if (!currentGame) {
      return (
        <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
          <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "var(--ink-light)" }}>Нет партий для этого урока</p>
          <Link to={`/learn/${trackKey}`} style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, color: "var(--gold)", textDecoration: "none" }}>← Вернуться</Link>
        </div>
      );
    }

    return (
      <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", flexDirection: "column", alignItems: "center", padding: isMobile ? "16px" : "20px" }}>
        <Link to={`/learn/${trackKey}`} style={{ position: "absolute", top: isMobile ? 16 : 24, left: isMobile ? 16 : 24, fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 11 : 12, color: "var(--ink-muted)", textDecoration: "none" }}>← Все уроки</Link>

        <div style={{ textAlign: "center", marginBottom: 16, marginTop: isMobile ? 40 : 24 }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: isMobile ? 20 : 24, color: "var(--brown-dark)", marginBottom: 4 }}>
            {lesson?.title || lesson?.name}
          </h2>
          <p style={{ fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 13 : 14, color: "var(--ink-muted)" }}>
            {currentGame.title}
          </p>
        </div>

        <div style={{ display: "flex", justifyContent: "center", alignItems: isMobile ? "center" : "flex-start", gap: isMobile ? 24 : 40, flexDirection: isMobile ? "column" : "row" }}>
          <div>
            <div style={{ border: "3px solid var(--gold)", borderRadius: 6, overflow: "hidden", background: "var(--cream-deep)", padding: 4, boxShadow: "0 20px 60px rgba(26,8,0,0.2)" }}>
              <Chessboard options={{
                position: fen,
                allowDragging: false,
                boardOrientation: currentGame.orientation || "white",
                darkSquareStyle: { backgroundColor: "#9B6B3A" },
                lightSquareStyle: { backgroundColor: "#EED9A8" },
                boardStyle: {
                  width: typeof window !== "undefined" ? Math.min(window.innerWidth - 64, 560) : 560,
                  maxWidth: "100%",
                },
              }} />
            </div>

            <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
              <button onClick={() => goToMove(0)} style={navBtnStyle} title="В начало">⏮</button>
              <button onClick={() => goToMove(moveIndex - 1)} disabled={moveIndex <= 0} style={navBtnStyle} title="Назад">◀</button>
              <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 13, color: "var(--ink-light)", minWidth: 80, textAlign: "center" }}>
                {moveIndex > 0 && gameMoves[moveIndex - 1]?.san} {moveIndex > 0 ? `${Math.ceil(moveIndex / 2)}.` : "Начало"}
              </span>
              <button onClick={() => goToMove(moveIndex + 1)} disabled={moveIndex >= gameFenHistory.length - 1} style={navBtnStyle} title="Вперёд">▶</button>
              <button onClick={() => goToMove(gameFenHistory.length - 1)} style={navBtnStyle} title="В конец">⏭</button>
            </div>

            {games.length > 1 && (
              <div style={{ marginTop: 20, display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                {games.map((g, i) => (
                  <button key={i} onClick={() => { setGameIdx(i); initGame(g); }}
                    style={{
                      padding: "6px 14px", background: i === gameIdx ? "var(--gold)" : "transparent",
                      color: i === gameIdx ? "var(--brown-dark)" : "var(--ink-light)",
                      border: "1px solid var(--gold)", borderRadius: 4, cursor: "pointer",
                      fontFamily: "'Jost', sans-serif", fontSize: 11, fontWeight: 600,
                      transition: "0.15s",
                    }}>
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ width: isMobile ? "100%" : 280, maxWidth: isMobile ? 400 : 280, flexShrink: 0 }}>
            <div style={{ background: "var(--cream-deep)", border: "1px solid var(--parchment)", borderRadius: 4, padding: isMobile ? 12 : 16, marginBottom: 12 }}>
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 8 }}>
                Нотация
              </div>
              <div style={{ background: "white", border: "1px solid var(--parchment)", maxHeight: 200, overflowY: "auto", borderRadius: 2 }}>
                {masterMovePairs.length === 0 ? (
                  <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, color: "var(--ink-muted)", fontStyle: "italic", textAlign: "center", padding: 16 }}>
                    Начальная позиция
                  </div>
                ) : (
                  masterMovePairs.map(({ num, white, black, whiteIdx, blackIdx }) => (
                    <div key={num} style={{ display: "flex", alignItems: "center", borderBottom: "1px solid rgba(217,202,168,0.25)", fontSize: 14, fontFamily: "'Playfair Display', serif", lineHeight: 1.6 }}>
                      <span style={{ width: 28, textAlign: "right", padding: "4px 6px 4px 10px", color: "var(--ink-muted)", fontFamily: "'Jost', sans-serif", fontSize: 11, userSelect: "none" }}>{num}.</span>
                      <span style={{ flex: 1, padding: "4px 8px", background: moveIndex === whiteIdx + 1 ? "var(--gold)" : "transparent", color: "var(--brown-dark)", fontWeight: moveIndex === whiteIdx + 1 ? 700 : 400, cursor: "pointer" }} onClick={() => goToMove(whiteIdx + 1)}>
                        {white?.san || ""}
                      </span>
                      <span style={{ flex: 1, padding: "4px 8px", background: moveIndex === blackIdx + 1 ? "var(--gold)" : "transparent", color: "var(--brown-dark)", fontWeight: moveIndex === blackIdx + 1 ? 700 : 400, cursor: black ? "pointer" : "default" }} onClick={() => black && goToMove(blackIdx + 1)}>
                        {black?.san || ""}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <button onClick={toggleAnalysis}
              style={{
                width: "100%", padding: "12px 16px", fontFamily: "'Jost', sans-serif", fontSize: 11,
                letterSpacing: "0.12em", textTransform: "uppercase", cursor: "pointer", borderRadius: 2,
                background: showAnalysis ? "var(--brown-dark)" : "transparent",
                color: showAnalysis ? "var(--cream)" : "var(--brown-mid)",
                border: showAnalysis ? "1px solid var(--brown-dark)" : "1px solid var(--parchment)",
                transition: "all 0.25s", marginBottom: 12,
              }}>
              {showAnalysis ? "Скрыть анализ" : "Анализировать"}
            </button>

            {showAnalysis && (
              <div style={{ background: "var(--cream-deep)", border: "1px solid var(--parchment)", borderRadius: 4, padding: 16 }}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 8 }}>
                    Stockfish
                  </div>
                  <div style={{ padding: "8px 12px", background: engineLoaded ? "var(--brown-dark)" : "var(--parchment)", borderRadius: 2, display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: engineLoaded ? "#4ADE80" : "#F59E0B" }} />
                    <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, color: engineLoaded ? "var(--cream)" : "var(--brown-dark)" }}>
                      {engineLoaded ? "Готов" : "Загрузка..."}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "stretch", marginBottom: 12 }}>
                  <div style={{ width: 16, background: "var(--cream)", border: "1px solid var(--parchment)", borderRadius: 2, overflow: "hidden", display: "flex", flexDirection: "column", position: "relative" }}>
                    <div style={{ flex: advantagePercent, background: "#fff", transition: "flex 0.5s ease" }} />
                    <div style={{ flex: 100 - advantagePercent, background: "#2A1806", transition: "flex 0.5s ease" }} />
                    <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", fontFamily: "'Playfair Display', serif", fontSize: 9, fontWeight: 700, color: advantagePercent > 50 ? "var(--brown-dark)" : "var(--cream)", whiteSpace: "nowrap" }}>
                      {displayEvaluation}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: "var(--brown-dark)" }}>
                      {displayEvaluation}
                    </div>
                    <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 10, color: "var(--ink-muted)" }}>
                      {evaluation?.mate !== null ? `Мат в ${Math.abs(evaluation?.mate || 0)}` : evaluation ? (evaluation.score > 0 ? "Преимущество белых" : evaluation.score < 0 ? "Преимущество чёрных" : "Равная позиция") : "Анализ..."}
                    </div>
                  </div>
                </div>

                {bestMoveSet && (
                  <div>
                    <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 4 }}>
                      Лучший ход
                    </div>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: "var(--brown-dark)", padding: "8px 12px", background: "var(--cream)", border: "1px solid var(--parchment)", borderRadius: 2 }}>
                      {bestMoveSet}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div style={{ maxWidth: 700, textAlign: "center", marginTop: 28, padding: "0 20px" }}>
          <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontStyle: "italic", lineHeight: 1.65, color: "var(--ink-light)" }}>
            {currentGame.comment || ""}
          </p>
        </div>
      </div>
    );
  }

  if (!puzzle) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "var(--ink-light)" }}>Нет задач для этого урока</p>
        <Link to={`/learn/${trackKey}`} style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, color: "var(--gold)", textDecoration: "none" }}>← Вернуться</Link>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", display: "flex", flexDirection: "column", alignItems: "center", padding: isMobile ? "16px" : "20px" }}>
      <Link to={`/learn/${trackKey}`} style={{ position: "absolute", top: isMobile ? 16 : 24, left: isMobile ? 16 : 24, fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 11 : 12, color: "var(--ink-muted)", textDecoration: "none" }}>← Все уроки</Link>

      <div style={{ textAlign: "center", marginBottom: isMobile ? 16 : 24, marginTop: isMobile ? 40 : 24 }}>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: isMobile ? 22 : 28, color: "var(--brown-dark)", marginBottom: 8 }}>
          Задача {puzzleIndex + 1} из {puzzles.length}
        </h2>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isMobile ? 16 : 18, fontStyle: "italic", color: "var(--ink-light)" }}>
          {lesson?.local && puzzle.hint ? puzzle.hint : `Найдите лучший ход`}
        </p>

        <div style={{
          marginTop: 10,
          fontFamily: "'Jost', sans-serif",
          fontSize: 12,
          fontWeight: 600,
          color: game?.turn() === 'w' ? "var(--brown-dark)" : "var(--ink-muted)"
        }}>
          {game?.turn() === 'w' ? "Ход белых ♔" : "Ход чёрных ♚"}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", alignItems: isMobile ? "center" : "flex-start", gap: isMobile ? 24 : 40, flexDirection: isMobile ? "column" : "row" }}>
        <div>
          <div style={{ border: "3px solid var(--gold)", borderRadius: 6, overflow: "hidden", background: "var(--cream-deep)", padding: 4, boxShadow: "0 20px 60px rgba(26,8,0,0.2)" }}>
            <Chessboard options={chessboardOptions} />
          </div>

          {(status === "opponent") && (
            <div style={{ marginTop: 16, fontFamily: "'Jost', sans-serif", fontSize: 13, color: "var(--gold)" }}>
              Ответ соперника...
            </div>
          )}

          <div style={{ marginTop: 24, minHeight: 60, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            {status === "success" ? (
              <button onClick={nextPuzzle} style={{
                padding: "12px 32px", background: "var(--gold)", color: "var(--brown-dark)",
                border: "none", borderRadius: 4, cursor: "pointer", fontFamily: "'Jost', sans-serif",
                fontSize: 14, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase"
              }}>
                {puzzleIndex < puzzles.length - 1 ? "Следующая задача →" : "Урок завершён! 🏆"}
              </button>
            ) : status === "fail" ? (
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "#E05555" }}>
                {feedback || "Неверный ход"}
              </div>
            ) : (
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: feedback ? "#4ade80" : "var(--ink-muted)" }}>
                {feedback || "Сделайте ход"}
              </div>
            )}
          </div>
        </div>

        <div style={{ width: isMobile ? "100%" : 280, maxWidth: isMobile ? 400 : 280, flexShrink: 0 }}>
          <div style={{ background: "var(--cream-deep)", border: "1px solid var(--parchment)", borderRadius: 4, padding: isMobile ? 12 : 16, marginBottom: 12 }}>
            <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 8 }}>
              Нотация
            </div>
            <div style={{ background: "white", border: "1px solid var(--parchment)", maxHeight: 200, overflowY: "auto", borderRadius: 2 }}>
              {movePairs.length === 0 ? (
                <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, color: "var(--ink-muted)", fontStyle: "italic", textAlign: "center", padding: 16 }}>
                  Ходы будут показаны здесь
                </div>
              ) : (
                movePairs.map(({ num, white, black }) => (
                  <div key={num} style={{ display: "flex", alignItems: "center", borderBottom: "1px solid rgba(217,202,168,0.25)", fontSize: 14, fontFamily: "'Playfair Display', serif", lineHeight: 1.6 }}>
                    <span style={{ width: 28, textAlign: "right", padding: "4px 6px 4px 10px", color: "var(--ink-muted)", fontFamily: "'Jost', sans-serif", fontSize: 11, userSelect: "none" }}>{num}.</span>
                    <span style={{ flex: 1, padding: "4px 8px", color: "var(--brown-dark)", fontWeight: 400 }}>
                      {white ? toFigurineNotation(white.san, white.color === 'w') : ""}
                    </span>
                    <span style={{ flex: 1, padding: "4px 8px", color: "var(--brown-dark)", fontWeight: 400 }}>
                      {black ? toFigurineNotation(black.san, black.color === 'w') : ""}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <button onClick={toggleAnalysis}
            style={{
              width: "100%", padding: "12px 16px", fontFamily: "'Jost', sans-serif", fontSize: 11,
              letterSpacing: "0.12em", textTransform: "uppercase", cursor: "pointer", borderRadius: 2,
              background: showAnalysis ? "var(--brown-dark)" : "transparent",
              color: showAnalysis ? "var(--cream)" : "var(--brown-mid)",
              border: showAnalysis ? "1px solid var(--brown-dark)" : "1px solid var(--parchment)",
              transition: "all 0.25s", marginBottom: 12,
            }}>
            {showAnalysis ? "Скрыть анализ" : "Анализировать"}
          </button>

          {showAnalysis && (
            <div style={{ background: "var(--cream-deep)", border: "1px solid var(--parchment)", borderRadius: 4, padding: 16 }}>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 8 }}>
                  Stockfish
                </div>
                <div style={{ padding: "8px 12px", background: engineLoaded ? "var(--brown-dark)" : "var(--parchment)", borderRadius: 2, display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: engineLoaded ? "#4ADE80" : "#F59E0B" }} />
                  <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, color: engineLoaded ? "var(--cream)" : "var(--brown-dark)" }}>
                    {engineLoaded ? "Готов" : "Загрузка..."}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, alignItems: "stretch", marginBottom: 12 }}>
                <div style={{ width: 16, background: "var(--cream)", border: "1px solid var(--parchment)", borderRadius: 2, overflow: "hidden", display: "flex", flexDirection: "column", position: "relative" }}>
                  <div style={{ flex: advantagePercent, background: "#fff", transition: "flex 0.5s ease" }} />
                  <div style={{ flex: 100 - advantagePercent, background: "#2A1806", transition: "flex 0.5s ease" }} />
                  <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", fontFamily: "'Playfair Display', serif", fontSize: 9, fontWeight: 700, color: advantagePercent > 50 ? "var(--brown-dark)" : "var(--cream)", whiteSpace: "nowrap" }}>
                    {displayEvaluation}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: "var(--brown-dark)" }}>
                    {displayEvaluation}
                  </div>
                  <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 10, color: "var(--ink-muted)" }}>
                    {evaluation?.mate !== null ? `Мат в ${Math.abs(evaluation?.mate || 0)}` : evaluation ? (evaluation.score > 0 ? "Преимущество белых" : evaluation.score < 0 ? "Преимущество чёрных" : "Равная позиция") : "Анализ..."}
                  </div>
                </div>
              </div>

              {bestMoveSet && (
                <div>
                  <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 4 }}>
                    Лучший ход
                  </div>
                  <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: "var(--brown-dark)", padding: "8px 12px", background: "var(--cream)", border: "1px solid var(--parchment)", borderRadius: 2 }}>
                    {bestMoveSet}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LessonPlayer() {
  return (
    <ErrorBoundary>
      <LessonPlayerInner />
    </ErrorBoundary>
  );
}

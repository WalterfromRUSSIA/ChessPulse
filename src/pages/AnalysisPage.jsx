import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { buildMoveHintSquareStyles } from "../chessMoveHints";
import useMobile from "../useMobile";

export default function AnalysisPage() {
  const [moveLog, setMoveLog] = useState([]);
  const [cursorIdx, setCursorIdx] = useState(0);
  const [moveFromSquare, setMoveFromSquare] = useState(null);

  const game = useMemo(() => {
    const g = new Chess();
    for (let i = 0; i < cursorIdx; i++) g.move(moveLog[i]);
    return g;
  }, [moveLog, cursorIdx]);

  const fen = game.fen();

  const gameTurnRef = useRef("w");

  useEffect(() => {
    gameTurnRef.current = game.turn();
  }, [game]);

  useEffect(() => {
    setMoveFromSquare(null);
  }, [fen]);

  // Stockfish
  const workerRef = useRef(null);
  const [evaluation, setEvaluation] = useState(null); // { score: number, mate: number | null }
  const [bestMove, setBestMove] = useState("");
  const [engineLoaded, setEngineLoaded] = useState(false);

  const { isMobile } = useMobile();

  // Инициализация Stockfish
  useEffect(() => {
    try {
      workerRef.current = new Worker(
        "/stockfish-18-lite.js"
      );
      
      workerRef.current.postMessage("uci");
      workerRef.current.postMessage("isready");
      workerRef.current.postMessage("setoption name MultiPV value 1");
      workerRef.current.postMessage("setoption name Skill Level value 20");

      workerRef.current.onmessage = (e) => {
        const raw =
          typeof e.data === "string" ? e.data : String(e.data ?? "");
        for (const part of raw.split(/\r?\n/)) {
          const line = part.trim();
          if (!line) continue;

          if (line === "readyok") {
            setEngineLoaded(true);
          }

          if (line.includes("score cp") || line.includes("score mate")) {
            const scoreMatch = line.match(/score (cp|mate) (-?\d+)/);
            if (scoreMatch) {
              const [, type, value] = scoreMatch;
              const score = parseInt(value, 10);
              const normalizedScore =
                gameTurnRef.current === "b" ? -score : score;

              if (type === "cp") {
                setEvaluation({
                  score: normalizedScore,
                  mate: null,
                });
              } else if (type === "mate") {
                setEvaluation({
                  score: normalizedScore,
                  mate: normalizedScore,
                });
              }
            }
          }

          if (line.startsWith("bestmove") && line.includes(" ")) {
            const move = line.split(" ")[1];
            if (move && move !== "(none)") {
              setBestMove(move);
            }
          }
        }
      };
    } catch (err) {
      console.error("Ошибка загрузки Stockfish:", err);
    }

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  // Запуск анализа при изменении позиции
  useEffect(() => {
    if (engineLoaded && workerRef.current) {
      workerRef.current.postMessage(`position fen ${fen}`);
      workerRef.current.postMessage("go depth 15"); // Глубина анализа
    }
  }, [fen, engineLoaded]);

  // Форматирование оценки для отображения
  const displayEvaluation = useMemo(() => {
    if (!evaluation) return "0.0";
    
    if (evaluation.mate !== null) {
      const sign = evaluation.mate > 0 ? "+" : "";
      return `M${sign}${Math.abs(evaluation.mate)}`;
    }
    
    const score = evaluation.score / 100;
    const sign = score > 0 ? "+" : "";
    return `${sign}${score.toFixed(2)}`;
  }, [evaluation]);

  // Процент преимущества для бара (от 0 до 100)
  const advantagePercent = useMemo(() => {
    if (!evaluation || evaluation.mate !== null) return 50;
    
    // Ограничиваем оценку ±500 центипешек для бара
    const clamped = Math.max(-500, Math.min(500, evaluation.score));
    // Преобразуем в процент (0-100), где 50 = равная позиция
    return 50 + (clamped / 10);
  }, [evaluation]);

  // Ход фигуры (с поддержкой ветвления из любой позиции)
  const onDrop = useCallback((sourceSquare, targetSquare) => {
    const g = new Chess();
    for (let i = 0; i < cursorIdx; i++) g.move(moveLog[i]);
    try {
      const move = g.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: "q",
      });

      if (move === null) return false;
      const newMoveLog = [...moveLog.slice(0, cursorIdx), move.san];
      setMoveLog(newMoveLog);
      setCursorIdx(newMoveLog.length);
      return true;
    } catch (error) {
      console.error("Ошибка хода:", error);
      return false;
    }
  }, [moveLog, cursorIdx]);

  const onSquareClick = useCallback(
    ({ square }) => {
      if (game.isGameOver()) return;

      const turn = game.turn();
      const pieceHere = game.get(square);

      const legalFromSelected = moveFromSquare
        ? game.moves({ square: moveFromSquare, verbose: true })
        : [];
      const isTarget = legalFromSelected.some((m) => m.to === square);

      if (moveFromSquare && isTarget) {
        if (onDrop(moveFromSquare, square)) {
          setMoveFromSquare(null);
        }
        return;
      }

      if (pieceHere && pieceHere.color === turn) {
        setMoveFromSquare((prev) => (prev === square ? null : square));
        return;
      }

      setMoveFromSquare(null);
    },
    [game, moveFromSquare, onDrop]
  );

  // Сброс позиции
  const resetPosition = useCallback(() => {
    setMoveLog([]);
    setCursorIdx(0);
    setEvaluation(null);
    setBestMove("");
    setMoveFromSquare(null);
  }, []);

  // Отмена хода
  const undoMove = useCallback(() => {
    if (cursorIdx > 0) setCursorIdx(prev => prev - 1);
  }, [cursorIdx]);

  // Переворот доски
  const [boardOrientation, setBoardOrientation] = useState("white");
  const flipBoard = useCallback(() => {
    setBoardOrientation(prev => prev === "white" ? "black" : "white");
  }, []);

  // Навигация по ходам
  const navigateToMove = useCallback((idx) => {
    setCursorIdx(idx);
    setMoveFromSquare(null);
  }, []);

  // История ходов
  const movePairs = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < moveLog.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: { idx: i, san: moveLog[i] },
        black: i + 1 < moveLog.length
          ? { idx: i + 1, san: moveLog[i + 1] }
          : null,
      });
    }
    return pairs;
  }, [moveLog]);

  const moveHintSquareStyles = useMemo(
    () =>
      game.isGameOver() ? {} : buildMoveHintSquareStyles(game, moveFromSquare),
    [game, moveFromSquare]
  );

  // react-chessboard v5 — только ChessboardOptions; onPieceDrop получает объект
  const chessboardOptions = useMemo(
    () => ({
      position: fen,
      onPieceDrop: ({ sourceSquare, targetSquare }) => {
        if (!targetSquare) return false;
        const ok = onDrop(sourceSquare, targetSquare);
        if (ok) setMoveFromSquare(null);
        return ok;
      },
      darkSquareStyle: { backgroundColor: "#9B6B3A" },
      lightSquareStyle: { backgroundColor: "#EED9A8" },
      dropSquareStyle: { boxShadow: "inset 0 0 0 4px #D4A017" },
      animationDurationInMs: 200,
      allowDragging: !game.isGameOver(),
      boardOrientation,
      squareStyles: moveHintSquareStyles,
      onSquareClick,
      boardStyle: {
        width:
          typeof window !== "undefined" && window.innerWidth < 700
            ? window.innerWidth - 32
            : 600,
        maxWidth: "100%",
      },
    }),
    [
      fen,
      boardOrientation,
      onDrop,
      moveHintSquareStyles,
      onSquareClick,
    ]
  );

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--cream)",
      paddingTop: isMobile ? 80 : 100,
      paddingBottom: isMobile ? 60 : 80,
      position: "relative",
      overflow: "hidden",
    }}>
      <div style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        backgroundImage: "radial-gradient(ellipse 75% 65% at 68% 52%, rgba(140,96,53,0.07) 0%, transparent 70%)",
      }} />
      
      <div style={{
        maxWidth: 1280,
        margin: "0 auto",
        padding: isMobile ? "0 16px" : "0 56px",
        position: "relative",
        zIndex: 1,
      }}>
        {/* Заголовок */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <Link to="/" style={{
            fontFamily: "'Jost', sans-serif",
            fontSize: 12,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            padding: "10px 24px",
            background: "transparent",
            color: "var(--brown-mid)",
            border: "1px solid var(--parchment)",
            borderRadius: 2,
            cursor: "pointer",
            textDecoration: "none",
            display: "inline-block",
            marginBottom: 16,
          }}>← На главную</Link>
          
          <h1 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: "clamp(32px, 4vw, 48px)",
            fontWeight: 700,
            color: "var(--brown-dark)",
            lineHeight: 1.15,
            marginBottom: 8,
          }}>
            Анализ позиции
          </h1>
          
          <div style={{
            fontFamily: "'Jost', sans-serif",
            fontSize: 14,
            color: "var(--ink-muted)",
            maxWidth: 500,
            margin: "0 auto",
          }}>
            Двигайте фигуры для анализа. Stockfish оценит позицию и покажет лучшие ходы.
          </div>
        </div>

        {/* Игровая зона */}
        <div style={{
          display: "flex",
          justifyContent: "center",
          alignItems: isMobile ? "center" : "flex-start",
          gap: isMobile ? 24 : 40,
          flexDirection: isMobile ? "column" : "row",
          maxWidth: 1100,
          margin: "0 auto",
        }}>
          {/* Доска + бар оценки */}
          <div style={{
            display: "flex",
            gap: 12,
            alignItems: "stretch",
            order: isMobile ? 0 : 0,
          }}>
            {/* Вертикальный бар оценки (как на Lichess) */}
            <div style={{
              width: 24,
              background: "var(--cream-deep)",
              border: "1px solid var(--parchment)",
              borderRadius: 4,
              overflow: "hidden",
              position: "relative",
              display: "flex",
              flexDirection: "column",
            }}>
              {/* Белая часть (преимущество белых) */}
              <div style={{
                flex: advantagePercent,
                background: "#fff",
                transition: "flex 0.5s ease",
                minHeight: evaluation?.mate > 0 ? "100%" : "0%",
              }} />
              
              {/* Чёрная часть (преимущество чёрных) */}
              <div style={{
                flex: 100 - advantagePercent,
                background: "#2A1806",
                transition: "flex 0.5s ease",
                minHeight: evaluation?.mate < 0 ? "100%" : "0%",
              }} />
              
              {/* Текст оценки по центру */}
              <div style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                fontFamily: "'Playfair Display', serif",
                fontSize: 11,
                fontWeight: 700,
                color: advantagePercent > 50 ? "var(--brown-dark)" : "var(--cream)",
                zIndex: 10,
                whiteSpace: "nowrap",
              }}>
                {displayEvaluation}
              </div>
            </div>

            {/* Доска */}
            <div style={{
              border: "2.5px solid var(--gold)",
              borderRadius: 2,
              boxShadow: "0 28px 80px rgba(26,8,0,0.32)",
              overflow: "hidden",
              background: "var(--cream-deep)",
              padding: 2,
            }}>
              <Chessboard options={chessboardOptions} />
            </div>
          </div>

          {/* Правая панель */}
          <div style={{
            width: isMobile ? "100%" : 320,
            maxWidth: isMobile ? 400 : 320,
            background: "var(--cream-deep)",
            border: "1px solid var(--parchment)",
            borderRadius: 4,
            padding: isMobile ? 16 : 24,
            display: "flex",
            flexDirection: "column",
            gap: 20,
            boxShadow: "0 12px 40px rgba(20,8,0,0.08)",
          }}>
            {/* Статус двигателя */}
            <div>
              <div style={{
                fontFamily: "'Jost', sans-serif",
                fontSize: 11,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--gold)",
                marginBottom: 8,
              }}>
                Stockfish
              </div>
              <div style={{
                padding: "12px 16px",
                background: engineLoaded ? "var(--brown-dark)" : "var(--parchment)",
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}>
                <div style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: engineLoaded ? "#4ADE80" : "#F59E0B",
                  animation: engineLoaded ? "none" : "shimmerPulse 1.5s infinite",
                }} />
                <span style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: 12,
                  color: engineLoaded ? "var(--cream)" : "var(--brown-dark)",
                }}>
                  {engineLoaded ? "Готов к анализу" : "Загрузка движка..."}
                </span>
              </div>
            </div>

            {/* Оценка позиции */}
            <div>
              <div style={{
                fontFamily: "'Jost', sans-serif",
                fontSize: 11,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--gold)",
                marginBottom: 8,
              }}>
                Оценка
              </div>
              <div style={{
                padding: "16px",
                background: "var(--cream)",
                border: "1px solid var(--parchment)",
                borderRadius: 2,
                textAlign: "center",
              }}>
                <div style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 32,
                  fontWeight: 700,
                  color: evaluation?.score > 0 
                    ? "#2A1806" 
                    : evaluation?.score < 0 
                    ? "var(--gold)" 
                    : "var(--ink-muted)",
                  lineHeight: 1,
                  marginBottom: 4,
                }}>
                  {displayEvaluation}
                </div>
                <div style={{
                  fontFamily: "'Jost', sans-serif",
                  fontSize: 11,
                  color: "var(--ink-muted)",
                }}>
                  {evaluation != null && evaluation.mate !== null
                    ? `Мат в ${Math.abs(evaluation.mate)}`
                    : evaluation != null
                    ? `${evaluation.score > 0 ? "Преимущество белых" : evaluation.score < 0 ? "Преимущество чёрных" : "Равная позиция"}`
                    : "Анализ..."}
                </div>
              </div>
            </div>

            {/* Лучший ход */}
            <div>
              <div style={{
                fontFamily: "'Jost', sans-serif",
                fontSize: 11,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--gold)",
                marginBottom: 8,
              }}>
                Лучший ход
              </div>
              <div style={{
                padding: "14px 16px",
                background: "var(--cream)",
                border: "1px solid var(--parchment)",
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}>
                <span style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 20,
                  fontWeight: 600,
                  color: "var(--brown-dark)",
                  letterSpacing: "0.05em",
                }}>
                  {bestMove || "—"}
                </span>
                {bestMove && (
                  <span style={{
                    fontFamily: "'Jost', sans-serif",
                    fontSize: 10,
                    color: "var(--gold)",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                  }}>
                    Рекомендация
                  </span>
                )}
              </div>
            </div>

            {/* История ходов */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
              <div style={{
                fontFamily: "'Jost', sans-serif",
                fontSize: 11,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--gold)",
                marginBottom: 8,
              }}>
                Ходы
              </div>
              <div style={{
                flex: 1,
                background: "white",
                border: "1px solid var(--parchment)",
                maxHeight: 260,
                overflowY: "auto",
              }}>
                {moveLog.length === 0 ? (
                  <div style={{
                    fontFamily: "'Jost', sans-serif",
                    fontSize: 12,
                    color: "var(--ink-muted)",
                    fontStyle: "italic",
                    textAlign: "center",
                    padding: 16,
                  }}>
                    Сделайте ход для анализа
                  </div>
                ) : (
                  movePairs.map(({ num, white, black }) => (
                    <div
                      key={num}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        borderBottom: "1px solid rgba(217,202,168,0.25)",
                        fontSize: 14,
                        fontFamily: "'Playfair Display', serif",
                        lineHeight: 1.6,
                      }}
                    >
                      <span style={{
                        width: 28,
                        textAlign: "right",
                        padding: "4px 6px 4px 10px",
                        color: "var(--ink-muted)",
                        fontFamily: "'Jost', sans-serif",
                        fontSize: 11,
                        userSelect: "none",
                      }}>
                        {num}.
                      </span>
                      <span
                        onClick={() => navigateToMove(white.idx)}
                        style={{
                          flex: 1,
                          padding: "4px 8px",
                          cursor: "pointer",
                          background: cursorIdx === white.idx ? "var(--gold)" : "transparent",
                          color: "var(--brown-dark)",
                          fontWeight: cursorIdx === white.idx ? 700 : 400,
                          transition: "background 0.1s",
                        }}
                        onMouseEnter={e => { if (cursorIdx !== white.idx) e.currentTarget.style.background = "#ede3ce"; }}
                        onMouseLeave={e => { if (cursorIdx !== white.idx) e.currentTarget.style.background = "transparent"; }}
                      >
                        {white.san}
                      </span>
                      <span
                        onClick={() => black && navigateToMove(black.idx)}
                        style={{
                          flex: 1,
                          padding: "4px 8px",
                          cursor: black ? "pointer" : "default",
                          background: cursorIdx === black?.idx ? "var(--gold)" : "transparent",
                          color: "var(--brown-dark)",
                          fontWeight: cursorIdx === black?.idx ? 700 : 400,
                          transition: "background 0.1s",
                        }}
                        onMouseEnter={e => { if (cursorIdx !== black?.idx && black) e.currentTarget.style.background = "#ede3ce"; }}
                        onMouseLeave={e => { if (cursorIdx !== black?.idx && black) e.currentTarget.style.background = "transparent"; }}
                      >
                        {black ? black.san : ""}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Кнопки управления */}
            <div style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
            }}>
              <button
                onClick={resetPosition}
                style={{
                  flex: 1,
                  minWidth: 100,
                  fontFamily: "'Jost', sans-serif",
                  fontSize: 11,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  padding: "12px 16px",
                  background: "var(--brown-dark)",
                  color: "var(--cream)",
                  border: "1px solid var(--brown-dark)",
                  borderRadius: 2,
                  cursor: "pointer",
                  transition: "all 0.25s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--gold)";
                  e.currentTarget.style.borderColor = "var(--gold)";
                  e.currentTarget.style.color = "var(--brown-dark)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "var(--brown-dark)";
                  e.currentTarget.style.borderColor = "var(--brown-dark)";
                  e.currentTarget.style.color = "var(--cream)";
                }}
              >
                Новая позиция
              </button>
              
              <button
                onClick={undoMove}
                style={{
                  flex: 1,
                  minWidth: 100,
                  fontFamily: "'Jost', sans-serif",
                  fontSize: 11,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  padding: "12px 16px",
                  background: "transparent",
                  color: "var(--brown-mid)",
                  border: "1px solid var(--parchment)",
                  borderRadius: 2,
                  cursor: "pointer",
                  transition: "all 0.25s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "var(--gold)";
                  e.currentTarget.style.color = "var(--gold)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--parchment)";
                  e.currentTarget.style.color = "var(--brown-mid)";
                }}
              >
                Отменить ход
              </button>
              
              <button
                onClick={flipBoard}
                style={{
                  flex: 1,
                  minWidth: 100,
                  fontFamily: "'Jost', sans-serif",
                  fontSize: 11,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  padding: "12px 16px",
                  background: "transparent",
                  color: "var(--brown-mid)",
                  border: "1px solid var(--parchment)",
                  borderRadius: 2,
                  cursor: "pointer",
                  transition: "all 0.25s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "var(--gold)";
                  e.currentTarget.style.color = "var(--gold)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--parchment)";
                  e.currentTarget.style.color = "var(--brown-mid)";
                }}
              >
                ⟲ Перевернуть
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
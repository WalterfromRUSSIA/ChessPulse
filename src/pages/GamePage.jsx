import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { useSearchParams, useLocation, Link } from "react-router-dom";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { buildMoveHintSquareStyles } from "../chessMoveHints";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import useMobile from "../useMobile";

export default function GamePage() {
  const { socket, connected } = useSocket();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  // РЕЖИМ И КОНТРОЛЬ ВРЕМЕНИ

  const rawTimeControl = searchParams.get("time") || "10+0";
  const mode = searchParams.get("mode") || "pvp";
  const roomId = searchParams.get("room") || null;
  const myColor = searchParams.get("color") || "white";

  // Извлекаем только числа
  const timeMatch = rawTimeControl.match(/(\d+)\s*\+\s*(\d+)/);

  const baseMinutes = timeMatch ? Number(timeMatch[1]) : 10;
  const increment = timeMatch ? Number(timeMatch[2]) : 0;

  const timeControl = `${baseMinutes}+${increment}`;

  // ТАЙМЕРЫ

  const initialSeconds = Number(baseMinutes) * 60;

  const [whiteTime, setWhiteTime] = useState(initialSeconds);
  const [blackTime, setBlackTime] = useState(initialSeconds);

  const [isRunning, setIsRunning] = useState(false);

  // ИГРА

  const [game, setGame] = useState(() => new Chess());

  const gameRef = useRef(game);
  useEffect(() => { gameRef.current = game; }, [game]);

  const [moveLog, setMoveLog] = useState([]);

  const [moveFromSquare, setMoveFromSquare] = useState(null);

  const [reviewingIdx, setReviewingIdx] = useState(-1);
  const [reviewGame, setReviewGame] = useState(null);

  const allMoves = moveLog;
  const isReviewing = reviewingIdx !== -1;
  const displayGame = isReviewing ? reviewGame : game;
  const displayFen = displayGame.fen();
  const cursorIdx = isReviewing ? reviewingIdx : allMoves.length - 1;

  // ONLINE-СОСТОЯНИЕ

  const [opponentName, setOpponentName] = useState(location.state?.opponentName || "");
  const [drawOffered, setDrawOffered] = useState(false);
  const [drawPending, setDrawPending] = useState(false);
  const [opponentDisconnected, setOpponentDisconnected] = useState(false);
  const [gameOverInfo, setGameOverInfo] = useState(null);
  const [timerStarted, setTimerStarted] = useState(false);

  useEffect(() => {
    setMoveFromSquare(null);
  }, [displayFen]);

  // STOCKFISH

  const workerRef = useRef(null);

  const [stockfishReady, setStockfishReady] = useState(false);

  const [isAiThinking, setIsAiThinking] = useState(false);

  const [engineError, setEngineError] = useState(null);

  const { isMobile } = useMobile();

  // =========================
  // ИНИЦИАЛИЗАЦИЯ STOCKFISH
  // =========================

  useEffect(() => {
    if (mode !== "ai") return;

    if (workerRef.current) return;

    try {
      workerRef.current = new Worker("/stockfish-18-lite.js");

      workerRef.current.onmessage = (e) => {
        const raw = typeof e.data === "string" ? e.data : String(e.data);
        for (const part of raw.split(/\r?\n/)) {
          const line = part.trim();
          if (!line) continue;

          if (line === "readyok") {
            setStockfishReady(true);
            setEngineError(null);
          }

          if (line.startsWith("bestmove")) {
            const uci = line.split(" ")[1];

            if (uci && uci !== "(none)") {
              const sfGame = new Chess(gameRef.current.fen());
              const result = sfGame.move({
                from: uci.slice(0, 2),
                to: uci.slice(2, 4),
                promotion: "q",
              });

              if (result) {
                setGame(sfGame);
                setMoveLog(prev => [...prev, result.san]);
                setBlackTime((prev) => prev + increment);
                setIsAiThinking(false);
              }
            }
          }
        }
      };

      workerRef.current.postMessage("uci");
      workerRef.current.postMessage("isready");
    } catch (error) {
      console.error(error);

      setEngineError(
        "Ошибка загрузки Stockfish. Проверьте наличие stockfish-18-lite.js в папке public"
      );
    }

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, [mode, increment]);

  // =========================
  // СЛУШАТЕЛИ ONLINE-СОКЕТА
  // =========================

  useEffect(() => {
    if (mode !== "online" || !socket) return;

    // Запрос состояния при монтировании (если страница была перезагружена)
    socket.emit("reconnect_game", { roomId });

    const onGameState = ({ whitePlayer, blackPlayer, color, fen, whiteTime: wt, blackTime: bt, moveHistory, status, isCheck, isGameOver, gameOver }) => {
      const opponent = whitePlayer?.id === user?.id ? blackPlayer : whitePlayer;
      if (opponent?.username) setOpponentName(opponent.username);
      if (fen) setGame(new Chess(fen));
      if (moveHistory) setMoveLog(moveHistory);
      if (wt !== undefined) setWhiteTime(wt);
      if (bt !== undefined) setBlackTime(bt);
      if (status === "over") setIsRunning(false);
    };

    const onMoveMade = ({ move, fen, whiteTime: wt, blackTime: bt, moveHistory, isCheck, gameOver }) => {
      setGame(new Chess(fen));
      setMoveLog(moveHistory);
      setWhiteTime(wt);
      setBlackTime(bt);
      setIsRunning(true);
      setMoveFromSquare(null);
      if (gameOver) {
        setGameOverInfo(gameOver);
        setIsRunning(false);
      }
    };

    const onTimerSync = ({ whiteTime: wt, blackTime: bt }) => {
      setWhiteTime(wt);
      setBlackTime(bt);
    };

    const onGameOver = (info) => {
      setGameOverInfo(info);
      setIsRunning(false);
    };

    const onDrawOffered = () => {
      setDrawOffered(true);
    };

    const onDrawDeclined = () => {
      setDrawPending(false);
    };

    const onOpponentDisconnected = () => {
      setOpponentDisconnected(true);
    };

    const onOpponentReconnected = () => {
      setOpponentDisconnected(false);
    };

    const onGameRestarted = ({ fen, whiteTime: wt, blackTime: bt }) => {
      setGame(new Chess(fen));
      setMoveLog([]);
      setWhiteTime(wt);
      setBlackTime(bt);
      setIsRunning(false);
      setGameOverInfo(null);
      setDrawOffered(false);
      setDrawPending(false);
      setMoveFromSquare(null);
      setReviewingIdx(-1);
      setReviewGame(null);
    };

    socket.on("game_state", onGameState);
    socket.on("move_made", onMoveMade);
    socket.on("timer_sync", onTimerSync);
    socket.on("game_over", onGameOver);
    socket.on("draw_offered", onDrawOffered);
    socket.on("draw_declined", onDrawDeclined);
    socket.on("opponent_disconnected", onOpponentDisconnected);
    socket.on("opponent_reconnected", onOpponentReconnected);
    socket.on("game_restarted", onGameRestarted);

    return () => {
      socket.off("game_state", onGameState);
      socket.off("move_made", onMoveMade);
      socket.off("timer_sync", onTimerSync);
      socket.off("game_over", onGameOver);
      socket.off("draw_offered", onDrawOffered);
      socket.off("draw_declined", onDrawDeclined);
      socket.off("opponent_disconnected", onOpponentDisconnected);
      socket.off("opponent_reconnected", onOpponentReconnected);
      socket.off("game_restarted", onGameRestarted);
    };
  }, [mode, socket, roomId, user?.id]);

  // =========================
  // ТАЙМЕР
  // =========================

  useEffect(() => {
    if (mode === "online") return;
    if (!isRunning || isReviewing) return;

    if (game.isGameOver()) return;

    if (whiteTime <= 0 || blackTime <= 0) return;

    const interval = setInterval(() => {
      if (game.turn() === "w") {
        setWhiteTime((prev) => Math.max(prev - 1, 0));
      } else {
        setBlackTime((prev) => Math.max(prev - 1, 0));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    mode,
    isRunning,
    isReviewing,
    game,
    whiteTime,
    blackTime,
  ]);

  // =========================
  // СТАТУС ИГРЫ
  // =========================

  const gameStatus = useMemo(() => {
    if (mode === "online" && gameOverInfo) {
      if (gameOverInfo.reason === "checkmate") {
        const winner = gameOverInfo.winner === "white" ? "Белые" : "Чёрные";
        return `${winner} победили (мат)`;
      }
      if (gameOverInfo.reason === "stalemate") return "Пат";
      if (gameOverInfo.reason === "draw" || gameOverInfo.reason === "draw_agreed") return "Ничья";
      if (gameOverInfo.reason === "resign") {
        const resigned = gameOverInfo.by === "white" ? "Белые" : "Чёрные";
        return `${resigned} сдались`;
      }
      if (gameOverInfo.reason === "timeout") {
        const winner = gameOverInfo.winner === "white" ? "Белые" : "Чёрные";
        return `${winner} победили по времени`;
      }
      if (gameOverInfo.reason === "disconnect") {
        const winner = gameOverInfo.winner === "white" ? "Белые" : "Чёрные";
        return `${winner} победили (отключение соперника)`;
      }
      return "Игра окончена";
    }

    if (whiteTime <= 0) {
      return "Белые проиграли по времени";
    }

    if (blackTime <= 0) {
      return "Чёрные проиграли по времени";
    }

    if (game.isCheckmate()) {
      return game.turn() === "w"
        ? "Чёрные победили (мат)"
        : "Белые победили (мат)";
    }

    if (game.isStalemate()) {
      return "Пат";
    }

    if (game.isDraw()) {
      return "Ничья";
    }

    if (game.isCheck()) {
      return game.turn() === "w"
        ? "Шах белым"
        : "Шах чёрным";
    }

    return "";
  }, [game, whiteTime, blackTime, mode, gameOverInfo]);

  // =========================
  // ФОРМАТ ВРЕМЕНИ
  // =========================

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);

    const secs = seconds % 60;

    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // =========================
  // ХОД ФИГУРЫ
  // =========================

  const onDrop = useCallback(
    (sourceSquare, targetSquare) => {
      if (isAiThinking || isReviewing) return false;

      // Online: проверяем, что ход нашего цвета и отправляем на сервер
      if (mode === "online") {
        const turnColor = game.turn() === "w" ? "white" : "black";
        if (turnColor !== myColor) return false;
        if (gameOverInfo) return false;

        // Валидируем ход локально
        const gameCopy = new Chess(game.fen());
        const move = gameCopy.move({
          from: sourceSquare,
          to: targetSquare,
          promotion: "q",
        });
        if (!move) return false;

        // Отправляем на сервер
        socket.emit("make_move", { roomId, move: { from: sourceSquare, to: targetSquare, promotion: "q" } });
        return true;
      }

      try {
        const gameCopy = new Chess(game.fen());

        const move = gameCopy.move({
          from: sourceSquare,
          to: targetSquare,
          promotion: "q",
        });

        // Нелегальный ход
        if (!move) {
          return false;
        }

        // Инкремент
        if (game.turn() === "w") {
          setWhiteTime((prev) => prev + increment);
        } else {
          setBlackTime((prev) => prev + increment);
        }

        // Обновляем игру
        setGame(gameCopy);
        setMoveLog(prev => [...prev, move.san]);

        // Старт часов
        if (!isRunning) {
          setIsRunning(true);
        }

        // Ход компьютера
        if (
          mode === "ai" &&
          gameCopy.turn() === "b" &&
          stockfishReady &&
          workerRef.current
        ) {
          setIsAiThinking(true);

          workerRef.current.postMessage(
            `position fen ${gameCopy.fen()}`
          );

          workerRef.current.postMessage("go depth 10");
        }

        return true;
      } catch (error) {
        console.error(error);

        return false;
      }
    },
    [
      game,
      increment,
      isRunning,
      mode,
      stockfishReady,
      isAiThinking,
      isReviewing,
      myColor,
      gameOverInfo,
      socket,
      roomId,
    ]
  );

  const onSquareClick = useCallback(
    ({ square }) => {
      if (isAiThinking || displayGame.isGameOver() || isReviewing) return;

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
    [displayGame, moveFromSquare, isAiThinking, isReviewing, onDrop]
  );

  // =========================
  // НОВАЯ ИГРА
  // =========================

  const resetGame = useCallback(() => {
    if (mode === "online" && socket && roomId) {
      socket.emit("rematch", { roomId });
      return;
    }
    setGame(new Chess());
    setMoveLog([]);
    setWhiteTime(initialSeconds);
    setBlackTime(initialSeconds);
    setIsRunning(false);
    setIsAiThinking(false);
    setMoveFromSquare(null);
    setReviewingIdx(-1);
    setReviewGame(null);
    setGameOverInfo(null);
    setDrawOffered(false);
    setDrawPending(false);
  }, [initialSeconds, mode, socket, roomId]);

  // =========================
  // ОТМЕНА ХОДА
  // =========================

  const undoMove = useCallback(() => {
    if (mode === "online") return;
    if (isAiThinking || isReviewing) return;

    if (moveLog.length === 0) return;

    // AI режим = откат 2 ходов
    const undoCount =
      mode === "ai" && moveLog.length >= 2
        ? 2
        : 1;

    const gameCopy = new Chess();
    for (let i = 0; i < moveLog.length - undoCount; i++) {
      gameCopy.move(moveLog[i]);
    }

    setMoveLog(prev => prev.slice(0, prev.length - undoCount));
    setGame(gameCopy);
  }, [moveLog, mode, isAiThinking, isReviewing]);

  // =========================
  // НАВИГАЦИЯ ПО ХОДАМ
  // =========================

  const goToMove = useCallback((moveIdx) => {
    const g = new Chess();
    for (let i = 0; i <= moveIdx; i++) g.move(moveLog[i]);
    setReviewGame(g);
    setReviewingIdx(moveIdx);
    setMoveFromSquare(null);
  }, [moveLog]);

  const backToLatest = useCallback(() => {
    setReviewingIdx(-1);
    setReviewGame(null);
    setMoveFromSquare(null);
  }, []);

  // =========================
  // ИСТОРИЯ ХОДОВ
  // =========================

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

  const boardPixelWidth =
    typeof window !== "undefined" && window.innerWidth < 700
      ? window.innerWidth - 32
      : 600;

  const moveHintSquareStyles = useMemo(
    () =>
      displayGame.isGameOver() || isAiThinking || isReviewing
        ? {}
        : buildMoveHintSquareStyles(displayGame, moveFromSquare),
    [displayGame, moveFromSquare, isAiThinking, isReviewing]
  );

  // react-chessboard v5: единственный проп — options (плоские пропы игнорируются)
  const chessboardOptions = useMemo(
    () => ({
      id: "ChessBoard",
      position: displayFen,
      boardOrientation: mode === "online" ? myColor : "white",
      animationDurationInMs: 200,
      allowDragging: !displayGame.isGameOver() && !isAiThinking && !isReviewing && !(mode === "online" && gameOverInfo === null && game.turn() !== (myColor === "white" ? "w" : "b")),
      boardStyle: {
        width: boardPixelWidth,
        maxWidth: "100%",
      },
      darkSquareStyle: { backgroundColor: "#9B6B3A" },
      lightSquareStyle: { backgroundColor: "#EED9A8" },
      dropSquareStyle: {
        boxShadow: "inset 0 0 0 4px #D4A017",
      },
      squareStyles: moveHintSquareStyles,
      onSquareClick,
      onPieceDrop: ({ sourceSquare, targetSquare }) => {
        if (!targetSquare) return false;
        const ok = onDrop(sourceSquare, targetSquare);
        if (ok) setMoveFromSquare(null);
        return ok;
      },
    }),
    [
      displayFen,
      displayGame,
      isAiThinking,
      isReviewing,
      onDrop,
      boardPixelWidth,
      moveHintSquareStyles,
      onSquareClick,
    ]
  );

  // =========================
  // UI
  // =========================

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--cream)",
        paddingTop: isMobile ? 80 : 100,
        paddingBottom: isMobile ? 60 : 80,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          backgroundImage:
            "radial-gradient(ellipse 75% 65% at 68% 52%, rgba(140,96,53,0.07) 0%, transparent 70%)",
        }}
      />

      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: isMobile ? "0 16px" : "0 56px",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* HEADER */}
        <div
          style={{
            textAlign: "center",
            marginBottom: 40,
          }}
        >
          <Link
            to={mode === "online" ? "/online-lobby" : "/game-menu"}
            style={{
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
            }}
          >
            ← Назад
          </Link>

          <h1
            style={{
              fontFamily:
                "'Playfair Display', serif",
              fontSize:
                "clamp(32px, 4vw, 48px)",
              fontWeight: 700,
              color: "var(--brown-dark)",
            }}
          >
            {mode === "online" ? `Онлайн • ${timeControl}` : `Партия ${timeControl}`}
          </h1>

          {mode === "online" && opponentName && (
            <div style={{ marginTop: 8, fontFamily: "'Jost', sans-serif", fontSize: 13, color: "var(--ink-light)", letterSpacing: "0.05em" }}>
              vs <span style={{ fontWeight: 500 }}>{opponentName}</span>
            </div>
          )}

          {mode === "online" && !gameOverInfo && !opponentDisconnected && (
            <div style={{ marginTop: 6, fontFamily: "'Cormorant Garamond', serif", fontSize: 15, fontStyle: "italic", color: "var(--gold)" }}>
              {game.turn() === (myColor === "white" ? "w" : "b") ? "Ваш ход" : "Ход соперника"}
            </div>
          )}

          {mode !== "online" && (
            <div
              style={{
                marginTop: 12,
                display: "flex",
                justifyContent: "center",
                gap: 12,
              }}
            >
              <Link
                to={`?time=${encodeURIComponent(timeControl)}&mode=pvp`}
                style={{
                  padding: "8px 14px",
                  textDecoration: "none",
                  background:
                    mode === "pvp"
                      ? "var(--brown-dark)"
                      : "transparent",
                  color:
                    mode === "pvp"
                      ? "white"
                      : "var(--brown-dark)",
                  border:
                    "1px solid var(--parchment)",
                  borderRadius: 4,
                  fontSize: 12,
                }}
              >
                Игрок vs Игрок
              </Link>

              <Link
                to={`?time=${encodeURIComponent(timeControl)}&mode=ai`}
                style={{
                  padding: "8px 14px",
                  textDecoration: "none",
                  background:
                    mode === "ai"
                      ? "var(--brown-dark)"
                      : "transparent",
                  color:
                    mode === "ai"
                      ? "white"
                      : "var(--brown-dark)",
                  border:
                    "1px solid var(--parchment)",
                  borderRadius: 4,
                  fontSize: 12,
                }}
              >
                🤖 Компьютер
              </Link>
            </div>
          )}

          {engineError && (
            <div
              style={{
                color: "red",
                marginTop: 12,
              }}
            >
              {engineError}
            </div>
          )}

          {gameStatus && (
            <div
              style={{
                marginTop: 14,
                fontSize: 14,
                color: "var(--gold)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              {gameStatus}
            </div>
          )}
        </div>

        {/* GAME AREA */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: isMobile ? 20 : 40,
            flexDirection: isMobile ? "column" : "row",
            alignItems: isMobile ? "center" : "flex-start",
          }}
        >
          {/* BOARD */}
          <div
            style={{
              width: isMobile ? "100%" : 600,
              maxWidth: isMobile ? "100%" : 600,
            }}
          >
            <div
              style={{
                position: "relative",
                border:
                  "2px solid var(--gold)",
                overflow: "hidden",
              }}
            >
              {isAiThinking && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 20,
                    background:
                      "rgba(0,0,0,0.35)",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    color: "white",
                    fontSize: 18,
                    backdropFilter: "blur(2px)",
                  }}
                >
                  🤖 Компьютер думает...
                </div>
              )}

              {opponentDisconnected && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 20,
                    background:
                      "rgba(0,0,0,0.40)",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    color: "var(--gold)",
                    fontSize: 15,
                    fontFamily: "'Jost', sans-serif",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    backdropFilter: "blur(2px)",
                  }}
                >
                  Соперник отключился.<br />Ожидание переподключения...
                </div>
              )}

              <Chessboard options={chessboardOptions} />
            </div>

            {/* BUTTONS */}
            <div
              style={{
                marginTop: 20,
                display: "flex",
                gap: 12,
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              <button
                onClick={resetGame}
                style={{
                  padding: "12px 24px",
                  cursor: "pointer",
                  fontFamily: "'Jost', sans-serif",
                  fontSize: 12,
                }}
              >
                {mode === "online" ? "Новый матч" : "Новая партия"}
              </button>

              {mode !== "online" && (
                <button
                  onClick={undoMove}
                  style={{
                    padding: "12px 24px",
                    cursor: "pointer",
                    fontFamily: "'Jost', sans-serif",
                    fontSize: 12,
                  }}
                >
                  Отменить ход
                </button>
              )}

              {mode === "online" && !gameOverInfo && (
                <>
                  <button
                    onClick={() => {
                      if (socket && roomId) {
                        socket.emit("resign", { roomId });
                      }
                    }}
                    style={{
                      padding: "12px 24px",
                      cursor: "pointer",
                      fontFamily: "'Jost', sans-serif",
                      fontSize: 12,
                      background: "#6b2e2e",
                      color: "var(--cream)",
                      border: "none",
                      borderRadius: 2,
                    }}
                  >
                    Сдаться
                  </button>
                  <button
                    onClick={() => {
                      if (socket && roomId && !drawPending) {
                        setDrawPending(true);
                        socket.emit("draw_offer", { roomId });
                      }
                    }}
                    style={{
                      padding: "12px 24px",
                      cursor: drawPending ? "not-allowed" : "pointer",
                      fontFamily: "'Jost', sans-serif",
                      fontSize: 12,
                      background: drawPending ? "var(--parchment)" : "transparent",
                      border: "1px solid var(--parchment)",
                      borderRadius: 2,
                    }}
                  >
                    {drawPending ? "Ничья предложена" : "Ничья"}
                  </button>
                </>
              )}
            </div>

            {drawOffered && !gameOverInfo && (
              <div
                style={{
                  marginTop: 12,
                  padding: "14px 20px",
                  background: "rgba(196,152,79,0.1)",
                  border: "1px solid var(--gold)",
                  borderRadius: 4,
                  textAlign: "center",
                }}
              >
                <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 12.5, color: "var(--brown-dark)", marginRight: 16 }}>
                  Соперник предлагает ничью
                </span>
                <button
                  onClick={() => {
                    if (socket && roomId) {
                      socket.emit("draw_respond", { roomId, accept: true });
                      setDrawOffered(false);
                    }
                  }}
                  style={{
                    padding: "8px 18px", marginRight: 8, cursor: "pointer",
                    fontFamily: "'Jost', sans-serif", fontSize: 11, letterSpacing: "0.08em",
                    background: "var(--brown-dark)", color: "var(--cream)", border: "none", borderRadius: 2,
                  }}
                >
                  Принять
                </button>
                <button
                  onClick={() => {
                    if (socket && roomId) {
                      socket.emit("draw_respond", { roomId, accept: false });
                      setDrawOffered(false);
                    }
                  }}
                  style={{
                    padding: "8px 18px", cursor: "pointer",
                    fontFamily: "'Jost', sans-serif", fontSize: 11, letterSpacing: "0.08em",
                    background: "transparent", color: "var(--brown-dark)", border: "1px solid var(--parchment)", borderRadius: 2,
                  }}
                >
                  Отклонить
                </button>
              </div>
            )}
          </div>

          {/* SIDEBAR */}
          <div
            style={{
              width: isMobile ? "100%" : 300,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              maxWidth: isMobile ? 400 : 300,
            }}
          >
            {/* CLOCKS */}
            <div
              style={{
                background: "var(--cream-deep)",
                border: "1px solid var(--parchment)",
                padding: 20,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: "0.15em",
                  fontFamily: "'Jost', sans-serif",
                  color: "var(--gold)",
                  marginBottom: 14,
                }}
              >
                Контроль времени
              </div>

              <div
                style={{
                  padding: "10px 14px",
                  marginBottom: 8,
                  border: "1px solid var(--parchment)",
                  background: "white",
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 16,
                  display: "flex",
                  justifyContent: "space-between",
                  color: game.turn() === "w" && !isReviewing ? "var(--brown-dark)" : "var(--ink-muted)",
                  borderLeft: game.turn() === "w" && !isReviewing ? "3px solid var(--gold)" : "1px solid var(--parchment)",
                }}
              >
                <span>♔ {mode === "online" ? (myColor === "white" ? "Вы" : (opponentName || "Белые")) : "Белые"}</span>
                <span style={{ fontWeight: 700 }}>{formatTime(whiteTime)}</span>
              </div>

              <div
                style={{
                  padding: "10px 14px",
                  border: "1px solid var(--parchment)",
                  background: "white",
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 16,
                  display: "flex",
                  justifyContent: "space-between",
                  color: game.turn() === "b" && !isReviewing ? "var(--brown-dark)" : "var(--ink-muted)",
                  borderLeft: game.turn() === "b" && !isReviewing ? "3px solid var(--gold)" : "1px solid var(--parchment)",
                }}
              >
                <span>♚ {mode === "online" ? (myColor === "black" ? "Вы" : (opponentName || "Чёрные")) : `Чёрные${mode === "ai" ? " 🤖" : ""}`}</span>
                <span style={{ fontWeight: 700 }}>{formatTime(blackTime)}</span>
              </div>
            </div>

            {/* MOVES */}
            <div
              style={{
                background: "var(--cream-deep)",
                border: "1px solid var(--parchment)",
                padding: 20,
                flex: 1,
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: "0.15em",
                  fontFamily: "'Jost', sans-serif",
                  color: "var(--gold)",
                  marginBottom: 12,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>История ходов</span>
                {isReviewing && reviewingIdx < allMoves.length - 1 && (
                  <button
                    onClick={backToLatest}
                    style={{
                      fontFamily: "'Jost', sans-serif",
                      fontSize: 10,
                      padding: "4px 10px",
                      background: "var(--gold)",
                      color: "var(--brown-dark)",
                      border: "none",
                      borderRadius: 3,
                      cursor: "pointer",
                    }}
                  >
                    ↩ К текущей
                  </button>
                )}
              </div>

              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  maxHeight: 340,
                  background: "white",
                  border: "1px solid var(--parchment)",
                }}
              >
                {movePairs.length === 0 ? (
                  <div
                    style={{
                      fontFamily: "'Jost', sans-serif",
                      fontSize: 12,
                      color: "var(--ink-muted)",
                      fontStyle: "italic",
                      textAlign: "center",
                      padding: 16,
                    }}
                  >
                    Ходы появятся после первого хода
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
                      <span
                        style={{
                          width: 28,
                          textAlign: "right",
                          padding: "4px 6px 4px 10px",
                          color: "var(--ink-muted)",
                          fontFamily: "'Jost', sans-serif",
                          fontSize: 11,
                          userSelect: "none",
                        }}
                      >
                        {num}.
                      </span>
                      <span
                        onClick={() => goToMove(white.idx)}
                        style={{
                          flex: 1,
                          padding: "4px 8px",
                          cursor: "pointer",
                          background: cursorIdx === white.idx ? "var(--gold)" : "transparent",
                          color: cursorIdx === white.idx ? "var(--brown-dark)" : "var(--brown-dark)",
                          fontWeight: cursorIdx === white.idx ? 700 : 400,
                          transition: "background 0.1s",
                        }}
                        onMouseEnter={(e) => {
                          if (cursorIdx !== white.idx)
                            e.currentTarget.style.background = "#ede3ce";
                        }}
                        onMouseLeave={(e) => {
                          if (cursorIdx !== white.idx)
                            e.currentTarget.style.background = "transparent";
                        }}
                      >
                        {white.san}
                      </span>
                      <span
                        onClick={() => black && goToMove(black.idx)}
                        style={{
                          flex: 1,
                          padding: "4px 8px",
                          cursor: black ? "pointer" : "default",
                          background: cursorIdx === black?.idx ? "var(--gold)" : "transparent",
                          color: cursorIdx === black?.idx ? "var(--brown-dark)" : "var(--brown-dark)",
                          fontWeight: cursorIdx === black?.idx ? 700 : 400,
                          transition: "background 0.1s",
                        }}
                        onMouseEnter={(e) => {
                          if (cursorIdx !== black?.idx && black)
                            e.currentTarget.style.background = "#ede3ce";
                        }}
                        onMouseLeave={(e) => {
                          if (cursorIdx !== black?.idx && black)
                            e.currentTarget.style.background = "transparent";
                        }}
                      >
                        {black ? black.san : ""}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
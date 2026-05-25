import { useState, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import useMobile from "../useMobile";

const TIME_CONTROLS = [
  { time: "1+0", label: "Пуля", icon: "⚡" },
  { time: "2+1", label: "Пуля", icon: "⚡" },
  { time: "3+0", label: "Блиц", icon: "🔥" },
  { time: "3+2", label: "Блиц", icon: "🔥" },
  { time: "5+0", label: "Блиц", icon: "🔥" },
  { time: "5+3", label: "Блиц", icon: "🔥" },
  { time: "10+0", label: "Рапид", icon: "⏱" },
  { time: "10+5", label: "Рапид", icon: "⏱" },
];

export default function OnlineLobby() {
  const { socket, connected } = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isMobile } = useMobile();

  const [selectedTime, setSelectedTime] = useState("5+0");
  const [mode, setMode] = useState(null); // 'create' | 'join'
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (!socket || !connected) return;

    const onError = (msg) => {
      setError(typeof msg === 'string' ? msg : msg.message || 'Ошибка');
      setWaiting(false);
    };

    const onGameCreated = ({ roomId, timeControl }) => {
      setRoomCode(roomId);
      setWaiting(false);
    };

    const onGameStart = ({ roomId, whitePlayer, blackPlayer, timeControl }) => {
      const myColor = whitePlayer.id === user?.id ? 'white' : 'black';
      const opponent = whitePlayer.id === user?.id ? blackPlayer : whitePlayer;
      navigate(`/game?time=${timeControl}&mode=online&room=${roomId}&color=${myColor}`, {
        state: { opponentName: opponent?.username || 'Unknown' },
      });
    };

    socket.on('error', onError);
    socket.on('game_created', onGameCreated);
    socket.on('game_start', onGameStart);

    return () => {
      socket.off('error', onError);
      socket.off('game_created', onGameCreated);
      socket.off('game_start', onGameStart);
    };
  }, [socket, connected, navigate, user]);

  const handleCreate = useCallback(() => {
    if (!socket || !connected) return;
    setError("");
    setWaiting(true);
    setMode('create');
    socket.emit('create_game', { timeControl: selectedTime });
  }, [socket, connected, selectedTime]);

  const handleJoin = useCallback(() => {
    if (!socket || !connected) return;
    if (!joinCode.trim()) {
      setError("Введите код комнаты");
      return;
    }
    setError("");
    setMode('join');
    socket.emit('join_game', { roomId: joinCode.trim().toUpperCase() });
  }, [socket, connected, joinCode]);

  if (!user) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--cream)", paddingTop: 180, textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 24 }}>♟</div>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 32, color: "var(--brown-dark)", marginBottom: 16 }}>
          Требуется авторизация
        </h2>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, color: "var(--ink-light)", marginBottom: 24 }}>
          Чтобы играть онлайн, войдите или зарегистрируйтесь
        </p>
        <Link to="/login" style={{ fontFamily: "'Jost', sans-serif", fontSize: 12.5, letterSpacing: "0.15em", textTransform: "uppercase", padding: "14px 36px", background: "var(--brown-dark)", color: "var(--cream)", textDecoration: "none", borderRadius: 2, display: "inline-block" }}>
          Войти
        </Link>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", paddingTop: 100, paddingBottom: 80, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(ellipse 75% 65% at 68% 52%, rgba(140,96,53,0.07) 0%, transparent 70%)" }} />

      <div style={{ maxWidth: 640, margin: "0 auto", padding: isMobile ? "0 16px" : "0 56px", position: "relative", zIndex: 1 }}>
        <Link to="/game-menu" style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, letterSpacing: "0.12em", textTransform: "uppercase", padding: "10px 24px", background: "transparent", color: "var(--brown-mid)", border: "1px solid var(--parchment)", borderRadius: 2, cursor: "pointer", textDecoration: "none", display: "inline-block", marginBottom: 32 }}>
          ← Назад
        </Link>

        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div className="section-eyebrow" style={{ justifyContent: "center", marginBottom: 16 }}>Онлайн-игра</div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(32px, 4vw, 48px)", fontWeight: 700, color: "var(--brown-dark)", lineHeight: 1.15, marginBottom: 12 }}>
            Создать или присоединиться
          </h1>
          <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 17, fontStyle: "italic", color: "var(--ink-light)" }}>
            Введите код комнаты, чтобы присоединиться к другу, или создайте новую игру
          </p>
        </div>

        {!connected && (
          <div style={{ textAlign: "center", padding: 24, marginBottom: 32, background: "rgba(196,152,79,0.08)", border: "1px solid var(--gold)", borderRadius: 4 }}>
            <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 13, color: "var(--gold)", letterSpacing: "0.05em" }}>
              Подключение к серверу...
            </p>
          </div>
        )}

        {error && (
          <div style={{ textAlign: "center", padding: 14, marginBottom: 24, background: "rgba(180,60,60,0.08)", border: "1px solid rgba(180,60,60,0.3)", borderRadius: 4 }}>
            <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 12.5, color: "#b43c3c" }}>{error}</p>
          </div>
        )}

        {/* Выбор времени */}
        <div style={{ marginBottom: 40 }}>
          <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 600, color: "var(--brown-dark)", marginBottom: 16, textAlign: "center" }}>
            Контроль времени
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
            {TIME_CONTROLS.map((tc) => (
              <button
                key={tc.time}
                onClick={() => setSelectedTime(tc.time)}
                style={{
                  padding: "14px 20px",
                  background: selectedTime === tc.time ? "var(--brown-dark)" : "transparent",
                  border: `2px solid ${selectedTime === tc.time ? "var(--brown-dark)" : "var(--parchment)"}`,
                  borderRadius: 4,
                  cursor: "pointer",
                  transition: "all 0.25s",
                  textAlign: "center",
                  minWidth: 80,
                }}
              >
                <div style={{ fontSize: 18, marginBottom: 4 }}>{tc.icon}</div>
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: selectedTime === tc.time ? "var(--gold)" : "var(--brown-dark)", lineHeight: 1 }}>
                  {tc.time}
                </div>
                <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 9.5, letterSpacing: "0.1em", textTransform: "uppercase", color: selectedTime === tc.time ? "var(--gold)" : "var(--ink-muted)", marginTop: 4 }}>
                  {tc.label}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Действия */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24, alignItems: "center" }}>
          {roomCode ? (
            <div style={{ textAlign: "center", padding: 32, background: "var(--cream-deep)", border: "1px solid var(--parchment)", borderRadius: 4, width: "100%", maxWidth: 400 }}>
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 16 }}>
                Код комнаты
              </div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 48, fontWeight: 700, color: "var(--brown-dark)", letterSpacing: "0.15em", marginBottom: 16 }}>
                {roomCode}
              </div>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, fontStyle: "italic", color: "var(--ink-light)" }}>
                Отправьте этот код сопернику.<br />Ожидание подключения...
              </div>
              <div style={{ marginTop: 16, fontSize: 24, animation: "pulse 1.5s infinite" }}>⋯</div>
            </div>
          ) : (
            <>
              <button
                onClick={handleCreate}
                disabled={waiting || !connected}
                style={{
                  fontFamily: "'Jost', sans-serif", fontSize: 12.5, fontWeight: 500, letterSpacing: "0.15em", textTransform: "uppercase", padding: "16px 48px",
                  background: !connected ? "var(--ink-muted)" : "var(--brown-dark)", color: "var(--cream)",
                  border: "none", borderRadius: 2, cursor: !connected ? "not-allowed" : "pointer", transition: "all 0.3s", width: "100%", maxWidth: 400,
                }}
              >
                {waiting ? "Создание..." : "Создать игру"}
              </button>

              <div style={{ width: "100%", maxWidth: 400, display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ flex: 1, height: 1, background: "var(--parchment)" }} />
                <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, color: "var(--ink-muted)", letterSpacing: "0.1em" }}>ИЛИ</span>
                <div style={{ flex: 1, height: 1, background: "var(--parchment)" }} />
              </div>

              <div style={{ display: "flex", gap: 10, width: "100%", maxWidth: 400 }}>
                <input
                  type="text"
                  placeholder="Код комнаты"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  style={{
                    flex: 1, padding: "14px 16px", fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700,
                    letterSpacing: "0.2em", textTransform: "uppercase", textAlign: "center",
                    border: "2px solid var(--parchment)", borderRadius: 2, outline: "none", background: "white",
                  }}
                />
                <button
                  onClick={handleJoin}
                  disabled={!connected}
                  style={{
                    fontFamily: "'Jost', sans-serif", fontSize: 12, fontWeight: 500, letterSpacing: "0.12em", textTransform: "uppercase", padding: "14px 24px",
                    background: !connected ? "var(--ink-muted)" : "var(--brown-dark)", color: "var(--cream)",
                    border: "none", borderRadius: 2, cursor: !connected ? "not-allowed" : "pointer", whiteSpace: "nowrap",
                  }}
                >
                  Присоединиться
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

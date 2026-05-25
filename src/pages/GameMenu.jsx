import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import useMobile from "../useMobile";

const TIME_CONTROLS = {
  bullet: [
    { time: "1+0", label: "Пуля", icon: "⚡", color: "#C4984F" },
    { time: "2+1", label: "Пуля", icon: "⚡", color: "#C4984F" },
  ],
  blitz: [
    { time: "3+0", label: "Блиц", icon: "🔥", color: "#E2C98A" },
    { time: "3+2", label: "Блиц", icon: "🔥", color: "#E2C98A" },
    { time: "5+0", label: "Блиц", icon: "🔥", color: "#E2C98A" },
    { time: "5+3", label: "Блиц", icon: "🔥", color: "#E2C98A" },
  ],
  rapid: [
    { time: "10+0", label: "Рапид", icon: "⏱", color: "#D9CAA8" },
    { time: "10+5", label: "Рапид", icon: "⏱", color: "#D9CAA8" },
  ],
};

const GameMenu = () => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const { isMobile } = useMobile();

  const handleSelect = (control) => {
    setSelected(control);
    setTimeout(() => {
      navigate(`/game?time=${encodeURIComponent(control.time)}`);
    }, 300);
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--cream)",
      paddingTop: isMobile ? 80 : 100,
      paddingBottom: isMobile ? 60 : 80,
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Фоновые элементы */}
      <div style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        backgroundImage: `radial-gradient(ellipse 75% 65% at 68% 52%, rgba(140,96,53,0.07) 0%, transparent 70%)`,
      }} />
      
      <div style={{
        maxWidth: 1280,
        margin: "0 auto",
        padding: isMobile ? "0 16px" : "0 56px",
        position: "relative",
        zIndex: 1,
      }}>
        {/* Заголовок */}
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <div className="section-eyebrow" style={{ justifyContent: "center", marginBottom: 24 }}>
            Новая партия
          </div>
          <h1 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: "clamp(36px, 4.5vw, 56px)",
            fontWeight: 700,
            color: "var(--brown-dark)",
            lineHeight: 1.15,
            marginBottom: 16,
          }}>
            Выберите контроль времени
          </h1>
          <div className="gold-rule center" />
          <p style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 19,
            fontStyle: "italic",
            color: "var(--ink-light)",
            maxWidth: 520,
            margin: "24px auto 0",
          }}>
            Быстрая пуля, напряжённый блиц или вдумчивый рапид — выбирай свой формат
          </p>
        </div>

        {/* Режим онлайн */}
        <div style={{ marginBottom: 48 }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            marginBottom: 24,
            paddingLeft: 8,
          }}>
            <span style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: 24,
              fontWeight: 600,
              color: "var(--brown-dark)",
            }}>
              🌐 Онлайн
            </span>
            <div style={{
              flex: 1,
              height: 1,
              background: "linear-gradient(90deg, var(--parchment), transparent)",
            }} />
          </div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 20,
          }}>
            <Link
              to="/online-lobby"
              className="hover-lift"
              style={{
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                padding: "32px 24px", background: "var(--brown-dark)", border: "2px solid var(--gold)",
                borderRadius: 4, cursor: "pointer", transition: "all 0.3s", minHeight: 140, gap: 12, textDecoration: "none",
              }}
            >
              <span style={{ fontSize: 32 }}>🌐</span>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 700, color: "var(--gold)", lineHeight: 1 }}>
                Онлайн
              </div>
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, fontWeight: 500, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--cream)" }}>
                Играть с соперником
              </div>
            </Link>
          </div>
        </div>

        {/* Режим с компьютером — первая карточка в той же сетке, что и контроли */}
        <div style={{ marginBottom: 48 }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            marginBottom: 24,
            paddingLeft: 8,
          }}>
            <span style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: 24,
              fontWeight: 600,
              color: "var(--brown-dark)",
            }}>
              🤖 С компьютером
            </span>
            <div style={{
              flex: 1,
              height: 1,
              background: "linear-gradient(90deg, var(--parchment), transparent)",
            }} />
          </div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 20,
          }}>
            <Link
              to={`/game?time=${encodeURIComponent("5+0")}&mode=ai`}
              className="hover-lift"
              style={{
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                padding: "32px 24px", background: "var(--brown-dark)", border: "2px solid var(--gold)",
                borderRadius: 4, cursor: "pointer", transition: "all 0.3s", minHeight: 140, gap: 12, textDecoration: "none",
              }}
            >
              <span style={{ fontSize: 32 }}>🤖</span>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 700, color: "var(--gold)", lineHeight: 1 }}>
                5+0
              </div>
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, fontWeight: 500, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--cream)" }}>
                Сыграть с компьютером
              </div>
            </Link>
          </div>
        </div>

        {/* Категории */}
        {Object.entries(TIME_CONTROLS).map(([category, controls]) => (
          <div key={category} style={{ marginBottom: 48 }}>
            {/* Название категории */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginBottom: 24,
              paddingLeft: 8,
            }}>
              <span style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 24,
                fontWeight: 600,
                color: "var(--brown-dark)",
              }}>
                {category === "bullet" && "⚡ Пуля"}
                {category === "blitz" && "🔥 Блиц"}
                {category === "rapid" && "⏱ Рапид"}
              </span>
              <div style={{
                flex: 1,
                height: 1,
                background: "linear-gradient(90deg, var(--parchment), transparent)",
              }} />
            </div>

            {/* Сетка карточек */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 20,
            }}>
              {controls.map((control) => (
                <button
                  key={control.time}
                  onClick={() => handleSelect(control)}
                  className="hover-lift"
                  style={{
                    position: "relative",
                    padding: "32px 24px",
                    background: selected?.time === control.time 
                      ? "var(--brown-dark)" 
                      : "var(--cream)",
                    border: `2px solid ${selected?.time === control.time ? "var(--brown-dark)" : "var(--parchment)"}`,
                    borderRadius: 4,
                    cursor: "pointer",
                    transition: "all 0.3s cubic-bezier(0.16,1,0.3,1)",
                    textAlign: "center",
                    minHeight: 140,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 12,
                  }}
                  onMouseEnter={(e) => {
                    if (selected?.time !== control.time) {
                      e.currentTarget.style.borderColor = "var(--gold)";
                      e.currentTarget.style.transform = "translateY(-4px)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selected?.time !== control.time) {
                      e.currentTarget.style.borderColor = "var(--parchment)";
                      e.currentTarget.style.transform = "translateY(0)";
                    }
                  }}
                >
                  {/* Иконка */}
                  <span style={{ fontSize: 32, marginBottom: 4 }}>{control.icon}</span>
                  
                  {/* Время */}
                  <div style={{
                    fontFamily: "'Playfair Display', serif",
                    fontSize: 32,
                    fontWeight: 700,
                    color: selected?.time === control.time ? "var(--gold)" : "var(--brown-dark)",
                    lineHeight: 1,
                  }}>
                    {control.time}
                  </div>
                  
                  {/* Категория */}
                  <div style={{
                    fontFamily: "'Jost', sans-serif",
                    fontSize: 11,
                    fontWeight: 500,
                    letterSpacing: "0.15em",
                    textTransform: "uppercase",
                    color: selected?.time === control.time ? "var(--gold)" : "var(--ink-muted)",
                  }}>
                    {control.label}
                  </div>

                  {/* Индикатор выбора */}
                  {selected?.time === control.time && (
                    <div style={{
                      position: "absolute",
                      top: 12,
                      right: 12,
                      width: 24,
                      height: 24,
                      background: "var(--gold)",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 14,
                      color: "var(--brown-dark)",
                      fontWeight: 700,
                    }}>
                      ✓
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}

        {/* Кнопка назад */}
        <div style={{
          textAlign: "center",
          marginTop: 48,
        }}>
          <button
            onClick={() => navigate("/")}
            style={{
              fontFamily: "'Jost', sans-serif",
              fontSize: 12,
              fontWeight: 400,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              padding: "12px 32px",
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
            ← На главную
          </button>
        </div>
      </div>
    </div>
  );
};

export default GameMenu;
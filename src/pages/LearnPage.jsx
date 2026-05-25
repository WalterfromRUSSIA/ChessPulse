// src/pages/LearnPage.jsx
import { useState, useContext } from "react";
import { Link } from "react-router-dom";
import { TRACKS, getDifficultyLabel, getDifficultyColor } from "../data/learnData.js";
import { AuthContext } from "../context/AuthContext";
import useMobile from "../useMobile";

// ─── Small helpers ──────────────────────────────────────────
const countCompleted = (track, progress) => {
  let total = 0, done = 0;
  for (const cat of track.categories) {
    for (const lesson of cat.lessons) {
      total++;
      if (progress[`${track.key}-${lesson.key}`] === "done") done++;
    }
  }
  return { total, done };
};

// ─── Components ─────────────────────────────────────────────
const DiffBadge = ({ difficulty }) => (
  <span style={{
    fontFamily: "'Jost', sans-serif",
    fontSize: 11, fontWeight: 500,
    letterSpacing: "0.08em",
    color: getDifficultyColor(difficulty),
    textTransform: "uppercase",
  }}>
    {getDifficultyLabel(difficulty)}
  </span>
);

// Single lesson card
const LessonCard = ({ lesson, trackKey, trackColor, progress }) => {
    // Генерируем ID так: "beginner" + "-" + "mate1" = "beginner-mate1"
    const id = `${trackKey}-${lesson.key}`;
    const isDone = progress[id] === "done";
    const [hov, setHov] = useState(false);
  
    return (
      // Оборачиваем в ссылку на LessonPlayer
      <Link
        to={`/lesson/${id}`}
        style={{ textDecoration: "none", color: "inherit", display: "block", minWidth: 0 }}
      >
        <div
          onMouseEnter={() => setHov(true)}
          onMouseLeave={() => setHov(false)}
          style={{
            background: isDone ? `${trackColor}12` : hov ? "var(--cream-deep, #EDE3CE)" : "var(--cream, #F6F0E3)",
            border: `1.5px solid ${isDone ? trackColor : hov ? "var(--parchment, #D9CAA8)" : "var(--parchment, #D9CAA8)"}`,
            borderRadius: 8,
            padding: "18px 18px 16px",
            minHeight: 128,
            cursor: "pointer",
            position: "relative",
            transition: "all 0.25s cubic-bezier(0.16,1,0.3,1)",
            transform: hov && !isDone ? "translateY(-2px)" : "none",
            boxShadow: hov ? "0 6px 20px rgba(26,8,0,0.08)" : "none",
          }}
        >
          {isDone && (
            <span
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                fontSize: 14,
                color: trackColor,
                fontWeight: 700,
              }}
              aria-hidden
            >
              ✓
            </span>
          )}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                background: `${trackColor}20`,
                border: `1.5px solid ${trackColor}45`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              {lesson.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0, paddingRight: isDone ? 20 : 0 }}>
              <div
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 17,
                  fontWeight: 700,
                  lineHeight: 1.3,
                  color: "var(--brown-dark, #2A1806)",
                  marginBottom: 8,
                }}
              >
                {lesson.title}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    fontFamily: "'Jost', sans-serif",
                    fontSize: 12,
                    color: "var(--ink-muted, #7A6550)",
                  }}
                >
                  {lesson.count} задач
                </span>
                <DiffBadge difficulty={lesson.difficulty} />
              </div>
            </div>
          </div>
        </div>
      </Link>
    );
  };

// Category block
const CategoryBlock = ({ category, trackKey, trackColor, progress }) => {
  const lessonsDone = category.lessons.filter(
    (l) => progress[`${trackKey}-${l.key}`] === "done"
  ).length;
  const pct = Math.round((lessonsDone / category.lessons.length) * 100);

  return (
    <div style={{ marginBottom: 40 }}>
      {/* Category header */}
      <div style={{
        display: "flex", alignItems: "center", gap: 12, marginBottom: 16,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 6,
          background: `${trackColor}20`,
          border: `1.5px solid ${trackColor}50`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 18, flexShrink: 0,
        }}>{category.icon}</div>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <span style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: 17, fontWeight: 700,
              color: "var(--brown-dark, #2A1806)",
            }}>{category.title}</span>
            <span style={{
              fontFamily: "'Jost', sans-serif", fontSize: 11,
              color: "var(--ink-muted, #7A6550)",
            }}>{lessonsDone} / {category.lessons.length}</span>
          </div>
          {/* Progress bar */}
          <div style={{
            marginTop: 6, height: 3,
            background: "var(--parchment, #D9CAA8)",
            borderRadius: 2, overflow: "hidden",
          }}>
            <div style={{
              height: "100%", width: `${pct}%`,
              background: trackColor, borderRadius: 2,
              transition: "width 0.4s ease",
            }}/>
          </div>
        </div>
      </div>

      {/* Lessons grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
        gap: 16,
      }}>
        {category.lessons.map((lesson) => (
          <LessonCard
            key={lesson.key}
            lesson={lesson}
            trackKey={trackKey}
            trackColor={trackColor}
            progress={progress}
          />
        ))}
      </div>
    </div>
  );
};

// ─── Main Page ──────────────────────────────────────────────
export default function LearnPage() {
  const { user, progress: progressFromDb } = useContext(AuthContext);
  const [activeTrack, setActiveTrack] = useState("beginner");
  const { isMobile } = useMobile();

  if (!user) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "var(--cream)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 100,
        textAlign: "center",
        fontFamily: "'Jost', sans-serif",
      }}>
        <p style={{ fontSize: 16, color: "var(--ink-light)", marginBottom: 24, maxWidth: 400, lineHeight: 1.6 }}>
          Пожалуйста, войдите в систему, чтобы видеть прогресс.
        </p>
        <Link
          to="/login"
          style={{
            fontFamily: "'Jost', sans-serif", fontSize: 11.5, fontWeight: 600,
            letterSpacing: "0.1em", textTransform: "uppercase",
            padding: "10px 24px", background: "var(--brown-dark)",
            color: "var(--cream)", borderRadius: 4, textDecoration: "none",
          }}
        >
          Войти
        </Link>
      </div>
    );
  }

  const progress = progressFromDb || {};
  const track = TRACKS[activeTrack];
  const { total, done } = countCompleted(track, progress);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--cream)",
      fontFamily: "'Jost', sans-serif",
    }}>
      {/* ── Sticky top bar ──────────────────────────── */}
      <div style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(246,240,227,0.96)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(196,152,79,0.2)",
        padding: isMobile ? "0 16px" : "0 56px", height: 60,
        display: "flex", alignItems: "center", gap: isMobile ? 12 : 24,
      }}>
        <Link to="/" style={{
          display: "flex", alignItems: "center", gap: 7,
          background: "none", border: "none", cursor: "pointer",
          fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 11 : 12,
          letterSpacing: "0.14em", textTransform: "uppercase",
          color: "var(--ink-light)", padding: 0,
          textDecoration: "none",
          transition: "color 0.2s",
        }}>
          ← На главную
        </Link>

        <div style={{ width: 1, height: 20, background: "var(--parchment)" }}/>

        <span style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: isMobile ? 14 : 15, fontWeight: 700,
          color: "var(--brown-dark)",
          whiteSpace: "nowrap",
        }}>Обучение</span>

        <Link to="/openings" style={{
          fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 10 : 11,
          fontWeight: 500, letterSpacing: "0.08em",
          textTransform: "uppercase", color: "var(--gold)",
          textDecoration: "none", padding: "4px 10px",
          border: "1px solid var(--gold)", borderRadius: 4,
          transition: "all 0.2s", whiteSpace: "nowrap",
        }}>Дебюты</Link>

        {/* Overall progress pill */}
        <div style={{
          marginLeft: "auto",
          display: "flex", alignItems: "center", gap: isMobile ? 6 : 10,
        }}>
          {!isMobile && <span style={{
            fontFamily: "'Jost', sans-serif", fontSize: 11,
            color: "var(--ink-muted)", letterSpacing: "0.08em",
          }}>Прогресс</span>}
          <div style={{
            width: isMobile ? 60 : 100, height: 5,
            background: "var(--parchment)",
            borderRadius: 3, overflow: "hidden",
          }}>
            <div style={{
              height: "100%", width: `${pct}%`,
              background: track.color,
              borderRadius: 3, transition: "width 0.5s ease",
            }}/>
          </div>
          <span style={{
            fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 11 : 12, fontWeight: 500,
            color: track.color, minWidth: 34,
          }}>{done}/{total}</span>
        </div>
      </div>

      {/* ── Page body ──────────────────────────────── */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? "32px 16px 80px" : "52px 56px 100px" }}>
        {/* Page title */}
        <div style={{ marginBottom: 40 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 10,
            fontFamily: "'Jost', sans-serif", fontSize: 10.5,
            fontWeight: 500, letterSpacing: "0.26em",
            textTransform: "uppercase", color: "var(--gold)",
            marginBottom: 14,
          }}>
            <span style={{ width: 28, height: 1, background: "var(--gold)", display: "block" }}/>
            Программа обучения
          </div>
          <h1 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: "clamp(32px, 4vw, 52px)",
            fontWeight: 900, color: "var(--brown-dark)",
            lineHeight: 1.1, marginBottom: 12,
          }}>
            Выберите свой уровень
          </h1>
          <p style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 19, fontStyle: "italic",
            color: "var(--ink-muted)", lineHeight: 1.6, maxWidth: 520,
          }}>
            Нажмите на карточку урока, чтобы начать интерактивное задание. Прогресс сохраняется автоматически.
          </p>
        </div>

        {/* ── Track selector ─────────────────────── */}
        <div style={{
          display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr 1fr",
          gap: isMobile ? 12 : 16, marginBottom: isMobile ? 36 : 52,
        }}>
          {Object.values(TRACKS).map((t) => {
            const stats = countCompleted(t, progress);
            const tpct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
            const isActive = activeTrack === t.key;

            return (
              <div
                key={t.key}
                className="track-tab"
                onClick={() => setActiveTrack(t.key)}
                style={{
                  padding: "24px 28px",
                  border: `2px solid ${isActive ? t.color : "var(--parchment)"}`,
                  borderRadius: 8,
                  background: isActive ? `${t.color}0E` : "var(--cream)",
                  cursor: "pointer",
                  boxShadow: isActive ? `0 8px 32px ${t.color}28` : "none",
                  transition: "all 0.25s",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: 8, flexShrink: 0,
                    background: `${t.color}22`,
                    border: `1.5px solid ${t.color}50`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 26,
                  }}>{t.icon}</div>

                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontFamily: "'Playfair Display', serif",
                      fontSize: 20, fontWeight: 700,
                      color: "var(--brown-dark)", marginBottom: 4,
                    }}>{t.label}</div>
                    <div style={{
                      fontFamily: "'Jost', sans-serif", fontSize: 13,
                      fontWeight: 300, color: "var(--ink-muted)",
                      lineHeight: 1.5, marginBottom: 14,
                    }}>{t.desc}</div>

                    {/* Progress */}
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{
                        flex: 1, height: 4,
                        background: "var(--parchment)",
                        borderRadius: 2, overflow: "hidden",
                      }}>
                        <div style={{
                          height: "100%", width: `${tpct}%`,
                          background: t.color, borderRadius: 2,
                          transition: "width 0.5s ease",
                        }}/>
                      </div>
                      <span style={{
                        fontFamily: "'Jost', sans-serif", fontSize: 12,
                        fontWeight: 500, color: t.color,
                      }}>{stats.done}/{stats.total}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Active track content ─────────────────── */}
        <div key={activeTrack} className="track-content">
          {/* Section label */}
          <div style={{
            display: "flex", alignItems: "center", gap: 14,
            marginBottom: 36,
          }}>
            <div style={{
              fontFamily: "'Jost', sans-serif", fontSize: 10.5,
              fontWeight: 500, letterSpacing: "0.22em",
              textTransform: "uppercase", color: track.color,
            }}>
              {track.icon} {track.label}
            </div>
            <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${track.color}40, transparent)` }}/>
          </div>

          {/* Categories */}
          {track.categories.map((cat) => (
            <CategoryBlock
              key={cat.key}
              category={cat}
              trackKey={track.key}
              trackColor={track.color}
              progress={progress}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import useMobile from "../useMobile";

const API = 'http://localhost:3001';

export default function OpeningsPage() {
  const [openings, setOpenings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const { isMobile } = useMobile();

  useEffect(() => {
    setLoading(true);
    axios.get(`${API}/api/openings`, {
      params: { search: search || undefined, limit: 100, minPuzzles: 10 }
    }).then(res => {
      setOpenings(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [search]);

  // Группировка по первой букве
  const grouped = {};
  for (const o of openings) {
    const letter = (o.opening_name[0] || '#').toUpperCase();
    if (!grouped[letter]) grouped[letter] = [];
    grouped[letter].push(o);
  }
  const letters = Object.keys(grouped).sort();

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'Jost', sans-serif" }}>
      {/* Sticky top bar */}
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
          fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 11 : 12,
          letterSpacing: "0.14em", textTransform: "uppercase",
          color: "var(--ink-light)", textDecoration: "none",
        }}>
          ← На главную
        </Link>
        <div style={{ width: 1, height: 20, background: "var(--parchment)" }}/>
        <span style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: isMobile ? 14 : 15, fontWeight: 700, color: "var(--brown-dark)",
        }}>Дебюты</span>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: isMobile ? "32px 16px 80px" : "52px 56px 100px" }}>
        <div style={{ marginBottom: 40 }}>
          <h1 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: "clamp(32px, 4vw, 48px)", fontWeight: 900,
            color: "var(--brown-dark)", lineHeight: 1.1, marginBottom: 16,
          }}>
            Изучение дебютов
          </h1>
          <p style={{
            fontFamily: "'Cormorant Garamond', serif", fontSize: 19,
            fontStyle: "italic", color: "var(--ink-muted)", maxWidth: 520,
          }}>
            Выберите дебют и решайте задачи, характерные для этого начала.
          </p>
        </div>

        {/* Поиск */}
        <div style={{ marginBottom: 36 }}>
          <input
            type="text"
            placeholder="Поиск дебюта..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: "100%", padding: "14px 18px", fontSize: 14,
              fontFamily: "'Jost', sans-serif",
              background: "var(--cream-deep)", border: "2px solid var(--parchment)",
              borderRadius: 6, outline: "none", color: "var(--brown-dark)",
              boxSizing: "border-box",
            }}
          />
        </div>

        {loading ? (
          <p style={{ color: "var(--ink-muted)", fontSize: 14 }}>Загрузка...</p>
        ) : (
          <div>
            {/* Буквенный навигатор */}
            <div style={{
              display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 36,
            }}>
              {letters.map(l => (
                <a key={l} href={`#letter-${l}`} style={{
                  fontFamily: "'Jost', sans-serif", fontSize: 13, fontWeight: 600,
                  color: "var(--gold)", textDecoration: "none", padding: "4px 8px",
                  borderRadius: 4, transition: "background 0.2s",
                }}>{l}</a>
              ))}
            </div>

            {/* Список дебютов по буквам */}
            {letters.map(letter => (
              <div key={letter} id={`letter-${letter}`} style={{ marginBottom: 40 }}>
                <div style={{
                  fontSize: 20, fontWeight: 700, fontFamily: "'Playfair Display', serif",
                  color: "var(--brown-dark)", marginBottom: 12,
                  borderBottom: "1px solid var(--parchment)", paddingBottom: 8,
                }}>
                  {letter}
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  {grouped[letter].map(o => (
                    <div
                      key={o.opening_name}
                      onClick={() => navigate(`/openings/${encodeURIComponent(o.opening_name)}`)}
                      style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        padding: "12px 16px", borderRadius: 6, cursor: "pointer",
                        transition: "all 0.2s", background: "var(--cream)",
                        border: "1px solid var(--parchment)",
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = "var(--cream-deep)"; e.currentTarget.style.borderColor = "var(--gold)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "var(--cream)"; e.currentTarget.style.borderColor = "var(--parchment)"; }}
                    >
                      <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 600, color: "var(--brown-dark)" }}>
                        {o.opening_name.replace(/_/g, ' ')}
                      </span>
                      <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, color: "var(--ink-muted)" }}>
                        {o.puzzle_count} задач
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

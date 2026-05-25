import { useState, useEffect, useMemo, useContext } from "react";
import { Link } from "react-router-dom";
import { INIT, TICKERS, LEVELS, MODES } from "./data";
import { NEWS_ITEMS } from "./data/newsData";
import { AuthContext } from "./context/AuthContext";
import useMobile from "./useMobile";

export const ChessBoard = ({ size = 380 }) => {
  const sq = size / 8;
  return (
    <div style={{
      width: size, height: size,
      display: "grid", gridTemplateColumns: `repeat(8, ${sq}px)`,
      border: "2.5px solid var(--gold)",
      boxShadow: "0 28px 80px rgba(26,8,0,0.32), inset 0 0 0 1px rgba(201,169,110,0.15)",
    }}>
      {Array.from({ length: 64 }, (_, i) => {
        const r = Math.floor(i / 8), c = i % 8;
        const light = (r + c) % 2 === 0;
        const piece = INIT[`${r},${c}`];
        const isDark = piece && "♟♜♞♝♛♚".includes(piece);
        return (
          <div key={i} style={{
            width: sq, height: sq,
            background: light ? "#EED9A8" : "#9B6B3A",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: sq * 0.6, lineHeight: 1,
            color: isDark ? "#18100A" : "#F9F3E8",
            textShadow: isDark ? "0 1px 4px rgba(0,0,0,0.5)" : "0 1px 4px rgba(0,0,0,0.45)",
            userSelect: "none",
          }}>
            {piece || " "}
          </div>
        );
      })}
    </div>
  );
};

export const Ticker = () => {
  const doubled = [...TICKERS, ...TICKERS];
  return (
    <div style={{
      background: "var(--brown-dark)",
      borderTop: "1px solid rgba(196,152,79,0.25)",
      borderBottom: "1px solid rgba(196,152,79,0.25)",
      overflow: "hidden", padding: "10px 0", position: "relative", zIndex: 1,
    }}>
      <div style={{ display: "flex", gap: 60, animation: "tickerScroll 34s linear infinite", width: "max-content" }}>
        {doubled.map((item, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 12,
            fontFamily: "'Jost', sans-serif", fontSize: 12, fontWeight: 300,
            letterSpacing: "0.05em", color: "rgba(246,240,227,0.65)", whiteSpace: "nowrap",
          }}>
            <span style={{ color: "var(--gold)", fontSize: 10 }}>♟</span>{item}
          </div>
        ))}
      </div>
    </div>
  );
};

export const Nav = ({ scrolled }) => {
  const { user, logout } = useContext(AuthContext);
  const { isMobile } = useMobile();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    ["♟ Играть", "/game-menu"],
    ["Обучение", "/learn"],
    ["Анализ", "/analysis"],
    ["Блог", "/blog"],
  ];

  const linkStyle = {
    fontFamily: "'Jost', sans-serif", fontSize: 12.5, fontWeight: 400,
    letterSpacing: "0.1em", textTransform: "uppercase",
    color: "var(--ink-light)", textDecoration: "none", paddingBottom: 2,
  };

  return (
  <>
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 200,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: scrolled ? `12px ${isMobile ? 16 : 56}px` : `${isMobile ? 16 : 22}px ${isMobile ? 16 : 56}px`,
      background: scrolled ? "rgba(246,240,227,0.97)" : "transparent",
      backdropFilter: scrolled ? "blur(14px)" : "none",
      borderBottom: scrolled ? "1px solid rgba(196,152,79,0.2)" : "none",
      transition: "all 0.4s cubic-bezier(0.16,1,0.3,1)",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
        <span style={{ fontSize: 24 }}>♟</span>
        <div>
          <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, color: "var(--brown-dark)", lineHeight: 1.1 }}>Gambito</div>
          <div className="hide-mobile" style={{ fontFamily: "'Jost', sans-serif", fontSize: 8.5, fontWeight: 500, letterSpacing: "0.24em", textTransform: "uppercase", color: "var(--gold)" }}>Шахматы для всех</div>
        </div>
      </div>

      {!isMobile && (
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          {navLinks.map(([label, href]) => (
            <Link key={label} to={href} className="nav-link" style={linkStyle}>{label}</Link>
          ))}
        </div>
      )}

      {isMobile ? (
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          style={{
            background: "none", border: "none", cursor: "pointer",
            fontSize: 24, color: "var(--brown-dark)", padding: 4,
            display: "flex", flexDirection: "column", gap: 5,
          }}
        >
          <span style={{ display: "block", width: 22, height: 2, background: "var(--brown-dark)", borderRadius: 1 }} />
          <span style={{ display: "block", width: 22, height: 2, background: "var(--brown-dark)", borderRadius: 1 }} />
          <span style={{ display: "block", width: 22, height: 2, background: "var(--brown-dark)", borderRadius: 1 }} />
        </button>
      ) : (
        <div style={{ display: "flex", gap: 12 }}>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 13, fontWeight: 500, color: "var(--brown-dark)", letterSpacing: "0.02em" }}>
                {user.username}
              </span>
              <button type="button" onClick={logout} style={{
                fontFamily: "'Jost', sans-serif", fontSize: 11.5, fontWeight: 600,
                letterSpacing: "0.1em", textTransform: "uppercase",
                padding: "7px 16px", background: "transparent",
                color: "var(--gold)", border: "1.5px solid var(--gold)",
                borderRadius: 4, cursor: "pointer", transition: "all 0.2s"
              }}
                onMouseEnter={e => { e.currentTarget.style.background = "var(--gold)"; e.currentTarget.style.color = "var(--brown-dark)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--gold)"; }}
              >Выйти</button>
            </div>
          ) : (
            <Link to="/login" style={{
              fontFamily: "'Jost', sans-serif", fontSize: 11.5, fontWeight: 600,
              letterSpacing: "0.1em", textTransform: "uppercase",
              padding: "8px 20px", background: "var(--brown-dark)",
              color: "var(--cream)", border: "1.5px solid var(--brown-dark)",
              borderRadius: 4, textDecoration: "none", transition: "all 0.2s",
              boxShadow: "0 2px 8px rgba(42,24,6,0.12)"
            }}
              onMouseEnter={e => { e.currentTarget.style.background = "var(--gold)"; e.currentTarget.style.borderColor = "var(--gold)"; e.currentTarget.style.color = "var(--brown-dark)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "var(--brown-dark)"; e.currentTarget.style.borderColor = "var(--brown-dark)"; e.currentTarget.style.color = "var(--cream)"; }}
            >Войти</Link>
          )}
        </div>
      )}
    </nav>

    {/* Mobile menu overlay */}
    <div className={`mobile-menu-overlay ${menuOpen ? "open" : ""}`} onClick={() => setMenuOpen(false)} />
    <div className={`mobile-menu-panel ${menuOpen ? "open" : ""}`}>
      {navLinks.map(([label, href]) => (
        <Link key={label} to={href} onClick={() => setMenuOpen(false)} style={{
          fontFamily: "'Jost', sans-serif", fontSize: 16, fontWeight: 500,
          letterSpacing: "0.08em", textTransform: "uppercase",
          color: "var(--ink-light)", textDecoration: "none",
          padding: "14px 0", borderBottom: "1px solid var(--parchment)",
        }}>{label}</Link>
      ))}
      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
        {user ? (
          <>
            <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 14, color: "var(--brown-dark)", textAlign: "center" }}>
              {user.username}
            </span>
            <button type="button" onClick={() => { logout(); setMenuOpen(false); }} style={{
              fontFamily: "'Jost', sans-serif", fontSize: 13, fontWeight: 600,
              letterSpacing: "0.1em", textTransform: "uppercase",
              padding: "12px", background: "var(--gold)",
              color: "var(--brown-dark)", border: "none", borderRadius: 4, cursor: "pointer",
            }}>Выйти</button>
          </>
        ) : (
          <Link to="/login" onClick={() => setMenuOpen(false)} style={{
            fontFamily: "'Jost', sans-serif", fontSize: 13, fontWeight: 600,
            letterSpacing: "0.1em", textTransform: "uppercase",
            padding: "12px", background: "var(--brown-dark)",
            color: "var(--cream)", textDecoration: "none", borderRadius: 4, textAlign: "center",
          }}>Войти</Link>
        )}
      </div>
    </div>
  </>
  );
};

export const Hero = () => {
  const { isMobile } = useMobile();
  return (
  <section style={{ minHeight: "100vh", position: "relative", overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "center", background: "var(--cream)" }}>
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: `radial-gradient(ellipse 75% 65% at 68% 52%, rgba(140,96,53,0.07) 0%, transparent 70%), radial-gradient(ellipse 35% 45% at 12% 85%, rgba(196,152,79,0.08) 0%, transparent 55%)` }} />
    <div style={{ position: "absolute", bottom: -2, right: -2, opacity: 0.065, display: "grid", gridTemplateColumns: "repeat(9, 44px)", pointerEvents: "none" }}>
      {Array.from({ length: 81 }, (_, i) => <div key={i} style={{ width: 44, height: 44, background: (Math.floor(i / 9) + i) % 2 === 0 ? "var(--brown-dark)" : "transparent" }} />)}
    </div>
    <span className="wm" style={{ bottom: -60, right: 60 }}>♛</span>
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: isMobile ? "100px 16px 60px" : "130px 56px 80px", display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? 40 : 64, alignItems: "center", width: "100%", position: "relative", zIndex: 1 }}>
      <div>
        <div className="section-eyebrow fade-up" style={{ animationDelay: "0.05s" }}>Играй. Учись. Расти.</div>
        <h1 className="fade-up" style={{ animationDelay: "0.15s", fontFamily: "'Playfair Display', serif", fontSize: "clamp(36px, 5.2vw, 76px)", fontWeight: 900, lineHeight: 1.07, color: "var(--brown-dark)", letterSpacing: "-0.01em" }}>
          Шахматы — <br />
          <em style={{ fontStyle: "italic", color: "var(--gold)" }}>для каждого,</em> <br />
          кто хочет думать
        </h1>
        <div className="gold-rule fade-up" style={{ animationDelay: "0.3s" }} />
        <p className="fade-up" style={{ animationDelay: "0.38s", fontFamily: "'Cormorant Garamond', serif", fontSize: isMobile ? 17 : 20, fontStyle: "italic", lineHeight: 1.78, color: "var(--ink-light)", maxWidth: 460, marginBottom: 36 }}>
          Без рейтинговой гонки и профессиональных амбиций — просто удовольствие от красивой игры, разбор партий и постепенный рост в своём темпе.
        </p>
        <div className="fade-up" style={{ animationDelay: "0.56s", display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          {[
            ["Играть сейчас", true, "/game-menu"],
            ["Начать обучение", false, "/learn"],
          ].map(([label, filled, to]) => (
            <Link
              key={label}
              to={to}
              style={{
                fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 11.5 : 12.5, fontWeight: filled ? 500 : 400,
                letterSpacing: "0.15em", textTransform: "uppercase",
                padding: isMobile ? "14px 28px" : "16px 38px", border: filled ? "none" : "1px solid var(--parchment)",
                borderRadius: 1, background: filled ? "var(--brown-dark)" : "transparent",
                color: filled ? "var(--cream)" : "var(--brown-dark)", cursor: "pointer",
                transition: "all 0.3s", textDecoration: "none", display: "inline-block",
              }}
              onMouseEnter={e => {
                if (filled) { e.currentTarget.style.background = "var(--gold)"; e.currentTarget.style.color = "var(--brown-dark)"; }
                else { e.currentTarget.style.borderColor = "var(--gold)"; e.currentTarget.style.color = "var(--gold)"; }
              }}
              onMouseLeave={e => {
                if (filled) { e.currentTarget.style.background = "var(--brown-dark)"; e.currentTarget.style.color = "var(--cream)"; }
                else { e.currentTarget.style.borderColor = "var(--parchment)"; e.currentTarget.style.color = "var(--brown-dark)"; }
              }}
            >{label}</Link>
          ))}
        </div>
        <div className="fade-up" style={{ animationDelay: "0.66s", display: "flex", gap: 8, marginTop: 28, flexWrap: "wrap" }}>
          {[["⚡", "Блиц"], ["⏱", "Рапид"], ["", "Классика"], ["🤖", "Vs ИИ"], ["📖", "Уроки"]].map(([ic, lb]) => (
            <div key={lb} style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 10.5 : 11.5, padding: "6px 14px", border: "1px solid var(--parchment)", borderRadius: 40, color: "var(--ink-muted)", background: "rgba(255,255,255,0.55)" }}>
              <span>{ic}</span>{lb}
            </div>
          ))}
        </div>
      </div>
      {!isMobile && (
      <div className="board-reveal" style={{ display: "flex", justifyContent: "center", position: "relative" }}>
        <div style={{ position: "absolute", inset: -22, border: "1px solid rgba(196,152,79,0.18)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", inset: -10, border: "1px solid rgba(196,152,79,0.09)", pointerEvents: "none" }} />
        <div style={{ animation: "float 5.5s ease-in-out infinite", position: "relative" }}>
          <ChessBoard size={390} />
          <div style={{ position: "absolute", bottom: -18, right: -100, background: "var(--brown-dark)", color: "var(--cream)", padding: "14px 20px", borderRadius: 2, boxShadow: "0 12px 40px rgba(20,8,0,0.28)", minWidth: 130 }}>
            <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 9, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 8 }}>Партия дня</div>
            {["1. e4   e5", "2. Nf3  Nc6", "3. Bb5  a6"].map(m => (
              <div key={m} style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, opacity: 0.65, marginBottom: 3 }}>{m}</div>
            ))}
            <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, color: "var(--gold)", fontWeight: 500, marginTop: 2 }}>4. Ba4  Nf6 ▮</div>
          </div>
          <div style={{ position: "absolute", top: -26, left: -90, background: "var(--cream)", border: "1px solid var(--parchment)", padding: "12px 18px", borderRadius: 2, boxShadow: "0 6px 28px rgba(20,8,0,0.09)" }}>
            <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 9.5, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 5 }}>Сейчас играют</div>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 700, color: "var(--brown-dark)", lineHeight: 1 }}>1 284</div>
            <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 10, color: "var(--ink-muted)", marginTop: 2 }}>активных партий</div>
          </div>
        </div>
      </div>
      )}
    </div>
    <div style={{ position: "absolute", bottom: 32, left: "50%", transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 9.5, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)" }}>Листать</div>
      <div style={{ width: 1, height: 44, background: "linear-gradient(180deg, var(--gold), transparent)", animation: "shimmerPulse 2.2s ease-in-out infinite" }} />
    </div>
    </section>
  );
};

const LEVEL_ROUTES = ["/learn/beginner", "/learn/advanced", "/learn/masters"];

export const Learning = () => {
  const { isMobile } = useMobile();
  const [hov, setHov] = useState(null);
  return (
    <section id="learn" style={{ padding: isMobile ? "64px 16px" : "112px 56px", background: "var(--cream-deep)", position: "relative", overflow: "hidden" }}>
      <span className="wm" style={{ top: -60, left: -50 }}>♘</span>
      <div style={{ maxWidth: 1280, margin: "0 auto", position: "relative", zIndex: 1 }}>
        <div style={{ textAlign: "center", marginBottom: isMobile ? 40 : 68 }}>
          <div className="section-eyebrow" style={{ justifyContent: "center" }}>Обучение</div>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(28px, 4vw, 52px)", fontWeight: 700, color: "var(--brown-dark)", lineHeight: 1.15 }}>Учитесь в своём темпе</h2>
          <div className="gold-rule center" />
          <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 17, fontStyle: "italic", color: "var(--ink-light)", maxWidth: 480, margin: "0 auto" }}>
            Три уровня — от новичка до уверенного любителя. Никакой спешки, только удовольствие от прогресса.
          </p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: isMobile ? 16 : 22 }}>
          {LEVELS.map((lv, i) => (
            <Link key={i} to={LEVEL_ROUTES[i]} className="hover-lift" onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} style={{ textDecoration: "none", color: "inherit", display: "block", background: hov===i ? "var(--brown-dark)" : "var(--cream)", border: `1px solid ${hov===i ? "var(--brown-dark)" : "var(--parchment)"}`, padding: "36px 30px 30px", borderRadius: 2, cursor: "pointer", position: "relative", transition: "background 0.38s, border-color 0.38s" }}>
              {lv.featured && <div style={{ position: "absolute", top: -1, right: 24, fontFamily: "'Jost', sans-serif", fontSize: 9.5, fontWeight: 500, letterSpacing: "0.18em", textTransform: "uppercase", padding: "5px 14px", background: "var(--gold)", color: "var(--brown-dark)", borderRadius: "0 0 4px 4px" }}>★ Популярно</div>}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                <div style={{ fontSize: 46, lineHeight: 1, color: hov===i ? "var(--gold)" : "var(--brown-mid)", transition: "color 0.38s" }}>{lv.icon}</div>
                <span className="news-tag" style={{ background: hov===i ? "rgba(196,152,79,0.18)" : undefined, borderColor: hov===i ? "rgba(196,152,79,0.3)" : undefined }}>{lv.tag}</span>
              </div>
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 8 }}>{lv.label}</div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 700, color: hov===i ? "var(--cream)" : "var(--brown-dark)", marginBottom: 12, transition: "color 0.38s" }}>{lv.title}</h3>
              <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 13.5, fontWeight: 300, lineHeight: 1.68, color: hov===i ? "rgba(246,240,227,0.72)" : "var(--ink-muted)", marginBottom: 24, transition: "color 0.38s" }}>{lv.desc}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 28 }}>
                {lv.items.map(item => (
                  <div key={item} style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "'Jost', sans-serif", fontSize: 12.5, fontWeight: 300, color: hov===i ? "rgba(246,240,227,0.65)" : "var(--ink-light)", transition: "color 0.38s" }}>
                    <span style={{ width: 14, height: 14, borderRadius: "50%", flexShrink: 0, border: `1.5px solid ${hov===i ? "var(--gold)" : "var(--parchment)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, color: "var(--gold)", transition: "border-color 0.38s" }}>✓</span>
                    {item}
                  </div>
                ))}
              </div>
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11.5, letterSpacing: "0.12em", textTransform: "uppercase", color: hov===i ? "var(--gold)" : "var(--brown-mid)", display: "flex", alignItems: "center", gap: 7, transition: "color 0.38s" }}>
                Начать курс
                <span style={{ display: "inline-block", transform: hov===i ? "translateX(5px)" : "translateX(0)", transition: "transform 0.3s" }}>→</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export const PlayModes = () => {
  const { isMobile } = useMobile();
  return (
  <section id="play" style={{ padding: isMobile ? "64px 16px" : "112px 56px", background: "var(--brown-dark)", position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(ellipse 60% 70% at 75% 50%, rgba(196,152,79,0.055) 0%, transparent 60%)" }} />
    <span className="wm" style={{ bottom: -50, left: -30, opacity: 0.038, color: "var(--gold)" }}>♔</span>
    <div style={{ maxWidth: 1280, margin: "0 auto", position: "relative", zIndex: 1 }}>
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? 40 : 80, alignItems: "center" }}>
        <div>
          <div className="section-eyebrow" style={{ color: "var(--gold)" }}>Игра</div>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(28px, 4vw, 52px)", fontWeight: 700, color: "var(--cream)", lineHeight: 1.15, marginBottom: 16 }}>
            Найдите свой <br /> <em style={{ color: "var(--gold)", fontStyle: "italic" }}>формат игры</em>
          </h2>
          <div style={{ width: 56, height: 2, background: "var(--gold)", margin: "0 0 28px" }} />
          <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isMobile ? 17 : 19, fontStyle: "italic", lineHeight: 1.75, color: "rgba(246,240,227,0.6)", marginBottom: 36, maxWidth: 420 }}>
            Играйте когда хотите — против реальных соперников онлайн или компьютера в любое время суток.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? 12 : 16 }}>
            {MODES.map(m => (
              <div key={m.title} className="hover-lift" style={{ padding: "22px 20px", border: "1px solid rgba(196,152,79,0.18)", borderRadius: 2, cursor: "pointer", background: "rgba(196,152,79,0.04)" }}>
                <div style={{ fontSize: 22, marginBottom: 10 }}>{m.icon}</div>
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 600, color: "var(--cream)", marginBottom: 4 }}>{m.title}</div>
                <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 10.5, letterSpacing: "0.1em", color: "var(--gold)", marginBottom: 10 }}>{m.sub}</div>
                <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 12.5, fontWeight: 300, lineHeight: 1.6, color: "rgba(246,240,227,0.52)" }}>{m.desc}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ position: "relative" }}>
          <div style={{ border: "1px solid rgba(196,152,79,0.22)", borderRadius: 2, padding: 28, background: "rgba(196,152,79,0.03)" }}>
            {[{top:14,left:14,borderTop:"2px solid var(--gold)",borderLeft:"2px solid var(--gold)"},{top:14,right:14,borderTop:"2px solid var(--gold)",borderRight:"2px solid var(--gold)"},{bottom:14,left:14,borderBottom:"2px solid var(--gold)",borderLeft:"2px solid var(--gold)"},{bottom:14,right:14,borderBottom:"2px solid var(--gold)",borderRight:"2px solid var(--gold)"}].map((s,i) => <div key={i} style={{ position:"absolute", width:26, height:26, ...s }} />)}
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 9.5, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 16 }}>Анализ позиции</div>
              <ChessBoard size={240} />
            </div>
            <div style={{ marginTop: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'Jost', sans-serif", fontSize: 11, color: "rgba(246,240,227,0.5)", marginBottom: 8 }}>
                <span>Белые</span> <span style={{ color: "var(--gold)" }}>+0.4</span> <span>Чёрные</span>
              </div>
              <div style={{ height: 6, background: "#18100A", borderRadius: 1, overflow: "hidden" }}>
                <div style={{ width: "54%", height: "100%", background: "var(--gold-light)", borderRadius: 1 }} />
              </div>
            </div>
            <div style={{ marginTop: 16, padding: "12px 16px", border: "1px solid rgba(196,152,79,0.2)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, color: "rgba(246,240,227,0.45)", letterSpacing: "0.08em" }}>Лучший ход</span>
              <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 600, color: "var(--gold)" }}>Nf3 →</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
  );
};

export const News = () => {
  const { isMobile } = useMobile();
  const [hov, setHov] = useState(null);
  const { featured, rest } = useMemo(() => {
    const main = NEWS_ITEMS.find((n) => n.featured) ?? NEWS_ITEMS[0];
    return { featured: main, rest: NEWS_ITEMS.filter((n) => n.id !== main.id) };
  }, []);
  return (
    <section id="blog" style={{ padding: isMobile ? "64px 16px" : "112px 56px", background: "var(--cream)", position: "relative", overflow: "hidden" }}>
      <span className="wm" style={{ bottom: -60, right: -40 }}>♜</span>
      <div style={{ maxWidth: 1280, margin: "0 auto", position: "relative", zIndex: 1 }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: isMobile ? 32 : 52, flexDirection: isMobile ? "column" : "row", gap: isMobile ? 12 : 0 }}>
          <div>
            <div className="section-eyebrow">Новости шахматного мира</div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(28px, 4vw, 52px)", fontWeight: 700, color: "var(--brown-dark)", lineHeight: 1.15 }}>Что происходит в шахматах</h2>
          </div>
          <Link to="/blog" style={{ fontFamily: "'Jost', sans-serif", fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold)", textDecoration: "none", display: "flex", alignItems: "center", gap: 6, borderBottom: "1px solid var(--gold)", paddingBottom: 2, whiteSpace: "nowrap" }}>
            Все новости →
          </Link>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? 16 : 28 }}>
          <Link
            to={`/blog/${featured.id}`}
            onMouseEnter={() => setHov("f")}
            onMouseLeave={() => setHov(null)}
            className="hover-lift"
            style={{
              border: "1px solid var(--parchment)",
              borderRadius: 2,
              cursor: "pointer",
              background: hov === "f" ? "var(--brown-dark)" : "var(--cream)",
              transition: "background 0.38s, border-color 0.38s",
              borderColor: hov === "f" ? "var(--brown-dark)" : "var(--parchment)",
              gridRow: "1 / 3",
              display: "flex",
              flexDirection: "column",
              textDecoration: "none",
              color: "inherit",
            }}
          >
            <div
              style={{
                height: 200,
                background: hov === "f" ? "linear-gradient(135deg, #3D2010 0%, #5C3D1E 100%)" : "linear-gradient(135deg, var(--cream-deep) 0%, var(--parchment) 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 80,
                opacity: featured.image ? 1 : 0.55,
                transition: "background 0.38s",
                flexShrink: 0,
                overflow: "hidden",
              }}
            >
              {featured.image ? (
                <img src={featured.image} alt={featured.title} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              ) : null}
            </div>
            <div style={{ padding: "28px 30px 30px", flex: 1, display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
                <span className="news-tag featured">{featured.tag}</span>
                <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, color: hov === "f" ? "rgba(246,240,227,0.45)" : "var(--ink-muted)", letterSpacing: "0.06em" }}>{featured.date}</span>
              </div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 700, lineHeight: 1.25, color: hov === "f" ? "var(--cream)" : "var(--brown-dark)", marginBottom: 16, transition: "color 0.38s" }}>{featured.title}</h3>
              <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 13.5, fontWeight: 300, lineHeight: 1.68, color: hov === "f" ? "rgba(246,240,227,0.62)" : "var(--ink-muted)", flex: 1, transition: "color 0.38s" }}>{featured.excerpt}</p>
              <div style={{ marginTop: 24, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, color: hov === "f" ? "rgba(246,240,227,0.38)" : "var(--ink-muted)", letterSpacing: "0.08em" }}>⏱ {featured.readTime} чтения</span>
                <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 11.5, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", display: "flex", alignItems: "center", gap: 5 }}>
                  Читать  <span style={{ display: "inline-block", transform: hov === "f" ? "translateX(4px)" : "translateX(0)", transition: "transform 0.3s" }}>→</span>
                </span>
              </div>
            </div>
          </Link>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {rest.map((n, i) => (
              <Link
                key={n.id}
                to={`/blog/${n.id}`}
                onMouseEnter={() => setHov(i)}
                onMouseLeave={() => setHov(null)}
                className="hover-lift"
                style={{
                  display: "flex",
                  border: "1px solid var(--parchment)",
                  borderRadius: 2,
                  cursor: "pointer",
                  overflow: "hidden",
                  background: hov === i ? "var(--brown-dark)" : "var(--cream)",
                  borderColor: hov === i ? "var(--brown-dark)" : "var(--parchment)",
                  transition: "background 0.35s, border-color 0.35s",
                  textDecoration: "none",
                  color: "inherit",
                }}
              >
                <div style={{ width: 4, flexShrink: 0, background: hov === i ? "var(--gold)" : "var(--parchment)", transition: "background 0.35s" }} />
                <div style={{ padding: "16px 20px", flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <span className="news-tag" style={{ background: hov === i ? "rgba(196,152,79,0.18)" : undefined, borderColor: hov === i ? "rgba(196,152,79,0.3)" : undefined }}>{n.tag}</span>
                    <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 10.5, color: hov === i ? "rgba(246,240,227,0.38)" : "var(--ink-muted)", letterSpacing: "0.05em", transition: "color 0.35s" }}>{n.date}</span>
                  </div>
                  <h4 style={{ fontFamily: "'Playfair Display', serif", fontSize: 15.5, fontWeight: 600, lineHeight: 1.3, color: hov === i ? "var(--cream)" : "var(--brown-dark)", marginBottom: 6, transition: "color 0.35s" }}>{n.title}</h4>
                  <p style={{ fontFamily: "'Jost', sans-serif", fontSize: 12.5, fontWeight: 300, lineHeight: 1.58, color: hov === i ? "rgba(246,240,227,0.55)" : "var(--ink-muted)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", transition: "color 0.35s" }}>{n.excerpt}</p>
                  <div style={{ marginTop: 10, fontFamily: "'Jost', sans-serif", fontSize: 10.5, color: hov === i ? "rgba(246,240,227,0.35)" : "var(--ink-muted)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span>⏱ {n.readTime} чтения</span>
                    <span style={{ color: "var(--gold)", letterSpacing: "0.1em" }}>Читать →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export const CTA = () => {
  const { isMobile } = useMobile();
  return (
  <section style={{ padding: isMobile ? "64px 16px" : "96px 56px", background: "var(--cream-deep)", position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 52px, rgba(196,152,79,0.035) 52px, rgba(196,152,79,0.035) 53px)` }} />
    <div style={{ maxWidth: 760, margin: "0 auto", textAlign: "center", position: "relative", zIndex: 1 }}>
      <div style={{ fontSize: 44, marginBottom: 12 }}>♟</div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, justifyContent: "center", marginBottom: 32, color: "var(--gold)", fontSize: 12, letterSpacing: "0.22em", textTransform: "uppercase", fontFamily: "'Jost', sans-serif" }}>
        <span style={{ flex: 1, maxWidth: 80, height: 1, background: "linear-gradient(90deg, transparent, var(--gold))" }} />
        Присоединяйтесь
        <span style={{ flex: 1, maxWidth: 80, height: 1, background: "linear-gradient(90deg, var(--gold), transparent)" }} />
      </div>
      <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(28px, 3.8vw, 50px)", fontWeight: 700, color: "var(--brown-dark)", lineHeight: 1.2, marginBottom: 18 }}>
        Ваша первая партия — <br /> <em style={{ color: "var(--gold)", fontStyle: "italic" }}>уже сегодня</em>
      </h2>
      <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 17, fontStyle: "italic", lineHeight: 1.72, color: "var(--ink-light)", maxWidth: 520, margin: "0 auto 36px" }}>
        Бесплатная регистрация — и через минуту вы уже играете. Никакого платежа, никаких обязательств.
      </p>
      <div style={{ display: "flex", gap: 14, justifyContent: "center", flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "stretch" : "center" }}>
        {[["Создать аккаунт", true, "/register"], ["Играть без регистрации", false, "/game-menu"]].map(([label, filled, to]) => (
          <Link key={label} to={to} style={{ fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 12 : 12.5, fontWeight: filled ? 500 : 400, letterSpacing: "0.15em", textTransform: "uppercase", padding: isMobile ? "14px 28px" : "16px 44px", background: filled ? "var(--brown-dark)" : "transparent", color: filled ? "var(--cream)" : "var(--brown-dark)", border: `1px solid ${filled ? "var(--brown-dark)" : "var(--parchment)"}`, borderRadius: 1, cursor: "pointer", transition: "all 0.3s", textDecoration: "none", textAlign: "center" }}
          onMouseEnter={e => { if (filled) { e.currentTarget.style.background = "var(--gold)"; e.currentTarget.style.borderColor = "var(--gold)"; e.currentTarget.style.color = "var(--brown-dark)"; } else { e.currentTarget.style.borderColor = "var(--gold)"; e.currentTarget.style.color = "var(--gold)"; } }}
          onMouseLeave={e => { if (filled) { e.currentTarget.style.background = "var(--brown-dark)"; e.currentTarget.style.borderColor = "var(--brown-dark)"; e.currentTarget.style.color = "var(--cream)"; } else { e.currentTarget.style.borderColor = "var(--parchment)"; e.currentTarget.style.color = "var(--brown-dark)"; } }}>
            {label}
          </Link>
        ))}
      </div>
    </div>
  </section>
  );
};

export const Footer = () => {
  const { isMobile } = useMobile();
  return (
  <footer style={{ background: "var(--brown-dark)", padding: isMobile ? "40px 16px 28px" : "56px 56px 36px", borderTop: "1px solid rgba(196,152,79,0.12)" }}>
    <div style={{ maxWidth: 1280, margin: "0 auto" }}>
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "2fr 1fr 1fr 1fr", gap: isMobile ? 32 : 52, marginBottom: 52 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 18 }}>
            <span style={{ fontSize: 26 }}>♟</span>
            <div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: "var(--cream)" }}>Gambito</div>
              <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 8.5, letterSpacing: "0.24em", textTransform: "uppercase", color: "var(--gold)", fontWeight: 500 }}>Шахматы для всех</div>
            </div>
          </div>
          <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15.5, fontStyle: "italic", lineHeight: 1.72, color: "rgba(246,240,227,0.42)", maxWidth: 240 }}>
            Открытая платформа для любителей шахмат. Играйте, учитесь, общайтесь.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
            <a href="https://t.me/+kDmPiP5kKCgwZTQy" target="_blank" rel="noopener noreferrer" style={{ fontFamily: "'Jost', sans-serif", fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(196,152,79,0.5)", textDecoration: "none", border: "1px solid rgba(196,152,79,0.2)", padding: "5px 10px", borderRadius: 1, transition: "color 0.2s, border-color 0.2s" }}
            onMouseEnter={e => { e.currentTarget.style.color = "var(--gold)"; e.currentTarget.style.borderColor = "var(--gold)"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "rgba(196,152,79,0.5)"; e.currentTarget.style.borderColor = "rgba(196,152,79,0.2)"; }}>Telegram</a>
          </div>
        </div>
        {[["Игра",[["Блиц","/game-menu"],["Рапид","/game-menu"],["Классика","/game-menu"]]],["Обучение",[["С нуля","/learn"],["Тактика","/learn"],["Стратегия","/learn"]]],["Ресурсы",[["Блог","/blog"],["Дебюты","/openings"],["Анализ","/analysis"]]]].map(([title, links]) => (
          <div key={title}>
            <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 10.5, fontWeight: 500, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 18 }}>{title}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {links.map(([l, to]) => (
                <Link key={l} to={to} style={{ fontFamily: "'Jost', sans-serif", fontSize: 13, fontWeight: 300, color: "rgba(246,240,227,0.42)", textDecoration: "none", transition: "color 0.2s" }}
                onMouseEnter={e => e.currentTarget.style.color = "var(--gold)"}
                onMouseLeave={e => e.currentTarget.style.color = "rgba(246,240,227,0.42)"}>{l}</Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{ borderTop: "1px solid rgba(196,152,79,0.1)", paddingTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexDirection: isMobile ? "column" : "row", gap: isMobile ? 8 : 0, textAlign: isMobile ? "center" : "left" }}>
        <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11.5, color: "rgba(246,240,227,0.25)", letterSpacing: "0.04em" }}>© 2025 Gambito. Все права защищены.</div>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 13.5, fontStyle: "italic", color: "rgba(196,152,79,0.35)" }}>«Каждый ход — новая возможность»</div>
      </div>
    </div>
  </footer>
  );
};
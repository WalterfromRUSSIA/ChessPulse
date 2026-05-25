import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { NEWS_ITEMS } from "../data/newsData";
import useMobile from "../useMobile";

export default function BlogPage() {
  const [filter, setFilter] = useState("Все");
  const { isMobile } = useMobile();

  // Уникальные категории
  const categories = useMemo(() => {
    const cats = NEWS_ITEMS.map((item) => item.tag);
    return ["Все", ...new Set(cats)];
  }, []);

  // Фильтрация
  const filteredNews = useMemo(() => {
    if (filter === "Все") return NEWS_ITEMS;
    return NEWS_ITEMS.filter((item) => item.tag === filter);
  }, [filter]);

  // Разделяем на главную новость и остальные
  const featuredNews = filteredNews[0];
  const otherNews = filteredNews.slice(1);

  // Хелпер для безопасного рендера изображений
  const NewsImage = ({ src, alt }) => (
    src ? (
      <img
        src={src}
        alt={alt}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
        }}
      />
    ) : (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "linear-gradient(135deg, var(--brown-dark) 0%, var(--ink-muted) 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 80,
          color: "var(--gold)",
          opacity: 0.2,
          userSelect: "none",
        }}
      >
        ♟
      </div>
    )
  );

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'Jost', sans-serif" }}>
      {/* ── Sticky Header ─────────────────────────────────────── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "rgba(246,240,227,0.96)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(196,152,79,0.2)",
          padding: isMobile ? "0 16px" : "0 56px",
          height: 60,
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 12 : 24,
        }}
      >
        <Link
          to="/"
          style={{
            fontFamily: "'Jost', sans-serif",
            fontSize: isMobile ? 11 : 12,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--ink-light)",
            textDecoration: "none",
            transition: "color 0.2s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--gold)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--ink-light)")}
        >
          ← На главную
        </Link>
        <div style={{ width: 1, height: 20, background: "var(--parchment)" }} />
        <span
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: isMobile ? 16 : 18,
            fontWeight: 700,
            color: "var(--brown-dark)",
          }}
        >
          Блог Gambito
        </span>
      </div>

      {/* ── Page Body ─────────────────────────────────────────── */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: isMobile ? "32px 16px 80px" : "60px 56px 100px" }}>
        {/* Заголовок */}
        <div style={{ marginBottom: 48, textAlign: "center" }}>
          <h1
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: "clamp(32px, 4vw, 48px)",
              fontWeight: 900,
              color: "var(--brown-dark)",
              lineHeight: 1.15,
              marginBottom: 12,
            }}
          >
            Новости шахматного мира
          </h1>
          <p
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 20,
              fontStyle: "italic",
              color: "var(--ink-muted)",
              maxWidth: 620,
              margin: "0 auto",
            }}
          >
            Аналитика турниров, разбор партий и полезные статьи для вашего роста.
          </p>
        </div>

        {/* Фильтры */}
        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "center",
            marginBottom: 56,
            flexWrap: "wrap",
          }}
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              style={{
                padding: "8px 20px",
                borderRadius: 30,
                border: "none",
                cursor: "pointer",
                fontFamily: "'Jost', sans-serif",
                fontSize: 12,
                fontWeight: 500,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                background: filter === cat ? "var(--brown-dark)" : "var(--parchment)",
                color: filter === cat ? "var(--gold)" : "var(--ink-muted)",
                transition: "all 0.3s ease",
                boxShadow: filter === cat ? "0 4px 12px rgba(42,24,6,0.15)" : "none",
                transform: filter === cat ? "translateY(-1px)" : "none",
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Главная новость (Featured) */}
        {featuredNews && (
          <Link
            to={`/blog/${featuredNews.id}`}
            style={{ textDecoration: "none", color: "inherit", display: "block" }}
          >
            <div
              style={{
                marginBottom: 64,
                borderRadius: 8,
                overflow: "hidden",
                background: "var(--cream-deep)",
                border: "1px solid var(--parchment)",
                display: "flex",
                flexWrap: "wrap",
                cursor: "pointer",
                transition: "transform 0.35s cubic-bezier(0.16,1,0.3,1), box-shadow 0.35s ease",
                boxShadow: "0 10px 30px rgba(26,8,0,0.04)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-4px)";
                e.currentTarget.style.boxShadow = "0 16px 40px rgba(26,8,0,0.08)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 10px 30px rgba(26,8,0,0.04)";
              }}
            >
              {/* Изображение */}
              <div
                style={{
                  flex: "1 1 320px",
                  minHeight: 320,
                  background: "var(--cream)",
                  overflow: "hidden",
                }}
              >
                <NewsImage src={featuredNews.image} alt={featuredNews.title} />
              </div>

              {/* Текст */}
              <div
                style={{
                  flex: "1 1 420px",
                  padding: "44px 40px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: "fit-content",
                    padding: "4px 12px",
                    borderRadius: 4,
                    background: "var(--gold)",
                    color: "var(--brown-dark)",
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    marginBottom: 18,
                  }}
                >
                  {featuredNews.tag}
                </span>
                <h2
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    fontSize: 30,
                    fontWeight: 700,
                    color: "var(--brown-dark)",
                    lineHeight: 1.25,
                    marginBottom: 16,
                  }}
                >
                  {featuredNews.title}
                </h2>
                <p
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontSize: 18,
                    lineHeight: 1.65,
                    color: "var(--ink-light)",
                    marginBottom: 28,
                    flex: 1,
                  }}
                >
                  {featuredNews.excerpt}
                </p>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    fontFamily: "'Jost', sans-serif",
                    fontSize: 12,
                    color: "var(--ink-muted)",
                  }}
                >
                  <span>{featuredNews.date}</span>
                  <span style={{ width: 3, height: 3, borderRadius: "50%", background: "var(--parchment)" }} />
                  <span>Чтение: {featuredNews.readTime}</span>
                </div>
              </div>
            </div>
          </Link>
        )}

        {/* Сетка остальных новостей */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 28,
          }}
        >
          {otherNews.map((item) => (
            <Link key={item.id} to={`/blog/${item.id}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div
                style={{
                  background: "var(--cream)",
                  border: "1px solid var(--parchment)",
                  borderRadius: 6,
                  overflow: "hidden",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  transition: "all 0.3s cubic-bezier(0.16,1,0.3,1)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-4px)";
                  e.currentTarget.style.boxShadow = "0 12px 24px rgba(26,8,0,0.06)";
                  e.currentTarget.style.borderColor = "var(--gold)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                  e.currentTarget.style.borderColor = "var(--parchment)";
                }}
              >
                {/* Мини-изображение */}
                <div style={{ height: 180, background: "var(--cream)", overflow: "hidden" }}>
                  <NewsImage src={item.image} alt={item.title} />
                </div>

                {/* Контент карточки */}
                <div style={{ padding: "24px 22px 20px", display: "flex", flexDirection: "column", flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 12,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'Jost', sans-serif",
                        fontSize: 10.5,
                        fontWeight: 600,
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        color: "var(--gold)",
                        padding: "3px 8px",
                        background: "rgba(196,152,79,0.1)",
                        borderRadius: 3,
                      }}
                    >
                      {item.tag}
                    </span>
                    <span
                      style={{
                        fontFamily: "'Jost', sans-serif",
                        fontSize: 11,
                        color: "var(--ink-muted)",
                      }}
                    >
                      {item.date}
                    </span>
                  </div>

                  <h3
                    style={{
                      fontFamily: "'Playfair Display', serif",
                      fontSize: 19,
                      fontWeight: 700,
                      color: "var(--brown-dark)",
                      lineHeight: 1.35,
                      marginBottom: 10,
                    }}
                  >
                    {item.title}
                  </h3>

                  <p
                    style={{
                      fontFamily: "'Jost', sans-serif",
                      fontSize: 13.5,
                      lineHeight: 1.65,
                      color: "var(--ink-muted)",
                      flex: 1,
                      marginBottom: 16,
                    }}
                  >
                    {item.excerpt}
                  </p>

                  <div
                    style={{
                      marginTop: "auto",
                      paddingTop: 14,
                      borderTop: "1px solid var(--parchment)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontFamily: "'Jost', sans-serif", fontSize: 11.5, color: "var(--ink-muted)" }}>
                      ⏱ {item.readTime}
                    </span>
                    <span
                      style={{
                        fontFamily: "'Jost', sans-serif",
                        fontSize: 12,
                        fontWeight: 500,
                        color: "var(--gold)",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Читать →
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
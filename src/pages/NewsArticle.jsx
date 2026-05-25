import { useParams, Link, useNavigate } from "react-router-dom";
import { NEWS_ITEMS } from "../data/newsData";
import { useEffect } from "react";
import useMobile from "../useMobile";

export default function NewsArticle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isMobile } = useMobile();
  
  // Поиск статьи по ID
  const article = NEWS_ITEMS.find(n => n.id === parseInt(id));

  // Если статья не найдена — редирект на список новостей
  useEffect(() => {
    if (!article) navigate("/blog");
  }, [article, navigate]);

  if (!article) return null;

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'Jost', sans-serif" }}>
      
      {/* ── Sticky Header (как в LearnPage/BlogPage) ─────────────────── */}
      <div style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(246,240,227,0.96)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(196,152,79,0.2)",
        padding: isMobile ? "0 16px" : "0 56px", height: 60,
        display: "flex", alignItems: "center", gap: isMobile ? 12 : 24,
      }}>
        <Link to="/blog" style={{
          fontFamily: "'Jost', sans-serif", fontSize: isMobile ? 11 : 12, letterSpacing: "0.14em",
          textTransform: "uppercase", color: "var(--ink-light)", textDecoration: "none",
          transition: "color 0.2s", whiteSpace: "nowrap",
        }}
        onMouseEnter={(e) => e.currentTarget.style.color = "var(--gold)"}
        onMouseLeave={(e) => e.currentTarget.style.color = "var(--ink-light)"}
        >
          ← Все новости
        </Link>
        <div style={{ width: 1, height: 20, background: "var(--parchment)" }} />
        <span style={{
          fontFamily: "'Playfair Display', serif", fontSize: isMobile ? 15 : 18, fontWeight: 700,
          color: "var(--brown-dark)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {article.tag}
        </span>
      </div>

      {/* ── Article Content ─────────────────────────────────────────── */}
      <article style={{ maxWidth: 800, margin: "0 auto", padding: isMobile ? "32px 16px 80px" : "60px 56px 100px" }}>
        
        {/* Заголовок статьи */}
        <div style={{ marginBottom: 40, textAlign: "center" }}>
          <div style={{
            display: "inline-block", padding: "6px 16px", borderRadius: 4,
            background: "var(--gold)", color: "var(--brown-dark)",
            fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase",
            marginBottom: 20
          }}>
            {article.tag}
          </div>
          
          <h1 style={{
            fontFamily: "'Playfair Display', serif", fontSize: "clamp(32px, 4vw, 48px)",
            fontWeight: 900, color: "var(--brown-dark)", lineHeight: 1.2, marginBottom: 20
          }}>
            {article.title}
          </h1>
          
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "center", gap: 16,
            fontFamily: "'Jost', sans-serif", fontSize: 13, color: "var(--ink-muted)"
          }}>
            <span>{article.date}</span>
            <span style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--parchment)" }} />
            <span>Время чтения: {article.readTime}</span>
          </div>
        </div>

        {/* Разделитель */}
        <div style={{
          height: 2, width: 80, background: "var(--gold)", margin: "0 auto 50px",
          borderRadius: 1
        }} />

        {/* --- ДИНАМИЧЕСКИЙ КОНТЕНТ (Текст + Фото) --- */}
        <div style={{
          fontFamily: "'Cormorant Garamond', serif", fontSize: 20, lineHeight: 1.85,
          color: "var(--ink-light)", marginBottom: 40
        }}>
          {article.contentBlocks?.map((block, index) => {
            
            // 1. Рендер текста
            if (block.type === "text") {
              return (
                <p key={`text-${index}`} style={{ marginBottom: 24 }}>
                  {block.text}
                </p>
              );
            }

            // 2. Рендер фото
            if (block.type === "image") {
              return (
                <figure key={`img-${index}`} style={{ margin: "40px auto", maxWidth: "100%", textAlign: "center" }}>
                  <img
                    src={block.src}
                    alt={block.alt || "News image"}
                    style={{
                      width: "100%",
                      maxHeight: "600px",
                      objectFit: "cover",
                      borderRadius: "8px",
                      boxShadow: "0 12px 32px rgba(26,8,0,0.12)",
                      border: "1px solid var(--parchment)"
                    }}
                  />
                  {block.caption && (
                    <figcaption style={{
                      marginTop: 12,
                      fontFamily: "'Jost', sans-serif",
                      fontSize: 13,
                      fontStyle: "italic",
                      color: "var(--ink-muted)",
                      lineHeight: 1.5
                    }}>
                      {block.caption}
                    </figcaption>
                  )}
                </figure>
              );
            }

            return null;
          })}
        </div>

        {/* Футер статьи */}
        <div style={{
          marginTop: 80, paddingTop: 30, borderTop: "1px solid var(--parchment)",
          textAlign: "center"
        }}>
          <p style={{
            fontFamily: "'Playfair Display', serif", fontSize: 24, fontStyle: "italic",
            color: "var(--brown-dark)", marginBottom: 20
          }}>
            «Каждый ход — новая возможность»
          </p>
          <Link to="/blog" style={{
            display: "inline-block", padding: "12px 32px",
            background: "var(--brown-dark)", color: "var(--cream)",
            borderRadius: 4, textDecoration: "none", fontFamily: "'Jost', sans-serif",
            fontSize: 12, letterSpacing: "0.12em", textTransform: "uppercase",
            transition: "all 0.3s"
          }}
          onMouseEnter={e => e.currentTarget.style.background = "var(--gold)"}
          onMouseLeave={e => e.currentTarget.style.background = "var(--brown-dark)"}
          >
            Вернуться к новостям
          </Link>
        </div>

      </article>
    </div>
  );
}
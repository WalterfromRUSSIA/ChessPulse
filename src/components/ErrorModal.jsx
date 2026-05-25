export default function ErrorModal({ message, onClose }) {
  if (!message) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "rgba(26,15,5,0.55)",
        animation: "fadeIn 0.2s ease",
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "var(--cream)",
          borderRadius: 6,
          boxShadow: "0 16px 48px rgba(26,15,5,0.35)",
          width: "100%", maxWidth: 380,
          padding: "32px 28px 24px",
          textAlign: "center",
          animation: "fadeUp 0.25s ease",
        }}
      >
        <div style={{ fontSize: 36, marginBottom: 8, lineHeight: 1 }}>♟</div>

        <p style={{
          fontFamily: "'Jost', sans-serif", fontSize: 14,
          color: "var(--brown-dark)", lineHeight: 1.55,
          margin: "8px 0 20px",
        }}>
          {message}
        </p>

        <button
          onClick={onClose}
          style={{
            padding: "10px 24px",
            background: "var(--brown-dark)",
            color: "var(--cream)",
            border: "none", borderRadius: 4,
            cursor: "pointer",
            fontFamily: "'Jost', sans-serif", fontSize: 12.5, fontWeight: 600,
            letterSpacing: "0.03em",
            transition: "background 0.2s",
          }}
          onMouseEnter={e => e.currentTarget.style.background = "var(--brown-mid)"}
          onMouseLeave={e => e.currentTarget.style.background = "var(--brown-dark)"}
        >
          Хорошо
        </button>
      </div>
    </div>
  );
}

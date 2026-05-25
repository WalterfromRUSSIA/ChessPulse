// src/pages/LoginPage.jsx
import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import ErrorModal from "../components/ErrorModal";
import useMobile from "../useMobile";

export default function LoginPage() {
  const { login, error, clearError } = useContext(AuthContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const { isMobile } = useMobile();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await login(email, password);
    if (success) navigate("/");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--cream)" }}>
      <div style={{ background: "white", padding: isMobile ? 24 : 40, borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", width: "100%", maxWidth: 400, margin: isMobile ? "0 16px" : 0 }}>
        <h2 style={{ textAlign: "center", marginBottom: 24, fontFamily: "'Playfair Display', serif", color: "var(--brown-dark)" }}>Вход в Gambito</h2>
        
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <input 
            type="email" 
            placeholder="Email" 
            required 
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={{ padding: 12, border: "1px solid var(--parchment)", borderRadius: 4 }} 
          />
          <input 
            type="password" 
            placeholder="Пароль" 
            required 
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={{ padding: 12, border: "1px solid var(--parchment)", borderRadius: 4 }} 
          />
          <button type="submit" style={{ padding: 12, background: "var(--brown-dark)", color: "white", border: "none", borderRadius: 4, cursor: "pointer", fontWeight: 600 }}>
            Войти
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 16, fontSize: 14, color: "var(--ink-muted)" }}>
          Нет аккаунта? <Link to="/register" style={{ color: "var(--gold)", fontWeight: 600 }}>Зарегистрироваться</Link>
        </p>
      </div>
      <ErrorModal message={error} onClose={clearError} />
    </div>
  );
}
import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// Импорт компонентов из ./components
// Убедитесь, что в components.jsx есть экспортированный компонент Nav!
import { Nav, Hero, Ticker, Learning, PlayModes, News, CTA, Footer } from "./components";

// Импорт страниц
import GameMenu from "./pages/GameMenu";
import GamePage from "./pages/GamePage";
import AnalysisPage from "./pages/AnalysisPage";
import LearnPage from "./pages/LearnPage";
import LessonPlayer from "./pages/LessonPlayer";
import BlogPage from "./pages/BlogPage";
import NewsArticle from "./pages/NewsArticle";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import OnlineLobby from "./pages/OnlineLobby";
import OpeningsPage from "./pages/OpeningsPage";
import OpeningPlayer from "./pages/OpeningPlayer";

import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";

function AppContent() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  return (
    <>
      <Nav scrolled={scrolled} />
      <main>
        <Hero />
        <Ticker />
        <Learning />
        <PlayModes />
        <News />
        <CTA />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    // AuthProvider должен быть выше Router, чтобы контекст авторизации был доступен во всех страницах
    <AuthProvider>
      <SocketProvider>
        <Router>
          <Routes>
            <Route path="/" element={<AppContent />} />
            <Route path="/game-menu" element={<GameMenu />} />
            <Route path="/game" element={<GamePage />} />
            <Route path="/analysis" element={<AnalysisPage />} />
            
            {/* Обучение */}
            <Route path="/learn/:trackKey?" element={<LearnPage />} />
            <Route path="/lesson/:lessonId" element={<LessonPlayer />} />
            
            {/* Блог */}
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:id" element={<NewsArticle />} />
            
            {/* Авторизация (Новые маршруты) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Дебюты */}
            <Route path="/openings" element={<OpeningsPage />} />
            <Route path="/openings/:openingName" element={<OpeningPlayer />} />

            {/* Онлайн-игра */}
            <Route path="/online-lobby" element={<OnlineLobby />} />
          </Routes>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}
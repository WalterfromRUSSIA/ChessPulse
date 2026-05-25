// src/context/AuthContext.jsx
import { createContext, useState, useEffect, useCallback, useContext } from "react";
import axios from "axios";

export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [progress, setProgress] = useState({}); // Храним прогресс из БД
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const clearError = () => setError(null);

  // Загрузка прогресса из БД
  const fetchProgress = useCallback(async (userId) => {
    try {
      const res = await axios.get(`http://localhost:3001/api/progress/${userId}`);
      setProgress(res.data);
    } catch (error) {
      console.error("Ошибка загрузки прогресса:", error);
    }
  }, []);

  // Проверка сессии при старте
  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");
    if (token && savedUser) {
      const userObj = JSON.parse(savedUser);
      setUser(userObj);
      fetchProgress(userObj.id);
    }
    setLoading(false);
  }, [fetchProgress]);

  const login = async (email, password) => {
    try {
      const res = await axios.post("http://localhost:3001/api/auth/login", { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      setUser(res.data.user);
      await fetchProgress(res.data.user.id); // Загружаем прогресс сразу после входа
      return true;
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка входа");
      return false;
    }
  };

  const register = async (username, email, password) => {
    try {
      const res = await axios.post("http://localhost:3001/api/auth/register", { username, email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      setUser(res.data.user);
      await fetchProgress(res.data.user.id);
      return true;
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка регистрации");
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("gambito_progress"); // На всякий случай чистим старый кэш
    setUser(null);
    setProgress({}); // Очищаем прогресс из состояния
  };

  // Функция для сохранения статуса урока (вызывается после решения задачи)
  const updateLessonStatus = async (lessonId, status) => {
    if (!user) return;
    // 1. Оптимистично обновляем интерфейс
    setProgress(prev => ({ ...prev, [lessonId]: status }));
    // 2. Отправляем в БД
    try {
      await axios.post("http://localhost:3001/api/progress", {
        userId: user.id,
        lessonId,
        status
      });
    } catch (error) {
      console.error("Ошибка сохранения прогресса:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, progress, login, register, logout, updateLessonStatus, loading, error, clearError }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
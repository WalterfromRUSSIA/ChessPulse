// src/data/learnData.js

export const TRACKS = {
    // ════════════════════════════════════════════════
    //  НАЧИНАЮЩИЕ
    // ════════════════════════════════════════════════
    beginner: {
      key: "beginner",
      label: "Начинающие",
      icon: "♙",
      color: "#C4984F",
      desc: "С нуля до первых побед. Без спешки — в своём темпе.",
      categories: [
        {
          key: "basics",
          title: "Основы шахмат",
          icon: "♟",
          lessons: [
            { key: "pieces",    title: "Как ходят фигуры",   count: 6,  icon: "♞", difficulty: "easy", local: true },
            { key: "board",     title: "Доска и нотация",    count: 4,  icon: "📋", difficulty: "easy", local: true },
            { key: "value",     title: "Ценность фигур",     count: 5,  icon: "⚖️", difficulty: "easy", local: true },
            { key: "castling",  title: "Рокировка",                  count: 6,  icon: "🏰", difficulty: "easy", local: true },
            { key: "enpassant", title: "Взятие на проходе",         count: 3,  icon: "⏭️", difficulty: "easy", local: true },
          ],
        },
        {
          key: "checkmate",
          title: "Мат и атака",
          icon: "⚔️",
          lessons: [
{ key: "mate1", title: "Мат в 1 ход", count: 10, icon: "♚", difficulty: "easy", local: true },
            { key: "mate2",     title: "Мат в 2 хода",       count: 10, icon: "♛", difficulty: "medium", local: true },
            { key: "patterns",  title: "Матовые конструкции", count: 10, icon: "🏁", difficulty: "medium", local: true },
          ],
        },
        {
          key: "tactics_basic",
          title: "Первая тактика",
          icon: "🍴",
          lessons: [
            { key: "fork",      title: "Вилка",               count: 7, icon: "🍴", difficulty: "easy",   local: true, themes: ["fork"], minRating: 0, maxRating: 1400 },
            { key: "capture",   title: "Связка",               count: 7,  icon: "📌", difficulty: "easy",   local: true, themes: ["pin"], minRating: 0, maxRating: 1200 },
            { key: "check",     title: "Двойной шах",          count: 3,  icon: "⚡", difficulty: "medium", local: true, themes: ["doubleCheck"], minRating: 800, maxRating: 1600 },
          ],
        },
      ],
    },
    // ════════════════════════════════════════════════
    //  ПРОДВИНУТЫЕ
    // ════════════════════════════════════════════════
    advanced: {
      key: "advanced",
      label: "Продвинутые",
      icon: "♛",
      color: "#7C6ABB",
      desc: "Тактика, стратегия и эндшпиль — для тех, кто хочет играть лучше.",
      categories: [
        {
          key: "fundamental_tactics",
          title: "Фундаментальная тактика",
          icon: "⛓️",
          lessons: [
            { key: "pin",        title: "Промежуточный ход", count: 5,  icon: "⏭️", difficulty: "hard",   local: true, themes: ["intermediate"], minRating: 1000, maxRating: 1800 },
            { key: "skewer",     title: "Вскрытое нападение",   count: 10, icon: "🌀", difficulty: "hard",   local: true, themes: ["discoveredAttack"], minRating: 1000, maxRating: 1800 },
            { key: "double_check", title: "Перегрузка",         count: 10, icon: "🔄", difficulty: "hard",   local: true, themes: ["overload"], minRating: 1000, maxRating: 1800 },
            { key: "discovered", title: "Десперадо",        count: 5, icon: "👁",  difficulty: "medium", local: true, themes: ["discoveredCheck", "discoveredAttack"], minRating: 1000, maxRating: 1800 },
            { key: "battery",    title: "Контршах",             count: 5, icon: "🔋", difficulty: "hard", local: true, themes: ["xRayAttack"], minRating: 1200, maxRating: 2000 },
          ],
        },
        {
          key: "advanced_tactics",
          title: "Продвинутая тактика",
          icon: "🎯",
          lessons: [
            { key: "deflection",  title: "Отвлечение",         count: 10, icon: "↗️", difficulty: "hard", local: true, themes: ["deflection"], minRating: 1200, maxRating: 2000 },
            { key: "decoy",       title: "Завлечение",         count: 10, icon: "🪝", difficulty: "hard", local: true, themes: ["attraction"], minRating: 1200, maxRating: 2000 },
            { key: "xray",        title: "Рентген",            count: 7,  icon: "🔬", difficulty: "hard",   local: true, themes: ["xRayAttack"], minRating: 1200, maxRating: 2000 },
            { key: "interference",title: "Перекрытие",         count: 7, icon: "🚧", difficulty: "hard", local: true, themes: ["interference"], minRating: 1400, maxRating: 2200 },
            { key: "clearance",   title: "Освобождение",        count: 5, icon: "🛤️", difficulty: "hard", local: true, themes: ["clearance"], minRating: 1400, maxRating: 2200 },
            { key: "zugzwang",    title: "Цугцванг",           count: 4, icon: "😬", difficulty: "hard", local: true, themes: ["zugzwang"], minRating: 1400, maxRating: 2200 },
          ],
        },
        {
          key: "endgame",
          title: "Эндшпиль",
          icon: "🏁",
          lessons: [
            { key: "king_pawn",   title: "Король и пешка",     count: 5, icon: "♔", difficulty: "medium", local: true, themes: ["pawnEndgame"], minRating: 800, maxRating: 1800 },
            { key: "rook_end",    title: "Базовые ладейные окончания", count: 8, icon: "♖", difficulty: "hard", local: true, themes: ["rookEndgame"], minRating: 1000, maxRating: 2000 },
            { key: "opposition",  title: "Оппозиция",          count: 6, icon: "↔️", difficulty: "medium", local: true, themes: ["pawnEndgame", "endgame"], minRating: 800, maxRating: 1600 },
          ],
        },
      ],
    },
    // ════════════════════════════════════════════════
    //  ПАРТИИ МАСТЕРОВ
    // ════════════════════════════════════════════════
    masters: {
      key: "masters",
      label: "Партии мастеров",
      icon: "🏆",
      color: "#D44040",
      desc: "Учитесь у великих. Реальные партии с комментариями и ключевыми идеями.",
      categories: [
        {
          key: "strategy_themes",
          title: "Стратегические темы",
          icon: "📖",
          lessons: [
            { key: "outpost",       title: "Форпост",             count: 1, icon: "🏔️", difficulty: "hard" },
            { key: "doublecheck",  title: "Двойной шах",        count: 1, icon: "⚡", difficulty: "hard" },
            { key: "overload",     title: "Перегрузка",         count: 1, icon: "🔄", difficulty: "hard" },
            { key: "interference",title: "Перекрытие",         count: 1, icon: "🚧", difficulty: "hard" },
          ],
        },

      ],
    },
  };
  
  // Утилиты для отображения сложности
  export const getDifficultyLabel = (d) =>
    ({ easy: "Лёгкий", medium: "Средний", hard: "Сложный" }[d] ?? d);
  
  export const getDifficultyColor = (d) =>
    ({ 
      easy: "var(--color-text-success, #4ade80)", 
      medium: "var(--color-text-warning, #facc15)", 
      hard: "var(--color-text-danger, #f87171)" 
    }[d]);
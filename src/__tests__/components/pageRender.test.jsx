import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

// Mock socket.io-client globally
vi.mock('socket.io-client', () => ({
  default: vi.fn(() => ({
    on: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
    connect: vi.fn(),
  })),
  io: vi.fn(() => ({
    on: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
    connect: vi.fn(),
  })),
}));

// Mock axios
vi.mock('axios', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: [] })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
  },
  get: vi.fn(() => Promise.resolve({ data: [] })),
  post: vi.fn(() => Promise.resolve({ data: {} })),
}));

// Mock Stockfish worker
vi.mock('/stockfish-18-lite.js', () => {
  return class {
    constructor() { this.onmessage = null; }
    postMessage() {}
    terminate() {}
  };
});

// Mock react-chessboard more completely
vi.mock('react-chessboard', () => ({
  Chessboard: vi.fn(({ options }) => {
    return (
      <div data-testid="chessboard">
        <div data-testid="board-position">{options?.position || ''}</div>
        <div data-testid="board-orientation">{options?.boardOrientation || 'white'}</div>
      </div>
    );
  }),
}));

const mockUser = { id: 1, username: 'testuser', email: 'test@test.com' };
const mockProgress = { 'beginner-pieces': 'done', 'beginner-board': 'done' };
const mockUpdateLessonStatus = vi.fn();
const mockLogout = vi.fn();

function renderWithProviders(ui, { user = mockUser, progress = mockProgress, route = '/' } = {}) {
  return render(
    <AuthContext.Provider value={{ user, progress, updateLessonStatus: mockUpdateLessonStatus, logout: mockLogout }}>
      <MemoryRouter initialEntries={[route]}>
        {ui}
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

// ─── LANDING PAGE ──────────────────────────────────────────

describe('Landing page', () => {
  test('renders Hero section heading', async () => {
    const { Hero } = await import('../../components');
    renderWithProviders(<Hero />);
    expect(screen.getByText(/Шахматы/)).toBeInTheDocument();
  });

  test('renders Learning section', async () => {
    const { Learning } = await import('../../components');
    renderWithProviders(<Learning />);
    expect(screen.getByText('Учитесь в своём темпе')).toBeInTheDocument();
  });

  test('Learning section has 3 level cards', async () => {
    const { Learning } = await import('../../components');
    const { container } = renderWithProviders(<Learning />);
    const links = container.querySelectorAll('a[href^="/learn/"]');
    expect(links).toHaveLength(3);
  });

  test('renders PlayModes section', async () => {
    const { PlayModes } = await import('../../components');
    renderWithProviders(<PlayModes />);
    expect(screen.getByText(/формат игры/)).toBeInTheDocument();
  });

  test('renders CTA section', async () => {
    const { CTA } = await import('../../components');
    renderWithProviders(<CTA />);
    expect(screen.getByText(/первая партия/)).toBeInTheDocument();
  });
});

// ─── LEARN PAGE ────────────────────────────────────────────

describe('LearnPage', () => {
  test('renders page title when authenticated', async () => {
    const LearnPage = (await import('../../pages/LearnPage')).default;
    renderWithProviders(<LearnPage />);
    expect(screen.getByText('Выберите свой уровень')).toBeInTheDocument();
  });

  test('renders all three track tabs', async () => {
    const LearnPage = (await import('../../pages/LearnPage')).default;
    renderWithProviders(<LearnPage />);
    expect(screen.getByText('Начинающие')).toBeInTheDocument();
    expect(screen.getByText('Продвинутые')).toBeInTheDocument();
    expect(screen.getByText('Партии мастеров')).toBeInTheDocument();
  });

  test('shows login prompt when not authenticated', async () => {
    const LearnPage = (await import('../../pages/LearnPage')).default;
    renderWithProviders(<LearnPage />, { user: null, progress: {} });
    expect(screen.getByText(/войдите в систему/)).toBeInTheDocument();
  });

  test('renders lesson categories', async () => {
    const LearnPage = (await import('../../pages/LearnPage')).default;
    renderWithProviders(<LearnPage />);
    expect(screen.getByText('Основы шахмат')).toBeInTheDocument();
  });
});

// ─── ANALYSIS PAGE ─────────────────────────────────────────

describe('AnalysisPage', () => {
  test('renders page title', async () => {
    const AnalysisPage = (await import('../../pages/AnalysisPage')).default;
    renderWithProviders(<AnalysisPage />);
    expect(screen.getByText('Анализ позиции')).toBeInTheDocument();
  });

  test('renders chess board', async () => {
    const AnalysisPage = (await import('../../pages/AnalysisPage')).default;
    renderWithProviders(<AnalysisPage />);
    const boards = screen.getAllByTestId('chessboard');
    expect(boards.length).toBeGreaterThanOrEqual(1);
  });

  test('renders Stockfish status', async () => {
    const AnalysisPage = (await import('../../pages/AnalysisPage')).default;
    renderWithProviders(<AnalysisPage />);
    expect(screen.getByText(/Загрузка движка/)).toBeInTheDocument();
  });
});

// ─── LOGIN PAGE ────────────────────────────────────────────

describe('LoginPage', () => {
  test('renders login form', async () => {
    const LoginPage = (await import('../../pages/LoginPage')).default;
    renderWithProviders(<LoginPage />, { user: null });
    expect(screen.getByText(/Вход/i)).toBeInTheDocument();
  });

  test('renders email input', async () => {
    const LoginPage = (await import('../../pages/LoginPage')).default;
    renderWithProviders(<LoginPage />, { user: null });
    const emailInput = screen.getByPlaceholderText(/email/i);
    expect(emailInput).toBeInTheDocument();
  });

  test('renders password input', async () => {
    const LoginPage = (await import('../../pages/LoginPage')).default;
    renderWithProviders(<LoginPage />, { user: null });
    const passwordInput = screen.getByPlaceholderText(/пароль/i);
    expect(passwordInput).toBeInTheDocument();
  });
});

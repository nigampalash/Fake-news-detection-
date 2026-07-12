import { create } from 'zustand'

interface AuthState {
  token: string | null;
  userEmail: string | null;
  isAuthenticated: boolean;
  theme: 'light' | 'dark';
  login: (token: string, email: string) => void;
  logout: () => void;
  toggleTheme: () => void;
}

export const useAuthStore = create<AuthState>((set) => {
  // Check if token exists in localStorage (client-side only)
  const isClient = typeof window !== 'undefined';
  const savedToken = isClient ? localStorage.getItem('fnds_token') : null;
  const savedEmail = isClient ? localStorage.getItem('fnds_email') : null;
  const savedTheme = isClient ? (localStorage.getItem('fnds_theme') as 'light' | 'dark' | null) || 'dark' : 'dark';

  // Apply theme class
  if (isClient) {
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  return {
    token: savedToken,
    userEmail: savedEmail,
    isAuthenticated: !!savedToken,
    theme: savedTheme,
    login: (token: string, email: string) => {
      if (isClient) {
        localStorage.setItem('fnds_token', token);
        localStorage.setItem('fnds_email', email);
      }
      set({ token, userEmail: email, isAuthenticated: true });
    },
    logout: () => {
      if (isClient) {
        localStorage.removeItem('fnds_token');
        localStorage.removeItem('fnds_email');
      }
      set({ token: null, userEmail: null, isAuthenticated: false });
    },
    toggleTheme: () => {
      set((state) => {
        const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
        if (isClient) {
          localStorage.setItem('fnds_theme', nextTheme);
          if (nextTheme === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
        return { theme: nextTheme };
      });
    }
  };
});

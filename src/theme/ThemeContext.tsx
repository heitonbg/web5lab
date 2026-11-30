import { useEffect, type ReactNode } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.ts';
import { ThemeContext, themeSchema } from './context.ts';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const initial = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const [theme, setTheme] = useLocalStorage('todo-app:theme', initial, themeSchema);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return (
    <ThemeContext
      value={{ theme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }}
    >
      {children}
    </ThemeContext>
  );
}

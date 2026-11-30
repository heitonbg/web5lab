import { createContext, useContext } from 'react';
import { z } from 'zod';

export const themeSchema = z.enum(['light', 'dark']);
type Theme = z.infer<typeof themeSchema>;
export const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void } | null>(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('Тема доступна внутри ThemeProvider.');
  return context;
}

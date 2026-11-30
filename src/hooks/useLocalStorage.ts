import { useEffect, useState } from 'react';
import type { ZodType } from 'zod';

export function useLocalStorage<Value>(key: string, initialValue: Value, schema: ZodType<Value>) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved === null) return initialValue;
      const parsed = schema.safeParse(JSON.parse(saved));
      return parsed.success ? parsed.data : initialValue;
    } catch {
      return initialValue;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Значение остаётся в памяти, если браузер запрещает запись. */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

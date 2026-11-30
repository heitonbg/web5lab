import type { ReactNode } from 'react';
import { useAppSelector } from '../app/hooks.ts';
import { selectPending } from '../features/history/historySlice.ts';
import styles from '../styles/shared.module.css';

export function SubmitButton({ children }: { children: ReactNode }) {
  const pending = useAppSelector(selectPending);
  return (
    <button className={styles.primary} type="submit" disabled={pending}>
      {children}
    </button>
  );
}

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks.ts';
import { redo, undo } from './commands.ts';
import { selectPending, selectRedo, selectUndo } from './historySlice.ts';
import styles from './HistoryControls.module.css';

export function HistoryControls() {
  const dispatch = useAppDispatch();
  const pending = useAppSelector(selectPending);
  const previous = useAppSelector(selectUndo);
  const next = useAppSelector(selectRedo);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.altKey ||
        !(event.ctrlKey || event.metaKey) ||
        event.code !== 'KeyZ'
      )
        return;
      const target = event.target;
      if (target instanceof HTMLElement && (
        target.closest(
          'input:not([type="checkbox"]):not([type="radio"]), textarea, select',
        ) ||
        target.isContentEditable
      ))
        return;
      event.preventDefault();
      dispatch(event.shiftKey ? redo() : undo());
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);
  return (
    <div className={styles.controls} role="group" aria-label="История действий">
      <button
        type="button"
        disabled={pending || !previous}
        onClick={() => dispatch(undo())}
        aria-keyshortcuts="Control+Z"
      >
        {previous ? `Отменить: ${previous.label}` : 'Отменить действие'}
      </button>
      <button
        type="button"
        disabled={pending || !next}
        onClick={() => dispatch(redo())}
        aria-keyshortcuts="Control+Shift+Z"
      >
        {next ? `Повторить: ${next.label}` : 'Повторить действие'}
      </button>
      {pending && <span role="status">Сохранение на сервере…</span>}
    </div>
  );
}

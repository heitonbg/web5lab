import { useAppDispatch, useAppSelector } from '../../app/hooks.ts';
import { undo } from '../history/commands.ts';
import { selectPending, selectUndo } from '../history/historySlice.ts';
import { dismiss } from './uiSlice.ts';
import styles from './Notification.module.css';

export function Notification() {
  const dispatch = useAppDispatch();
  const notice = useAppSelector((state) => state.ui.notice);
  const previous = useAppSelector(selectUndo);
  const pending = useAppSelector(selectPending);
  if (!notice) return null;
  return (
    <div className={styles.notice}>
      <p role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.message}</p>
      {notice.undoId && notice.undoId === previous?.id && (
        <button type="button" disabled={pending} onClick={() => dispatch(undo(notice.undoId))}>
          Отменить
        </button>
      )}
      <button type="button" onClick={() => dispatch(dismiss())} aria-label="Закрыть уведомление">
        ×
      </button>
    </div>
  );
}

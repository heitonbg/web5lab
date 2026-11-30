import { errorMessage } from '../api/errorMessage.ts';
import { useAppSelector } from '../app/hooks.ts';
import { selectPending } from '../features/history/historySlice.ts';
import styles from './QueryStatus.module.css';

type Props = {
  label: string;
  query: {
    isError: boolean;
    isFetching: boolean;
    currentData?: unknown;
    error?: unknown;
    refetch: () => unknown;
  };
};

export function QueryStatus({ query, label }: Props) {
  const pending = useAppSelector(selectPending);
  if (query.isError) {
    return (
      <div className={styles.status}>
        <p role="alert">{errorMessage(query.error, `Не удалось загрузить ${label}.`)}</p>
        <button
          type="button"
          disabled={query.isFetching || pending}
          onClick={() => query.refetch()}
        >
          Повторить
        </button>
      </div>
    );
  }
  if (query.isFetching && !query.currentData) {
    return (
      <div className={styles.status} role="status">
        <p>Загрузка: {label}…</p>
        <div className={styles.skeleton} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }
  if (query.isFetching)
    return (
      <p className={styles.updating} role="status">
        Обновление: {label}…
      </p>
    );
  return null;
}

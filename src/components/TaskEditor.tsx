import { useRef, useState, type SubmitEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks.ts';
import { changeTask } from '../features/history/commands.ts';
import { selectPending } from '../features/history/historySlice.ts';
import sharedStyles from '../styles/shared.module.css';
import styles from './TaskEditor.module.css';
import type { Task, TaskFields } from '../model/schemas.ts';

type EditorFields = Pick<TaskFields, 'title' | 'description' | 'time'>;
type Draft = { original: EditorFields; fields: EditorFields };

export function TaskEditor({ task }: { task: Task }) {
  const dispatch = useAppDispatch();
  const pending = useAppSelector(selectPending);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);
  const original = { title: task.title, description: task.description, time: task.time };
  const matchesOriginal =
    draft && draft.original.title === original.title &&
    draft.original.description === original.description && draft.original.time === original.time;
  const fields = matchesOriginal ? draft.fields : original;
  const { title, description, time } = fields;

  function edit(changes: Partial<EditorFields>) {
    setDraft({ original, fields: { ...fields, ...changes } });
  }

  function reset() {
    setDraft(null);
    setError('');
    setMessage('Изменения отменены.');
  }
  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setError('Название не может быть пустым.');
      setMessage('');
      titleRef.current?.focus();
      return;
    }
    if (pending) return;
    const saved = await dispatch(
      changeTask(
        task,
        { title: title.trim(), description: description.trim(), time },
        'редактирование задачи',
      ),
    );
    if (saved) {
      setDraft(null);
      setError('');
      setMessage('Изменения сохранены.');
    }
  }
  return (
    <form
      onSubmit={save}
      noValidate
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          reset();
        }
      }}
      onChange={() => setMessage('')}
    >
      <div className={sharedStyles.field}>
        <label htmlFor="edit-task-title">Название задачи</label>
        <input
          id="edit-task-title"
          ref={titleRef}
          value={title}
          readOnly={pending}
          onChange={(event) => {
            edit({ title: event.target.value });
            setError('');
          }}
          onBlur={() => {
            if (!title.trim()) setError('Название не может быть пустым. Изменения не сохранены.');
          }}
          required
          maxLength={200}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'edit-task-error' : undefined}
        />
        {error && (
          <p id="edit-task-error" className={sharedStyles.error} role="alert">
            {error}
          </p>
        )}
      </div>
      <div className={sharedStyles.field}>
        <label htmlFor="edit-task-description">Описание</label>
        <textarea
          id="edit-task-description"
          value={description}
          readOnly={pending}
          onChange={(event) => edit({ description: event.target.value })}
          maxLength={5000}
          placeholder="Детали, заметки, первый шаг…"
        />
      </div>
      <div className={sharedStyles.field}>
        <label htmlFor="edit-task-time">Время</label>
        <input
          id="edit-task-time"
          type="time"
          value={time}
          readOnly={pending}
          onChange={(event) => edit({ time: event.target.value })}
        />
      </div>
      <div className={styles.editorActions}>
        <button className={sharedStyles.primary} type="submit" disabled={pending}>
          Сохранить
        </button>
        <button type="button" onClick={reset}>
          Отменить ввод
        </button>
      </div>
      <p className={`${styles.saveStatus} ${sharedStyles.muted}`} role="status">
        {message || 'Название, описание и время сохраняются кнопкой выше.'}
      </p>
    </form>
  );
}

import { useRef, useState, type SubmitEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks.ts';
import { changeTask } from '../features/history/commands.ts';
import { selectPending } from '../features/history/historySlice.ts';
import sharedStyles from '../styles/shared.module.css';
import styles from './TaskEditor.module.css';
import { PRIORITIES, type Task, type TaskFields } from '../model/schemas.ts';
import { PRIORITY_LABEL } from '../model/taskDetails.ts';

type Draft = { original: TaskFields; fields: TaskFields };

export function TaskEditor({ task }: { task: Task }) {
  const dispatch = useAppDispatch();
  const pending = useAppSelector(selectPending);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);
  const original: TaskFields = {
    title: task.title,
    description: task.description,
    time: task.time,
    priority: task.priority,
    dueDate: task.dueDate,
  };
  const matchesOriginal =
    draft &&
    draft.original.title === original.title &&
    draft.original.description === original.description &&
    draft.original.time === original.time &&
    draft.original.priority === original.priority &&
    draft.original.dueDate === original.dueDate;
  const fields = matchesOriginal ? draft.fields : original;
  const { title, description, time, priority, dueDate } = fields;

  function edit(changes: Partial<TaskFields>) {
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
        { ...fields, title: title.trim(), description: description.trim() },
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
      <div className={sharedStyles.field}>
        <label htmlFor="edit-task-priority">Приоритет</label>
        <select
          id="edit-task-priority"
          value={priority}
          disabled={pending}
          onChange={(event) => {
            const next = PRIORITIES.find((value) => value === event.currentTarget.value);
            if (next) edit({ priority: next });
          }}
        >
          {PRIORITIES.map((value) => (
            <option key={value} value={value}>{PRIORITY_LABEL[value]}</option>
          ))}
        </select>
      </div>
      <div className={sharedStyles.field}>
        <label htmlFor="edit-task-due">Срок (необязательно)</label>
        <input
          id="edit-task-due"
          type="date"
          value={dueDate ?? ''}
          readOnly={pending}
          onChange={(event) => edit({ dueDate: event.target.value || null })}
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
        {message}
      </p>
    </form>
  );
}

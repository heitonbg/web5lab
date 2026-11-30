import { useRef, useState, type SubmitEvent } from 'react';
import { SubmitButton } from './SubmitButton.tsx';
import { PRIORITIES, type TaskFields } from '../model/schemas.ts';
import { PRIORITY_LABEL } from '../model/taskDetails.ts';
import sharedStyles from '../styles/shared.module.css';
import styles from './AddTaskForm.module.css';

type Props = {
  onAdd: (fields: TaskFields) => boolean | Promise<boolean>;
};

const EMPTY_TASK: TaskFields = { title: '', description: '', time: '', priority: 'medium', dueDate: null };

export function AddTaskForm({ onAdd }: Props) {
  const [fields, setFields] = useState(EMPTY_TASK);
  const { title, description, time, priority, dueDate } = fields;
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setError('Введите название задачи.');
      input.current?.focus();
      return;
    }
    input.current?.focus();
    const saved = await onAdd({ ...fields, title: title.trim(), description: description.trim() });
    if (saved) setFields((current) => current === fields ? EMPTY_TASK : current);
  }
  return (
    <form className={styles.addTaskForm} onSubmit={submit} noValidate>
      <label className={sharedStyles.visuallyHidden} htmlFor="new-task">
        Новая задача
      </label>
      <div className={sharedStyles.inputRow}>
        <input
          id="new-task"
          ref={input}
          placeholder="Что нужно сделать?"
          value={title}
          onChange={(event) => {
            setFields({ ...fields, title: event.target.value });
            setError('');
          }}
          maxLength={200}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'new-task-error' : undefined}
        />
        <SubmitButton>
          <span aria-hidden="true">＋ </span>Добавить
        </SubmitButton>
      </div>
      {error && (
        <p className={sharedStyles.error} role="alert" id="new-task-error">
          {error}
        </p>
      )}
      <details className={styles.taskOptions}>
        <summary>Описание, время, приоритет и срок</summary>
        <div className={sharedStyles.field}>
          <label htmlFor="new-description">Описание</label>
          <textarea
            id="new-description"
            value={description}
            maxLength={5000}
            onChange={(event) => setFields({ ...fields, description: event.target.value })}
          />
        </div>
        <div className={sharedStyles.field}>
          <label htmlFor="new-time">Время (необязательно)</label>
          <input
            id="new-time"
            type="time"
            value={time}
            onChange={(event) => setFields({ ...fields, time: event.target.value })}
          />
        </div>
        <div className={sharedStyles.field}>
          <label htmlFor="new-priority">Приоритет</label>
          <select
            id="new-priority"
            value={priority}
            onChange={(event) => {
              const next = PRIORITIES.find((value) => value === event.currentTarget.value);
              if (next) setFields({ ...fields, priority: next });
            }}
          >
            {PRIORITIES.map((value) => <option key={value} value={value}>{PRIORITY_LABEL[value]}</option>)}
          </select>
        </div>
        <div className={sharedStyles.field}>
          <label htmlFor="new-due-date">Срок (необязательно)</label>
          <input
            id="new-due-date"
            type="date"
            value={dueDate ?? ''}
            onChange={(event) => setFields({ ...fields, dueDate: event.target.value || null })}
          />
        </div>
      </details>
    </form>
  );
}

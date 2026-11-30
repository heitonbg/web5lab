import { useId, useRef, useState, type SubmitEvent } from 'react';
import { useAppSelector } from '../app/hooks.ts';
import { selectPending } from '../features/history/historySlice.ts';
import sharedStyles from '../styles/shared.module.css';
import styles from './TextForm.module.css';

type Props = {
  label: string;
  onSubmit: (text: string) => boolean | Promise<boolean>;
  initial?: string;
  button?: string;
  placeholder?: string;
  inputId?: string;
  maxLength?: number;
  autoFocus?: boolean;
  variant?: 'compact' | 'stacked';
};

export function TextForm({
  label,
  onSubmit,
  initial = '',
  button = 'Добавить',
  placeholder = '',
  inputId,
  maxLength = 200,
  autoFocus = false,
  variant,
}: Props) {
  const pending = useAppSelector(selectPending);
  const generated = useId();
  const id = inputId || generated;
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initial);
  const [error, setError] = useState('');
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) {
      setError('Введите текст, состоящий не только из пробелов.');
      input.current?.focus();
      return;
    }
    if (pending) return;
    input.current?.focus();
    const saved = await onSubmit(text.trim());
    if (saved !== false) setText((current) => (current === text ? '' : current));
  }
  return (
    <form onSubmit={submit} className={styles.textForm} noValidate>
      <label htmlFor={id}>{label}</label>
      <div
        className={variant ? `${sharedStyles.inputRow} ${styles[variant]}` : sharedStyles.inputRow}
      >
        <input
          ref={input}
          id={id}
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError('');
          }}
          placeholder={placeholder}
          maxLength={maxLength}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          required
        />
        <button className={sharedStyles.primary} type="submit" disabled={pending}>
          {button}
        </button>
      </div>
      {error && (
        <p className={sharedStyles.error} role="alert" id={`${id}-error`}>
          {error}
        </p>
      )}
    </form>
  );
}

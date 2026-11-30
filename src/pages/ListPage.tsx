import { useEffect, useRef, useState, type RefObject } from 'react';
import { Outlet, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAppDispatch, useAppSelector } from '../app/hooks.ts';
import {
  addTask,
  clearTasks,
  deleteList,
  deleteTask,
  renameList,
} from '../features/history/commands.ts';
import { selectPending } from '../features/history/historySlice.ts';
import { useGetListsQuery, useGetTasksQuery } from '../api/api.ts';
import { QueryStatus } from '../components/QueryStatus.tsx';
import { useDebounce } from '../hooks/useDebounce.ts';
import { AddTaskForm } from '../components/AddTaskForm.tsx';
import { TextForm } from '../components/TextForm.tsx';
import { TaskItem } from '../components/TaskItem.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';
import sharedStyles from '../styles/shared.module.css';
import styles from './ListPage.module.css';
import type { Task, TaskFields } from '../model/schemas.ts';
import { isSortKey, sortTasks, SORT_OPTIONS } from '../model/sortTasks.ts';

const FILTERS = [
  ['all', 'Все'],
  ['active', 'Активные'],
  ['done', 'Выполненные'],
] as const;
type Filter = (typeof FILTERS)[number][0];
type ListContentProps = {
  listId: string;
  title: string;
  tasks: Task[];
  onAdd: (fields: TaskFields) => boolean | Promise<boolean>;
};
type Deletion = { kind: 'list' } | { kind: 'task'; task: Task };

export function ListPage({ listId }: { listId: string }) {
  const dispatch = useAppDispatch();
  const { list } = useGetListsQuery(undefined, {
    selectFromResult: ({ data }) => ({ list: data?.find((item) => item.id === listId) }),
  });
  const tasksQuery = useGetTasksQuery(listId, { skip: !list });
  function onAdd(fields: TaskFields) {
    return dispatch(addTask({
      id: crypto.randomUUID(),
      listId,
      ...fields,
      done: false,
      createdAt: Date.now(),
      subtasks: [],
    }));
  }
  if (!list) return <NotFoundPage title="Список не найден" />;
  return (
    <>
      <QueryStatus query={tasksQuery} label="задачи" />
      {!tasksQuery.isError && tasksQuery.currentData && (
        <ListContent
          listId={listId}
          title={list.title}
          tasks={tasksQuery.currentData}
          onAdd={onAdd}
        />
      )}
    </>
  );
}

function ListContent({ listId, title, tasks, onAdd }: ListContentProps) {
  const dispatch = useAppDispatch();
  const pending = useAppSelector(selectPending);
  const [params, setParams] = useSearchParams();
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState<Deletion | null>(null);
  const renameButton = useRef<HTMLButtonElement>(null);
  const searchText = useDebounce(query).trim();
  const normalizedSearch = searchText.toLocaleLowerCase('ru');
  const filterParam = params.get('filter');
  const filter: Filter = FILTERS.find(([value]) => value === filterParam)?.[0] ?? 'all';
  const sortParam = params.get('sort');
  const sort = isSortKey(sortParam) ? sortParam : 'created';
  const completedTasks = tasks.filter((task) => task.done);
  const active = tasks.length - completedTasks.length;
  const matchingTasks = tasks.filter((task) => {
    const matchesFilter = filter === 'all' || task.done === (filter === 'done');
    return matchesFilter && task.title.toLocaleLowerCase('ru').includes(normalizedSearch);
  });
  const filtered = sortTasks(matchingTasks, sort);
  const search = params.size ? `?${params}` : '';

  useEffect(() => {
    if (sortParam !== null && !isSortKey(sortParam)) {
      const next = new URLSearchParams(params);
      next.set('sort', 'created');
      setParams(next, { replace: true });
    }
  }, [params, setParams, sortParam]);

  function closeRenameForm() {
    setRenaming(false);
    requestAnimationFrame(() => renameButton.current?.focus());
  }

  async function saveListTitle(nextTitle: string) {
    const saved = await dispatch(renameList({ id: listId, title }, nextTitle));
    if (saved) closeRenameForm();
    return saved;
  }

  function changeParam(name: 'filter' | 'sort', value: string) {
    const next = new URLSearchParams(params);
    next.set(name, value);
    setParams(next);
  }

  function clearCompletedTasks() {
    dispatch(clearTasks(listId, completedTasks));
    if (completedTasks.some((task) => task.id === taskId)) {
      navigate(`/lists/${listId}${search}`, { state: { focusId: 'new-task' } });
    }
  }

  async function confirmDeletion() {
    if (!deleting) return;
    if (deleting.kind === 'task') {
      removeTask(deleting.task);
      return;
    }

    const saved = await dispatch(deleteList(listId));
    setDeleting(null);
    if (saved) navigate('/');
  }

  function removeTask(task: Task) {
    const index = filtered.findIndex((item) => item.id === task.id);
    const next = filtered[index + 1] || filtered[index - 1];
    const focusId = next && next.id !== task.id ? `task-link-${next.id}` : 'new-task';
    dispatch(deleteTask(task));
    setDeleting(null);
    if (taskId === task.id) navigate(`/lists/${listId}${search}`, { state: { focusId } });
    else requestAnimationFrame(() => document.getElementById(focusId)?.focus());
  }
  return (
    <div className={taskId ? `${styles.listLayout} ${styles.hasCard}` : styles.listLayout}>
      <section className={styles.listPane} aria-label={`Список ${title}`}>
        <ListHeader
          title={title}
          count={tasks.length}
          hasCard={Boolean(taskId)}
          renaming={renaming}
          renameButton={renameButton}
          onRename={() => setRenaming(!renaming)}
          onDelete={() => setDeleting({ kind: 'list' })}
          pending={pending}
        />
        {renaming && (
          <div className={styles.renamePanel} id="rename-list">
            <TextForm
              autoFocus
              label="Название списка"
              initial={title}
              button="Сохранить"
              onSubmit={saveListTitle}
            />
            <button className={sharedStyles.textButton} onClick={closeRenameForm}>
              Отмена
            </button>
          </div>
        )}
        <AddTaskForm onAdd={onAdd} />
        <div className={styles.searchField}>
          <label htmlFor="task-search" className={sharedStyles.visuallyHidden}>
            Поиск по названию в текущем списке
          </label>
          <span aria-hidden="true">⌕</span>
          <input
            id="task-search"
            type="search"
            placeholder="Найти в этом списке"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
          />
        </div>
        <div className={styles.listToolbar}>
          <div className={styles.filters} role="group" aria-label="Фильтр задач">
            {FILTERS.map(([value, label]) => (
              <button
                key={value}
                aria-pressed={filter === value}
                onClick={() => changeParam('filter', value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={styles.sortControl}>
            <label htmlFor="task-sort">Сортировка</label>
            <select
              id="task-sort"
              value={sort}
              onChange={(event) => changeParam('sort', event.target.value)}
            >
              {SORT_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <span
            className={`${sharedStyles.muted} ${styles.resultCount}`}
            role="status"
            aria-live="polite"
          >
            Найдено: {filtered.length}
          </span>
        </div>
        {filtered.length ? (
          <ul className={styles.taskList}>
            {filtered.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                search={search}
                onDelete={(item) => setDeleting({ kind: 'task', task: item })}
              />
            ))}
          </ul>
        ) : (
          <div className={styles.emptyState}>
            <span className={styles.emptySymbol} aria-hidden="true">
              {searchText ? '⌕' : '✓'}
            </span>
            <h2>
              {searchText ? 'Ничего не нашлось' : tasks.length ? 'Здесь пока пусто' : 'Чистый лист'}
            </h2>
            <p className={sharedStyles.muted}>
              {searchText
                ? `Нет задач по запросу «${searchText}».`
                : tasks.length
                  ? 'В выбранном фильтре нет задач.'
                  : 'Добавьте первую задачу. Даже маленькую.'}
            </p>
            {query && <button onClick={() => setQuery('')}>Сбросить поиск</button>}
          </div>
        )}
        <div className={styles.listBottom}>
          <span className={sharedStyles.muted} role="status">
            Активных задач: <strong>{active}</strong>
          </span>
          <button
            className={sharedStyles.textButton}
            disabled={pending || completedTasks.length === 0}
            onClick={clearCompletedTasks}
          >
            Очистить выполненные
          </button>
        </div>
      </section>
      <Outlet context={tasks} />
      {deleting && (
        <ConfirmDialog
          title={deleting.kind === 'list' ? 'Удалить список?' : 'Удалить задачу?'}
          onClose={() => setDeleting(null)}
          pending={pending}
          onConfirm={confirmDeletion}
        >
          <p>
            {deleting.kind === 'list'
              ? `Список «${title}» и все его задачи будут удалены.`
              : `Задача «${deleting.task.title}» и её подзадачи будут удалены.`}
          </p>
          <p className={sharedStyles.muted}>
            {deleting.kind === 'list'
              ? 'Это действие нельзя отменить.'
              : 'Действие можно отменить.'}
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}

type ListHeaderProps = {
  title: string;
  count: number;
  hasCard: boolean;
  renaming: boolean;
  renameButton: RefObject<HTMLButtonElement | null>;
  onRename: () => void;
  onDelete: () => void;
  pending: boolean;
};

function ListHeader({
  title,
  count,
  hasCard,
  renaming,
  renameButton,
  onRename,
  onDelete,
  pending,
}: ListHeaderProps) {
  return (
    <header className={styles.pageHeader}>
      <p className={sharedStyles.eyebrow}>Ваш фокус на сегодня</p>
      <div className={styles.titleRow}>
        <h1 tabIndex={-1} data-page-title={hasCard ? undefined : true}>
          {title}
        </h1>
        <span className={styles.listNumber}>{String(count).padStart(2, '0')}</span>
      </div>
      <div className={styles.listTools}>
        <button
          ref={renameButton}
          disabled={pending}
          onClick={onRename}
          aria-expanded={renaming}
          aria-controls="rename-list"
        >
          Переименовать
        </button>
        <button disabled={pending} onClick={onDelete}>
          Удалить список
        </button>
      </div>
    </header>
  );
}

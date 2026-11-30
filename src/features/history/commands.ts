import type { UnknownAction } from '@reduxjs/toolkit';
import {
  api,
  type AddTaskArg,
  type ClearTasksArg,
  type DeleteTaskArg,
  type ListArg,
  type RenameListArg,
  type RestoreTasksArg,
  type TaskChanges,
  type UpdateTaskArg,
} from '../../api/api.ts';
import { errorMessage } from '../../api/errorMessage.ts';
import type { AppDispatch, AppThunk } from '../../app/store.ts';
import type { List, Task } from '../../model/schemas.ts';
import { notify, type Notice } from '../notifications/uiSlice.ts';
import {
  listRemoved,
  pendingChanged,
  recorded,
  redone,
  selectPending,
  selectRedo,
  selectUndo,
  undone,
} from './historySlice.ts';

type Step =
  | { endpoint: 'addTask'; arg: AddTaskArg }
  | { endpoint: 'updateTask'; arg: UpdateTaskArg }
  | { endpoint: 'deleteTask'; arg: DeleteTaskArg }
  | { endpoint: 'clearTasks'; arg: ClearTasksArg }
  | { endpoint: 'restoreTasks'; arg: RestoreTasksArg }
  | { endpoint: 'renameList'; arg: RenameListArg }
  | { endpoint: 'addList'; arg: List }
  | { endpoint: 'deleteList'; arg: ListArg };

export type Command = {
  id: string;
  listId: string;
  label: string;
  forward: Step;
  backward: Step;
  deletion: boolean;
};

type CommandThunk = AppThunk<boolean | Promise<boolean>>;

function command(listId: string, label: string, forward: Step, backward: Step, deletion = false): Command {
  return { id: crypto.randomUUID(), listId, label, forward, backward, deletion };
}

export function addTask(task: Task): CommandThunk {
  const { id, listId } = task;
  return perform(command(
    listId, 'добавление задачи',
    { endpoint: 'addTask', arg: { listId, task } },
    { endpoint: 'deleteTask', arg: { listId, id } },
  ));
}

export function changeTask(task: Task, changes: TaskChanges, label: string): CommandThunk {
  const { id, listId } = task;
  const previous: TaskChanges = {};
  // Object.keys возвращает string[], хотя changes содержит только поля TaskChanges.
  const fields = Object.keys(changes) as (keyof TaskChanges)[];
  if (fields.every((field) => changes[field] === task[field])) return () => true;

  function remember<Field extends keyof TaskChanges>(field: Field) {
    previous[field] = task[field];
  }
  fields.forEach(remember);

  return perform(command(
    listId, label,
    { endpoint: 'updateTask', arg: { listId, id, changes } },
    { endpoint: 'updateTask', arg: { listId, id, changes: previous } },
  ));
}

export function deleteTask(task: Task): CommandThunk {
  const { id, listId } = task;
  return perform(command(
    listId, 'удаление задачи',
    { endpoint: 'deleteTask', arg: { listId, id } },
    { endpoint: 'addTask', arg: { listId, task } },
    true,
  ));
}

export function clearTasks(listId: string, tasks: Task[]): CommandThunk {
  return perform(command(
    listId, 'очистка выполненных задач',
    { endpoint: 'clearTasks', arg: { listId, ids: tasks.map((task) => task.id) } },
    { endpoint: 'restoreTasks', arg: { listId, tasks } },
  ));
}

export function renameList(list: Pick<List, 'id' | 'title'>, title: string): CommandThunk {
  const listId = list.id;
  if (title === list.title) return () => true;
  return perform(command(
    listId, 'переименование списка',
    { endpoint: 'renameList', arg: { listId, title } },
    { endpoint: 'renameList', arg: { listId, title: list.title } },
  ));
}

function assertNever(value: never): never {
  throw new Error(`Неизвестная команда: ${JSON.stringify(value)}`);
}

function run(dispatch: AppDispatch, step: Step): Promise<unknown> {
  const endpoints = api.endpoints;
  const options = { track: false };
  switch (step.endpoint) {
    case 'addTask':
      return dispatch(endpoints.addTask.initiate(step.arg, options)).unwrap();
    case 'updateTask':
      return dispatch(endpoints.updateTask.initiate(step.arg, options)).unwrap();
    case 'deleteTask':
      return dispatch(endpoints.deleteTask.initiate(step.arg, options)).unwrap();
    case 'clearTasks':
      return dispatch(endpoints.clearTasks.initiate(step.arg, options)).unwrap();
    case 'restoreTasks':
      return dispatch(endpoints.restoreTasks.initiate(step.arg, options)).unwrap();
    case 'renameList':
      return dispatch(endpoints.renameList.initiate(step.arg, options)).unwrap();
    case 'addList':
      return dispatch(endpoints.addList.initiate(step.arg, options)).unwrap();
    case 'deleteList':
      return dispatch(endpoints.deleteList.initiate(step.arg, options)).unwrap();
    default:
      return assertNever(step);
  }
}

function execute(step: Step, failure: string, success?: UnknownAction, notice?: Notice): CommandThunk {
  return (dispatch, getState) => {
    if (selectPending(getState())) return false;
    dispatch(pendingChanged(true));
    return save();

    async function save() {
      try {
        await run(dispatch, step);
        if (success) dispatch(success);
        if (notice) dispatch(notify(notice));
        return true;
      } catch (error) {
        dispatch(notify({
          kind: 'error',
          message: `${failure}. ${errorMessage(error, 'Попробуйте ещё раз.')}`,
        }));
        return false;
      } finally {
        // Ждём повторных чтений, чтобы следующая команда получила свежие данные.
        await Promise.all(dispatch(api.util.getRunningQueriesThunk()));
        dispatch(pendingChanged(false));
      }
    }
  };
}

function deletionNotice(entry: Command): Notice | undefined {
  if (entry.deletion) return { kind: 'success', message: 'Задача удалена.', undoId: entry.id };
}

function perform(entry: Command): CommandThunk {
  return execute(
    entry.forward, `Не удалось выполнить действие «${entry.label}»`,
    recorded(entry), deletionNotice(entry),
  );
}

export const undo = (expectedId?: string): CommandThunk => (dispatch, getState) => {
  const entry = selectUndo(getState());
  if (!entry || (expectedId && expectedId !== entry.id)) return false;
  return dispatch(execute(
    entry.backward, `Не удалось отменить действие «${entry.label}»`,
    undone(), { kind: 'success', message: `Отменено: ${entry.label}.` },
  ));
};

export const redo = (): CommandThunk => (dispatch, getState) => {
  const entry = selectRedo(getState());
  if (!entry) return false;
  return dispatch(execute(
    entry.forward, `Не удалось повторить действие «${entry.label}»`,
    redone(), deletionNotice(entry) ?? { kind: 'success', message: `Повторено: ${entry.label}.` },
  ));
};

export const addList = (list: List): CommandThunk =>
  execute({ endpoint: 'addList', arg: list }, 'Не удалось создать список');

export const deleteList = (listId: string): CommandThunk =>
  execute({ endpoint: 'deleteList', arg: { listId } }, 'Не удалось удалить список', listRemoved(listId));

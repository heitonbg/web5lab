import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import { createApi, fetchBaseQuery, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { z } from 'zod';
import {
  listsSchema, listSchema, tasksSchema, taskSchema,
  type List, type ListWithTasks, type Task,
} from '../model/schemas.ts';
import { INVALID_RESPONSE } from './errorMessage.ts';

export type ListArg = { listId: string };
export type RenameListArg = ListArg & Pick<List, 'title'>;
export type AddTaskArg = ListArg & { task: Task };
export type DeleteTaskArg = ListArg & Pick<Task, 'id'>;
export type TaskChanges = Partial<Omit<Task, 'id' | 'listId' | 'createdAt'>>;
export type UpdateTaskArg = DeleteTaskArg & { changes: TaskChanges };
export type ClearTasksArg = ListArg & { ids: string[] };
export type RestoreTasksArg = ListArg & { tasks: Task[] };

const emptySchema = z.strictObject({});
type EmptyResponse = z.infer<typeof emptySchema>;

const taskTags = (listId: string): ('List' | { type: 'Task'; id: string })[] =>
  ['List', { type: 'Task', id: listId }];
const afterTask = (_result: unknown, error: unknown, { listId }: ListArg) =>
  error ? [] : taskTags(listId);
const afterList = (_result: unknown, error: unknown) => (error ? [] : ['List'] as const);
const pathId = encodeURIComponent;

const queries = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env?.VITE_API_URL || 'http://localhost:3001',
    timeout: 10000,
  }),
  tagTypes: ['List', 'Task'],
  catchSchemaFailure: (): FetchBaseQueryError => ({ status: 'CUSTOM_ERROR', error: INVALID_RESPONSE }),
  endpoints: (build) => ({
    getLists: build.query<ListWithTasks[], void>({
      query: () => ({ url: 'lists', params: { _embed: 'tasks' } }),
      rawResponseSchema: listsSchema,
      providesTags: ['List'],
    }),
    getTasks: build.query<Task[], string>({
      query: (listId) => ({ url: 'tasks', params: { listId, _sort: 'createdAt,id' } }),
      rawResponseSchema: tasksSchema,
      providesTags: (_result, _error, listId) => [{ type: 'Task', id: listId }],
    }),
  }),
});

type QueryDispatch = ThunkDispatch<{ api: ReturnType<typeof queries.reducer> }, unknown, UnknownAction>;

function optimisticTasks<Arg extends ListArg>(transform: (tasks: Task[], arg: Arg) => Task[]) {
  return async (arg: Arg, { dispatch, queryFulfilled }: {
    dispatch: QueryDispatch;
    queryFulfilled: Promise<unknown>;
  }) => {
    const { listId } = arg;
    const tasksPatch = dispatch(
      queries.util.updateQueryData('getTasks', listId, (tasks) => transform(tasks, arg)),
    );
    const listsPatch = dispatch(
      queries.util.updateQueryData('getLists', undefined, (lists) => {
        const list = lists.find((item) => item.id === listId);
        if (list?.tasks) list.tasks = transform(list.tasks, arg);
      }),
    );
    try {
      await queryFulfilled;
    } catch {
      tasksPatch.undo();
      listsPatch.undo();
      dispatch(queries.util.invalidateTags(taskTags(listId)));
    }
  };
}

export const api = queries.injectEndpoints({
  endpoints: (build) => ({
    addList: build.mutation<List, List>({
      query: (list) => ({ url: 'lists', method: 'POST', body: list }),
      responseSchema: listSchema,
      invalidatesTags: afterList,
      async onQueryStarted(_list, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(queries.util.updateQueryData('getLists', undefined, (lists) => {
            if (!lists.some((item) => item.id === data.id)) lists.push({ ...data, tasks: [] });
          }));
        } catch {
          // Сообщение об ошибке выводит история команд.
        }
      },
    }),
    renameList: build.mutation<List, RenameListArg>({
      query: ({ listId, title }) => ({
        url: `lists/${pathId(listId)}`,
        method: 'PATCH',
        body: { title },
      }),
      responseSchema: listSchema,
      invalidatesTags: afterList,
      async onQueryStarted({ listId, title }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          queries.util.updateQueryData('getLists', undefined, (lists) => {
            const list = lists.find((item) => item.id === listId);
            if (list) list.title = title;
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
          dispatch(queries.util.invalidateTags(['List']));
        }
      },
    }),
    deleteList: build.mutation<EmptyResponse, ListArg>({
      query: ({ listId }) => ({ url: `lists/${pathId(listId)}`, method: 'DELETE' }),
      responseSchema: emptySchema,
      invalidatesTags: afterTask,
      async onQueryStarted({ listId }, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(queries.util.updateQueryData('getLists', undefined, (lists) =>
            lists.filter((list) => list.id !== listId),
          ));
        } catch {
          // Сообщение об ошибке выводит история команд.
        }
      },
    }),
    addTask: build.mutation<Task, AddTaskArg>({
      query: ({ task }) => ({ url: 'tasks', method: 'POST', body: task }),
      rawResponseSchema: taskSchema,
      invalidatesTags: afterTask,
      onQueryStarted: optimisticTasks<AddTaskArg>((tasks, { task }) => [
        ...tasks.filter((item) => item.id !== task.id),
        task,
      ]),
    }),
    updateTask: build.mutation<Task, UpdateTaskArg>({
      query: ({ id, changes }) => ({ url: `tasks/${pathId(id)}`, method: 'PATCH', body: changes }),
      rawResponseSchema: taskSchema,
      invalidatesTags: afterTask,
      onQueryStarted: optimisticTasks<UpdateTaskArg>((tasks, { id, changes }) =>
        tasks.map((task) => (task.id === id ? { ...task, ...changes } : task)),
      ),
    }),
    deleteTask: build.mutation<EmptyResponse, DeleteTaskArg>({
      query: ({ id }) => ({ url: `tasks/${pathId(id)}`, method: 'DELETE' }),
      responseSchema: emptySchema,
      invalidatesTags: afterTask,
      onQueryStarted: optimisticTasks<DeleteTaskArg>((tasks, { id }) => tasks.filter((task) => task.id !== id)),
    }),
    clearTasks: build.mutation<EmptyResponse, ClearTasksArg>({
      query: ({ listId, ids }) => ({
        url: `tasks/completed/${pathId(listId)}`,
        method: 'DELETE',
        body: { ids },
      }),
      responseSchema: emptySchema,
      invalidatesTags: afterTask,
      onQueryStarted: optimisticTasks<ClearTasksArg>((tasks, { ids }) =>
        tasks.filter((task) => !ids.includes(task.id)),
      ),
    }),
    restoreTasks: build.mutation<Task[], RestoreTasksArg>({
      query: ({ listId, tasks }) => ({
        url: `tasks/completed/${pathId(listId)}`,
        method: 'POST',
        body: { tasks },
      }),
      rawResponseSchema: tasksSchema,
      invalidatesTags: afterTask,
      onQueryStarted: optimisticTasks<RestoreTasksArg>((tasks, { tasks: restored }) => [
        ...tasks.filter((task) => !restored.some((item) => item.id === task.id)),
        ...restored,
      ]),
    }),
  }),
});

export const { useGetListsQuery, useGetTasksQuery } = api;

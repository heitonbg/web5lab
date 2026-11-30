import { z } from 'zod';

export const PRIORITIES = ['low', 'medium', 'high'] as const;
const prioritySchema = z.enum(PRIORITIES);
const id = z.string().min(1);
const createdAt = z.number().int().min(-8.64e15).max(8.64e15);

const subtaskSchema = z.object({ id, title: z.string(), done: z.boolean() });

export const taskSchema = z.object({
  id,
  listId: id,
  title: z.string(),
  description: z.string().default(''),
  time: z.string().default(''),
  done: z.boolean(),
  priority: prioritySchema.default('medium'),
  dueDate: z.iso.date().nullable().default(null),
  subtasks: z.array(subtaskSchema).default([]),
  createdAt,
});

export const listSchema = z.object({ id, title: z.string(), createdAt });
export const tasksSchema = z.array(taskSchema);
// Повреждённые задачи одного списка скрывают его счётчик. Запрос задач покажет ошибку при открытии списка.
export const listsSchema = z.array(listSchema.extend({ tasks: tasksSchema.nullable().catch(null) }));

export type Priority = z.infer<typeof prioritySchema>;
export type Subtask = z.infer<typeof subtaskSchema>;
export type Task = z.infer<typeof taskSchema>;
export type List = z.infer<typeof listSchema>;
export type ListWithTasks = z.infer<typeof listsSchema>[number];
export type TaskFields = Pick<Task, 'title' | 'description' | 'time' | 'priority' | 'dueDate'>;

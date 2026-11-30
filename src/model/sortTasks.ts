import type { Priority, Task } from './schemas.ts';

export const SORT_OPTIONS = [
  ['created', 'По дате создания'],
  ['priority', 'По приоритету'],
  ['due', 'По сроку'],
  ['title', 'По названию'],
] as const;

type SortKey = (typeof SORT_OPTIONS)[number][0];
type Compare = (first: Task, second: Task) => number;

const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function compareDue(first: string | null, second: string | null) {
  if (first === second) return 0;
  if (first === null) return 1;
  if (second === null) return -1;
  return first < second ? -1 : 1;
}

const comparators: Record<SortKey, Compare> = {
  created: (first, second) => first.createdAt - second.createdAt,
  priority: (first, second) => priorityRank[first.priority] - priorityRank[second.priority],
  due: (first, second) => compareDue(first.dueDate, second.dueDate),
  title: (first, second) => first.title.localeCompare(second.title, 'ru', { sensitivity: 'base' }),
};

export function isSortKey(value: string | null): value is SortKey {
  return SORT_OPTIONS.some(([key]) => key === value);
}

export function sortTasks(tasks: readonly Task[], key: SortKey) {
  const compare = comparators[key];
  return tasks.toSorted((first, second) =>
    compare(first, second) || first.createdAt - second.createdAt || first.id.localeCompare(second.id),
  );
}

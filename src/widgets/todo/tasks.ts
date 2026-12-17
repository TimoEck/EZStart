/** A task: what to do, and whether it's done. */
export interface Task {
  text: string;
  done: boolean;
}

/** Most tasks a list keeps, and longest text, so the saved layout stays small. */
export const MAX_TASKS = 50;
export const MAX_LENGTH = 200;

/** Saved tasks as they can be used: only entries with text, trimmed and limited. */
export function cleanTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is { text: string; done?: unknown } => typeof entry?.text === 'string')
    .map((entry) => ({ text: entry.text.trim().slice(0, MAX_LENGTH), done: entry.done === true }))
    .filter((task) => task.text)
    .slice(0, MAX_TASKS);
}

/** Adds a task at the end of the open ones. Unchanged if the text is empty or the list is full. */
export function addTask(tasks: readonly Task[], text: string): Task[] {
  const clean = text.trim().slice(0, MAX_LENGTH);
  if (!clean || tasks.length >= MAX_TASKS) return [...tasks];
  const open = tasks.filter((task) => !task.done);
  const done = tasks.filter((task) => task.done);
  return [...open, { text: clean, done: false }, ...done];
}

/**
 * Checks a task off or opens it again. Done tasks move below the open ones,
 * the most recently done first; a reopened task goes to the end of the open ones.
 */
export function toggleTask(tasks: readonly Task[], index: number): Task[] {
  const task = tasks[index];
  if (!task) return [...tasks];
  const rest = tasks.filter((_, i) => i !== index);
  const open = rest.filter((t) => !t.done);
  const done = rest.filter((t) => t.done);
  return task.done ? [...open, { ...task, done: false }, ...done] : [...open, { ...task, done: true }, ...done];
}

export function removeTask(tasks: readonly Task[], index: number): Task[] {
  return tasks.filter((_, i) => i !== index);
}

export function removeDone(tasks: readonly Task[]): Task[] {
  return tasks.filter((task) => !task.done);
}

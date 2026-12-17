import { Check, ListTodo, X } from 'lucide';
import { icon } from '../../core/icon';
import { defineWidget } from '../../core/types';
import { defineTexts } from '../../i18n';
import { addTask, cleanTasks, MAX_LENGTH, MAX_TASKS, removeDone, removeTask, type Task, toggleTask } from './tasks';

/** A simple to-do list: type a task, check it off, remove it. Done tasks move to the bottom. */
export default defineWidget({
  id: 'todo',
  name: { de: 'Aufgaben', en: 'To-Dos' },
  description: { de: 'Eine einfache Aufgabenliste zum Abhaken', en: 'A simple list to check off' },
  icon: ListTodo,
  sizes: ['md', 'sm', 'lg'],
  defaults: { tasks: [] as Task[] },
  texts: defineTexts({
    de: {
      newTask: 'Neue Aufgabe',
      full: `Liste voll (${MAX_TASKS})`,
      empty: 'Nichts zu tun',
      tasks: 'Aufgaben',
      remove: (task: string) => `„${task}“ löschen`,
      removeDone: 'Erledigte entfernen',
    },
    en: {
      newTask: 'New To-Do',
      full: `List full (${MAX_TASKS})`,
      empty: 'Nothing to do',
      tasks: 'To-Dos',
      remove: (task) => `Delete “${task}”`,
      removeDone: 'Remove Done',
    },
  }),

  upgrade(config) {
    return { ...config, tasks: cleanTasks(config.tasks) };
  },

  mount(el, { config, setConfig, t }) {
    let tasks = cleanTasks(config.tasks);
    el.className = 'flex size-full flex-col gap-1 px-[clamp(0.75rem,4cqw,1.25rem)] pb-3 pt-2';

    const list = document.createElement('ul');
    list.setAttribute('aria-label', t.tasks);
    list.className = 'min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]';

    const form = document.createElement('form');
    form.className = 'shrink-0';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = MAX_LENGTH;
    input.enterKeyHint = 'done';
    input.autocomplete = 'off';
    input.className =
      'h-10 w-full rounded-control bg-fill px-3 text-[15px] text-label placeholder:text-label-2 ' +
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-60';
    form.append(input);
    el.append(list, form);

    function save(next: Task[]) {
      tasks = next;
      setConfig({ tasks });
      draw();
    }

    /** After a change the list is drawn anew; focus stays on the same task. */
    function focusTask(task: Task | undefined, part: 'check' | 'remove') {
      const index = task ? tasks.findIndex((t) => t.text === task.text && t.done === task.done) : -1;
      const target = list.querySelectorAll<HTMLElement>(`[data-${part}]`)[index];
      (target ?? input).focus();
    }

    function draw() {
      list.replaceChildren();
      const full = tasks.length >= MAX_TASKS;
      input.disabled = full;
      input.placeholder = full ? t.full : t.newTask;
      input.setAttribute('aria-label', t.newTask);

      if (!tasks.length) {
        const empty = document.createElement('li');
        empty.className = 'grid h-full place-items-center text-balance text-center text-[15px] text-label-2';
        empty.textContent = t.empty;
        list.append(empty);
        return;
      }

      tasks.forEach((task, index) => {
        const item = document.createElement('li');
        item.className = 'group flex min-h-11 items-center gap-1 border-b border-separator/50 last:border-0';

        const label = document.createElement('label');
        label.className = 'flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2';

        // Round checkbox, like in a reminders list: a real checkbox, restyled.
        const box = document.createElement('span');
        box.className = 'relative grid shrink-0 place-items-center';
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = task.done;
        check.dataset.check = '';
        check.className =
          'peer size-[22px] cursor-pointer appearance-none rounded-full border-2 border-label-2 ' +
          'checked:border-accent-fill checked:bg-accent-fill motion-safe:transition-colors';
        check.addEventListener('change', () => {
          save(toggleTask(tasks, index));
          focusTask({ ...task, done: !task.done }, 'check');
        });
        box.append(
          check,
          icon(Check, 'pointer-events-none absolute hidden size-3.5 text-on-accent peer-checked:block', 3.5),
        );

        const text = document.createElement('span');
        text.className =
          'min-w-0 flex-1 break-words text-[15px] leading-snug ' +
          (task.done ? 'text-label-2 line-through' : 'text-label');
        text.textContent = task.text;
        label.append(box, text);

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.dataset.remove = '';
        remove.setAttribute('aria-label', t.remove(task.text));
        // Shown on hover and focus; always on touch screens, which have no hover.
        remove.className =
          'grid size-8 shrink-0 place-items-center rounded-full text-label-2 hover:bg-fill ' +
          'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100';
        remove.append(icon(X, 'size-4'));
        remove.addEventListener('click', () => {
          save(removeTask(tasks, index));
          focusTask(tasks[index] ?? tasks[index - 1], 'remove');
        });

        item.append(label, remove);
        list.append(item);
      });

      if (tasks.some((task) => task.done)) {
        const item = document.createElement('li');
        item.className = 'flex justify-end pt-1';
        const clear = document.createElement('button');
        clear.type = 'button';
        clear.className = 'min-h-8 rounded-control px-2 text-[13px] font-medium text-label-2 hover:bg-fill';
        clear.textContent = t.removeDone;
        clear.addEventListener('click', () => {
          save(removeDone(tasks));
          input.focus();
        });
        item.append(clear);
        list.append(item);
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const before = tasks.length;
      save(addTask(tasks, input.value));
      if (tasks.length === before) return;
      input.value = '';
      input.focus();
      // Show the new task: it is the last open one.
      list.querySelectorAll('li')[tasks.filter((task) => !task.done).length - 1]?.scrollIntoView({ block: 'nearest' });
    });

    draw();
  },
});

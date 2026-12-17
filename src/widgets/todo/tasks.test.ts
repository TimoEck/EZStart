import { describe, expect, it } from 'vitest';
import { addTask, cleanTasks, MAX_LENGTH, MAX_TASKS, removeDone, removeTask, type Task, toggleTask } from './tasks';

const open = (text: string): Task => ({ text, done: false });
const done = (text: string): Task => ({ text, done: true });

describe('tasks', () => {
  it('keeps only usable saved tasks', () => {
    expect(
      cleanTasks([{ text: ' Milk ', done: true }, { text: '' }, { done: true }, 'x', null, { text: 'Bread' }]),
    ).toEqual([done('Milk'), open('Bread')]);
    expect(cleanTasks('nope')).toEqual([]);
    expect(cleanTasks([{ text: 'x'.repeat(MAX_LENGTH + 5) }])[0].text).toHaveLength(MAX_LENGTH);
  });

  it('adds new tasks after the open ones, above the done ones', () => {
    expect(addTask([open('A'), done('B')], ' C ')).toEqual([open('A'), open('C'), done('B')]);
    expect(addTask([open('A')], '   ')).toEqual([open('A')]);
  });

  it('stops at the limit', () => {
    const full = Array.from({ length: MAX_TASKS }, (_, i) => open(`${i}`));
    expect(addTask(full, 'one more')).toHaveLength(MAX_TASKS);
  });

  it('moves a task checked off below the open ones, the latest first', () => {
    expect(toggleTask([open('A'), open('B'), done('C')], 0)).toEqual([open('B'), done('A'), done('C')]);
  });

  it('puts a reopened task at the end of the open ones', () => {
    expect(toggleTask([open('A'), done('B'), done('C')], 2)).toEqual([open('A'), open('C'), done('B')]);
  });

  it('removes one task or all done ones', () => {
    expect(removeTask([open('A'), open('B')], 0)).toEqual([open('B')]);
    expect(removeDone([open('A'), done('B'), open('C')])).toEqual([open('A'), open('C')]);
  });
});

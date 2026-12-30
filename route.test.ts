import { expect, test } from 'bun:test';
import { landing, replayPath } from './route';
import type { Todo } from './kata';

const start: Todo = { id: 'a', agent: 'A', title: '分析', at: 1, state: 'in_progress', phase: '分析' };
const done: Todo = { ...start, state: 'completed', closedAt: 50 };
const next: Todo = { ...start, id: 'b', at: 2, title: '实现' };

test('jump only to a confirmed successor of a completed card', () => {
  expect(landing([done, next], 'a')).toEqual({ target: next, jump: true, celebrate: false });
  expect(landing([done, next], 'b').jump).toBe(false);
  expect(landing([done, next]).jump).toBe(false);
  expect(landing([done, next, { ...next, id: 'c' }], 'a').jump).toBe(false);
  expect(landing([{ ...done, state: 'abandoned' }, next], 'a').jump).toBe(false);
});
test('last TODO celebrates in place when no successor is active', () => {
  for (const state of ['pending', 'blocked'] as const) {
    expect(landing([done, { ...next, state }], 'a')).toEqual({ target: done, jump: false, celebrate: true });
  }
  expect(landing([done], 'a').target).toEqual(done);
});
test('replay follows observed completion timestamps and skips open work', () => {
  expect(
    replayPath([
      done,
      next,
      { ...done, id: 'c', closedAt: 10 },
      { ...done, id: 'd', closedAt: undefined },
    ]).map((t) => t.id),
  ).toEqual(['c', 'a']);
});

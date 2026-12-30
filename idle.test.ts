import { test, expect } from 'bun:test';
import { quietAgents, idlePose, type Trick } from './idle';
import type { Snapshot } from './observer';

const snapshot: Snapshot = {
  at: 100000,
  intercom: true,
  telemetry: true,
  kata: true,
  agents: [{ id: 'p', name: 'P', kind: 'omp', activeTasks: 0 }],
  events: [],
  todos: [],
  tasks: [],
};

test('a new event interrupts a quiet session for at least a minute', () => {
  const event = { seq: 5, at: 100000, type: 'tool.executed', agent: 'p' };
  expect(quietAgents(snapshot)).toEqual(['p']);
  const busy = { ...snapshot, events: [event] };
  expect(quietAgents(busy)).toEqual([]);
  expect(quietAgents({ ...busy, at: 159999 })).toEqual([]);
  expect(quietAgents({ ...busy, at: 160000 })).toEqual(['p']);
});
test('missing observations or active tasks suppress idle behavior', () => {
  for (const source of ['telemetry', 'intercom', 'kata'])
    expect(quietAgents({ ...snapshot, [source]: false })).toEqual([]);
  expect(quietAgents({ ...snapshot, agents: [{ ...snapshot.agents[0], activeTasks: 1 }] })).toEqual([]);
  expect(
    quietAgents({
      ...snapshot,
      todos: [{ agent: 'p', at: 1, state: 'in_progress', id: 't', title: 'build', phase: 'compile' }],
    }),
  ).toEqual([]);
});
test('all tricks start and end at rest', () => {
  const tricks: Trick[] = ['bubbles', 'ball', 'snack', 'butterfly', 'music', 'nap'];
  for (const trick of tricks)
    for (const time of [0, 1]) {
      for (const value of Object.values(idlePose(trick, time))) expect(value).toBeCloseTo(0);
    }
});

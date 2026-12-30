import { expect, test } from 'bun:test';
import type { Activity } from './observer';
import { gesture, highlights, liveCues } from './gestures';

const tool: Activity = { agent: 'a', seq: 1, at: 10, type: 'tool.executed', tool: 'edit' };
const model: Activity = { ...tool, seq: 2, at: 11, type: 'model.request', tool: undefined };

test('distinct actions for opening, searching, editing and running, including failures', () => {
  expect(
    ['read', 'foldport_search_batch', 'edit', 'bash', 'eval', 'todo', 'wait'].map((name) =>
      gesture({ ...tool, tool: name }),
    ),
  ).toEqual(['book', 'search', 'type', 'terminal', 'terminal', 'list', 'clock']);
  expect(gesture({ ...tool, ok: false })).toBe('error');
  expect(gesture({ ...model, ok: false })).toBe('error');
  expect(gesture({ ...model, type: 'run.finished', status: 'aborted' })).toBe('error');
  expect(gesture({ ...model, type: 'run.finished', status: 'ended' })).toBe('finish');
});

test('delivery without acceptance does not act like received mail', () => {
  const mail = { ...model, type: 'intercom.delivery' };
  expect(gesture({ ...mail, status: 'queued' })).toBeUndefined();
  expect(gesture({ ...mail, status: 'host_accepted' })).toBe('receive');
  expect(gesture({ ...mail, status: 'rejected' })).toBe('error');
});

test('several calls in a poll preserve independent agents and the failure', () => {
  const cues = liveCues([
    { ...tool, ok: false },
    model,
    { ...tool, tool: 'bash', agent: 'b' },
    { ...model, agent: 'b' },
  ]);
  expect([...cues.values()].map((c) => c.kind)).toEqual(['error', 'terminal']);
});

test('replay keeps the latest event per gesture per visible agent, in event order', () => {
  const data = [tool, model, { ...model, seq: 3, agent: 'b', at: 12 }, { ...tool, seq: 4, at: 13 }];
  const clips = highlights(data, (id) => id === 'a');
  expect([...clips.keys()]).toEqual(['a']);
  expect(clips.get('a')?.map((c) => c.event.seq)).toEqual([2, 4]);
  expect(highlights([], () => true).size).toBe(0);
});

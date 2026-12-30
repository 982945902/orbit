import { expect, test } from 'bun:test';
import { projectActivities } from './observer';

type Sessions = Parameters<typeof projectActivities>[1];
type JournalItem = Parameters<typeof projectActivities>[0][number];
const sessions: Sessions = [
  {
    id: 'public',
    nativeSessionId: 'native',
    name: 'Observer',
    adapterKind: 'omp',
    activeTasks: 0,
    online: true,
  },
  {
    id: 'collision',
    nativeSessionId: 'shared',
    name: 'One',
    adapterKind: 'omp',
    activeTasks: 0,
    online: true,
  },
  {
    id: 'offline',
    nativeSessionId: 'shared',
    name: 'Two',
    adapterKind: 'omp',
    activeTasks: 0,
    online: false,
  },
  {
    id: 'service',
    nativeSessionId: 'daemon',
    name: 'Daemon',
    adapterKind: 'service',
    activeTasks: 0,
    online: true,
  },
];

function item(seq: number, fields: Partial<JournalItem['event']> = {}): JournalItem {
  return {
    seq,
    event: {
      source: 'omp',
      name: 'tool.executed',
      at: '2026-12-30T00:00:01.000Z',
      session_id: 'native',
      ...fields,
    },
  };
}

test('correlates native sessions and limits the internal ID fallback to Intercom', () => {
  const activities = projectActivities(
    [
      item(1),
      item(2, { session_id: 'public' }),
      item(3, { session_id: 'shared' }),
      item(4, { source: 'intercom', name: 'intercom.delivery', session_id: 'offline' }),
      item(5, { source: 'intercom', name: 'intercom.message', session_id: 'public' }),
      item(6, { source: 'intercom.native', name: 'intercom.message' }),
      item(7, { source: 'foldport.native', name: 'foldport.summary_applied' }),
      item(8, { session_id: 'daemon' }),
      item(9, { source: 'intercom', name: 'intercom.message', session_id: 'shared' }),
      item(10, { source: 'intercom', name: 'intercom.delivery' }),
      item(11, { at: 'invalid' }),
      item(12, { source: 'omp', name: 'constructor' }),
    ],
    sessions,
  );

  expect(activities.map(({ seq, agent, type }) => [seq, agent, type])).toEqual([
    [1, 'public', 'tool.executed'],
    [5, 'public', 'intercom.message'],
    [7, 'public', 'foldport.summary_applied'],
    [10, 'public', 'intercom.delivery'],
  ]);
});

test('only projects observed fields and retains false and zero values', () => {
  const [tool, model, delivery] = projectActivities(
    [
      item(1, {
        run_id: 'run-id',
        data: { tool: 'read', ok: false, duration_ms: 0, path: '/private/path', args: ['secret'] },
      }),
      item(2, {
        run_id: '/private/path',
        name: 'model.request',
        data: { model: 'gpt-model', input_tokens: 0, output_tokens: 4 },
      }),
      item(3, {
        source: 'intercom',
        name: 'intercom.delivery',
        data: { state: 'delivered', message_id: 'msg-id', message: 'private text' },
      }),
    ],
    sessions,
  );

  expect(tool).toMatchObject({ run: 'run-id', tool: 'read', ok: false, ms: 0 });
  expect(model).toMatchObject({ model: 'gpt-model', input: 0, output: 4 });
  expect(delivery).toMatchObject({ status: 'delivered', message: 'msg-id' });
  expect(JSON.stringify([tool, model, delivery])).not.toMatch(/private|secret|args|path/);
});

test('keeps the newest 400 matched events by time, using sequence to break ties', () => {
  const input = Array.from({ length: 400 }, (_, index) => item(index + 1));
  input.push(item(401, { at: '2026-12-30T00:00:00.000Z' }));
  input.push(item(402, { name: 'run.started' }));
  input.push(item(403, { session_id: 'unmatched' }));

  const activities = projectActivities(input, sessions);
  expect(activities.map(({ seq }) => seq)).toEqual([
    ...Array.from({ length: 399 }, (_, index) => index + 2),
    402,
  ]);
  expect(activities.every((activity) => activity.at === 1_798_588_801_000)).toBe(true);
});

import { expect, test } from 'bun:test';
import { confirmedDeliveries, describe } from './activity';
import type { Activity } from './observer';

test('a queued, unpaired or rejected delivery does not indicate a successful handoff', () => {
  const sent: Activity = { seq: 1, type: 'intercom.message', agent: 'sender', message: 'a', at: 1 };
  const received: Activity = {
    seq: 2,
    type: 'intercom.delivery',
    agent: 'receiver',
    message: 'a',
    at: 2,
    status: 'host_accepted',
  };
  const matches = confirmedDeliveries([
    sent,
    { ...received, seq: 3, status: 'queued' },
    { ...received, seq: 4, message: 'b' },
    received,
    { ...received, seq: 5, status: 'rejected' },
  ]);
  expect([...matches]).toEqual([[2, 'sender']]);
});

test('a completed or failed call is not presented as ongoing work', () => {
  const call = { seq: 1, type: 'tool.executed', agent: 'a', at: 1, tool: 'read' };
  expect(describe(call).label).toBe('read 执行结束');
  expect(describe({ ...call, ok: false }).mode).toBe('error');
  expect(describe({ ...call, type: 'model.request', ok: false }).label).toBe('模型请求失败');
});

import { expect, test } from 'bun:test';
import { projectTodos } from './kata';

const issue = {
  qualified_id: 'work#1', title: '核对实况', created_at: '2026-12-30T10:00:00Z', status: 'open' as const,
  metadata: { 'todo.session': 'native', 'todo.status': 'blocked', 'todo.phase': '验证' },
};
const owners = new Map([['native', 'agent'], ['ambiguous', null]]);

test('TODOs must have an attributable session and phase', () => {
  const other = ['unrelated', 'ambiguous'].map(id => ({ ...issue, qualified_id: id, metadata: { ...issue.metadata, 'todo.session': id } }));
  const rows = projectTodos([...other, { ...issue, qualified_id: 'task', metadata: { 'todo.session': 'native' } }, issue], owners);
  expect(rows).toMatchObject([{ id: 'work#1', agent: 'agent', phase: '验证', state: 'blocked' }]);
});

test('a TODO that closes between page reads appears once with the final state', () => {
  const closed = { ...issue, status: 'closed' as const };
  expect(projectTodos([issue, closed, { ...closed, qualified_id: 'work#2', closed_reason: 'wontfix' }], owners).map(t => t.state)).toEqual(['completed', 'abandoned']);
});

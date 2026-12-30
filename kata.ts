import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

export type Todo = {
  id: string;
  agent: string;
  title: string;
  phase: string;
  state: 'pending' | 'in_progress' | 'blocked' | 'completed' | 'abandoned';
  at: number;
  closedAt?: number;
};

type Issue = {
  qualified_id: string;
  title: string;
  created_at: string;
  status: 'open' | 'closed';
  closed_reason?: string;
  closed_at?: string;
  metadata?: Record<string, unknown>;
};

export function projectTodos(issues: Issue[], owners: Map<string, string | null>) {
  const todos = new Map<string, Todo>();
  for (const issue of issues) {
    const session = issue.metadata?.['todo.session'];
    const phase = issue.metadata?.['todo.phase'];
    const status = issue.metadata?.['todo.status'];
    const agent = typeof session === 'string' && owners.get(session);
    const at = Date.parse(issue.created_at);
    if (!agent || typeof phase !== 'string' || !Number.isFinite(at)) continue;
    const state = issue.status === 'closed'
      ? issue.closed_reason === 'wontfix' || status === 'abandoned' ? 'abandoned' : 'completed'
      : status === 'in_progress' || status === 'blocked' ? status : 'pending';
    const closedAt = issue.closed_at ? Date.parse(issue.closed_at) : undefined;
    todos.set(issue.qualified_id, { id: issue.qualified_id, title: issue.title, agent, phase, state, at,
      closedAt: Number.isFinite(closedAt) ? closedAt : undefined });
  }
  return [...todos.values()].sort((a, b) => a.at - b.at);
}

let endpoint: { base: string; unix?: string } | undefined;
let lastAttempt = -Infinity;
let issues: Issue[] | undefined;

export async function readKata(now: number) {
  if (now - lastAttempt < 5000) return issues;
  lastAttempt = now;
  try {
    if (!endpoint) {
      const { stdout } = await promisify(execFile)('kata', ['daemon', 'locate', '--json'], { timeout: 1200 });
      const { kind, network, address } = JSON.parse(stdout);
      if (kind !== 'local' || typeof address !== 'string') throw new Error('Local Kata required');
      if (network === 'unix' && address.startsWith('unix:///')) {
        endpoint = { base: 'http://localhost', unix: address.slice(7) };
      } else if (network === 'tcp' && /^(127\.0\.0\.1|\[::1\]):[1-9]\d{0,4}$/.test(address)) {
        endpoint = { base: `http://${address}` };
      } else throw new Error('Unsupported Kata address');
    }
    const { base, unix } = endpoint;
    const signal = AbortSignal.timeout(1500);
    const pages = await Promise.all(['open', 'closed'].map(async (status) => {
      const response = await fetch(`${base}/api/v1/issues?all=true&limit=100&status=${status}`, {
        unix, signal, redirect: 'error',
      });
      if (!response.ok) throw new Error(`Kata HTTP ${response.status}`);
      const page = await response.json() as { issues: Issue[] };
      if (!Array.isArray(page.issues)) throw new Error('Invalid issue page');
      return page.issues;
    }));
    issues = pages.flat().filter((issue) => typeof issue.metadata?.['todo.phase'] === 'string');
  } catch {
    issues = undefined;
    endpoint = undefined;
  }
  return issues;
}

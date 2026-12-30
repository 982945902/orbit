import type { Todo } from './kata';

export function landing(rows: Todo[], previous?: string) {
  const running = rows.filter((t) => t.state === 'in_progress');
  const finished = rows.find((t) => t.id === previous && t.state === 'completed');
  const target =
    running.find((t) => t.id === previous) ??
    running[0] ??
    finished ??
    rows.findLast((t) => t.state === 'blocked') ??
    rows.find((t) => t.state === 'pending') ??
    rows.at(-1)!;
  return { target, jump: !!finished && running.length === 1, celebrate: !!finished && !running.length };
}

export function replayPath(rows: Todo[]) {
  return rows
    .filter((t) => t.state === 'completed' && t.closedAt != null)
    .sort((a, b) => a.closedAt! - b.closedAt!)
    .slice(-4);
}

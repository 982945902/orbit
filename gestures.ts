import type { Activity } from './observer';

const tools: Record<string, Gesture> = {
  bash: 'terminal',
  eval: 'terminal',
  debug: 'terminal',
  edit: 'type',
  write: 'type',
  ast_edit: 'type',
  read: 'book',
  foldport_retrieve: 'book',
  foldport_expand: 'book',
  grep: 'search',
  find: 'search',
  glob: 'search',
  web_search: 'search',
  todo: 'list',
  wait: 'clock',
};

export type Gesture =
  | 'terminal'
  | 'type'
  | 'book'
  | 'search'
  | 'list'
  | 'clock'
  | 'gear'
  | 'model'
  | 'start'
  | 'finish'
  | 'error'
  | 'stack'
  | 'send'
  | 'receive'
  | 'delegate';

export function gesture(e: Activity): Gesture | undefined {
  if (e.ok === false || e.status === 'failed' || e.status === 'rejected' || e.status === 'expired')
    return 'error';
  switch (e.type) {
    case 'tool.executed': {
      const tool = e.tool ?? '';
      if (Object.hasOwn(tools, tool)) return tools[tool];
      return tool.includes('search') || tool.includes('grep') ? 'search' : 'gear';
    }
    case 'model.request':
      return 'model';
    case 'run.started':
      return 'start';
    case 'run.finished':
      return e.status === 'ended' ? 'finish' : 'error';
    case 'foldport.summary_applied':
      return 'stack';
    case 'agent.delegated':
      return 'delegate';
    case 'intercom.message':
      return 'send';
    case 'intercom.delivery':
      return e.status === 'host_accepted' ? 'receive' : undefined;
  }
}

export type Cue = { event: Activity; kind: Gesture };
const priority: Partial<Record<Gesture, number>> = {
  error: 5,
  delegate: 4,
  receive: 4,
  send: 3,
  stack: 3,
  finish: 3,
  model: 0,
};

export function liveCues(events: Activity[]) {
  const cues = new Map<string, Cue>();
  for (const event of events) {
    const kind = gesture(event);
    if (!kind) continue;
    const old = cues.get(event.agent);
    if (!old || (priority[kind] ?? 1) >= (priority[old.kind] ?? 1)) cues.set(event.agent, { event, kind });
  }
  return cues;
}

export function highlights(events: Activity[], visible: (id: string) => boolean) {
  const result = new Map<string, Cue[]>();
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i];
    if (!visible(event.agent)) continue;
    const recent = result.get(event.agent) ?? [];
    if (recent.length >= 8) continue;
    const kind = gesture(event);
    if (!kind || recent.some((c) => c.kind === kind)) continue;
    recent.push({ event, kind });
    result.set(event.agent, recent);
  }
  for (const cues of result.values()) cues.reverse();
  return result;
}

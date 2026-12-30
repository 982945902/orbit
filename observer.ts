import { homedir } from 'node:os';
import { join } from 'node:path';
import { projectTodos, readKata, type Todo } from './kata';

export type Agent = { id: string; name: string; kind: string; activeTasks: number };
export type Task = {
  id: string;
  title: string;
  owner: string | null;
  state: string;
  progress: number | null;
  at: number;
};
export type Activity = {
  seq: number;
  at: number;
  agent: string;
  run?: string;
  type: string;
  tool?: string;
  model?: string;
  ok?: boolean;
  status?: string;
  ms?: number;
  input?: number;
  output?: number;
  children?: number;
  folds?: number;
  message?: string;
};
export type Snapshot = {
  agents: Agent[];
  tasks: Task[];
  events: Activity[];
  todos: Todo[];
  kata: boolean;
  telemetry: boolean;
  intercom: boolean;
  at: number;
};

type Session = {
  id: string;
  name: string;
  adapterKind: string;
  activeTasks: number;
  online: boolean;
  nativeSessionId?: string;
};
type IntercomTask = {
  id: string;
  title: string;
  assigneeId: string | null;
  state: string;
  progress: number | null;
  updatedAt: number;
};
type ControlSdk = {
  listSessions(): Promise<Session[]>;
  listTasks(options: { limit: number }): Promise<{ tasks: IntercomTask[] }>;
};
type JournalItem = {
  seq: number;
  event: {
    source: string;
    name: string;
    at: string;
    session_id?: string;
    run_id?: string;
    data?: Record<string, unknown>;
  };
};
type JournalPage = { items: JournalItem[]; next: number; more: boolean; through: number };

const telemetryOrigin = 'http://127.0.0.1:17321';
const intercomModule = join(homedir(), '.local/lib/agent-intercom-v2/dist/packages/sdk/node.js');
const timeoutMs = 1500;
const intercomInterval = 10_000;
const staleIntercomMs = 30_000;
const journalWindow = 3000;
const activityLimit = 400;
const ompEvents: Readonly<Partial<Record<string, true>>> = {
  'run.started': true,
  'run.finished': true,
  'tool.executed': true,
  'model.request': true,
  'agent.delegated': true,
};
const telemetryToken = /^[A-Za-z0-9_][A-Za-z0-9._:-]{0,127}$/;

function token(value: unknown): string | undefined {
  return typeof value === 'string' && telemetryToken.test(value) ? value : undefined;
}

function count(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function isOnlineAgent(session: Session): boolean {
  return session.online && session.adapterKind !== 'service';
}

function nativeOwners(sessions: readonly Session[]) {
  const nativeIds = new Map<string, string | null>();
  for (const session of sessions) {
    if (session.adapterKind === 'service') continue;
    if (!session.nativeSessionId) continue;
    const existing = nativeIds.get(session.nativeSessionId);
    nativeIds.set(
      session.nativeSessionId,
      session.online && (existing === undefined || existing === session.id) ? session.id : null,
    );
  }

  return nativeIds;
}

export function projectActivities(items: readonly JournalItem[], sessions: readonly Session[]): Activity[] {
  const onlineIds = new Set(sessions.filter(isOnlineAgent).map((s) => s.id));
  const nativeIds = nativeOwners(sessions);
  const activities: Activity[] = [];
  for (const { seq, event } of items) {
    const { source, name, session_id } = event;
    const isIntercom = source === 'intercom' && (name === 'intercom.message' || name === 'intercom.delivery');
    const isOmp = source === 'omp' && Object.hasOwn(ompEvents, name);
    const isFold = source === 'foldport.native' && name === 'foldport.summary_applied';
    if (!session_id || !(isIntercom || isOmp || isFold)) continue;

    const mapped = nativeIds.get(session_id);
    const agent = mapped === undefined && isIntercom ? session_id : mapped;
    if (!agent || !onlineIds.has(agent)) continue;

    const at = Date.parse(event.at);
    if (!Number.isFinite(at)) continue;
    const data = event.data;
    activities.push({
      seq,
      at,
      agent,
      type: name,
      run: token(event.run_id),
      tool: token(data?.tool),
      model: token(data?.model),
      ok: typeof data?.ok === 'boolean' ? data.ok : undefined,
      status: token(data?.status) ?? token(data?.state),
      ms: count(data?.duration_ms),
      input: count(data?.input_tokens),
      output: count(data?.output_tokens),
      children: count(data?.children),
      folds: count(data?.folds),
      message: token(data?.message_id),
    });
  }
  activities.sort((left, right) => left.at - right.at || left.seq - right.seq);
  return activities.length > activityLimit ? activities.slice(-activityLimit) : activities;
}

let intercomConnected = false;
let intercomAttempt = -Infinity;
let intercomSuccess = -Infinity;
let sessions: Session[] = [];
let agents: Agent[] = [];
let tasks: Task[] = [];

async function refreshIntercom(now: number): Promise<void> {
  if (now - intercomAttempt < intercomInterval) return;
  intercomAttempt = now;
  const signal = AbortSignal.timeout(timeoutMs);

  // Orbit can run on hosts without the local Intercom installation.
  const read = async () => {
    const { createLocalControlSdk } = (await import(intercomModule)) as {
      createLocalControlSdk(): ControlSdk;
    };
    signal.throwIfAborted();
    const sdk = createLocalControlSdk();
    return Promise.all([sdk.listSessions(), sdk.listTasks({ limit: 40 })]);
  };
  // The SDK's list methods do not currently accept an abort signal.
  const { promise: deadline, reject } = Promise.withResolvers<never>();
  const onAbort = () => reject(signal.reason);
  signal.addEventListener('abort', onAbort, { once: true });
  try {
    const [nextSessions, taskPage] = await Promise.race([read(), deadline]);
    const nextAgents = nextSessions.filter(isOnlineAgent).map((session) => ({
      id: session.id,
      name: session.name,
      kind: session.adapterKind,
      activeTasks: session.activeTasks,
    }));
    const nextTasks = taskPage.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      owner: task.assigneeId ?? null,
      state: task.state,
      progress: task.progress ?? null,
      at: task.updatedAt,
    }));
    sessions = nextSessions;
    agents = nextAgents;
    tasks = nextTasks;
    intercomConnected = true;
    intercomSuccess = performance.now();
  } catch {
    intercomConnected = false;
  } finally {
    signal.removeEventListener('abort', onAbort);
  }
}

let telemetryConnected = false;
let telemetryAttempt = -Infinity;
let journalThrough = 0;
let journal: JournalItem[] = [];

async function telemetryJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(telemetryOrigin + path, { signal, redirect: 'error' });
  if (!response.ok) throw new Error(`Telemetry request failed (${response.status})`);
  return (await response.json()) as T;
}

async function refreshTelemetry(now: number): Promise<void> {
  if (now - telemetryAttempt < 1000) return;
  telemetryAttempt = now;
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const { through } = await telemetryJson<{ through: number }>('/health', signal);
    if (!Number.isSafeInteger(through) || through < 0) throw new Error('Invalid telemetry high-water mark');
    if (through !== journalThrough) {
      const floor = Math.max(0, through - journalWindow);
      const reset = through < journalThrough || journalThrough <= floor;
      let after = reset ? floor : journalThrough;
      const nextJournal = reset ? [] : journal.filter((item) => item.seq > floor);
      while (after < through) {
        const page = await telemetryJson<JournalPage>(
          `/v1/events?after=${after}&through=${through}&limit=512`,
          signal,
        );
        if (page.through !== through || (page.more && !(page.next > after && page.next < through))) {
          throw new Error('Invalid telemetry page cursor');
        }
        nextJournal.push(...page.items);
        if (!page.more) break;
        after = page.next;
      }
      journal = nextJournal;
      journalThrough = through;
    }
    telemetryConnected = true;
  } catch {
    telemetryConnected = false;
  }
}

let pending: Promise<Snapshot> | undefined;
let projected: Activity[] = [];

export function snapshot(): Promise<Snapshot> {
  if (!pending) {
    const now = performance.now();
    const previousSessions = sessions,
      previousThrough = journalThrough;
    pending = Promise.all([refreshIntercom(now), refreshTelemetry(now), readKata(now)])
      .then(([, , issues]) => {
        if (previousThrough !== journalThrough || previousSessions !== sessions)
          projected = projectActivities(journal, sessions);
        const hasRecentIntercom = performance.now() - intercomSuccess <= staleIntercomMs;
        return {
          agents: hasRecentIntercom ? agents : [],
          tasks: hasRecentIntercom ? tasks : [],
          events: hasRecentIntercom ? projected : [],
          kata: issues !== undefined,
          todos: issues && intercomConnected ? projectTodos(issues, nativeOwners(sessions.filter((s) => s.adapterKind === 'omp'))) : [],
          intercom: intercomConnected,
          telemetry: telemetryConnected,
          at: Date.now(),
        };
      })
      .finally(() => {
        pending = undefined;
      });
  }
  return pending;
}

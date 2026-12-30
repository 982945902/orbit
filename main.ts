import { createStage, appearance, type Station } from './stage';
import type { Activity, Agent, Snapshot, Task } from './observer';
import { confirmedDeliveries, describe } from './activity';
import type { Todo } from './kata';
import { swimlanes } from './lanes';
import { gesture, highlights, liveCues, type Cue } from './gestures';
import { perform } from './props';
import { idleShow } from './idle';

const $ = (id: string) => document.getElementById(id)!;
const grid = $('stations'),
  feed = $('feed'),
  dialog = document.querySelector('dialog')!;
const clock = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});
const taskLabels: Record<string, string> = {
  open: '待领取',
  assigned: '已分配',
  in_progress: '执行中',
  done: '已完成',
  cancelled: '已取消',
  failed: '执行失败',
};
const stations = new Map<string, Station>();
let current: Snapshot | undefined;
let selected: string | undefined;
let tab = 'todos';
const todoNote = $('note').textContent;
const todoLabels = {
  pending: '待开始',
  in_progress: '进行中',
  blocked: '阻塞',
  completed: '已完成',
  abandoned: '已放弃',
};
const todoRank = { in_progress: 0, blocked: 1, pending: 2, completed: 3, abandoned: 4 };
let todoKey = '';
let senders = new Map<number, string>();
let rendererError = false;
const pause = $('pause') as HTMLButtonElement;
const stage = await createStage($('stage'), pause).catch((error) => {
  console.error(error);
  pause.disabled = true;
  rendererError = true;
});

function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
}
function name(id: string | null) {
  if (!id) return '未分配';
  return current?.agents.find((a) => a.id === id)?.name ?? `未在线 · ${id.slice(0, 8)}`;
}
function tone(station?: Station) {
  return station ? '#' + station.color.toString(16).padStart(6, '0') : '#acaec6';
}
function layout() {
  const width = grid.clientWidth;
  const capacity = Math.max(1, Math.min(5, Math.floor((width - 12) / (width > 560 ? 179 : 149))));
  const count = stations.size || 1;
  const cols = Math.ceil(count / Math.ceil(count / capacity));
  grid.style.setProperty('--cols', String(cols));
  if (width) stage?.layout([...stations.values()]);
}
new ResizeObserver(layout).observe(grid);

function roster(agents: Agent[]) {
  const ids = new Set(agents.map((a) => a.id));
  let changed = false;
  for (const [id, seat] of stations)
    if (!ids.has(id)) {
      effects.get(id)?.clear();
      effects.delete(id);
      seat.element.remove();
      stations.delete(id);
      changed = true;
      if (selected === id) selected = undefined;
    }
  for (const agent of agents) {
    const existing = stations.get(agent.id);
    if (existing) {
      const label = existing.element.querySelector('b')!;
      if (label.textContent !== agent.name) label.textContent = agent.name;
      continue;
    }
    const element = make('button', '', 'seat');
    const station = {
      element,
      id: agent.id,
      ...appearance(
        agent.id,
        [...stations.values()].map((s) => s.seed % 8),
      ),
    };
    element.style.setProperty('--tone', tone(station));
    element.append(make('small'), make('span', '', 'signal'), make('b', agent.name), make('em'));
    element.onclick = () => focusAgent(agent.id === selected ? undefined : agent.id);
    grid.append(element);
    stations.set(agent.id, station);
    changed = true;
  }
  if (changed) {
    let index = 0;
    for (const seat of stations.values())
      seat.element.querySelector('small')!.textContent = String(++index).padStart(2, '0');
    layout();
  }
}

function detail(item: Activity | Task | Todo) {
  const dl = dialog.querySelector('dl')!;
  dl.replaceChildren();
  const field = (key: string, value?: string | number) => {
    if (value != null) dl.append(make('dt', key), make('dd', String(value)));
  };
  if ('seq' in item) {
    $('source').textContent = item.type.startsWith('intercom.')
      ? 'Intercom'
      : item.type.startsWith('foldport.')
        ? 'Foldport'
        : 'OMP';
    $('title').textContent = describe(item).label;
    field('会话', name(item.agent));
    field('事件', item.type);
    field('状态', item.status);
    const sender = senders.get(item.seq);
    if (sender) field('来自', name(sender));
    field('工具', item.tool);
    if (item.model && !item.model.startsWith('sha256.')) field('模型', item.model);
    if (item.ms != null) field('用时', `${item.ms.toLocaleString()} ms`);
    field('输入 Token', item.input);
    field('输出 Token', item.output);
    field('折叠数', item.folds);
    field('运行 ID', item.run);
    field('事件序号', item.seq);
  } else if ('phase' in item) {
    $('source').textContent = 'Kata · TODO';
    $('title').textContent = item.title;
    field('会话', name(item.agent));
    field('阶段', item.phase);
    field('状态', todoLabels[item.state]);
    field('工单 ID', item.id);
  } else {
    $('source').textContent = 'Intercom · 任务';
    $('title').textContent = item.title;
    field('负责会话', name(item.owner));
    field('状态', taskLabels[item.state] ?? item.state);
    if (item.progress != null) field('进度', `${item.progress}%`);
    field('任务 ID', item.id);
  }
  field(
    'phase' in item ? '创建时间' : '记录时间',
    new Date(item.at).toLocaleString('zh-CN', { hour12: false }),
  );
  dialog.showModal();
}
function entry(item: Activity | Task) {
  const isEvent = 'seq' in item;
  const owner = isEvent ? item.agent : item.owner;
  const el = make('button', '', isEvent ? 'entry' : 'entry task');
  el.style.setProperty('--tone', tone(owner ? stations.get(owner) : undefined));
  const body = make('span', '', 'body'),
    top = make('span', '', 'top');
  const time = make('time', isEvent ? clock.format(item.at) : new Date(item.at).toLocaleDateString('zh-CN'));
  time.dateTime = new Date(item.at).toISOString();
  if (isEvent) {
    const { label, icon } = describe(item);
    el.append(make('span', icon, 'glyph'));
    top.append(make('strong', label), time);
    const sender = senders.get(item.seq);
    const suffix =
      item.ms != null
        ? ` · ${item.ms >= 1000 ? (item.ms / 1000).toFixed(1) + ' s' : item.ms + ' ms'}`
        : item.output != null
          ? ` · 输出 ${item.output} token`
          : '';
    const line = make('small', `${sender ? name(sender) + ' → ' : ''}${name(owner)}${suffix}`);
    body.append(top, line);
  } else {
    top.append(make('span', taskLabels[item.state] ?? item.state, 'who'), time);
    body.append(
      top,
      make('strong', item.title),
      make('small', name(owner) + (item.progress != null ? ` · ${item.progress}%` : '')),
    );
  }
  el.append(body);
  el.onclick = () => detail(item);
  return el;
}
const workspace = document.querySelector<HTMLElement>('.workspace')!;
const lanes = swimlanes($('lanes'), stations, name, detail, stage);
function switchView(board: boolean) {
  endHighlights();
  workspace.hidden = board;
  $('lanes').hidden = !board;
  $('board').setAttribute('aria-pressed', String(board));
  $('gallery').setAttribute('aria-pressed', String(!board));
  if (!board) {
    lanes.stop();
    layout();
  }
  focusAgent(undefined);
  updatePreviewButton();
}
$('board').onclick = () => switchView(true);
$('gallery').onclick = () => switchView(false);

const preview = $('highlights') as HTMLButtonElement;
const effects = new Map<string, { variant: number; clear: () => void }>();
let replayTimer: number | undefined;

function actor(id: string) {
  return workspace.hidden ? lanes.rider(id) : stations.get(id)?.element;
}
const idle = idleShow(actor, (id, trick, duration) => stage?.idle(id, trick, duration));
function play({ event, kind }: Cue, replay: boolean) {
  const host = actor(event.agent);
  if (!host || document.hidden || pause.dataset.paused === 'true') return;
  const last = effects.get(event.agent);
  last?.clear();
  const variant = last
    ? (last.variant + 1 + Math.floor(Math.random() * 2)) % 3
    : Math.floor(Math.random() * 3);
  const { label, mode } = describe(event);
  if (!workspace.hidden) stage?.react(event, mode, replay ? undefined : senders.get(event.seq));
  effects.set(event.agent, { variant, clear: perform(host, kind, variant, label, replay) });
}
function updatePreviewButton() {
  preview.disabled =
    pause.dataset.paused === 'true' ||
    (replayTimer === undefined && !current?.events.some((e) => actor(e.agent) && gesture(e)));
}
function endHighlights() {
  idle.stop();
  clearTimeout(replayTimer);
  replayTimer = undefined;
  for (const effect of effects.values()) effect.clear();
  effects.clear();
  preview.classList.remove('playing');
  preview.textContent = '▷ 动作回放';
  preview.setAttribute('aria-label', '动作回放');
  updatePreviewButton();
}
preview.onclick = () => {
  if (replayTimer !== undefined || !current) return endHighlights();
  idle.stop();
  lanes.stop();
  const clips = highlights(current.events, (id) => !!actor(id));
  const total = Math.max(0, ...[...clips.values()].map((items) => items.length));
  let i = 0;
  function step() {
    if (i >= total) return endHighlights();
    preview.classList.add('playing');
    preview.textContent = `■ 停止 ${i + 1}/${total}`;
    preview.setAttribute('aria-label', '停止动作回放');
    for (const items of clips.values()) if (items[i]) play(items[i], true);
    i++;
    replayTimer = window.setTimeout(step, 2120);
  }
  step();
};
pause.addEventListener('click', endHighlights);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', endHighlights);
$('lanes').addEventListener('click', (e) => {
  if (e.target instanceof Element && e.target.closest('.replay')) endHighlights();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) endHighlights();
});

function renderTodos(todos: Todo[], error: string) {
  const key = JSON.stringify([selected, error, todos, current?.agents.map((a) => a.name)]);
  if (key === todoKey) return;
  todoKey = key;
  const scroll = feed.scrollTop;
  const open = new Map([...feed.querySelectorAll('details')].map((d) => [d.dataset.group, d.open]));
  const focused =
    document.activeElement instanceof HTMLElement ? document.activeElement.dataset.focus : undefined;
  feed.replaceChildren();
  if (error || !todos.length) {
    feed.append(make('p', error || '最近的 Kata 记录中没有匹配的 TODO', 'empty'));
    return;
  }
  const groups = new Map<string, Todo[]>();
  for (const t of todos.toSorted((a, b) => todoRank[a.state] - todoRank[b.state] || b.at - a.at)) {
    const id = (todoRank[t.state] < 3 ? 'open:' : 'history:') + t.agent;
    const rows = groups.get(id);
    if (rows) rows.push(t);
    else groups.set(id, [t]);
  }
  for (const [id, rows] of groups) {
    const { agent, state } = rows[0];
    const history = todoRank[state] >= 3;
    const section = make('details', '', 'plan');
    section.dataset.group = id;
    section.open = open.get(id) ?? !history;
    section.style.setProperty('--tone', tone(stations.get(agent)));
    const header = make('summary');
    header.dataset.focus = id;
    header.append(make('b', name(agent)), make('small', `${history ? '已关闭' : '未完成'} ${rows.length}`));
    section.append(header);
    for (const t of history ? rows.sort((a, b) => b.at - a.at) : rows.sort((a, b) => a.at - b.at)) {
      const row = make('button', '', `todo ${t.state}`);
      row.dataset.focus = t.id;
      const line = make('span', '', 'todo-meta');
      line.append(make('b', todoLabels[t.state]), make('span', t.phase === 'Tasks' ? t.id : t.phase));
      row.append(line, make('span', t.title));
      row.onclick = () => detail(t);
      section.append(row);
    }
    feed.append(section);
  }
  if (focused)
    feed.querySelector<HTMLElement>(`[data-focus="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  feed.scrollTop = scroll;
}
function renderFeed() {
  if (!current) return;
  const tasks = current.tasks.filter((t) => !selected || t.owner === selected);
  $('total').textContent = String(tasks.length);
  const todos = current.todos.filter((t) => !selected || t.agent === selected);
  const error = !current.kata ? 'Kata 暂不可用' : !current.intercom ? '等待 Intercom 关联会话' : '';
  const count = todos.filter((t) => todoRank[t.state] < 3).length;
  $('openCount').textContent = error ? '–' : String(count);
  if (workspace.hidden) {
    $('note').textContent = todoNote;
    lanes.update(todos, error);
    return;
  }
  $('note').textContent =
    tab === 'todos'
      ? todoNote
      : tab === 'tasks'
        ? '只读观测 · 最近 40 项 Intercom 任务，点击查看详情'
        : '只读观测 · 仅展示可关联到在线会话的活动';
  if (tab === 'todos') {
    $('hint').textContent = selected
      ? `${name(selected)} · ${error || `${count} 项未完成 · ${todos.length - count} 项已关闭`}`
      : '点击小精灵筛选 TODO，展开历史查看已关闭的工单';
    renderTodos(todos, error);
    return;
  }
  const showTasks = tab === 'tasks';
  const items = showTasks
    ? tasks.sort((a, b) => b.at - a.at)
    : current.events
        .filter((e) => !selected || e.agent === selected)
        .slice(-80)
        .reverse();
  const keep = new Set<string>();
  const existing = new Map([...feed.querySelectorAll('button')].map((el) => [el.dataset.key!, el]));
  const anchor = feed.scrollTop === 0;
  let target = feed.firstElementChild;
  for (const item of items) {
    const key =
      'seq' in item ? `a${item.seq}-${item.at}-${senders.get(item.seq) ?? ''}` : `t${item.id}-${item.at}`;
    keep.add(key);
    const el = existing.get(key) ?? entry(item);
    el.dataset.key = key;
    if (el !== target) feed.insertBefore(el, target);
    target = el.nextElementSibling;
  }
  for (const [key, el] of existing) if (!keep.has(key)) el.remove();
  if (!items.length)
    feed.replaceChildren(
      make('p', showTasks ? '最近的 Intercom 任务中没有匹配记录' : '当前观测窗口内没有匹配的事件', 'empty'),
    );
  else feed.querySelector('.empty')?.remove();
  if (anchor) feed.scrollTop = 0;
}
function focusAgent(id?: string) {
  if (selected !== id) feed.scrollTop = 0;
  selected = id;
  for (const seat of stations.values())
    seat.element.setAttribute('aria-pressed', String(seat.id === selected));
  $('clear').hidden = !selected;
  const agent = current?.agents.find((a) => a.id === selected);
  $('hint').textContent = agent
    ? `${agent.name} · ${agent.kind.toUpperCase()} · ${agent.activeTasks} 项进行中的 Intercom 任务`
    : '点击小精灵，查看它的活动和任务';
  renderFeed();
}
$('clear').onclick = () => focusAgent();
const tabs = ['todos', 'tasks', 'live'];
for (const id of tabs)
  $(id).onclick = () => {
    if (tab === id) return;
    tab = id;
    todoKey = '';
    feed.replaceChildren();
    for (const button of tabs) $(button).setAttribute('aria-pressed', String(button === tab));
    focusAgent(selected);
  };
function health(ic: boolean, at: boolean, offline = false) {
  $('ic').className = ic ? 'ok' : 'bad';
  $('at').className = at ? 'ok' : 'bad';
  $('kata').className = !offline && current?.kata ? 'ok' : 'bad';
  const issues = [];
  if (offline) issues.push('Orbit 服务连接中断');
  else {
    if (!ic) issues.push('Intercom 暂不可用');
    if (!at) issues.push('Agent Telemetry 暂不可用');
    if (!current?.kata) issues.push('Kata 暂不可用');
  }
  if (issues.length) issues.push('部分记录可能已过期，正在重连');
  if (rendererError) issues.push('图形渲染不可用，仍可查看会话和事件');
  $('notice').hidden = !issues.length;
  $('notice').textContent = issues.join(' · ');
}
function update(data: Snapshot) {
  const previous = current;
  current = data;
  health(data.intercom, data.telemetry);
  $('sync').textContent = `检查于 ${clock.format(data.at)}`;
  roster(data.agents);
  $('online').textContent = data.intercom ? String(data.agents.length) : '–';
  $('waiting').hidden = !!stations.size;
  $('waiting').textContent = data.intercom ? '没有在线会话' : '等待 Intercom 连接';
  senders = confirmedDeliveries(data.events);
  const latest = new Map<string, Activity>();
  const freshEvents: Activity[] = [];
  const connected = data.intercom && data.telemetry;
  const before =
    previous?.intercom && previous.telemetry ? new Set(previous.events.map((e) => e.seq)) : undefined;
  for (const event of data.events) {
    latest.set(event.agent, event);
    if (connected && before && !before.has(event.seq) && Math.abs(data.at - event.at) < 12000) {
      freshEvents.push(event);
    }
  }
  let recent = 0;
  for (const seat of stations.values()) {
    const event = latest.get(seat.id);
    const fresh = !!(connected && event && Math.abs(data.at - event.at) < 60000);
    if (fresh) recent++;
    seat.element.classList.toggle('fresh', fresh);
    const text = !data.intercom
      ? '上次在线'
      : !data.telemetry
        ? '遥测暂不可用'
        : fresh && event
          ? describe(event).label
          : event
            ? `${clock.format(event.at)} · ${describe(event).label}`
            : '在线 · 暂无记录';
    const caption = seat.element.querySelector('em')!;
    if (caption.textContent !== text) caption.textContent = text;
    seat.element.title = `${name(seat.id)} · ${text}`;
    stage?.active(seat.id, fresh);
  }
  $('recent').textContent = connected ? String(recent) : '–';
  focusAgent(selected);
  updatePreviewButton();
  if (replayTimer === undefined && pause.dataset.paused !== 'true' && !document.hidden) {
    idle.update(data);
    for (const cue of liveCues(freshEvents).values()) play(cue, false);
  }
}
let timer: number | undefined;
let fetching = false;
async function poll() {
  if ((document.hidden && current) || fetching) return;
  fetching = true;
  try {
    const res = await fetch('/snapshot', { headers: { 'X-Orbit': '1' }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Orbit ${res.status}`);
    update(await res.json());
  } catch (error) {
    console.error(error);
    idle.stop();
    health(false, false, true);
  } finally {
    fetching = false;
    if (!document.hidden) timer = window.setTimeout(poll, 2000);
  }
}
document.addEventListener('visibilitychange', () => {
  clearTimeout(timer);
  if (!document.hidden) void poll();
});
void poll();

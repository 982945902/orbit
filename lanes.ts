import type { Station } from './stage';
import type { Todo } from './kata';
import { landing, replayPath } from './route';

const states = {
  in_progress: '进行中',
  blocked: '阻塞',
  pending: '待开始',
  completed: '已完成',
  abandoned: '已放弃',
};
const marks = { in_progress: '●', blocked: 'Ⅱ', pending: '○', completed: '✓', abandoned: '–' };
const date = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') {
  const item = document.createElement(tag);
  item.className = cls;
  item.textContent = text;
  return item;
}

type Track = {
  row: HTMLElement;
  track: HTMLElement;
  avatar: HTMLElement;
  caption: HTMLElement;
  summary: HTMLElement;
  replay: HTMLButtonElement;
  back: HTMLButtonElement;
  forward: HTMLButtonElement;
  current: string;
  active?: string;
  rows: Todo[];
  timer?: number;
  cards: Map<string, HTMLButtonElement>;
};

export function swimlanes(
  root: HTMLElement,
  stations: Map<string, Station>,
  name: (id: string) => string,
  detail: (item: Todo) => void,
  stage: { portrait(s: Station): HTMLCanvasElement } | void,
) {
  const tracks = new Map<string, Track>();
  const pause = document.getElementById('pause')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let key = '';

  function position(lane: Track, id: string, action: 'jump' | 'finish' | 'place') {
    const card = lane.cards.get(id)!;
    const { track, avatar } = lane;
    const source = lane.cards.get(lane.current);
    const before = source ? source.offsetLeft + source.offsetWidth - 44 : avatar.offsetLeft + avatar.offsetWidth / 2;
    const x = card.offsetLeft + card.offsetWidth - 44;
    lane.current = id;
    avatar.style.left = `${x}px`;
    const animate =
      action !== 'place' && !root.classList.contains('still') && !document.hidden && !!avatar.animate;
    const stride = card.offsetWidth + 22;
    const visible = Math.max(1, Math.floor((track.clientWidth - 10) / stride));
    const left = Math.max(0, card.offsetLeft - Math.floor(visible / 2) * stride - 14);
    if (
      action === 'place' ||
      card.offsetLeft < track.scrollLeft ||
      x + 36 > track.scrollLeft + track.clientWidth
    )
      track.scrollTo({ left, behavior: animate ? 'smooth' : 'instant' });
    avatar.getAnimations().forEach((a) => a.cancel());
    if (!animate) return;
    const dx = before - x;
    avatar.animate(
      [
        { transform: `translateX(${dx}px)` },
        { transform: `translate(${dx}px, 4px) scale(1.14,.78)`, offset: 0.14 },
        { transform: `translate(${dx * 0.57}px,-29px) rotate(-12deg) scale(1.09)`, offset: 0.49 },
        { transform: `translate(${dx * 0.12}px,-15px) rotate(9deg)`, offset: 0.72 },
        { transform: 'translateY(4px) scale(1.13,.84)', offset: 0.87 },
        { transform: 'none' },
      ],
      { duration: 870, easing: 'ease-in-out' },
    );
    card.animate(
      [{ transform: 'none' }, { transform: 'translateY(4px) scale(.98)' }, { transform: 'none' }],
      { delay: 670, duration: 380 },
    );
    for (const [i, angle] of [-65, -28, 12, 45, 79].entries()) {
      const spark = node('span', 'spark', i % 2 ? '✦' : '·');
      card.append(spark);
      const end = `rotate(${angle}deg) translateY(-${44 + i * 4}px)`;
      const burst = spark.animate(
        [
          { opacity: 0, transform: 'none' },
          { opacity: 1, offset: 0.28 },
          { opacity: 0, transform: end },
        ],
        { duration: 620, delay: 680 },
      );
      burst.onfinish = burst.oncancel = () => spark.remove();
    }
  }
  function draw(lane: Track, rows: Todo[], replay = false) {
    const source = lane.cards.get(lane.current);
    const previousX = source && source.offsetLeft - lane.track.scrollLeft;
    const wanted = new Set(rows.map((t) => t.id));
    for (const [id, card] of lane.cards)
      if (!wanted.has(id)) {
        card.remove();
        lane.cards.delete(id);
      }
    let after: Element = lane.avatar;
    for (const t of rows) {
      let card = lane.cards.get(t.id);
      if (!card) {
        card = node('button', 'step');
        card.dataset.id = t.id;
        lane.cards.set(t.id, card);
      }
      card.className = `step ${t.state}`;
      const phase = t.phase === 'Tasks' ? t.id : t.phase;
      const head = node('span', 'step-head');
      head.append(
        node('span', 'step-state', `${marks[t.state]} ${states[t.state]}`),
        node('span', 'phase', phase),
      );
      const text = node('strong', '', t.title);
      card.title = t.title;
      card.replaceChildren(head, text);
      card.onclick = () => detail(t);
      if (after.nextElementSibling !== card) after.after(card);
      after = card;
    }
    const { target, jump, celebrate } = landing(rows, lane.active);
    lane.replay.hidden = replayPath(lane.rows).length < 2;
    lane.replay.disabled = root.classList.contains('still');
    lane.replay.textContent = replay ? '结束回放' : '↻ 回放';
    lane.row.classList.toggle('playing', replay);
    if (!replay) {
      if (source?.isConnected && previousX != null && (jump || celebrate)) {
        lane.track.scrollLeft = source.offsetLeft - previousX;
      }
      lane.active = target.state === 'in_progress' || (celebrate && rows.some(t => t.state === 'pending')) ? target.id : undefined;
      const done = rows.filter((t) => t.state === 'completed').length;
      const blocked = rows.filter((t) => t.state === 'blocked').length;
      lane.summary.textContent = `已完成 ${done} / ${rows.length}${blocked ? ` · ${blocked} 阻塞` : ''}`;
      position(lane, target.id, jump ? 'jump' : celebrate ? 'finish' : 'place');
    }
    lane.back.disabled = lane.forward.disabled = lane.track.scrollWidth <= lane.track.clientWidth;
  }
  function stopReplay(lane: Track) {
    if (lane.timer === undefined) return;
    clearTimeout(lane.timer);
    lane.timer = undefined;
    draw(lane, lane.rows);
  }
  function playback(lane: Track) {
    if (lane.timer !== undefined) return stopReplay(lane);
    const path = replayPath(lane.rows);
    draw(lane, path, true);
    let i = 0;
    function step() {
      if (i === path.length) return stopReplay(lane);
      const item = path[i];
      lane.summary.textContent = `回放 ${i + 1}/${path.length} · ${date.format(item.closedAt)}`;
      for (const [id, card] of lane.cards) card.classList.toggle('visited', id === item.id);
      position(lane, item.id, i === 0 ? 'place' : 'jump');
      i++;
      lane.timer = window.setTimeout(step, 1550);
    }
    step();
  }
  const resize = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const lane = tracks.get((entry.target as HTMLElement).dataset.agent!);
      if (!lane || !entry.contentRect.width) continue;
      lane.back.disabled = lane.forward.disabled = lane.track.scrollWidth <= lane.track.clientWidth;
      position(lane, lane.current, 'place');
    }
  });
  function create(id: string) {
    const seat = stations.get(id)!;
    const row = node('article', 'lane');
    row.style.setProperty('--tone', '#' + seat.color.toString(16).padStart(6, '0'));
    const info = node('div', 'lane-info');
    const caption = node('strong', 'lane-name', name(id));
    const summary = node('span', 'lane-summary');
    const controls = node('div', 'lane-controls');
    const replay = node('button', 'replay', '↻ 回放');
    replay.title = '按完成时间回放最近 4 项，跳跃间隔已压缩';
    const back = node('button', 'pan', '‹'),
      forward = node('button', 'pan', '›');
    back.setAttribute('aria-label', '向前查看');
    forward.setAttribute('aria-label', '向后查看');
    controls.append(replay, back, forward);
    info.append(caption, summary, controls);
    const track = node('div', 'track');
    track.dataset.agent = id;
    const avatar = node('div', 'rider');
    avatar.setAttribute('aria-hidden', 'true');
    if (stage) avatar.append(stage.portrait(seat));
    else avatar.textContent = '◆';
    track.append(avatar);
    row.append(info, track);
    root.append(row);
    const lane: Track = {
      row,
      track,
      avatar,
      caption,
      summary,
      replay,
      back,
      forward,
      rows: [],
      current: '',
      cards: new Map(),
    };
    replay.onclick = () => playback(lane);
    for (const [button, sign] of [
      [back, -1],
      [forward, 1],
    ] as const)
      button.onclick = () => {
        track.scrollBy({
          left: sign * (track.querySelector('button')!.offsetWidth + 22),
          behavior: root.classList.contains('still') ? 'instant' : 'smooth',
        });
      };
    tracks.set(id, lane);
    track.setAttribute('aria-label', `${name(id)} 的 TODO，按创建时间排列`);
    resize.observe(track);
    return lane;
  }
  function stop() {
    for (const lane of tracks.values()) stopReplay(lane);
    for (const a of root.getAnimations({ subtree: true })) if (!(a instanceof CSSAnimation)) a.cancel();
  }
  function motion() {
    const still = reduced.matches || pause.dataset.paused === 'true';
    root.classList.toggle('still', still);
    if (still) stop();
    for (const lane of tracks.values()) lane.replay.disabled = still;
  }
  motion();
  pause.addEventListener('click', motion);
  reduced.addEventListener('change', motion);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  return {
    stop,
    rider(id: string) {
      const lane = tracks.get(id);
      return lane?.timer === undefined ? lane?.avatar : undefined;
    },
    update(todos: Todo[], error: string) {
      const signature = JSON.stringify([error, todos, Array.from(stations.keys(), name)]);
      if (key === signature) return;
      key = signature;
      const groups = new Map<string, Todo[]>();
      if (!error)
        for (const t of todos) {
          const items = groups.get(t.agent);
          if (items) items.push(t);
          else groups.set(t.agent, [t]);
        }
      for (const [id, lane] of tracks)
        if (!groups.has(id)) {
          clearTimeout(lane.timer);
          resize.unobserve(lane.track);
          lane.row.remove();
          tracks.delete(id);
        }
      root.querySelector('.empty')?.remove();
      if (!groups.size) root.append(node('p', 'empty', error || '在线会话暂无可展示的 Kata TODO'));
      const ranked = [...groups].sort(
        ([, a], [, b]) =>
          Number(b.some((t) => t.state === 'in_progress')) -
            Number(a.some((t) => t.state === 'in_progress')) || b.at(-1)!.at - a.at(-1)!.at,
      );
      for (const [id, rows] of ranked) {
        const lane = tracks.get(id) ?? create(id);
        lane.caption.textContent = name(id);
        if (JSON.stringify(lane.rows) === JSON.stringify(rows)) continue;
        lane.rows = rows;
        if (lane.timer !== undefined) stopReplay(lane);
        else draw(lane, rows);
      }
    },
  };
}

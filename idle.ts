import type { Snapshot } from './observer';

export type Trick = 'nap' | 'bubbles' | 'ball' | 'butterfly' | 'snack' | 'music';
const tricks: Trick[] = ['nap', 'bubbles', 'ball', 'butterfly', 'snack', 'music'];
const duration = 4100;

export function quietAgents(data: Snapshot) {
  if (!data.intercom || !data.telemetry || !data.kata) return [];
  const busy = new Set(data.todos.filter((t) => t.state === 'in_progress').map((t) => t.agent));
  for (const e of data.events) if (data.at - e.at < 60000) busy.add(e.agent);
  return data.agents.filter((a) => !a.activeTasks && !busy.has(a.id)).map((a) => a.id);
}

// Normalized offsets for both the Pixi character and its small lane portrait.
export function idlePose(trick: Trick, t: number) {
  const ease = Math.min(1, t * 6, (1 - t) * 6);
  const wave = Math.sin(t * Math.PI * 6);
  let x = 0,
    y = 0,
    tilt = 0,
    squash = 0;
  switch (trick) {
    case 'nap':
      y = 6 + wave * 1.5;
      tilt = 17 + wave * 3;
      squash = 0.1 + wave * 0.03;
      break;
    case 'bubbles':
      x = -3 + wave * 2;
      tilt = -10 + wave * 5;
      y = -3 + wave * 2;
      break;
    case 'ball':
      y = 5 * Math.cos(t * 8 * Math.PI);
      tilt = wave * 6;
      squash = -y * 0.016;
      break;
    case 'butterfly':
      x = wave * 6;
      tilt = wave * 16;
      y = -Math.abs(wave) * 5;
      break;
    case 'snack':
      tilt = -7 + wave * 2;
      y = Math.sin(t * 12 * Math.PI) * 3;
      squash = y * 0.022;
      break;
    case 'music':
      x = wave * 6;
      y = -Math.abs(wave) * 8;
      tilt = wave * 13;
      break;
  }
  return { x: x * ease, y: y * ease, tilt: tilt * ease, squash: squash * ease };
}

const ball =
  '<circle cx="20" cy="20" r="17" fill="#ffe494"/><path d="M4 14Q26 8 34 29M14 36Q10 20 26 5" fill="none" stroke="#ed777e" stroke-width="6"/><ellipse cx="13" cy="9" rx="5" ry="2" fill="white"/>';
const cookie =
  '<path d="M30 6Q25 15 36 18Q40 35 22 38Q3 37 2 21Q3 3 19 2Q25 2 30 6" fill="#f3b168"/><path d="M29 6Q25 15 36 18Q36 31 20 34Q4 33 3 19Q5 3 19 2" fill="#ffda91"/><path stroke="#90503c" stroke-width="5" stroke-linecap="round" d="M13 11h.5m7 10h.5m-10 2h.5m16 4h.5M21 8h.5"/>';
const wing =
  '<path d="M20 24C-9 -14 0 33 13 23C0 34 16 40 20 24M20 24C49 -14 40 33 27 23C40 34 24 40 20 24" fill="#ff94cd" stroke="#ffe2f1" stroke-width="2"/><path d="M20 17v12" stroke="#403369" stroke-width="4" stroke-linecap="round"/>';
const bubble =
  '<circle cx="20" cy="20" r="17" fill="#73d4ff" fill-opacity=".25" stroke="#94e8ff" stroke-width="2"/><path d="M6 17Q8 8 16 7" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M25 34q7-3 8-7" stroke="#f6baff" stroke-width="3" fill="none"/>';

function decorate(host: HTMLElement, trick: Trick, stop: () => void) {
  const group = document.createElement('span');
  group.className = 'idle-art';
  group.dataset.trick = trick;
  group.setAttribute('aria-hidden', 'true');
  const part = (symbol: string, path: string[], ms: number, delay = 0, iterations = 1) => {
    const el = document.createElement('span');
    if (symbol.startsWith('<')) el.innerHTML = `<svg viewBox="0 0 40 40">${symbol}</svg>`;
    else el.textContent = symbol;
    group.append(el);
    el.animate(
      path.map((transform) => ({ transform })),
      { duration: ms, delay, iterations, easing: 'ease-in-out', fill: 'both' },
    );
  };
  switch (trick) {
    case 'nap':
      for (let i = 0; i < 3; i++)
        part(
          'Z',
          [
            'translate(-17px,-7px) scale(0)',
            'translate(-23px,-13px) scale(.55)',
            'translate(-34px,-22px) rotate(-16deg)',
            'translate(-40px,-35px) scale(0)',
          ],
          1740,
          i * 430,
          2,
        );
      break;
    case 'bubbles':
      for (let i = 0; i < 4; i++)
        part(
          bubble,
          [
            'translate(-9px,7px) scale(0)',
            `translate(-24px,${i * 4}px) scale(.7)`,
            `translate(-${35 + i * 5}px,-${15 + i * 3}px) scale(${0.7 + i * 0.15})`,
            `translate(-${43 + i * 4}px,-31px) scale(0)`,
          ],
          1930,
          i * 520,
        );
      break;
    case 'ball':
      part(
        ball,
        [
          'translate(-20px,9px)',
          'translate(-31px,-10px) rotate(94deg)',
          'translate(-34px,-24px) rotate(180deg)',
          'translate(-29px,-10px) rotate(270deg)',
          'translate(-20px,9px) rotate(360deg)',
        ],
        duration / 4,
        0,
        4,
      );
      break;
    case 'butterfly':
      part(
        wing,
        Array.from(
          { length: 49 },
          (_, i) =>
            `translate(${Math.sin((i * Math.PI) / 8) * 31}px,${-24 + Math.cos((i * Math.PI) / 4) * 7}px) scaleX(${i % 2 ? 1 : 0.38}) rotate(${Math.cos((i * Math.PI) / 8) * 20}deg)`,
        ),
        duration,
      );
      break;
    case 'snack':
      part(
        cookie,
        [
          'translate(-21px,15px)',
          'translate(-7px,8px) rotate(24deg)',
          'translate(-20px,13px) scale(.8)',
          'translate(-4px,8px) scale(.75)',
          'translate(-19px,14px) scale(.55)',
          'translate(-6px,7px) scale(.45)',
          'translate(-4px,8px) scale(0)',
        ],
        duration,
      );
      break;
    case 'music':
      for (let i = 0; i < 5; i++)
        part(
          i % 2 ? '♫' : '♪',
          [
            `translate(0,4px) scale(0)`,
            `translate(${i % 2 ? -22 : 22}px,-9px) rotate(12deg)`,
            `translate(${i % 2 ? -32 : 32}px,-22px) rotate(-12deg)`,
            `translate(${i % 2 ? -38 : 38}px,-36px) scale(0)`,
          ],
          1560,
          i * 560,
        );
      break;
  }
  host.append(group);
  const canvas = host.querySelector('canvas');
  const motion = canvas?.animate(
    Array.from({ length: 65 }, (_, i) => {
      const { x, y, tilt, squash } = idlePose(trick, i / 64);
      return { translate: `${x}px ${y}px`, rotate: `${tilt}deg`, scale: `${1 + squash} ${1 - squash}` };
    }),
    { duration },
  );
  const lifetime = group.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }],
    { duration },
  );
  lifetime.onfinish = lifetime.oncancel = stop;
  return () => {
    lifetime.onfinish = lifetime.oncancel = null;
    lifetime.cancel();
    motion?.cancel();
    group.remove();
  };
}

export function idleShow(
  actor: (id: string) => HTMLElement | undefined,
  pose: (id: string, trick: Trick | null, ms: number) => void,
) {
  const active = new Map<string, () => void>();
  const cooldown = new Map<string, number>();
  const last = new Map<string, Trick>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (!entry.isIntersecting) active.get((entry.target as HTMLElement).dataset.idle!)?.();
  });
  let lastTrick: Trick | undefined;
  function stop() {
    for (const cancel of active.values()) cancel();
  }
  return {
    stop,
    update(data: Snapshot) {
      const ids = quietAgents(data);
      const now = performance.now();
      for (const [id, cancel] of active) if (!ids.includes(id) || !actor(id)) cancel();
      for (const id of cooldown.keys())
        if (!data.agents.some((a) => a.id === id)) {
          cooldown.delete(id);
          last.delete(id);
        }
      if (active.size >= 2) return;
      const ready = ids.filter((id) => {
        if ((cooldown.get(id) ?? 0) > now || active.has(id)) return false;
        const host = actor(id);
        if (!host || host.querySelector('.event-prop') || host.getAnimations().length) return false;
        const r = host.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.left < innerWidth && r.right > 0;
      });
      if (!ready.length) return;
      const id = ready[Math.floor(Math.random() * ready.length)];
      const host = actor(id)!;
      const choices = tricks.filter((t) => t !== last.get(id) && t !== lastTrick);
      const trick = choices[Math.floor(Math.random() * choices.length)];
      cooldown.set(id, now + duration + 4000 + Math.random() * 8000);
      last.set(id, trick);
      lastTrick = trick;
      host.dataset.idle = id;
      observer.observe(host);
      if (host.classList.contains('seat')) pose(id, trick, duration);
      const clear = decorate(host, trick, () => active.get(id)?.());
      active.set(id, () => {
        observer.unobserve(host);
        delete host.dataset.idle;
        active.delete(id);
        clear();
        pose(id, null, 0);
      });
    },
  };
}

import 'pixi.js/unsafe-eval';
import { Application, Container, Graphics } from 'pixi.js';
import { mascot, type Mode, type Mascot } from './mascot';
import type { Activity } from './observer';
import { idlePose, type Trick } from './idle';

type Person = {
  group: Container;
  halo: Graphics;
  bot: Mascot;
  stars: Graphics;
  last: number;
  mode: Mode;
  active: boolean;
  idle?: { trick: Trick; start: number; duration: number };
};
const colors = [0xffb27e, 0x84bdff, 0x72e8c1, 0xb096ff, 0xff92b0, 0xffda78, 0xea9bf8, 0x75deeb];
export type Station = { id: string; element: HTMLElement; seed: number; color: number };

export function appearance(id: string, used: number[]) {
  let seed = sessionHash(id);
  for (let i = 0; i < 8 && used.includes(seed % 8); i++) seed++;
  return { seed, color: colors[seed % 8] };
}

function sessionHash(id: string) {
  let hash = 2166136261;
  for (const c of id) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function buildStation({ seed, color }: Station) {
  const group = new Container();
  const base = new Graphics();
  base
    .ellipse(0, 52, 55, 10)
    .fill({ color, alpha: 0.055 })
    .stroke({ color, width: 1, alpha: 0.25 })
    .ellipse(0, 52, 44, 7.5)
    .fill({ color, alpha: 0.11 })
    .stroke({ color, width: 1.6, alpha: 0.55 })
    .ellipse(0, 51, 31, 4.5)
    .fill({ color: 0x090916, alpha: 0.45 });
  const halo = new Graphics().ellipse(0, 0, 47, 8).stroke({ width: 2, color });
  halo.y = 52;
  const bot = mascot(seed, color);
  const stars = new Graphics();
  for (const [x, y, r] of [
    [-49, -14, 4],
    [43, -33, 6],
    [53, 9, 3],
    [-37, -37, 2],
  ]) {
    stars
      .poly([
        x,
        y - r,
        x + r * 0.3,
        y - r * 0.3,
        x + r,
        y,
        x + r * 0.3,
        y + r * 0.3,
        x,
        y + r,
        x - r * 0.3,
        y + r * 0.3,
        x - r,
        y,
        x - r * 0.3,
        y - r * 0.3,
      ])
      .fill(color);
  }
  group.addChild(base, halo, bot.view, stars);
  return { group, halo, bot, stars, last: -Infinity, mode: 'online' as Mode, active: false };
}

function envelope() {
  return new Graphics()
    .circle(0, 0, 19)
    .fill({ color: 0x8572ff, alpha: 0.35 })
    .roundRect(-13, -9, 26, 18, 4)
    .fill(0xfff0ce)
    .stroke({ color: 0xe99550, width: 1.5 })
    .poly([-12, -6, 0, 2, 12, -6], false)
    .stroke({ color: 0xd28449, width: 2 });
}

export async function createStage(root: HTMLElement, pause: HTMLButtonElement) {
  const app = new Application();
  await app.init({
    autoStart: false,
    backgroundAlpha: 0,
    antialias: true,
    preference: 'webgl',
    resolution: Math.min(1.6, devicePixelRatio),
    powerPreference: 'low-power',
    width: 1,
    height: 1,
  });
  app.canvas.setAttribute('aria-hidden', 'true');
  root.append(app.canvas);
  const people = new Map<string, Person>();
  const flights: { from: string; to: string; start: number; icon: Graphics }[] = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let seats: Station[] = [];
  let visible = false,
    paused = reduced.matches,
    time = 0,
    last = 0,
    frame = 0;
  function render() {
    for (const { bot, stars, halo, mode, active, last, idle } of people.values()) {
      if (idle) {
        const t = Math.min(1, (performance.now() - idle.start) / idle.duration);
        const { x, y, tilt, squash } = idlePose(idle.trick, t);
        bot.view.position.set(x * 1.5, y * 1.5);
        bot.view.rotation = (tilt * Math.PI) / 180;
        bot.view.scale.set(1 + squash, 1 - squash);
      }
      const energy = Math.max(0, 1 - (time - last) / 1.85);
      const pulse = Math.sin(time * 3);
      bot.pose(time, energy > 0 ? mode : active ? 'active' : 'online', energy);
      halo.alpha = Math.max(energy, active ? 0.45 + pulse * 0.2 : 0);
      halo.scale.set(1 + (1 - energy) * 0.17);
      stars.alpha = Math.max(energy, active ? 0.7 + pulse * 0.25 : 0);
      stars.y = -8 * (1 - energy);
    }
    for (let i = flights.length - 1; i >= 0; i--) {
      const { from, to, start, icon } = flights[i];
      const a = people.get(from)?.group,
        b = people.get(to)?.group;
      const t = (time - start) / 1.4;
      if (!a || !b || t >= 1 || paused) {
        icon.destroy();
        flights.splice(i, 1);
        continue;
      }
      icon.position.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 58 * Math.sin(t * Math.PI));
      icon.rotation = (t - 0.5) * 0.6;
    }
    app.render();
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (now - last < 49) return;
    time += Math.min(0.1, (now - last) / 1000);
    last = now;
    render();
  }
  function schedule() {
    cancelAnimationFrame(frame);
    if (!document.hidden && visible && !paused && people.size) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function setPaused(value: boolean) {
    paused = value;
    pause.dataset.paused = String(value);
    pause.querySelector('span')!.textContent = value ? '开启动画' : '暂停动画';
    pause.querySelector('path')!.setAttribute('d', value ? 'M4 3L12 8L4 13Z' : 'M5 3v10M11 3v10');
    if (paused) for (const person of people.values()) person.last = -Infinity;
    render();
    schedule();
  }
  pause.onclick = () => setPaused(!paused);
  reduced.onchange = () => setPaused(reduced.matches);
  setPaused(paused);
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    schedule();
  }).observe(root);
  function place() {
    const area = root.getBoundingClientRect();
    if (!area.width || !area.height) return;
    app.renderer.resize(area.width, area.height);
    for (const seat of seats) {
      const rect = seat.element.getBoundingClientRect();
      const group = people.get(seat.id)!.group;
      group.position.set(
        rect.left - area.left + rect.width / 2,
        rect.top - area.top + (rect.height - 57) * 0.5,
      );
      group.scale.set(Math.min(1.2, (rect.height - 84) / 121, (rect.width - 17) / 120));
    }
    render();
  }
  new ResizeObserver(place).observe(root);
  return {
    portrait({ seed, color }: Station) {
      const bot = mascot(seed, color);
      const sprite = app.renderer.extract.canvas({ target: bot.view, resolution: 2 });
      bot.view.destroy({ children: true });
      return sprite as HTMLCanvasElement;
    },
    layout(next: Station[]) {
      seats = next;
      for (const [id, person] of people)
        if (!seats.some((s) => s.id === id)) {
          person.group.destroy({ children: true });
          people.delete(id);
        }
      for (const seat of seats)
        if (!people.has(seat.id)) {
          const person = buildStation(seat);
          people.set(seat.id, person);
          app.stage.addChild(person.group);
        }
      place();
      schedule();
    },
    idle(id: string, trick: Trick | null, duration: number) {
      const person = people.get(id);
      if (!person) return;
      if (trick) person.idle = { trick, duration, start: performance.now() };
      else if (person.idle) {
        person.idle = undefined;
        person.bot.view.position.set(0);
        person.bot.view.rotation = 0;
        person.bot.view.scale.set(1);
        if (paused) render();
      }
    },
    active(id: string, value: boolean) {
      const person = people.get(id);
      if (person && person.active !== value) {
        person.active = value;
        if (paused) render();
      }
    },
    react(event: Activity, mode: Mode, sender?: string) {
      const person = people.get(event.agent);
      if (!person || paused || !visible || document.hidden) return;
      person.last = time;
      person.mode = mode;
      if (sender && sender !== event.agent && people.has(sender) && flights.length < 8) {
        const icon = envelope();
        app.stage.addChild(icon);
        flights.push({ from: sender, to: event.agent, start: time, icon });
      }
    },
  };
}

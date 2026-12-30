import type { Gesture } from './gestures';

const envelope =
  '<rect x="4" y="9" width="32" height="22" rx="5" fill="#ffe5a8"/><path d="M6 12l14 10 14-10M6 29l10-9m18 9L24 20" stroke="#ad6939"/>';
const art: Record<Gesture, string> = {
  terminal:
    '<rect x="2" y="5" width="36" height="30" rx="6" fill="#171935" stroke="#9b91eb"/><path d="M4 13h32" stroke="#9b91eb"/><path d="M8 9h.3m4 0h.3" stroke="#ffb198"/><path d="m10 19 5 5-5 4m10 0h8" stroke="#8affce"/>',
  type: '<path d="M6 11h28l5 18v3H1v-3z" fill="#a399ec"/><path d="M6 9h28l4 18H2z" fill="#efeaff"/><path stroke="#7063b4" stroke-width="3" stroke-dasharray="1 5" d="M8 14h24M7 20h26"/><path stroke="#8476cd" d="M14 24h12"/>',
  search:
    '<path stroke="#283350" stroke-width="9" d="m25 25 10 10"/><path stroke="#ffaf6d" stroke-width="5" d="m25 25 10 10"/><circle cx="16" cy="16" r="13" fill="#80d9ff" fill-opacity=".76" stroke="#fff3b8" stroke-width="4"/><path d="M8 16q0-5 6-7" stroke="white" stroke-width="3"/>',
  book: '<path d="M2 8q10-5 18 1 8-6 18-1v25q-9-3-18 1-9-4-18-1z" fill="#ac91fa"/><path d="M4 5q10-3 16 3 6-6 16-3v24q-8-3-16 3-8-6-16-3z" fill="#fff2d7"/><path d="M20 8v23M8 13l8 1m-8 5 8 1m8-6 8-1m-8 7 5-1" stroke="#bf9d81"/><path d="M27 4v8l3-2 3 2V4" fill="#ff8c91" stroke="none"/>',
  list: '<rect x="6" y="5" width="28" height="32" rx="4" fill="#b4a5fd"/><rect x="10" y="8" width="20" height="25" rx="2" fill="#fff7e9" stroke="none"/><rect x="14" y="2" width="12" height="8" rx="3" fill="#f7c76e"/><path d="m13 16 2 2 3-4m-5 10 2 2 3-4" stroke="#299c8c"/><path d="M22 17h5m-5 8h4" stroke="#6b6995"/>',
  clock:
    '<circle cx="20" cy="20" r="16" fill="#fff0d0" stroke="#ecab75" stroke-width="4"/><path d="M20 9v11l8 4" stroke-width="3"/>',
  gear: '<path d="M7 4a10 10 0 0 0 10 17l13 15q6 3 7-6L22 16A10 10 0 0 0 9 3l7 8-6 5-7-7z" fill="#badbff"/><circle cx="32" cy="32" r="2" fill="#454471"/>',
  model:
    '<path d="M14 30q0-4-4-8C-8 0 47-9 30 22q-4 4-4 8z" fill="#ffdb72"/><path d="M16 34h8m-7 4h6" stroke="#ebe7ff" stroke-width="3"/><path d="M12 15q0-5 6-6" stroke="#fffadf" stroke-width="3"/><path d="M20 29V19m-4-3 4 4 4-4" stroke="#cd763c"/>',
  start:
    '<path d="M13 15Q23 1 37 3q1 15-12 24L14 30l-5-6z" fill="#d6dbff"/><path d="M11 18 3 21l8-10 6 1m5 15-3 10 10-9-1-5" fill="#ff8a92"/><circle cx="26" cy="14" r="5" fill="#77d7ff"/><path d="m9 27-6 10 10-6" stroke="#ffaf58" fill="#ffdb71"/>',
  finish:
    '<path d="M20 2l5 11 13 2-9 10 2 12-11-6-11 6 2-12-9-10 13-2z" fill="#ffdc72" stroke="#ffad4e"/><path d="m13 20 5 5 9-10" stroke="#805328" stroke-width="3"/>',
  error:
    '<path d="M16 5q4-6 8 0l14 25q2 6-5 6H7q-7 0-5-6z" fill="#ff9a89"/><path d="M20 13v10m0 6v.5" stroke-width="4"/>',
  stack:
    '<path d="m3 25 17 8 17-8v5l-17 8-17-8z" fill="#89dfcb"/><path d="m3 17 17 8 17-8v5l-17 8-17-8z" fill="#a594fa"/><path d="m2 12 18-9 18 9-18 9z" fill="#f9e6bb"/>',
  send: envelope,
  receive: envelope,
  delegate:
    '<path d="M20 8v12H8v9m12-9h12v9" stroke="#e8ddff" stroke-width="3"/><circle cx="20" cy="8" r="7" fill="#faba80"/><circle cx="8" cy="31" r="7" fill="#a6a0ff"/><circle cx="32" cy="31" r="7" fill="#76e3c5"/>',
};

const motions: Record<Gesture, number[]> = {
  terminal: [0, -6, -3, -7, -3, -6, -3, 0],
  type: [0, 4, -1, 4, -1, 4, -1, 4, -1, 4, 0],
  book: [0, -5, -3, -7, -3, 0],
  search: [0, -11, -8, 4, -8, 0],
  list: [0, -6, -5, 3, -4, 0],
  clock: [0, -2, 2, -2, 0],
  gear: [0, -10, -5, -10, 0],
  model: [0, -6, -12, -9, -11, 0],
  start: [0, 3, -18, -9, 0],
  finish: [0, -14, 2, -10, 0],
  error: [0, -9, -3, -6, 0],
  stack: [0, -4, 6, -2, 5, 0],
  send: [0, 2, -7, -16, 0],
  receive: [-16, -8, 4, -3, 0],
  delegate: [0, -10, -3, -10, 0],
};

const alternate: Partial<Record<Gesture, string>> = {
  model:
    '<path d="M6 29C-3 25 1 13 7 13 9 1 25 0 28 10 42 7 42 27 33 28Z" fill="#d9ceff"/><circle cx="22" cy="33" r="3" fill="#f8eaff"/><circle cx="28" cy="37" r="2" fill="#faf6ff"/><path d="M12 19h.2m7 0h.2m7 0h.2" stroke="#5b4387" stroke-width="4"/>',
  terminal:
    '<rect x="2" y="3" width="36" height="29" rx="5" fill="#111634" stroke="#7bd2ff"/><path d="M9 11h6m4 0h8M10 22h11m5 0h4" stroke="#c2a8ff"/><path d="M14 16h12" stroke="#74ffbd"/><path d="M20 32v4m-9 1h18" stroke="#c1c7fc" stroke-width="3"/>',
  type: '<path d="M5 30 27 5l9 8-23 23-11 2z" fill="#ffd26b"/><path d="M25 8l4-5q2-2 4 0l4 4q2 2 0 4l-4 4z" fill="#ff8592"/><path d="m5 29 9 7-12 2z" fill="#fbe5c1"/><path d="m12 28 14-15" stroke="#fff6ae"/>',
  book: '<path d="M6 3h19l9 9v25H6z" fill="#ffecbf"/><path d="M24 3v10h10" fill="#edad82"/><path d="M12 17h16m-16 6h12m-12 6h15" stroke="#aa806c"/>',
  search:
    '<path d="M4 20q16-23 32 0Q20 42 4 20Z" fill="#faf6ff"/><circle cx="20" cy="20" r="8" fill="#9fdfff"/><circle cx="20" cy="20" r="3" fill="#343053"/><circle cx="23" cy="16" r="2" fill="white" stroke="none"/>',
};

export function perform(host: HTMLElement, kind: Gesture, variant: number, label: string, replay: boolean) {
  const prop = document.createElement('span');
  prop.className = 'event-prop';
  prop.setAttribute('aria-hidden', 'true');
  prop.dataset.kind = kind;
  prop.dataset.variant = String(variant);
  const icon = variant === 1 ? (alternate[kind] ?? art[kind]) : art[kind];
  prop.innerHTML = `<svg viewBox="0 0 40 40" fill="none" stroke="#343053" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${icon}</svg>`;
  const bubble = document.createElement('span');
  bubble.className = replay ? 'event-label past' : 'event-label';
  bubble.textContent = (replay ? '回放 · ' : '') + label;
  bubble.setAttribute('aria-hidden', 'true');
  host.append(prop, bubble);
  const sign = variant === 1 ? -1 : 1;
  const height = variant === 2 ? 1.25 : 1;
  const duration = (replay ? 1840 : 1450) + variant * 105;
  const taps = motions[kind];
  bubble.animate(
    [
      { opacity: 0, translate: '0 6px' },
      { opacity: 1, translate: '0 0', offset: 0.13 },
      { opacity: 1, offset: 0.88 },
      { opacity: 0, translate: '0 -4px' },
    ],
    { duration },
  );
  const trajectory = taps.map((y, i) => {
    const t = i / (taps.length - 1);
    const swing = Math.sin(t * Math.PI * 2) * sign;
    let x = swing * 4;
    if (kind === 'error' || kind === 'type') x = i % 2 === 0 ? -3 : 3;
    if (kind === 'search') x = swing * 11;
    if (kind === 'send' || kind === 'start') x = 32 * t;
    if (kind === 'receive') x = 32 * (1 - t);
    const angle = kind === 'gear' ? t * 300 : kind === 'clock' ? swing * 40 : swing * 14;
    return { transform: `translate(${x}px,${y * height}px) rotate(${angle}deg)` };
  });
  prop.firstElementChild!.animate(trajectory, { duration });
  const canvas = host.querySelector('canvas');
  const reaction = canvas?.animate(
    taps.map((y, i) => {
      const t = i / (taps.length - 1),
        swing = Math.sin(t * Math.PI * 2) * sign;
      const wobble = kind === 'error' || kind === 'type' ? (i % 2 ? 1 : -1) * 6 : 0;
      return {
        rotate: `${wobble + swing * (variant === 2 ? 16 : 8)}deg`,
        translate: `${swing * 5}px ${y * 0.62}px`,
        scale: String(1 + Math.sin(t * Math.PI) * 0.09),
      };
    }),
    { duration },
  );
  for (let i = 0; i < 4; i++) {
    const mote = document.createElement('span');
    mote.className = 'mote';
    mote.textContent =
      kind === 'terminal' || kind === 'type' ? ['0', '1', '{', '}'][i] : ['✦', '·', '✧', '✦'][i];
    prop.append(mote);
    const x = (i % 2 === 0 ? 1 : -1) * (17 + Math.random() * 17);
    mote.animate(
      [
        { opacity: 0, transform: 'scale(.35)' },
        { opacity: 1, offset: 0.4 },
        { opacity: 0, transform: `translate(${x}px,${-20 - Math.random() * 16}px) rotate(${sign * 32}deg)` },
      ],
      { duration: 640, delay: i * 215 + 145 },
    );
  }
  const pop = prop.animate(
    [
      { opacity: 0, transform: 'scale(.25) translateY(8px)' },
      { opacity: 1, transform: 'scale(1.13)', offset: 0.14 },
      { opacity: 1, transform: 'scale(1)', offset: 0.24 },
      { opacity: 1, transform: 'scale(1)', offset: 0.8 },
      { opacity: 0, transform: 'scale(.6) translateY(-10px)' },
    ],
    { duration },
  );
  const clear = () => {
    prop.remove();
    bubble.remove();
    reaction?.cancel();
  };
  pop.onfinish = pop.oncancel = clear;
  return clear;
}

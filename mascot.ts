import { Container, Graphics } from 'pixi.js';

export type Mode = 'online' | 'active' | 'tool' | 'model' | 'fold' | 'message' | 'error' | 'done';
type Eyes = 'open' | 'keen' | 'happy';
type Mouth = 'smile' | 'round' | 'grin';

const NAVY = 0x222345;
const WHITE = 0xfffaff;
const TAU = 2 * Math.PI;

const reactions = {
  online: { eyes: 'open', mouth: 'smile', lift: 0, tilt: 0, left: 0.08, right: 0.08, gaze: 0 },
  active: { eyes: 'keen', mouth: 'smile', lift: 0, tilt: 0.025, left: 0.14, right: 0.22, gaze: 0.6 },
  tool: { eyes: 'keen', mouth: 'round', lift: 2, tilt: 0.12, left: 0.22, right: 1.12, gaze: 1.8 },
  model: { eyes: 'open', mouth: 'round', lift: 3, tilt: -0.12, left: 0.8, right: 0.35, gaze: -1.5 },
  fold: { eyes: 'keen', mouth: 'smile', lift: -1, tilt: -0.1, left: -0.2, right: -0.2, gaze: -0.6 },
  message: { eyes: 'happy', mouth: 'grin', lift: 4, tilt: 0.1, left: 0.35, right: 1.44, gaze: 0 },
  error: { eyes: 'open', mouth: 'round', lift: 1, tilt: 0, left: 0.8, right: 0.8, gaze: 0 },
  done: { eyes: 'happy', mouth: 'grin', lift: 5, tilt: -0.05, left: 1.36, right: 1.36, gaze: 0 },
} satisfies Record<
  Mode,
  { eyes: Eyes; mouth: Mouth; lift: number; tilt: number; left: number; right: number; gaze: number }
>;

function mix(from: number, to: number, amount: number): number {
  const channel = (shift: number) => {
    const start = (from >> shift) & 255;
    return Math.round(start + (((to >> shift) & 255) - start) * amount);
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

function jelly(g: Graphics, x: number, y: number, w: number, h: number, rim: number, color: number) {
  g.roundRect(x, y, w, h, h / 2)
    .fill(rim)
    .roundRect(x + 1, y + 0.5, w - 2, h - 2.5, (h - 2.5) / 2)
    .fill(color)
    .ellipse(x + w * 0.41, y + h * 0.28, w * 0.23, h * 0.1)
    .fill({ color: WHITE, alpha: 0.5 });
  return g;
}

function headgear(variant: number, accent: number, light: number, rim: number): Graphics {
  const g = new Graphics();
  switch (variant) {
    case 0: // Crown
      g.moveTo(-19, -25)
        .lineTo(-23, -40)
        .lineTo(-10, -35)
        .lineTo(0, -45)
        .lineTo(10, -35)
        .lineTo(23, -40)
        .lineTo(19, -25)
        .quadraticCurveTo(0, -21, -19, -25)
        .closePath()
        .fill(0xc9874d)
        .moveTo(-17, -27)
        .lineTo(-20, -37)
        .lineTo(-10, -32)
        .lineTo(0, -42)
        .lineTo(10, -32)
        .lineTo(20, -37)
        .lineTo(17, -27)
        .quadraticCurveTo(0, -24, -17, -27)
        .closePath()
        .fill(0xffd679)
        .moveTo(0, -37)
        .lineTo(4, -32)
        .lineTo(0, -28)
        .lineTo(-4, -32)
        .closePath()
        .fill(0xfffbdf)
        .circle(-12, -31, 1.7)
        .circle(12, -31, 1.7)
        .fill(0xfff0ba);
      break;
    case 1: // Headphones
      g.moveTo(-32, -6)
        .bezierCurveTo(-36, -47, 36, -47, 32, -6)
        .stroke({ color: rim, width: 6, cap: 'round' })
        .moveTo(-32, -10)
        .bezierCurveTo(-34, -46, 34, -46, 32, -10)
        .stroke({ color: light, width: 3, cap: 'round' });
      break;
    case 2: // Leafy sprout
      g.moveTo(0, -25)
        .quadraticCurveTo(-3, -34, -16, -38)
        .stroke({ color: 0x458c7a, width: 2.5, cap: 'round' })
        .moveTo(-2, -32)
        .quadraticCurveTo(-14, -30, -22, -41)
        .quadraticCurveTo(-8, -46, -2, -32)
        .fill(0x6dc5a4)
        .moveTo(-1, -30)
        .quadraticCurveTo(1, -47, 20, -45)
        .quadraticCurveTo(17, -31, -1, -30)
        .fill(0x92e0b3)
        .moveTo(4, -34)
        .quadraticCurveTo(9, -40, 15, -41)
        .stroke({ color: 0xd8f8cb, width: 1.6, cap: 'round' });
      break;
    case 3: // Cat ears
      for (const side of [-1, 1]) {
        g.moveTo(side * 31, -17)
          .quadraticCurveTo(side * 35, -37, side * 29, -43)
          .quadraticCurveTo(side * 26, -47, side * 13, -28)
          .lineTo(side * 31, -17)
          .closePath()
          .fill(rim)
          .moveTo(side * 29, -20)
          .quadraticCurveTo(side * 31, -36, side * 28, -40)
          .quadraticCurveTo(side * 25, -42, side * 16, -27)
          .closePath()
          .fill(accent)
          .moveTo(side * 27, -25)
          .quadraticCurveTo(side * 28, -36, side * 26, -36)
          .lineTo(side * 20, -28)
          .closePath()
          .fill(0xffb7d3);
      }
      break;
    case 4: // Antenna
      g.moveTo(-1, -25)
        .quadraticCurveTo(-3, -35, 6, -39)
        .stroke({ color: rim, width: 4, cap: 'round' })
        .circle(7, -39, 6.5)
        .fill(0xbf865e)
        .circle(7, -40, 5.7)
        .fill(0xffdd86)
        .ellipse(5.3, -42, 2.4, 1.3)
        .fill(0xfff8cd);
      break;
    case 5: // Floating orbital ring
      g.ellipse(0, -36, 23, 7)
        .stroke({ color: 0x8d7fc7, width: 4.7 })
        .ellipse(0, -37, 23, 6.7)
        .stroke({ color: light, width: 2.8 })
        .circle(20, -41, 4.5)
        .fill(0xe6a1bc)
        .circle(19.5, -42, 3.6)
        .fill(0xffd3ab)
        .circle(18.5, -43.3, 1.25)
        .fill(WHITE);
      break;
    case 6: // Bunny ears
      g.moveTo(-20, -25)
        .bezierCurveTo(-28, -33, -31, -46, -24, -46)
        .bezierCurveTo(-16, -47, -13, -35, -12, -26)
        .closePath()
        .fill(rim)
        .moveTo(-18, -27)
        .bezierCurveTo(-25, -35, -28, -45, -23, -44)
        .bezierCurveTo(-17, -44, -15, -34, -14, -27)
        .closePath()
        .fill(light)
        .moveTo(-19, -31)
        .quadraticCurveTo(-26, -41, -23, -41)
        .quadraticCurveTo(-20, -41, -17, -32)
        .closePath()
        .fill(0xffb9d6)
        .moveTo(10, -26)
        .bezierCurveTo(11, -36, 17, -45, 24, -45)
        .bezierCurveTo(33, -44, 27, -34, 19, -23)
        .closePath()
        .fill(rim)
        .moveTo(12, -25)
        .bezierCurveTo(14, -36, 19, -44, 24, -43)
        .bezierCurveTo(29, -43, 25, -35, 18, -25)
        .closePath()
        .fill(light)
        .moveTo(16, -28)
        .quadraticCurveTo(24, -43, 25, -40)
        .quadraticCurveTo(25, -37, 19, -29)
        .closePath()
        .fill(0xffb9d6);
      break;
    case 7: // Wizard hat
      g.moveTo(-15, -26)
        .quadraticCurveTo(-9, -42, 2, -46)
        .quadraticCurveTo(10, -48, 19, -41)
        .quadraticCurveTo(10, -42, 9, -37)
        .lineTo(17, -25)
        .quadraticCurveTo(3, -20, -15, -26)
        .closePath()
        .fill(0x514280)
        .moveTo(-13, -27)
        .quadraticCurveTo(-7, -41, 2, -44)
        .quadraticCurveTo(9, -46, 17, -42)
        .quadraticCurveTo(9, -44, 7, -37)
        .lineTo(14, -27)
        .quadraticCurveTo(3, -23, -13, -27)
        .closePath()
        .fill(accent)
        .moveTo(0, -40)
        .quadraticCurveTo(0, -35, 5, -34)
        .quadraticCurveTo(0, -34, -1, -29)
        .quadraticCurveTo(-1, -34, -5, -35)
        .quadraticCurveTo(0, -35, 0, -40)
        .fill(0xffedb3)
        .ellipse(0, -25, 23, 4.2)
        .fill(0x514280)
        .ellipse(0, -26, 22, 3)
        .fill(light);
      break;
  }
  return g;
}

function makeEye(side: number, lean: boolean) {
  const view = new Container();
  const width = lean ? 3.3 : 3.8;
  const open = new Graphics()
    .ellipse(0, 0, width, 5.6)
    .fill(0xdbe6ff)
    .ellipse(-0.15, -0.65, width - 0.28, 4.8)
    .fill(WHITE);
  const keen = new Graphics()
    .moveTo(-side * 3.6, -2.3)
    .quadraticCurveTo(side * 0.9, -3.9, side * 3.6, -1.6)
    .quadraticCurveTo(side * 3.5, 5.2, side * 0.1, 5.1)
    .quadraticCurveTo(-side * 3.4, 5.3, -side * 3.6, -2.3)
    .closePath()
    .fill(WHITE);
  const happy = new Graphics()
    .moveTo(-4.25, 1.7)
    .quadraticCurveTo(0, -6.7, 4.25, 1.7)
    .stroke({ color: WHITE, width: 2.8, cap: 'round' });
  open.visible = keen.visible = happy.visible = false;
  view.addChild(open, keen, happy);
  return { view, shapes: { open, keen, happy } };
}

export interface Mascot {
  view: Container;
  pose: (time: number, mode: Mode, energy: number) => void;
}
export function mascot(seed: number, color: number): Mascot {
  const variant = seed % 8;
  const phase = ((seed >>> 8) / 0x1000000) * TAU;
  const light = mix(color, WHITE, 0.56);
  const rim = mix(color, NAVY, 0.41);
  const bottom = mix(color, NAVY, 0.23);
  const view = new Container();
  const spirit = new Container();
  view.addChild(spirit);

  const arm = new Container();
  const otherArm = new Container();
  for (const hand of [arm, otherArm]) {
    hand.addChild(jelly(new Graphics(), -10.5, -4.5, 16, 12.5, rim, color));
  }
  arm.position.set(-31.5, 10);
  otherArm.position.set(31.5, 10);
  otherArm.scale.x = -1;

  const leftFoot = jelly(new Graphics(), -8.8, -3.5, 17.6, 13.5, rim, color);
  const rightFoot = jelly(new Graphics(), -8.8, -3.5, 17.6, 13.5, rim, color);
  leftFoot.position.set(-16.5, 33);
  rightFoot.position.set(16.5, 33);
  spirit.addChild(leftFoot, rightFoot, arm, otherArm, headgear(variant, color, light, rim));

  const shell = new Graphics();
  shell
    .moveTo(0, -30)
    .bezierCurveTo(23, -30, 36, -17, 37, 5)
    .bezierCurveTo(39, 25, 25, 36, 0, 36)
    .bezierCurveTo(-25, 36, -39, 25, -37, 5)
    .bezierCurveTo(-36, -17, -23, -30, 0, -30)
    .closePath()
    .fill(rim)
    .moveTo(0, -29)
    .bezierCurveTo(22, -29, 35, -16, 35.5, 5)
    .bezierCurveTo(37, 23, 23, 33.5, 0, 33.5)
    .bezierCurveTo(-23, 33.5, -37, 23, -35.5, 5)
    .bezierCurveTo(-35, -16, -22, -29, 0, -29)
    .closePath()
    .fill(bottom)
    .moveTo(0, -28.5)
    .bezierCurveTo(21, -28.5, 35, -16, 35, 4)
    .bezierCurveTo(36, 21, 21, 30.5, 0, 30.5)
    .bezierCurveTo(-22, 30.5, -36, 21, -35, 4)
    .bezierCurveTo(-35, -16, -21, -28.5, 0, -28.5)
    .closePath()
    .fill(color)
    .moveTo(-32, -7)
    .bezierCurveTo(-28, -25, -10, -29, 3, -27)
    .bezierCurveTo(17, -26, 28, -19, 31, -12)
    .bezierCurveTo(13, -21, -16, -20, -32, -7)
    .closePath()
    .fill({ color: light, alpha: 0.7 })
    .moveTo(-24, -17)
    .quadraticCurveTo(-20, -23, -10, -24)
    .stroke({ color: WHITE, alpha: 0.76, width: 3.2, cap: 'round' })
    .circle(-5, -24.5, 1.25)
    .fill({ color: WHITE, alpha: 0.7 })
    .moveTo(16, 26.5)
    .quadraticCurveTo(27, 24, 30, 17)
    .stroke({ color: WHITE, alpha: 0.37, width: 1.55, cap: 'round' });
  spirit.addChild(shell);

  if (variant === 1) {
    const pads = new Graphics();
    jelly(pads, -40.5, -12, 10.2, 20, rim, color);
    jelly(pads, 30.3, -12, 10.2, 20, rim, color);
    spirit.addChild(pads);
  }

  const visor = new Graphics()
    .roundRect(-28.5, -14.5, 57, 38, 18)
    .fill(bottom)
    .roundRect(-27.5, -14, 55, 36, 17.5)
    .fill(0x17182f)
    .roundRect(-26.4, -12.6, 52.8, 33, 16)
    .fill(NAVY)
    .moveTo(-22.5, 0)
    .quadraticCurveTo(-20.7, -10.5, -9.6, -11)
    .lineTo(10, -11)
    .quadraticCurveTo(18.5, -10.8, 23, -4.5)
    .quadraticCurveTo(3, -13, -22.5, 0)
    .closePath()
    .fill({ color: 0xa2a6dc, alpha: 0.21 })
    .moveTo(-15, 19.5)
    .quadraticCurveTo(0, 22.5, 15, 19.5)
    .stroke({ color: light, alpha: 0.42, width: 1, cap: 'round' });
  spirit.addChild(visor);

  const blush = new Graphics()
    .ellipse(-18.4, 9.1, 4.2, 2.4)
    .ellipse(18.4, 9.1, 4.2, 2.4)
    .fill(0xffa7c7)
    .ellipse(-19.3, 8.6, 1.8, 0.68)
    .ellipse(17.5, 8.6, 1.8, 0.68)
    .fill(0xffe4ed);
  spirit.addChild(blush);

  const leftEye = makeEye(-1, (seed & 16) !== 0);
  const rightEye = makeEye(1, (seed & 16) !== 0);
  spirit.addChild(leftEye.view, rightEye.view);
  const smile = new Graphics()
    .moveTo(-3.5, 11)
    .quadraticCurveTo(0, 15.9, 3.5, 11)
    .stroke({ color: light, width: 1.85, cap: 'round' });
  const round = new Graphics().ellipse(0, 12.5, 2.55, 3).fill(light).ellipse(0, 12.25, 1, 1.5).fill(NAVY);
  const grin = new Graphics()
    .moveTo(-4.7, 10.6)
    .quadraticCurveTo(0, 12.4, 4.7, 10.6)
    .quadraticCurveTo(3.4, 16.8, 0, 16.4)
    .quadraticCurveTo(-3.5, 16.8, -4.7, 10.6)
    .closePath()
    .fill(light)
    .ellipse(0, 14.4, 2, 0.8)
    .fill(0xffb3d5);
  const mouths = { smile, round, grin };
  smile.visible = round.visible = grin.visible = false;
  spirit.addChild(smile, round, grin);

  let currentEyes: Eyes = 'open';
  let currentMouth: Mouth = 'smile';
  leftEye.shapes.open.visible = rightEye.shapes.open.visible = smile.visible = true;
  const blinkPeriod = 3.25 + ((seed >>> 3) & 15) * 0.13;

  function pose(time: number, mode: Mode, energy: number): void {
    const reaction = reactions[mode];
    const active = mode === 'active';
    const breath = Math.sin(time * 2.2 + phase);
    const drift = Math.sin(time * 1.5 + phase);
    const wave = mode === 'message' ? Math.sin(time * 13 + phase) * 0.27 * energy : 0;
    const shake = mode === 'error' ? Math.sin(time * 24 + phase) * 2.2 * energy : 0;
    const fold = mode === 'fold' ? energy : 0;
    const blinkTime = (time + phase) % blinkPeriod;
    const blink = Math.max(0, 1 - Math.abs(blinkTime - 0.1) / 0.1);
    const gaze = reaction.gaze * energy + (active ? 0.55 : 0.22) * drift;

    spirit.position.set(shake, breath * (active ? 2.35 : 1.55) - reaction.lift * energy);
    spirit.rotation = 0.028 * drift + reaction.tilt * energy + shake * 0.024;
    spirit.scale.set(1 + 0.095 * fold, 1 - 0.16 * fold);
    arm.rotation = reaction.left * (0.8 * energy) + 0.065 * breath;
    otherArm.rotation = -reaction.right * (0.8 * energy) - 0.065 * breath - wave;
    leftFoot.rotation = -0.12 + 0.06 * drift - energy * 0.12;
    rightFoot.rotation = 0.12 + 0.06 * breath + energy * 0.12;
    blush.alpha = 0.64 + energy * 0.36;

    const eyeHeight = Math.max(0.11, 1 - blink * 0.94 + (mode === 'error' ? energy * 0.22 : 0) - fold * 0.24);
    const eyeY = 3 - (mode === 'model' ? 2.1 * energy : 0);
    leftEye.view.position.set(-9.3 + gaze, eyeY);
    rightEye.view.position.set(9.3 + gaze, eyeY);
    leftEye.view.scale.y = rightEye.view.scale.y = eyeHeight;
    if (currentEyes !== reaction.eyes) {
      leftEye.shapes[currentEyes].visible = rightEye.shapes[currentEyes].visible = false;
      currentEyes = reaction.eyes;
      leftEye.shapes[currentEyes].visible = rightEye.shapes[currentEyes].visible = true;
    }
    if (currentMouth !== reaction.mouth) {
      mouths[currentMouth].visible = false;
      currentMouth = reaction.mouth;
      mouths[currentMouth].visible = true;
    }
  }

  pose(0, 'online', 0);
  return { view, pose };
}

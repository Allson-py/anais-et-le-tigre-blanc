export function calculerVue(W, H) {
  const portrait = H > W;
  const largeurBase = portrait ? 240 : 420;
  const hauteurBase = portrait ? 460 : 360;
  const echelle = Math.min(H / hauteurBase, W / largeurBase);
  const largeur = W / echelle;
  const hauteur = H / echelle;
  return { echelle, largeur, hauteur, oy: Math.max(0, (hauteur - 360) * .42) };
}

const PALETTES = {
  jardin: ['#111827', '#26384a', '#53647a', '#91c8d6'],
  grotte: ['#090d19', '#151b32', '#2a3150', '#91c7df'],
  temple: ['#17111d', '#392334', '#67414b', '#e0b986'],
  repaire: ['#0d0c19', '#211c35', '#49354e', '#c8a5ca']
};
const ENCRE = '#10131b';
const IVOIRE = '#f3eee4';

const hash = n => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function trait(ctx, draw, color = IVOIRE, width = 2) {
  ctx.beginPath();
  draw(ctx);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = ENCRE, width = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function label(ctx, text, x, y, size, color = IVOIRE, align = 'center') {
  ctx.font = `700 ${size}px Georgia,serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 7);
  ctx.strokeStyle = ENCRE;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function glow(ctx, x, y, radius, color = '#a8e9f4') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, `${color}bb`);
  g.addColorStop(1, `${color}00`);
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawGirl(ctx, x, foot, dir, time, action = 'idle', scale = 1) {
  ctx.save();
  ctx.translate(x, foot);
  ctx.scale(dir * scale, scale);
  const running = action === 'run' || action === 'dash';
  const airborne = action === 'jump';
  const stride = running ? Math.sin(time * 14) * 5 : Math.sin(time * 2) * 1.2;
  const bob = running ? Math.abs(Math.sin(time * 14)) * 2.5 : Math.sin(time * 2.5) * 1.3;
  const wind = running ? 5 + Math.abs(Math.sin(time * 9)) * 4 : Math.sin(time * 2) * 2;
  ctx.translate(0, -bob);

  ctx.beginPath();
  ctx.moveTo(-8, -34);
  ctx.bezierCurveTo(-24 - wind, -36, -30 - wind, -18, -24 - wind * .6, -5);
  ctx.quadraticCurveTo(-14, -10, -7, -27);
  ctx.closePath();
  ctx.fillStyle = '#2b1f33'; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#10131b'; ctx.stroke();
  trait(ctx, g => { g.moveTo(-11, -31); g.quadraticCurveTo(-22 - wind, -27, -25 - wind, -10); }, '#a77ba8', 1.4);

  if (airborne) {
    trait(ctx, g => {
      g.moveTo(-7, -9); g.lineTo(-13, -2); g.lineTo(-19, -6);
      g.moveTo(3, -9); g.lineTo(9, -3); g.lineTo(15, -7);
    }, '#1b2c36', 3.4);
    trait(ctx, g => {
      g.moveTo(-19, -6); g.lineTo(-13, -3);
      g.moveTo(15, -7); g.lineTo(9, -4);
    }, '#b6e3df', 1.6);
  } else {
    trait(ctx, g => { g.moveTo(-3, -24); g.lineTo(-5 + stride, -3); }, '#1c2d36', 3.4);
    trait(ctx, g => { g.moveTo(4, -24); g.lineTo(6 - stride, -3); }, '#1c2d36', 3.4);
    trait(ctx, g => {
      g.moveTo(-10 + stride, -2); g.lineTo(-2 + stride, -2);
      g.moveTo(1 - stride, -2); g.lineTo(10 - stride, -2);
    }, '#c9b7a6', 2.4);
  }

  ctx.beginPath();
  ctx.moveTo(-11, -33); ctx.quadraticCurveTo(-20, -22, -14, -6);
  ctx.quadraticCurveTo(-1, -1, 15, -8); ctx.lineTo(10, -28);
  ctx.quadraticCurveTo(1, -36, -11, -33);
  ctx.closePath();
  ctx.fillStyle = '#243944'; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = '#10131b'; ctx.stroke();
  trait(ctx, g => {
    g.moveTo(-13, -11); g.quadraticCurveTo(-2, -16, 12, -10);
    g.moveTo(-9, -29); g.quadraticCurveTo(0, -23, 10, -28);
  }, '#69c5bd', 2);
  label(ctx, '¨', 2, -21, 8, '#f4dc9c');

  trait(ctx, g => { g.moveTo(-8, -26); g.lineTo(-15 - stride * .5, -18 - stride); }, '#efc3aa', 2.3);
  trait(ctx, g => { g.moveTo(8, -26); g.lineTo(14 + stride * .5, -19 + stride); }, '#efc3aa', 2.3);

  ctx.beginPath();
  ctx.ellipse(0, -38, 8.6, 10, -.12, 0, Math.PI * 2);
  ctx.fillStyle = '#efc3aa'; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#10131b'; ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-9, -39); ctx.bezierCurveTo(-14, -55, 2, -57, 10, -45);
  ctx.quadraticCurveTo(11, -41, 8, -39); ctx.quadraticCurveTo(4, -45, -1, -44);
  ctx.quadraticCurveTo(-4, -36, -9, -39);
  ctx.closePath();
  ctx.fillStyle = '#493049'; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#d5a9cf'; ctx.stroke();
  trait(ctx, g => { g.moveTo(-6, -48); g.quadraticCurveTo(1, -53, 8, -47); }, '#a77ba8', 1.4);

  ellipse(ctx, 3.4, -38, 1.2, 1.6, '#1c1722', null);
  ellipse(ctx, 3.8, -38.6, .45, .55, '#fff6e8', null);
  trait(ctx, g => { g.moveTo(1, -41.5); g.lineTo(5.5, -42.4); }, '#493049', 1.2);
  trait(ctx, g => { g.moveTo(4, -33); g.quadraticCurveTo(6, -32, 7.4, -34); }, '#9a555d', 1);
  ctx.restore();
}

function drawTiger(ctx, x, foot, dir, time, action = 'idle', scale = 1, boss = false) {
  ctx.save();
  ctx.translate(x, foot);
  ctx.scale(dir * scale, scale);
  const charge = action === 'charge';
  const stunned = action === 'sonne';
  const laugh = action === 'rire';
  const rush = charge || action === 'saut';
  const bob = rush ? Math.abs(Math.sin(time * 13)) * 4 : Math.sin(time * 2.4) * 1.6;
  const gait = rush ? Math.sin(time * 13) * 7 : Math.sin(time * 2.4) * 1.5;
  const breath = Math.sin(time * 2.2) * 1.5;
  ctx.translate(0, -bob);

  if (boss) {
    glow(ctx, 2, -38, 86 + Math.sin(time * 3) * 6, '#5b8fb3');
    glow(ctx, -24, -52, 56, '#6e547f');
    for (let i = 0; i < 9; i++) {
      const mx = -64 + hash(i * 7) * 132 + Math.sin(time * (1.1 + hash(i) * .8) + i) * 6;
      const my = -78 + ((hash(i * 3) * 82 - time * (7 + hash(i * 5) * 9)) % 82 + 82) % 82;
      ellipse(ctx, mx, my, 1.4 + hash(i * 11), 1.4 + hash(i * 11), i % 3 ? '#d6f1ff' : '#e2c8ea', null);
    }
  } else if (charge) {
    glow(ctx, 4, -32, 58, '#8fc2df');
  }

  ellipse(ctx, 0, -1, boss ? 48 : 40, 7, 'rgba(6,8,16,.55)', null);

  const tailWave = Math.sin(time * (charge ? 9 : 3.2)) * (charge ? 9 : 5);
  trait(ctx, g => {
    g.moveTo(-28, -32);
    g.bezierCurveTo(-52, -36, -64 + tailWave * .3, -56 + tailWave, -74, -64 + tailWave);
  }, '#f4f0e8', boss ? 9 : 7);
  trait(ctx, g => {
    g.moveTo(-28, -32);
    g.bezierCurveTo(-52, -36, -64 + tailWave * .3, -56 + tailWave, -74, -64 + tailWave);
  }, '#141520', 2.6);
  for (const [tx, ty] of [[-44, -40], [-55, -50], [-66, -58]]) {
    trait(ctx, g => { g.moveTo(tx - 3, ty - 3); g.lineTo(tx + 4, ty + 3); }, '#2b2b3b', 3.2);
  }
  ctx.beginPath();
  ctx.ellipse(-76, -65 + tailWave, 7, 5, -.7, 0, Math.PI * 2);
  ctx.fillStyle = '#2b2b3b'; ctx.fill();
  ctx.strokeStyle = '#141520'; ctx.lineWidth = 1.8; ctx.stroke();

  for (const [i, legX] of [-1, 1].entries()) {
    const swing = (i ? -1 : 1) * gait;
    trait(ctx, g => {
      g.moveTo(legX * 21 - 4, -26);
      g.quadraticCurveTo(legX * 25 + swing, -15, legX * 23 + swing, -4);
      g.quadraticCurveTo(legX * 26 + swing, -1, legX * 33 + swing, -2);
    }, '#f0ece4', boss ? 11 : 9);
    trait(ctx, g => {
      g.moveTo(legX * 21 - 4, -26);
      g.quadraticCurveTo(legX * 25 + swing, -15, legX * 23 + swing, -4);
      g.quadraticCurveTo(legX * 26 + swing, -1, legX * 33 + swing, -2);
    }, '#141520', 2.2);
    for (const c of [-3, 1, 5]) {
      trait(ctx, g => { g.moveTo(legX * 31 + swing + c, -3); g.lineTo(legX * 36 + swing + c, 0); }, '#e9e4da', 1.8);
    }
  }

  ctx.beginPath();
  ctx.ellipse(-3, -30 + breath * .2, boss ? 40 : 34, boss ? 21 : 18, -.06, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f0e8'; ctx.fill();
  ctx.lineWidth = 2.8; ctx.strokeStyle = '#141520'; ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-6, -22, 30, 10, -.04, 0, Math.PI);
  ctx.fillStyle = '#d9d3ca'; ctx.fill();

  for (const [sx, sy, len] of [[-30, -40, 14], [-18, -46, 17], [-5, -49, 18], [8, -47, 16], [19, -42, 12]]) {
    ctx.beginPath();
    ctx.moveTo(sx - 3, sy);
    ctx.quadraticCurveTo(sx + 2, sy + len * .55, sx + 1, sy + len);
    ctx.quadraticCurveTo(sx - 4, sy + len * .6, sx - 3, sy);
    ctx.closePath();
    ctx.fillStyle = '#262637'; ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(10, -44);
  ctx.lineTo(16, -57); ctx.lineTo(19, -46);
  ctx.lineTo(24, -58); ctx.lineTo(26, -44);
  ctx.lineTo(31, -52); ctx.lineTo(29, -34);
  ctx.closePath();
  ctx.fillStyle = '#f6f2ea'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#141520'; ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(29, -45, boss ? 18 : 16, boss ? 16 : 14, -.12, 0, Math.PI * 2);
  ctx.fillStyle = '#f6f2ea'; ctx.fill();
  ctx.lineWidth = 2.6; ctx.strokeStyle = '#141520'; ctx.stroke();

  for (const [ex, ey, tip] of [[18, -57, 15], [38, -58, 17]]) {
    ctx.beginPath();
    ctx.moveTo(ex - 6, ey + 9); ctx.lineTo(ex - 2, ey - tip); ctx.lineTo(ex + 6, ey + 8);
    ctx.closePath();
    ctx.fillStyle = '#f4f0e8'; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = '#141520'; ctx.stroke();
    trait(ctx, g => { g.moveTo(ex - 2, ey - 2); g.lineTo(ex, ey - tip + 4); }, '#a2768b', 1.8);
  }

  trait(ctx, g => {
    g.moveTo(21, -52); g.lineTo(25, -53); g.moveTo(25, -56); g.lineTo(32, -56);
    g.moveTo(27, -50); g.lineTo(34, -50);
  }, '#262637', 2.2);

  ctx.beginPath();
  ctx.moveTo(36, -42); ctx.quadraticCurveTo(49, -44, 54, -37);
  ctx.quadraticCurveTo(49, -30, 36, -32);
  ctx.closePath();
  ctx.fillStyle = '#fbf8f2'; ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#141520'; ctx.stroke();
  ellipse(ctx, 52, -37, 3.4, 2.6, '#2b2b3b', null);

  for (const fy of [-34, -29]) {
    trait(ctx, g => { g.moveTo(44, fy); g.lineTo(54, fy + (fy === -34 ? 1 : -1)); }, '#262637', 2);
  }
  trait(ctx, g => { g.moveTo(48, -34); g.lineTo(62, -38 + Math.sin(time * 3) * 2); g.moveTo(48, -31); g.lineTo(63, -29 + Math.sin(time * 3 + 1) * 2); }, '#e9e4da', 1.1);
  trait(ctx, g => { g.moveTo(34, -31); g.lineTo(30, -37); }, '#a2768b', 1.6);

  if (stunned) {
    label(ctx, 'x x', 37, -48, 13, '#f4dc9c');
    trait(ctx, g => {
      for (let i = 0; i < 3; i++) {
        const a = time * 4 + i * 2.1, sx = 35 + Math.cos(a) * 16, sy = -65 + Math.sin(a) * 5;
        g.moveTo(sx - 3, sy); g.lineTo(sx + 3, sy); g.moveTo(sx, sy - 3); g.lineTo(sx, sy + 3);
      }
    }, '#f4dc9c', 2.2);
  } else {
    const eyeY = charge ? -45 : -46;
    for (const [ex, tilt] of [[26, -1], [41, 1]]) {
      ctx.beginPath();
      ctx.moveTo(ex - 5, eyeY + tilt * 1.5);
      ctx.quadraticCurveTo(ex, eyeY - 4, ex + 5, eyeY + tilt * 1.5);
      ctx.quadraticCurveTo(ex, eyeY + 3, ex - 5, eyeY + tilt * 1.5);
      ctx.closePath();
      ctx.fillStyle = charge ? '#ffe39a' : '#f2c66d'; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = '#141520'; ctx.stroke();
      ellipse(ctx, ex + .5, eyeY - .3, 1.1, 2.8, '#141520', null);
      ellipse(ctx, ex - 1.2, eyeY - 1.4, .7, .8, '#fff9e6', null);
    }
  }

  ctx.beginPath();
  ctx.moveTo(36, -28); ctx.lineTo(43, -28); ctx.lineTo(46, -24);
  ctx.lineTo(41, -21); ctx.lineTo(37, -24); ctx.closePath();
  ctx.fillStyle = '#1c1c28'; ctx.fill();
  if (charge || laugh) {
    trait(ctx, g => {
      g.moveTo(39, -26); g.lineTo(41, -20); g.lineTo(43, -26);
      g.moveTo(46, -26); g.lineTo(48, -21); g.lineTo(50, -26);
    }, '#ffffff', 2);
  }
  trait(ctx, g => { g.moveTo(31, -24); g.quadraticCurveTo(39, laugh ? -18 : -21, 49, -25); }, '#141520', 2.2);

  if (charge) {
    glow(ctx, 60, -34, 34, '#8fc2df');
    for (let i = 0; i < 4; i++) {
      trait(ctx, g => {
        const yy = -30 - i * 5;
        g.moveTo(56 + i * 3, yy);
        g.quadraticCurveTo(68 + i * 4, yy - 2 + Math.sin(time * 12 + i) * 3, 79 + i * 3, yy - 5);
      }, '#d6f1ff', 1.4);
    }
  }
  ctx.restore();
}

function drawBug(ctx, x, foot, time, word) {
  ctx.save();
  ctx.translate(x, foot + Math.sin(time * 4 + x) * 1.2);
  const legs = Math.sin(time * 9 + x) * 2;
  for (const side of [-1, 1]) {
    trait(ctx, g => {
      g.moveTo(side * 7, -8); g.lineTo(side * 13, -4 + legs);
      g.moveTo(side * 7, -13); g.lineTo(side * 13, -15 - legs);
    }, '#d9e1e5', 1.6);
  }
  ellipse(ctx, 0, -14, 10, 9, '#e2e5e3', '#171721', 2);
  ctx.beginPath(); ctx.ellipse(-2, -18, 7, 6, -.18, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#68758a'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#171721'; ctx.stroke();
  ellipse(ctx, 4, -16, 1.5, 2, '#bceef2', null);
  ctx.fillStyle = '#171923'; ctx.fillRect(-28, -41, 56, 14);
  ctx.strokeStyle = '#d8dce0'; ctx.lineWidth = 1; ctx.strokeRect(-28, -41, 56, 14);
  label(ctx, word, 0, -34, 8, '#f5f1e8');
  ctx.restore();
}

function drawBoss(ctx, b, time, dir = -1, camera = 0) {
  const x = b.x - camera + b.w / 2;
  const foot = b.y + b.h;
  if (b.k === 'tigre') {
    drawTiger(ctx, x, foot + 2, dir, time, b.etat, 1.9, true);
    if (b.etat === 'rire') label(ctx, '?!', x + 46, b.y - 28, 18, '#d8c7e8');
    return;
  }

  const bounce = b.etat === 'charge' ? Math.abs(Math.sin(time * 13)) * 5 : Math.sin(time * 3) * 1.5;
  ctx.save();
  ctx.translate(x, foot - bounce);
  glow(ctx, 0, -34, 74, '#6e547f');
  ellipse(ctx, 0, -1, 38, 6, 'rgba(6,8,16,.55)', null);
  ctx.beginPath();
  ctx.moveTo(-32, -3); ctx.lineTo(-37, -22); ctx.lineTo(-34, -28); ctx.lineTo(-39, -46);
  ctx.lineTo(-33, -60); ctx.lineTo(-22, -64); ctx.lineTo(-12, -58);
  ctx.lineTo(2, -66); ctx.lineTo(16, -59); ctx.lineTo(27, -64);
  ctx.lineTo(36, -48); ctx.lineTo(31, -26); ctx.lineTo(35, -14); ctx.lineTo(28, -3);
  ctx.quadraticCurveTo(0, 3, -32, -3);
  ctx.closePath();
  ctx.fillStyle = '#e8e4dc'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#141520'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34, -27); ctx.lineTo(33, -27); ctx.lineTo(30, -6);
  ctx.quadraticCurveTo(0, 1, -30, -6); ctx.closePath();
  ctx.fillStyle = '#c9788c'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#4a2b3a'; ctx.stroke();
  for (const ex of [-14, 13]) {
    ctx.beginPath();
    ctx.moveTo(ex - 7, -44); ctx.lineTo(ex, -49); ctx.lineTo(ex + 7, -44);
    ctx.lineTo(ex, -34); ctx.closePath();
    ctx.fillStyle = '#171722'; ctx.fill();
    ellipse(ctx, ex + 1, -42, 1.6, 1.6, b.etat === 'sonne' ? '#f4dc9c' : '#ff8fa3', null);
  }
  trait(ctx, g => {
    g.moveTo(-15, -22); g.lineTo(-9, -17); g.lineTo(-3, -22);
    g.lineTo(3, -17); g.lineTo(9, -22); g.lineTo(15, -17);
  }, '#171722', 2.4);
  for (const [dx, dy] of [[-24, -3], [-8, 0], [12, -1], [26, -4]]) {
    trait(ctx, g => { g.moveTo(dx, dy - 8); g.lineTo(dx + 2, dy + 4); }, '#8c5468', 2);
  }
  label(ctx, 'GOMME', 0, -10, 9, '#fbf4e7');
  ctx.restore();
}

function drawButterfly(ctx, x, y, time, scale = 1) {
  const flap = .35 + Math.abs(Math.sin(time * 12)) * .6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  glow(ctx, 0, 0, 20, '#a5e8ff');
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 6, -2, 7, 5 + flap * 3, side * .35, 0, Math.PI * 2);
    ctx.fillStyle = '#d8eff0'; ctx.fill();
    ctx.strokeStyle = '#364352'; ctx.lineWidth = 1.2; ctx.stroke();
    trait(ctx, g => { g.moveTo(0, -1); g.quadraticCurveTo(side * 5, -5, side * 10, -6); }, '#74899a', .8);
  }
  trait(ctx, g => { g.moveTo(0, -3); g.lineTo(0, 4); g.moveTo(-1, -3); g.quadraticCurveTo(-5, -9, -5, -9); g.moveTo(1, -3); g.quadraticCurveTo(5, -9, 5, -9); }, '#282b39', 1.6);
  ctx.restore();
}

function drawItem(ctx, o, time) {
  const x = o.x;
  const y = o.y + Math.sin(time * 3 + o.phase) * 4;
  const colors = { t: '#f3eee4', c: '#b8d5df', etoile: '#e6c79a', coeur: '#d88e9c', plume: '#b8d5df', bouclier: '#a7d8e0', pollen: '#e9d88f', piege: '#bba2d2', encre: '#abb4cb', inverse: '#b6bfda', vitesse: '#f0c98c', aimant: '#d8a9a0' };
  const col = colors[o.k] || '#e9e3da';
  glow(ctx, x, y, o.k === 'etoile' ? 24 : 16, col);
  if (o.k === 't') {
    ellipse(ctx, x - 5, y, 3.1, 4, col, '#24232e', 1);
    ellipse(ctx, x + 5, y, 3.1, 4, col, '#24232e', 1);
    trait(ctx, g => { g.moveTo(x - 9, y + 5); g.quadraticCurveTo(x, y + 10, x + 9, y + 5); }, col, 1.6);
  } else if (o.k === 'c') {
    ellipse(ctx, x, y, 6, 7, '#c8a26b', '#241f26', 1.5);
    ellipse(ctx, x, y, 3, 4, col, '#f4e4bc', 1);
  } else if (o.k === 'coeur') {
    ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.bezierCurveTo(x - 13, y - 1, x - 7, y - 10, x, y - 4); ctx.bezierCurveTo(x + 7, y - 10, x + 13, y - 1, x, y + 7);
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#302332'; ctx.lineWidth = 1.5; ctx.stroke();
  } else if (o.k === 'plume') {
    trait(ctx, g => { g.moveTo(x - 6, y + 8); g.quadraticCurveTo(x + 13, y, x + 1, y - 9); g.quadraticCurveTo(x - 7, y - 6, x - 6, y + 8); g.moveTo(x - 6, y + 8); g.lineTo(x + 5, y - 5); }, col, 2);
  } else if (o.k === 'etoile') {
    trait(ctx, g => {
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * i / 4 - Math.PI / 2, r = i % 2 ? 5 : 9;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath();
    }, col, 2);
  } else {
    ellipse(ctx, x, y, 6, 7, '#252736', col, 1.5);
    trait(ctx, g => { g.moveTo(x, y - 4); g.lineTo(x, y + 4); g.moveTo(x - 3, y); g.lineTo(x + 3, y); }, col, 1.1);
  }
}

function drawPlatform(ctx, x, y, w, h, theme, moving = false) {
  const edge = theme === 'jardin' ? '#90c5c6' : theme === 'temple' ? '#c3a181' : '#91a6bc';
  ctx.beginPath();
  ctx.moveTo(x, y + 3); ctx.lineTo(x + 4, y); ctx.lineTo(x + w - 5, y);
  ctx.lineTo(x + w, y + 4); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
  ctx.fillStyle = moving ? '#2e3445' : '#202635';
  ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#080a10'; ctx.stroke();
  trait(ctx, g => { g.moveTo(x + 2, y + 2); g.lineTo(x + w - 4, y + 2); }, edge, 2);
  for (let px = x + 8; px < x + w - 5; px += 24) {
    trait(ctx, g => { g.moveTo(px, y + 8); g.lineTo(px + 5, y + 8); }, '#626777', 1);
  }
  if (h > 20) {
    trait(ctx, g => { g.moveTo(x + 8, y + 14); g.lineTo(x + 3, y + 20); g.moveTo(x + w - 10, y + 17); g.lineTo(x + w - 5, y + 22); }, '#596070', 1);
  }
}

function drawBackground(ctx, theme, camera, width, height, oy, time) {
  const palette = PALETTES[theme] || PALETTES.jardin;
  const sky = ctx.createLinearGradient(0, -oy, 0, height);
  sky.addColorStop(0, palette[0]);
  sky.addColorStop(.56, palette[1]);
  sky.addColorStop(1, palette[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -oy, width + 40, height + oy + 20);

  for (let i = 0; i < 52; i++) {
    const wx = i * 47 + hash(i + 73) * 22;
    const sx = ((wx - camera * .12) % (width + 100) + width + 100) % (width + 100) - 30;
    const sy = 25 + hash(i + 181) * Math.max(80, height * .44);
    const r = 1 + hash(i + 91) * 1.5;
    ctx.globalAlpha = .25 + hash(i + 9) * .55;
    ellipse(ctx, sx, sy - oy * .3, r, r, palette[3], null);
  }
  ctx.globalAlpha = 1;

  const moonX = width * .76 - (camera * .025) % 45;
  const moonY = 75 - oy * .25;
  glow(ctx, moonX, moonY, 62, palette[3]);
  ellipse(ctx, moonX, moonY, 21, 21, '#d8e2df', '#aebac6', 1);
  ellipse(ctx, moonX + 8, moonY - 7, 19, 20, palette[0], null);

  const base = height - 130;
  for (let i = -1; i < Math.ceil(width / 145) + 2; i++) {
    const wx = i * 145 - (camera * .2) % 145;
    const peak = base - 55 - hash(i + 31) * 95;
    ctx.beginPath();
    ctx.moveTo(wx - 110, height + 20); ctx.lineTo(wx + 10, peak);
    ctx.lineTo(wx + 150, height + 20); ctx.closePath();
    ctx.fillStyle = i % 2 ? palette[1] : palette[2]; ctx.fill();
    trait(ctx, g => { g.moveTo(wx - 26, peak + 30); g.lineTo(wx + 10, peak); g.lineTo(wx + 49, peak + 33); }, `${palette[3]}55`, 1.2);
  }

  for (let i = -1; i < Math.ceil(width / 230) + 2; i++) {
    const wx = i * 230 - (camera * .32) % 230 + 40;
    const y = height - 33 - hash(i + 67) * 18;
    ctx.fillStyle = '#0d121b99';
    ctx.beginPath();
    ctx.moveTo(wx - 45, y); ctx.quadraticCurveTo(wx - 43, y - 40, wx - 30, y - 70);
    ctx.lineTo(wx - 29, y - 17); ctx.quadraticCurveTo(wx, y - 58, wx + 18, y - 67);
    ctx.lineTo(wx + 16, y - 16); ctx.quadraticCurveTo(wx + 48, y - 40, wx + 53, y);
    ctx.closePath(); ctx.fill();
  }

  ctx.globalAlpha = .16;
  for (let i = 0; i < 4; i++) {
    const drift = (time * (4 + i) + i * 73) % (width + 50);
    glow(ctx, drift - 20, 100 + (i * 67) % Math.max(100, height * .5), 18, palette[3]);
  }
  ctx.globalAlpha = 1;
}

export class Rendu2D {
  dessinerJeu(ctx, { L, P, cam, temps, largeur, hauteur, oy }) {
    const theme = L.d.theme;
    drawBackground(ctx, theme, cam, largeur, hauteur, oy, temps);

    ctx.fillStyle = '#080b13';
    ctx.fillRect(-cam, 320, L.d.long * 32 + 100, Math.max(160, hauteur));
    L.sols.forEach(s => drawPlatform(ctx, s.x - cam, s.y, s.w, 110, theme));
    L.plats.forEach(p => drawPlatform(ctx, p.x - cam, p.y, p.w, p.h, theme, true));

    L.portes.forEach(o => {
      if (o.actif) return;
      drawPlatform(ctx, o.x - cam, 320 - o.h, 12, o.h, theme);
      label(ctx, '✧', o.x - cam + 6, 320 - o.h / 2, 12, '#d7d4df');
    });
    L.leviers.forEach(v => {
      ctx.save(); ctx.translate(v.x - cam, v.y);
      ellipse(ctx, 0, 5, 7, 5, v.actif ? '#7ecac2' : '#65586e', '#11131b', 1.5);
      trait(ctx, g => { g.moveTo(0, 3); g.lineTo(v.actif ? 5 : -4, -10); }, '#d8d7da', 2.5);
      ellipse(ctx, v.actif ? 5 : -4, -10, 3, 3, v.actif ? '#a6e9db' : '#d49b9e', '#11131b', 1);
      ctx.restore();
    });
    L.lanternes.forEach(a => {
      const x = a.x - cam, y = a.y;
      trait(ctx, g => { g.moveTo(x, y + 13); g.lineTo(x, y + 30); }, '#a5a9b0', 2);
      ctx.beginPath(); ctx.moveTo(x - 7, y + 2); ctx.lineTo(x - 6, y - 8); ctx.lineTo(x + 6, y - 8); ctx.lineTo(x + 7, y + 2); ctx.closePath();
      ctx.fillStyle = '#292d38'; ctx.fill(); ctx.strokeStyle = '#d1d0cd'; ctx.lineWidth = 1.5; ctx.stroke();
      if (a.allume) { glow(ctx, x, y - 3, 26, '#d6c18b'); ellipse(ctx, x, y - 3, 3, 5, '#fff0b7', null); }
    });
    L.drapeaux.forEach(f => {
      trait(ctx, g => { g.moveTo(f.x - cam, 320); g.lineTo(f.x - cam, 278); }, '#d8d7d2', 2);
      ctx.beginPath(); ctx.moveTo(f.x - cam, 279); ctx.lineTo(f.x - cam + 19, 286); ctx.lineTo(f.x - cam, 294); ctx.closePath();
      ctx.fillStyle = f.pris ? '#e4cf9f' : '#817184'; ctx.fill();
      ctx.strokeStyle = '#15151e'; ctx.lineWidth = 1.5; ctx.stroke();
      if (f.pris) glow(ctx, f.x - cam, 285, 20, '#d7ca9d');
    });

    L.d.pics.forEach(([x, w]) => {
      for (let i = 0; i < w; i++) {
        const px = x * 32 + i * 32;
        ctx.beginPath(); ctx.moveTo(px - cam, 320); ctx.lineTo(px + 16 - cam, 298); ctx.lineTo(px + 32 - cam, 320); ctx.closePath();
        ctx.fillStyle = '#c5c4c3'; ctx.fill(); ctx.strokeStyle = '#1b1c27'; ctx.lineWidth = 2; ctx.stroke();
      }
    });
    L.d.scies.forEach(([x, y, range], i) => {
      const sx = x * 32 + Math.sin(temps * (1.6 + i * .2)) * range - cam;
      const sy = y * 32 + 16;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(temps * 4);
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, r = k % 2 ? 13 : 19;
        k ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fillStyle = '#c8c7ca'; ctx.fill(); ctx.strokeStyle = '#262531'; ctx.lineWidth = 2; ctx.stroke();
      ellipse(ctx, 0, 0, 5, 5, '#30303b', '#ece6df', 1.2);
      ctx.restore();
    });
    L.d.feux.forEach((x, i) => {
      const on = (temps + i * .7) % 3 < 1.2;
      if (!on) return;
      const fx = x * 32 + 16 - cam;
      glow(ctx, fx, 291, 31, '#cf9e80');
      ctx.beginPath(); ctx.moveTo(fx - 10, 319); ctx.quadraticCurveTo(fx - 6, 296, fx, 287); ctx.quadraticCurveTo(fx + 8, 298, fx + 10, 319); ctx.closePath();
      ctx.fillStyle = '#db9e8c'; ctx.fill(); ctx.strokeStyle = '#25202a'; ctx.lineWidth = 1.5; ctx.stroke();
      ellipse(ctx, fx, 307, 2, 6, '#f6e8c9', null);
    });
    L.chutes.forEach(c => {
      if (c.etat === 3) return;
      const cx = c.x + 16 - cam, cy = c.y + 17;
      ctx.beginPath(); ctx.moveTo(cx - 13, cy - 14); ctx.lineTo(cx + 13, cy - 14); ctx.lineTo(cx + 9, cy + 12); ctx.lineTo(cx - 9, cy + 12); ctx.closePath();
      ctx.fillStyle = '#9da6ac'; ctx.fill(); ctx.strokeStyle = '#252832'; ctx.lineWidth = 2; ctx.stroke();
      trait(ctx, g => { g.moveTo(cx - 8, cy - 8); g.lineTo(cx + 8, cy + 6); g.moveTo(cx + 7, cy - 8); g.lineTo(cx - 6, cy + 5); }, '#5d626c', 1.5);
    });
    L.dards.forEach(a => {
      const x = a.x - cam, y = a.y;
      trait(ctx, g => { g.moveTo(x, y - 12); g.lineTo(x, y + 12); g.moveTo(x - 6, y - 9); g.lineTo(x - 6, y + 9); g.moveTo(x + 6, y - 9); g.lineTo(x + 6, y + 9); }, '#9399a5', 2);
      a.bal.forEach(q => {
        trait(ctx, g => { g.moveTo(q.x - cam - 7, q.y); g.lineTo(q.x - cam + 7, q.y); }, '#ece8df', 2);
        ellipse(ctx, q.x - cam + (q.vx > 0 ? 8 : -8), q.y, 2, 2, '#d2b993', null);
      });
    });

    L.objets.forEach(o => { if (!o.pris) drawItem(ctx, { ...o, x: o.x - cam }, temps); });
    const cible = L.objets.find(o => o.k === 't' && !o.pris) || L.objets.find(o => o.k === 'etoile' && !o.pris);
    const dirPap = cible ? Math.sign(cible.x - P.x) || 1 : 1;
    drawButterfly(ctx, P.x - cam + P.w / 2 + dirPap * 24, P.y - 11 + Math.sin(temps * 5) * 5, temps, .82);
    glow(ctx, P.x - cam + P.w / 2 - P.dir * 18, P.y + 18, P.allume ? 62 : 16, '#d8c995');
    ellipse(ctx, P.x - cam + P.w / 2 - P.dir * 18, P.y + 18, 3, 3, '#fff2be', '#d3c9a5', 1);

    L.ennemis.forEach(e => { if (!e.mort) drawBug(ctx, e.x - cam + 22, e.y + 22, temps + e.phase, e.mot); });
    if (L.boss && !L.boss.mort && L.boss.actif && !(L.boss.blesse > 0 && Math.floor(temps * 14) % 2)) drawBoss(ctx, L.boss, temps, P.x < L.boss.x + L.boss.w / 2 ? -1 : 1, cam);
    if (!L.boss) {
      const ex = (L.d.long - 2) * 32 - cam;
      trait(ctx, g => { g.moveTo(ex, 320); g.lineTo(ex, 257); g.quadraticCurveTo(ex + 22, 227, ex + 44, 257); g.lineTo(ex + 44, 320); }, '#eee5d5', 3);
      label(ctx, '¨', ex + 22, 271, 19, '#e4d6ae');
    }

    P.images.forEach(im => {
      ctx.globalAlpha = im.v * 1.8;
      drawGirl(ctx, im.x - cam + P.w / 2, im.y + P.h, im.dir, temps, 'dash', .9);
    });
    ctx.globalAlpha = 1;
    if (!(P.inv > 0 && Math.floor(temps * 16) % 2)) {
      const action = P.dash > 0 ? 'dash' : !P.sol ? 'jump' : Math.abs(P.vx) > 25 ? 'run' : 'idle';
      drawGirl(ctx, P.x - cam + P.w / 2, P.y + P.h, P.dir, temps, action, 1);
    }
    L.proj.forEach(q => label(ctx, q.m, q.x - cam, q.y + 5, q.onde ? 20 : 14, q.onde ? '#d9bfd8' : '#e8e4dc'));
  }

  dessinerCine(ctx, { stage, scT, temps, largeur, hauteur, oy }) {
    drawBackground(ctx, 'jardin', 0, largeur, hauteur, oy, temps);
    drawPlatform(ctx, 0, 320, largeur, 120, 'jardin');
    const x = largeur / 2;
    const offset = Math.min(160, largeur * .31);
    const floor = 320;
    const board = ['ecrit', 'rire', 'fuite', 'corrige'].includes(stage);
    if (board) {
      const scale = Math.min(1, (largeur - 32) / 330);
      const w = 330 * scale, h = 124 * scale, y = 58 * scale;
      ctx.fillStyle = '#090b11'; ctx.fillRect(x - w / 2 - 3, y - 3, w + 6, h + 6);
      ctx.strokeStyle = '#bab6ae'; ctx.lineWidth = 2 * scale;
      ctx.strokeRect(x - w / 2 - 2, y - 2, w + 4, h + 4);
    }
    const intro = ['excuse', 'corrige', 'victoire'].indexOf(stage) < 0;
    if (stage === 'calme') {
      drawGirl(ctx, x - 4, floor, 1, temps, 'idle', 1.18);
    } else if (intro) {
      const heroineX = x - offset;
      let tigerX = x + Math.min(1.55 * 48, offset * .55 * 48) - Math.max(0, (260 - largeur) * .22);
      if (stage === 'fuite') tigerX += scT * 120;
      drawGirl(ctx, stage === 'heros' ? Math.min(x - 18, heroineX + scT * 50) : heroineX, floor, 1, temps, stage === 'heros' ? 'run' : 'idle', 1.18);
      if (stage !== 'calme' && stage !== 'heros') drawTiger(ctx, tigerX, floor, stage === 'fuite' ? 1 : -1, temps, stage === 'fuite' ? 'charge' : stage, 1.3);
      if (stage === 'heros') drawTiger(ctx, x + 55, floor, -1, temps, 'idle', 1.1);
      drawButterfly(ctx, heroineX + 27, floor - 91 + Math.sin(temps * 3) * 8, temps, 1);
      glow(ctx, heroineX - 19, floor - 66, 26, '#c9d6a0');
      ellipse(ctx, heroineX - 19, floor - 66, 3, 3, '#fff2bf', null);
    } else {
      const hx = x - offset * .45;
      drawGirl(ctx, hx, floor, 1, temps, 'idle', 1.28);
      drawTiger(ctx, x + offset * .42, floor, -1, temps, stage === 'victoire' ? 'sonne' : 'idle', 1.42);
      drawButterfly(ctx, hx + 30, floor - 86, temps, 1);
    }
  }

  dessinerMenu(ctx, { largeur, hauteur, oy, temps }) {
    drawBackground(ctx, 'jardin', 0, largeur, hauteur, oy, temps);
    drawPlatform(ctx, 0, 320, largeur, 120, 'jardin');
    const x = largeur / 2;
    drawGirl(ctx, x - 34, 320, 1, temps, 'idle', 1.35);
    drawTiger(ctx, x + 38, 320, -1, temps, 'idle', 1.34);
    drawButterfly(ctx, x - 60, 228 + Math.sin(temps * 2) * 10, temps, 1);
    glow(ctx, x + 85, 266, 52, '#a5e8ff');
  }

  dessinerTigreFinal(ctx, { largeur, hauteur, temps }) {
    ctx.clearRect(0, 0, largeur, hauteur);
    const scale = Math.min(1.35, largeur / 100, hauteur / 76);
    drawTiger(ctx, largeur / 2, hauteur - 2, -1, temps, 'idle', scale, true);
  }
}

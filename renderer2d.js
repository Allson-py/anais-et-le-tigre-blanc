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
  repaire: ['#0d0c19', '#211c35', '#49354e', '#c8a5ca'],
  bibliotheque: ['#241b2c', '#3d2d3f', '#68505e', '#e6c99b'],
  egouts: ['#0b111c', '#15202e', '#2a3947', '#7fbfc9'],
  pont: ['#162333', '#263a4f', '#4c6580', '#b9d8e2'],
  forteresse: ['#211914', '#3e2c20', '#6b4a34', '#e6b982'],
  encre: ['#0c0a14', '#191428', '#2e2542', '#c9a8e8']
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
  const step = running ? Math.sin(time * 14) * 4 : Math.sin(time * 2) * 1.2;
  const bob = running ? Math.abs(Math.sin(time * 14)) * 2 : Math.sin(time * 2.5) * 1.3;
  ctx.translate(0, -bob);

  if (airborne) {
    trait(ctx, g => {
      g.moveTo(-7, -8); g.lineTo(-12, -1); g.lineTo(-18, -5);
      g.moveTo(2, -8); g.lineTo(8, -2); g.lineTo(14, -6);
    }, '#dfc6bb', 3);
    trait(ctx, g => {
      g.moveTo(-21, -5); g.lineTo(-15, -2);
      g.moveTo(11, -6); g.lineTo(17, -3);
    }, '#f0d9cb', 2.5);
  } else {
    trait(ctx, g => {
      g.moveTo(-2, -25); g.quadraticCurveTo(-19, -29, -20 - step, -8);
      g.quadraticCurveTo(-8, -12, 1, -7);
    }, '#d8cde1', 2);
    trait(ctx, g => {
      g.moveTo(-7, -7); g.lineTo(-9 + step, -2);
      g.moveTo(2, -7); g.lineTo(5 - step, -2);
    }, '#dfc6bb', 3);
    trait(ctx, g => {
      g.moveTo(-12 + step, -2); g.lineTo(-5 + step, -2);
      g.moveTo(2 - step, -2); g.lineTo(9 - step, -2);
    }, '#f0d9cb', 2.5);
  }

  ctx.beginPath();
  ctx.moveTo(-10, -32); ctx.quadraticCurveTo(-19, -23, -13, -6);
  ctx.quadraticCurveTo(0, -2, 14, -7); ctx.lineTo(9, -27);
  ctx.quadraticCurveTo(1, -35, -10, -32);
  ctx.fillStyle = '#243944'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#b6e3df'; ctx.stroke();
  trait(ctx, g => {
    g.moveTo(-12, -11); g.quadraticCurveTo(-3, -16, 11, -10);
    g.moveTo(-8, -28); g.quadraticCurveTo(0, -22, 10, -28);
  }, '#69c5bd', 2);

  ctx.beginPath();
  ctx.ellipse(0, -37, 8.2, 9.5, -.12, 0, Math.PI * 2);
  ctx.fillStyle = '#efc3aa'; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#16131b'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, -39); ctx.quadraticCurveTo(-11, -53, 1, -50);
  ctx.quadraticCurveTo(10, -50, 9, -40); ctx.quadraticCurveTo(5, -45, 0, -44);
  ctx.quadraticCurveTo(-2, -38, -8, -39);
  ctx.fillStyle = '#493049'; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#d5a9cf'; ctx.stroke();
  ellipse(ctx, 3, -37, 1.05, 1.45, '#25212a', null);
  trait(ctx, g => { g.moveTo(4, -33); g.quadraticCurveTo(6, -32, 7, -34); }, '#9a555d', 1);
  trait(ctx, g => { g.moveTo(-8, -25); g.lineTo(-14, -20 - step); }, '#efc3aa', 2.2);
  trait(ctx, g => { g.moveTo(8, -25); g.lineTo(14, -20 + step); }, '#efc3aa', 2.2);
  ellipse(ctx, 0, -26, 2, 2, '#f4dc9c', '#10131b', 1);
  ctx.restore();
}

function drawTiger(ctx, x, foot, dir, time, action = 'idle', scale = 1) {
  ctx.save();
  ctx.translate(x, foot);
  ctx.scale(dir * scale, scale);
  const running = action === 'charge' || action === 'saut';
  const bob = running ? Math.abs(Math.sin(time * 13)) * 4 : Math.sin(time * 2.4) * 1.5;
  ctx.translate(0, -bob);
  const gait = running ? Math.sin(time * 13) * 5 : Math.sin(time * 2.4) * 1.5;

  trait(ctx, g => {
    g.moveTo(-20, -28); g.bezierCurveTo(-38, -34, -46, -52, -39, -59);
    g.bezierCurveTo(-33, -65, -29, -55, -35, -50);
  }, '#ece9e4', 5);
  trait(ctx, g => {
    g.moveTo(-20, -28); g.bezierCurveTo(-38, -34, -46, -52, -39, -59);
    g.bezierCurveTo(-33, -65, -29, -55, -35, -50);
  }, '#343446', 1.8);

  for (const [i, legX] of [-1, 1].entries()) {
    const swing = (i ? -1 : 1) * gait;
    trait(ctx, g => {
      g.moveTo(legX * 19, -20); g.lineTo(legX * 20 + swing, -7);
      g.quadraticCurveTo(legX * 21 + swing, -3, legX * 26 + swing, -3);
    }, '#f4f0e8', 8);
    trait(ctx, g => {
      g.moveTo(legX * 19, -20); g.lineTo(legX * 20 + swing, -7);
      g.quadraticCurveTo(legX * 21 + swing, -3, legX * 26 + swing, -3);
    }, '#292a39', 2);
  }
  ellipse(ctx, -1, -26, 30, 16, '#eeeae1', '#292a39', 2.5);
  for (const sx of [-18, -5, 10, 21]) {
    trait(ctx, g => {
      g.moveTo(sx - 3, -39); g.quadraticCurveTo(sx + 2, -33, sx + 1, -27);
    }, '#303041', 3.5);
  }
  trait(ctx, g => {
    g.moveTo(12, -30); g.quadraticCurveTo(25, -34, 27, -47);
  }, '#f3ede3', 3);

  ctx.beginPath();
  ctx.ellipse(27, -39, 15, 13, -.12, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f0e8'; ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#292a39'; ctx.stroke();
  for (const ex of [19, 33]) {
    ctx.beginPath(); ctx.moveTo(ex - 5, -47); ctx.lineTo(ex - 2, -58); ctx.lineTo(ex + 4, -47);
    ctx.closePath(); ctx.fillStyle = '#eeeae1'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#292a39'; ctx.stroke();
    trait(ctx, g => { g.moveTo(ex - 3, -49); g.lineTo(ex, -54); }, '#a2768b', 1.5);
  }
  ellipse(ctx, 33, -40, 2, 2.5, '#242433', null);
  ellipse(ctx, 39, -34, 2.4, 1.8, '#bd8b95', '#292a39', 1);
  trait(ctx, g => {
    g.moveTo(13, -45); g.lineTo(17, -39);
    g.moveTo(25, -48); g.lineTo(28, -42);
  }, '#343446', 2.5);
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
    drawTiger(ctx, x, foot, dir, time, b.etat, 1.45);
    if (b.etat === 'rire') label(ctx, '?!', x + 28, b.y - 9, 16, '#d8c7e8');
    return;
  }
  if (b.k === 'gomme-censeure') {
    const bob = b.etat === 'charge' ? Math.abs(Math.sin(time * 13)) * 5 : Math.sin(time * 3) * 1.5;
    ctx.save(); ctx.translate(x, foot - bob);
    ctx.beginPath();
    ctx.moveTo(-29, -3); ctx.lineTo(-34, -52); ctx.quadraticCurveTo(-32, -70, -18, -70);
    ctx.lineTo(22, -70); ctx.quadraticCurveTo(34, -68, 32, -50); ctx.lineTo(27, -3);
    ctx.quadraticCurveTo(0, 3, -29, -3); ctx.closePath();
    ctx.fillStyle = '#e5dfd6'; ctx.fill(); ctx.strokeStyle = '#171722'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#5c3e63'; ctx.fillRect(-32, -30, 64, 18);
    trait(ctx, g => { g.rect(-32, -30, 64, 18); }, '#2b1e30', 1.5);
    label(ctx, 'CENSEURE', 0, -21, 8, '#fbf4e7');
    trait(ctx, g => { g.moveTo(-11, -53); g.lineTo(-3, -45); g.moveTo(-3, -53); g.lineTo(-11, -45); g.moveTo(8, -53); g.lineTo(16, -45); g.moveTo(16, -53); g.lineTo(8, -45); }, '#b34b5e', 2.4);
    label(ctx, '✕', 0, -60, 11, '#b34b5e');
    ctx.restore();
    return;
  }
  if (b.k === 'correcteur') {
    const bob = b.etat === 'charge' ? Math.abs(Math.sin(time * 13)) * 5 : Math.sin(time * 3) * 1.5;
    ctx.save(); ctx.translate(x, foot - bob);
    ctx.beginPath();
    ctx.moveTo(-26, 0); ctx.lineTo(-18, -66); ctx.lineTo(0, -84); ctx.lineTo(18, -66); ctx.lineTo(26, 0);
    ctx.closePath(); ctx.fillStyle = '#f1e9dc'; ctx.fill(); ctx.strokeStyle = '#191521'; ctx.lineWidth = 2.8; ctx.stroke();
    ctx.fillStyle = '#c24f5a'; ctx.beginPath(); ctx.moveTo(-9, -75); ctx.lineTo(0, -84); ctx.lineTo(9, -75); ctx.lineTo(0, -66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d4646d'; ctx.fillRect(-22, -24, 44, 15);
    label(ctx, 'CORRECTEUR', 0, -16, 7, '#fff1e6');
    label(ctx, '✕', -8, -48, 13, '#c24f5a'); label(ctx, '✓', 9, -48, 13, '#2f3545');
    ctx.restore();
    return;
  }
  if (b.k === 'effaceur') {
    const phase2 = b.phase === 2;
    const bob = b.etat === 'charge' ? Math.abs(Math.sin(time * 11)) * 6 : Math.sin(time * 2.4) * 2;
    ctx.save(); ctx.translate(x, foot - bob);
    glow(ctx, 0, -44, phase2 ? 60 : 42, phase2 ? '#8a5cd6' : '#6c5c8a');
    ctx.beginPath();
    ctx.moveTo(-36, 0); ctx.quadraticCurveTo(-39, -54, -26, -78); ctx.quadraticCurveTo(0, -98, 26, -78);
    ctx.quadraticCurveTo(39, -54, 36, 0); ctx.closePath();
    ctx.fillStyle = phase2 ? '#120d1c' : '#1c1728'; ctx.fill(); ctx.strokeStyle = '#c9a8e8'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -60, 17, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#07050b'; ctx.fill();
    ellipse(ctx, -6, -61, 2.5, 3.4, phase2 ? '#e2c6ff' : '#d9c3f0', null);
    ellipse(ctx, 6, -61, 2.5, 3.4, phase2 ? '#e2c6ff' : '#d9c3f0', null);
    trait(ctx, g => { g.moveTo(27, -36); g.quadraticCurveTo(51, -66, 42, -98); }, '#e3d6c8', 3.2);
    label(ctx, phase2 ? 'INCONNU' : 'EFFACEUR', 0, -25, 8, '#d9c3f0');
    if (phase2) {
      for (let i = -2; i <= 2; i++) {
        trait(ctx, g => { g.moveTo(i * 13, -4); g.quadraticCurveTo(i * 19 + Math.sin(time * 5 + i) * 6, 10, i * 23, 22); }, '#a77de0', 1.8);
      }
    }
    ctx.restore();
    return;
  }

  const bounce = b.etat === 'charge' ? Math.abs(Math.sin(time * 13)) * 5 : Math.sin(time * 3) * 1.5;
  ctx.save();
  ctx.translate(x, foot - bounce);
  ctx.beginPath();
  ctx.moveTo(-30, -3); ctx.lineTo(-35, -48); ctx.quadraticCurveTo(-33, -61, -20, -61);
  ctx.lineTo(24, -61); ctx.quadraticCurveTo(35, -60, 33, -46); ctx.lineTo(28, -3);
  ctx.quadraticCurveTo(0, 2, -30, -3);
  ctx.fillStyle = '#e8e4dc'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#171722'; ctx.stroke();
  ctx.fillStyle = '#7e6476'; ctx.fillRect(-31, -22, 63, 15);
  ctx.strokeStyle = '#302635'; ctx.lineWidth = 1.5; ctx.strokeRect(-31, -22, 63, 15);
  label(ctx, 'GOMME', 0, -15, 9, '#fbf4e7');
  ellipse(ctx, 0, -41, 4, 5, '#171722', null);
  trait(ctx, g => { g.moveTo(0, -49); g.quadraticCurveTo(13, -59, 23, -50); }, '#6b5366', 2);
  for (const side of [-1, 1]) {
    trait(ctx, g => { g.moveTo(side * 12, -3); g.lineTo(side * 15, 0); }, '#e4d8d2', 3);
  }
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
  const colors = { t: '#f3eee4', c: '#b8d5df', piece: '#ffd21f', etoile: '#e6c79a', coeur: '#d88e9c', plume: '#b8d5df', bouclier: '#a7d8e0', pollen: '#e9d88f', piege: '#bba2d2', encre: '#abb4cb', inverse: '#b6bfda', vitesse: '#f0c98c', aimant: '#d8a9a0', accent: '#f6e7c8', page: '#f2ead8' };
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
  } else if (o.k === 'piece') {
    ellipse(ctx, x, y, 7, 7, '#c98b20', '#3c2b12', 1.5);
    ellipse(ctx, x, y, 4.5, 4.5, '#ffd21f', '#fff0b0', 1);
    label(ctx, '◇', x, y - 1, 9, '#6a4612');
  } else if (o.k === 'accent') {
    ellipse(ctx, x, y, 9, 9, '#2a2232', col, 1.6);
    label(ctx, o.arg || '¨', x, y - 1, 16, col);
  } else if (o.k === 'page') {
    drawPage(ctx, x, y, o.arg || 0, time);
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

function drawThemeDetails(ctx, theme, camera, width, height, oy, time) {
  const base = height - 130;
  if (theme === 'bibliotheque') {
    for (let i = -1; i < Math.ceil(width / 92) + 2; i++) {
      const x = i * 92 - (camera * .26) % 92;
      ctx.fillStyle = '#191321bb';
      ctx.fillRect(x, base - 120, 78, 140);
      trait(ctx, g => { g.rect(x, base - 120, 78, 140); }, '#6c536099', 1.5);
      for (let row = 0; row < 4; row++) {
        const sy = base - 108 + row * 31;
        trait(ctx, g => { g.moveTo(x, sy + 27); g.lineTo(x + 78, sy + 27); }, '#9b7a5e88', 1.4);
        for (let k = 0; k < 6; k++) {
          const bw = 7 + hash(i * 31 + row * 7 + k) * 5;
          const bh = 18 + hash(i * 17 + row * 11 + k) * 7;
          ctx.fillStyle = ['#5e4559', '#7c5b61', '#9a7d63', '#4b3d52'][(i + row + k + 8) % 4];
          ctx.fillRect(x + 4 + k * 12, sy + 27 - bh, bw, bh);
        }
      }
    }
  } else if (theme === 'egouts') {
    for (let i = -1; i < Math.ceil(width / 110) + 2; i++) {
      const x = i * 110 - (camera * .28) % 110;
      ctx.beginPath();
      ctx.moveTo(x, height + 10); ctx.lineTo(x, base - 42);
      ctx.quadraticCurveTo(x + 55, base - 118, x + 110, base - 42);
      ctx.lineTo(x + 110, height + 10); ctx.closePath();
      ctx.fillStyle = '#0a1018cc'; ctx.fill();
      trait(ctx, g => { g.moveTo(x + 8, base - 40); g.quadraticCurveTo(x + 55, base - 106, x + 102, base - 40); }, '#4d748088', 1.6);
      trait(ctx, g => { g.moveTo(x + 55, base - 96); g.lineTo(x + 55, base - 96 + ((time * 16 + i * 23) % 46)); }, '#89c5cc66', 1.4);
    }
  } else if (theme === 'pont') {
    for (let i = -1; i < Math.ceil(width / 120) + 2; i++) {
      const x = i * 120 - (camera * .3) % 120;
      ctx.fillStyle = '#101a26cc';
      ctx.fillRect(x, base - 80, 18, 200);
      trait(ctx, g => { g.moveTo(x + 3, base - 80); g.lineTo(x + 3, height); }, '#6d8fa599', 1.5);
      trait(ctx, g => { g.moveTo(x + 18, base - 66); g.quadraticCurveTo(x + 60, base - 96, x + 102, base - 66); }, '#7ea6ba77', 2);
    }
  } else if (theme === 'forteresse') {
    for (let i = -1; i < Math.ceil(width / 96) + 2; i++) {
      const x = i * 96 - (camera * .22) % 96;
      ctx.fillStyle = '#17100eb8';
      ctx.fillRect(x, base - 128, 74, 160);
      for (let c = 0; c < 4; c++) ctx.fillRect(x + c * 20, base - 142, 13, 16);
      trait(ctx, g => { g.moveTo(x, base - 128); g.lineTo(x, height); }, '#9d745588', 1.4);
      ctx.fillStyle = '#0a080b';
      ctx.beginPath(); ctx.moveTo(x + 26, base - 70); ctx.lineTo(x + 26, base - 95); ctx.quadraticCurveTo(x + 37, base - 110, x + 48, base - 95); ctx.lineTo(x + 48, base - 70); ctx.closePath(); ctx.fill();
    }
  } else if (theme === 'encre') {
    for (let i = 0; i < 9; i++) {
      const y = 34 + i * 29 - oy * .2;
      const drift = (time * (3 + i) + i * 41) % (width + 80);
      trait(ctx, g => { g.moveTo(drift - 80, y); g.lineTo(drift + 60 + hash(i) * 90, y); }, '#b99be066', 1.4);
      label(ctx, ['a', 'n', 'a', 'ï', 's', '·', '—', '¨', '✦'][i], drift + 20 + hash(i * 3) * 40, y - 6, 10 + hash(i) * 4, '#d9c3f077');
    }
    const qx = width * .18 - (camera * .04) % 60;
    trait(ctx, g => { g.moveTo(qx - 40, base + 30); g.quadraticCurveTo(qx + 10, base - 70, qx + 48, base - 170); }, '#d7c2e455', 4);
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
  drawThemeDetails(ctx, theme, camera, width, height, oy, time);
}

function drawMurEncre(ctx, x, y, w, h, time) {
  ctx.fillStyle = '#0a0912';
  ctx.fillRect(x, y, w, h);
  trait(ctx, g => { g.rect(x, y, w, h); }, '#6d6480', 2);
  trait(ctx, g => {
    g.moveTo(x + 8, y + 10); g.lineTo(x + w * .55, y + h * .38); g.lineTo(x + w * .3, y + h * .62);
    g.moveTo(x + w - 7, y + 14); g.lineTo(x + w * .55, y + h * .38); g.lineTo(x + w - 9, y + h - 12);
  }, '#9b8fae', 1.2);
  label(ctx, '🐯', x + w / 2, y + h / 2 + Math.sin(time * 3) * 2, 13, '#e6d6f2');
}

function drawSocle(ctx, x, y, acc, actif, time) {
  ctx.fillStyle = actif ? '#33414a' : '#242130';
  ctx.fillRect(x, y + 18, 32, 14);
  trait(ctx, g => { g.rect(x, y + 18, 32, 14); }, actif ? '#9ad9cf' : '#8d8097', 1.6);
  if (!actif) {
    glow(ctx, x + 16, y + 8, 17 + Math.sin(time * 4) * 2, '#e4c99b');
    label(ctx, acc, x + 16, y + 8, 19, '#f6e7c8');
  } else {
    label(ctx, '✧', x + 16, y + 11, 12, '#a6e9db');
  }
}

function drawPage(ctx, x, y, idx, time) {
  const bob = Math.sin(time * 3 + idx) * 3;
  glow(ctx, x, y + bob, 20, '#e8d9b8');
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#f2ead8';
  ctx.fillRect(-10, -11, 20, 22);
  trait(ctx, g => { g.rect(-10, -11, 20, 22); g.moveTo(0, -11); g.lineTo(0, 11); }, '#2b2431', 1.6);
  label(ctx, ['I', 'II', 'III', 'IV', 'V'][idx] || 'I', 0, 0, 9, '#2b2431');
  ctx.restore();
}

function drawAllyTiger(ctx, x, foot, dir, time, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  glow(ctx, x, foot - 28, 52, '#f3e5c4');
  drawTiger(ctx, x, foot, dir, time, 'attente', 1.08, false);
  ctx.restore();
}

export class Rendu2D {
  dessinerJeu(ctx, { L, P, cam, temps, largeur, hauteur, oy }) {
    const theme = L.d.theme;
    drawBackground(ctx, theme, cam, largeur, hauteur, oy, temps);

    ctx.fillStyle = '#080b13';
    ctx.fillRect(-cam, 320, L.d.long * 32 + 100, Math.max(160, hauteur));
    L.sols.forEach(s => drawPlatform(ctx, s.x - cam, s.y, s.w, 110, theme));
    L.plats.forEach(p => drawPlatform(ctx, p.x - cam, p.y, p.w, p.h, theme, true));
    (L.murs || []).forEach(m => { if (!m.brise) drawMurEncre(ctx, m.x - cam, m.y, m.w, m.h, temps); });
    (L.socles || []).forEach(s => drawSocle(ctx, s.x - cam, s.y, s.acc, s.actif, temps));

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

    if (L.tigreT > 0) {
      const alpha = Math.min(1, L.tigreT / .35);
      drawAllyTiger(ctx, P.x - cam + P.w / 2 - P.dir * 30, P.y + P.h, P.dir, temps, alpha);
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
    L.proj.forEach(q => label(ctx, q.m, q.x - cam, q.y + 5, q.onde ? 20 : q.arme ? 18 : 14, q.arme ? '#ffd21f' : q.onde ? '#d9bfd8' : '#e8e4dc'));
  }

  dessinerCine(ctx, { stage, scT, temps, largeur, hauteur, oy }) {
    const TOME2_THEMES = { suite: 'jardin', corbeau: 'encre', pacte: 'repaire', appel: 'jardin', 'fin-acte1': 'bibliotheque', 'fin-acte2': 'repaire', effaceur: 'encre', nom: 'encre', cliffhanger: 'encre', noel: 'jardin' };
    const theme = TOME2_THEMES[stage] || 'jardin';
    drawBackground(ctx, theme, 0, largeur, hauteur, oy, temps);
    drawPlatform(ctx, 0, 320, largeur, 120, theme);
    const x = largeur / 2;
    if (TOME2_THEMES[stage]) {
      const hx = x - Math.min(64, largeur * .18);
      const tx = x + Math.min(64, largeur * .18);
      drawGirl(ctx, hx, 320, 1, temps, 'idle', 1.2);
      if (!['corbeau', 'effaceur', 'cliffhanger'].includes(stage)) {
        drawTiger(ctx, tx, 320, -1, temps, stage === 'noel' ? 'sonne' : 'idle', 1.32);
      }
      if (stage !== 'cliffhanger') {
        drawButterfly(ctx, hx + 27, 232 + Math.sin(temps * 3) * 6, temps, 1);
        glow(ctx, hx - 18, 254, 26, '#c9d6a0');
        ellipse(ctx, hx - 18, 254, 3, 3, '#fff2bf', null);
      }
      return;
    }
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
    const scale = Math.min(1.25, largeur / 110, hauteur / 78);
    drawTiger(ctx, largeur / 2, hauteur - 3, -1, temps, 'idle', scale);
  }
}

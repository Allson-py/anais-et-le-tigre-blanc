export function calculerVue(W, H) {
  const portrait = H > W;
  const largeurBase = portrait ? 240 : 420;
  const hauteurBase = portrait ? 460 : 360;
  const echelle = Math.min(H / hauteurBase, W / largeurBase);
  const largeur = W / echelle;
  const hauteur = H / echelle;
  return { echelle, largeur, hauteur, oy: Math.max(0, (hauteur - 360) * 0.42) };
}

/* Palettes : [cielHaut, cielMilieu, cielHorizon, lumiere, pierreRim, pierreFond] */
const PALETTES = {
  jardin:       ['#09101d', '#16273c', '#334d60', '#a6e3ea', '#8fd2d1', '#1a2433'],
  grotte:       ['#060914', '#10172f', '#222d52', '#8fd0ef', '#89bede', '#171d31'],
  temple:       ['#110b17', '#2c1c2e', '#5d3948', '#f0c78c', '#d5af82', '#261c28'],
  repaire:      ['#090714', '#1b1630', '#3f2d4b', '#d1aee0', '#b798c7', '#1e192d'],
  bibliotheque: ['#150f1e', '#2c2036', '#564152', '#f0d098', '#d7b483', '#231c2b'],
  egouts:       ['#070d15', '#101c29', '#233642', '#82cbd1', '#7ab6be', '#16202a'],
  pont:         ['#0b1523', '#1a2d44', '#3d5873', '#bce0ec', '#9ec6d8', '#1c2838'],
  forteresse:   ['#130d0b', '#2c1e16', '#573c2a', '#f0be7d', '#c99b6c', '#261e1a'],
  encre:        ['#080610', '#161126', '#312548', '#d3b2f0', '#b99bdb', '#1b1628']
};

const ENCRE = '#090c14';
const IVOIRE = '#f5efe2';
const OR = '#ecc978';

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

function ellipse(ctx, x, y, rx, ry, fill, stroke = ENCRE, width = 2, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function label(ctx, text, x, y, size, color = IVOIRE, align = 'center') {
  ctx.font = `700 ${size}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 6.5);
  ctx.strokeStyle = 'rgba(8, 10, 16, 0.92)';
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function hexAlpha(hex, alphaHex) {
  if (hex.length === 7) return hex + alphaHex;
  return hex;
}

function glow(ctx, x, y, radius, color = '#a6e3ea', strength = '88') {
  if (radius <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, hexAlpha(color, strength));
  g.addColorStop(0.45, hexAlpha(color, '33'));
  g.addColorStop(1, hexAlpha(color, '00'));
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function shadowGround(ctx, x, y, rx, ry = 4, alpha = 0.44) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ellipse(ctx, x, y, rx, ry, '#04060b', null);
  ctx.restore();
}

function drawKeyPrompt(ctx, x, y, keyText, color = OR, time = 0) {
  const bob = Math.sin(time * 4.5) * 2.5;
  ctx.save();
  ctx.translate(x, y + bob);
  glow(ctx, 0, 0, 18, color, '55');
  roundedRect(ctx, -11, -10, 22, 19, 5);
  ctx.fillStyle = 'rgba(10, 14, 24, 0.92)';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.font = '800 10px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5dc';
  ctx.fillText(keyText, 0, 0);
  ctx.restore();
}

function drawHeldWeapon(ctx, arme, time, atkProgress, atkDirection = 'devant') {
  const swing = atkProgress > 0 ? Math.sin(atkProgress * Math.PI) * 1.35 : 0;
  ctx.save();
  ctx.translate(7.5, -20.5);
  ctx.rotate(0.28 + swing);

  if (arme === 'pinceau') {
    // Lacquered calligraphy brush with glowing cyan-ivory bristle tip
    trait(ctx, g => { g.moveTo(-4, 1); g.lineTo(18, -8); }, '#2b1d28', 3.4);
    trait(ctx, g => { g.moveTo(-4, 1); g.lineTo(18, -8); }, '#8f6246', 1.8);
    // Brass ferrule
    trait(ctx, g => { g.moveTo(15, -6.8); g.lineTo(18.5, -8.2); }, OR, 3);
    // Glowing ink tip
    ctx.beginPath();
    ctx.moveTo(18, -8.5);
    ctx.quadraticCurveTo(24, -13, 27, -10);
    ctx.quadraticCurveTo(23, -6, 18, -7);
    ctx.closePath();
    ctx.fillStyle = '#a8ebf2';
    ctx.fill();
    glow(ctx, 24, -10, atkProgress > 0 ? 18 : 9, '#9ce2ee', atkProgress > 0 ? 'bb' : '55');
  } else if (arme === 'gomme') {
    roundedRect(ctx, 1, -4.5, 11, 8, 2);
    ctx.fillStyle = '#efe8dc';
    ctx.fill();
    ctx.strokeStyle = ENCRE;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#7c4d66';
    ctx.fillRect(1, -4.5, 5, 8);
    trait(ctx, g => { g.moveTo(5.8, -4.5); g.lineTo(5.8, 3.5); }, OR, 1.1);
  } else if (arme === 'plume') {
    trait(ctx, g => { g.moveTo(-2, 3); g.lineTo(16, -12); }, '#dfe9ee', 1.6);
    ctx.beginPath();
    ctx.moveTo(2, -1);
    ctx.quadraticCurveTo(9, -12, 18, -14);
    ctx.quadraticCurveTo(15, -5, 6, -1);
    ctx.closePath();
    const pg = ctx.createLinearGradient(2, 0, 18, -14);
    pg.addColorStop(0, '#211c33');
    pg.addColorStop(0.6, '#4c5f80');
    pg.addColorStop(1, '#a6e3ea');
    ctx.fillStyle = pg;
    ctx.fill();
  } else if (arme === 'lyre') {
    glow(ctx, 9, -4, 12, OR, '44');
    trait(ctx, g => {
      g.moveTo(2, 2); g.bezierCurveTo(1, -9, 14, -9, 13, 2);
      g.moveTo(4, -5); g.lineTo(11, -5);
      g.moveTo(5, 1); g.lineTo(5, -5);
      g.moveTo(7.5, 1.5); g.lineTo(7.5, -5.5);
      g.moveTo(10, 1); g.lineTo(10, -5);
    }, OR, 1.4);
  } else {
    // Classic glowing golden chalk
    roundedRect(ctx, 2, -2.5, 10, 4.5, 1.5);
    ctx.fillStyle = '#fff0b8';
    ctx.fill();
    ctx.strokeStyle = '#9c782b';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    glow(ctx, 11, 0, 8 + Math.sin(time * 6) * 2, OR, '66');
  }

  // Attack swing smear arc
  if (atkProgress > 0.15 && atkProgress < 0.88) {
    ctx.globalAlpha = Math.sin(atkProgress * Math.PI) * 0.65;
    trait(ctx, g => {
      if (atkDirection === 'bas') g.arc(3, 9, 18, 0.12, Math.PI - 0.12);
      else g.arc(10, -2, 22, -1.2, 0.7);
    }, arme === 'pinceau' ? '#9ce2ee' : OR, 3.2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/* ---------- Personnages boutique : Valkyries (CraftPix) ---------- */
const SKIN_SPRITES = {
  'skin-bronze': {
    src: 'assets/persos/valkyrie-bronze.png', cellW: 248, cellH: 232, ax: 107, ay: 212, corps: 190,
    anims: { idle: { row: 0, n: 6, fps: 7 }, run: { row: 1, n: 8, fps: 16 }, attack: { row: 2, n: 8 }, jump: { row: 3, n: 2 } }
  },
  'skin-destin': {
    src: 'assets/persos/valkyrie-destin.png', cellW: 264, cellH: 232, ax: 123, ay: 212, corps: 190,
    anims: { idle: { row: 0, n: 8, fps: 7 }, run: { row: 1, n: 8, fps: 16 }, attack: { row: 2, n: 12 }, jump: { row: 3, n: 2 } }
  },
  'skin-foret': {
    src: 'assets/persos/valkyrie-foret.png', cellW: 256, cellH: 232, ax: 115, ay: 212, corps: 190,
    anims: { idle: { row: 0, n: 8, fps: 7 }, run: { row: 1, n: 8, fps: 16 }, attack: { row: 2, n: 12 }, jump: { row: 3, n: 2 } }
  },
  'skin-roux': {
    src: 'assets/persos/shinobi-roux.png', cellW: 146, cellH: 174, ax: 73, ay: 172, corps: 170, pixelArt: true,
    anims: { idle: { row: 0, n: 6, fps: 8 }, run: { row: 1, n: 8, fps: 8 }, jump: { row: 2, n: 6, fps: 8 }, attack: { row: 3, n: 6, fps: 8 } }
  },
  'skin-faux': {
    src: 'assets/persos/shinobi-faux.png', cellW: 184, cellH: 172, ax: 92, ay: 170, corps: 168, pixelArt: true,
    anims: { idle: { row: 0, n: 6, fps: 8 }, run: { row: 1, n: 8, fps: 8 }, jump: { row: 2, n: 7, fps: 8 }, attack: { row: 3, n: 7, fps: 8 } }
  },
  'skin-samourai': {
    src: 'assets/persos/shinobi-samourai.png', cellW: 184, cellH: 172, ax: 92, ay: 170, corps: 168, pixelArt: true,
    anims: { idle: { row: 0, n: 6, fps: 8 }, run: { row: 1, n: 8, fps: 8 }, jump: { row: 2, n: 7, fps: 8 }, attack: { row: 3, n: 4, fps: 8 } }
  }
};
const TIGRE_SPRITES = {
  'tigre-blanc': {
    src: 'assets/tigre/tigre-blanc.png', cellW: 152, cellH: 142, ax: 76, ay: 140, corps: 138, pixelArt: true,
    anims: { idle: { row: 0, n: 7, fps: 10 }, run: { row: 1, n: 7, fps: 10 }, jump: { row: 2, n: 8, fps: 10 }, attack: { row: 3, n: 5, fps: 10 } }
  },
  'tigre-boss': {
    src: 'assets/tigre/tigre-boss.png', cellW: 152, cellH: 142, ax: 76, ay: 140, corps: 138, pixelArt: true,
    anims: { idle: { row: 0, n: 7, fps: 10 }, run: { row: 1, n: 7, fps: 10 }, jump: { row: 2, n: 8, fps: 10 }, attack: { row: 3, n: 5, fps: 10 } }
  }
};
const BOSS_SPRITES = {
  gomme: {
    src: 'assets/boss/boss-gomme.png', cellW: 284, cellH: 164, ax: 142, ay: 162, corps: 160, pixelArt: true,
    anims: { idle: { row: 0, n: 6, fps: 7 }, run: { row: 1, n: 6, fps: 7 }, attack: { row: 2, n: 5, fps: 7 }, hurt: { row: 3, n: 2, fps: 7 } }
  },
  'gomme-censeure': {
    src: 'assets/boss/boss-gomme-censeure.png', cellW: 292, cellH: 204, ax: 146, ay: 202, corps: 200, pixelArt: true,
    anims: { idle: { row: 0, n: 5, fps: 7 }, run: { row: 1, n: 5, fps: 7 }, attack: { row: 2, n: 5, fps: 7 }, hurt: { row: 3, n: 2, fps: 7 } }
  },
  correcteur: {
    src: 'assets/boss/boss-correcteur.png', cellW: 292, cellH: 204, ax: 146, ay: 202, corps: 200, pixelArt: true,
    anims: { idle: { row: 0, n: 6, fps: 7 }, run: { row: 1, n: 5, fps: 7 }, attack: { row: 2, n: 5, fps: 7 }, hurt: { row: 3, n: 2, fps: 7 } }
  },
  effaceur: {
    src: 'assets/boss/boss-effaceur.png', cellW: 268, cellH: 136, ax: 134, ay: 134, corps: 132, pixelArt: true,
    anims: { idle: { row: 0, n: 3, fps: 7 }, run: { row: 1, n: 6, fps: 7 }, attack: { row: 2, n: 6, fps: 7 }, hurt: { row: 3, n: 2, fps: 7 } }
  }
};
const SPRITE_IMAGES = {};
for (const [id, cfg] of Object.entries({ ...SKIN_SPRITES, ...TIGRE_SPRITES, ...BOSS_SPRITES })) {
  const im = new Image();
  im.src = cfg.src;
  SPRITE_IMAGES[id] = im;
}
const SKIN_IMAGES = SPRITE_IMAGES;

function drawSkinSprite(ctx, skinId, x, foot, dir, time, action, scale, opts) {
  const cfg = SKIN_SPRITES[skinId];
  const img = SKIN_IMAGES[skinId];
  if (!cfg || !img || !img.complete || !img.naturalWidth) return false;

  const { atkProgress = 0, squash = 0, lit = false, lowHp = false } = opts;
  const corpsPx = 58 * scale;
  const k = 58 / cfg.corps;
  const dashing = action === 'dash';

  ctx.save();
  ctx.translate(x, foot);
  if (action !== 'jump' && action !== 'fall') shadowGround(ctx, 0, 1, 14 * scale, 3.8 * scale, 0.44);
  else shadowGround(ctx, 0, 6, 9 * scale, 2.4 * scale, 0.16);
  if (lit) glow(ctx, 0, -corpsPx * 0.55, corpsPx * 1.2, '#ffe39c', '38');
  if (lowHp) glow(ctx, 0, -corpsPx * 0.5, corpsPx * 0.95, '#e05260', Math.floor(18 + 12 * Math.sin(time * 6)).toString(16).padStart(2, '0'));

  let sx = 1 + squash * 0.14;
  let sy = 1 - squash * 0.14;
  if (dashing) { sx *= 1.12; sy *= 0.92; }
  ctx.scale(dir * scale * sx, scale * sy);
  if (dashing) ctx.rotate(0.12);

  let a, f;
  if (atkProgress > 0) {
    a = cfg.anims.attack;
    f = Math.min(a.n - 1, Math.floor(atkProgress * a.n));
  } else if (action === 'jump' || action === 'fall') {
    a = cfg.anims.jump;
    f = action === 'fall' ? a.n - 1 : 0;
  } else if (action === 'run' || dashing) {
    a = cfg.anims.run;
    f = Math.floor(time * a.fps * (dashing ? 1.5 : 1)) % a.n;
  } else {
    a = cfg.anims.idle;
    f = Math.floor(time * a.fps) % a.n;
  }

  ctx.imageSmoothingEnabled = !cfg.pixelArt;
  if (!cfg.pixelArt) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, f * cfg.cellW, a.row * cfg.cellH, cfg.cellW, cfg.cellH, -cfg.ax * k, -cfg.ay * k, cfg.cellW * k, cfg.cellH * k);
  ctx.restore();
  return true;
}

function drawSpriteSheet(ctx, cfg, id, x, foot, dir, time, animName, k, opts = {}) {
  const img = SPRITE_IMAGES[id];
  if (!cfg || !img || !img.complete || !img.naturalWidth) return false;
  const a = cfg.anims[animName] || cfg.anims.idle;
  const f = opts.frame !== undefined
    ? Math.min(a.n - 1, Math.max(0, Math.floor(opts.frame)))
    : Math.floor(time * a.fps) % a.n;
  const sx = 1 + (opts.squash || 0) * 0.14;
  const sy = 1 - (opts.squash || 0) * 0.14;
  ctx.save();
  ctx.translate(x, foot);
  ctx.rotate(opts.tilt || 0);
  ctx.scale(dir * sx * k, sy * k);
  ctx.imageSmoothingEnabled = !cfg.pixelArt;
  if (!cfg.pixelArt) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, f * cfg.cellW, a.row * cfg.cellH, cfg.cellW, cfg.cellH, -cfg.ax, -cfg.ay, cfg.cellW, cfg.cellH);
  if (opts.flash > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.6, opts.flash);
    ctx.drawImage(img, f * cfg.cellW, a.row * cfg.cellH, cfg.cellW, cfg.cellH, -cfg.ax, -cfg.ay, cfg.cellW, cfg.cellH);
  }
  ctx.restore();
  return true;
}

export function dessinerApercuPersonnage(canvas, skinId, temps = 0, arme = 'craie') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (skinId && skinId !== 'anais' && SKIN_SPRITES[skinId]) {
    const img = SKIN_IMAGES[skinId];
    const ok = drawSkinSprite(ctx, skinId, canvas.width * 0.44, canvas.height * 0.94, 1, temps, 'idle', (canvas.height * 0.84) / 58, {});
    if (!ok && img) {
      img.addEventListener('load', () => {
        if (canvas.isConnected) dessinerApercuPersonnage(canvas, skinId, performance.now() / 1000, arme);
      }, { once: true });
    }
  } else {
    drawGirl(ctx, canvas.width * 0.48, canvas.height * 0.94, 1, temps, 'idle', (canvas.height * 0.8) / 43, { lit: true, arme });
  }
}

/* ---------- Anaïs (DA réaliste conte illustré) ---------- */
function drawGirl(ctx, x, foot, dir, time, action = 'idle', scale = 1, opts = {}) {
  if (opts.skin && opts.skin !== 'anais' && drawSkinSprite(ctx, opts.skin, x, foot, dir, time, action, scale, opts)) return;
  const {
    vx = 0, vy = 0, arme = 'craie', atkProgress = 0, atkDirection = 'devant',
    squash = 0, lit = false, lowHp = false, blinkOffset = 0, lookY = 0, tilt = 0, flash = 0
  } = opts;

  ctx.save();
  ctx.translate(x, foot);
  ctx.rotate(tilt);
  if (action !== 'jump' && action !== 'fall') {
    shadowGround(ctx, 0, 1, 14.5 * scale, 3.8 * scale, 0.45);
  } else {
    // Subtle fainter shadow when airborne near ground
    shadowGround(ctx, 0, 6, 9 * scale, 2.2 * scale, 0.16);
  }

  const stretchX = 1 + squash * 0.14 - (action === 'jump' ? 0.06 : 0);
  const stretchY = 1 - squash * 0.14 + (action === 'jump' ? 0.07 : 0);
  ctx.scale(dir * scale * stretchX, scale * stretchY);

  const running = action === 'run';
  const dashing = action === 'dash';
  const jumping = action === 'jump';
  const falling = action === 'fall';
  const speedRatio = Math.min(1, Math.abs(vx) / 180);

  const stride = running ? Math.sin(time * 15) * (5 + speedRatio * 2.5) : 0;
  const strideBack = running ? -stride : 0;
  const bob = running ? Math.abs(Math.sin(time * 15)) * 2.6 : Math.sin(time * 2.2) * 0.9;
  const breath = Math.sin(time * 2.4) * 0.55;
  ctx.translate(0, -bob);

  if (dashing) ctx.rotate(0.2);
  else if (running) ctx.rotate(0.08 * speedRatio);
  else if (jumping) ctx.rotate(0.05);
  else if (falling) ctx.rotate(-0.04);

  // Dynamic multi-segment trailing scarf
  const wind = running || dashing ? 1.55 : 1;
  const sw1 = Math.sin(time * (running ? 14 : 3.8)) * (running ? 5.2 : 2.6);
  const sw2 = Math.cos(time * (running ? 12 : 3.1)) * (running ? 4.4 : 2.1);
  const liftY = Math.max(-7, Math.min(9, -vy * 0.015));

  ctx.beginPath();
  ctx.moveTo(-4, -30.5);
  ctx.bezierCurveTo(-15 * wind, -33 + sw1 * 0.4 + liftY * 0.4, -24 * wind, -25 + sw2 + liftY * 0.8, -28 * wind, -14 + sw1 + liftY);
  ctx.quadraticCurveTo(-20 * wind, -14 + sw2 * 0.6 + liftY * 0.7, -14 * wind, -22 + liftY * 0.3);
  ctx.quadraticCurveTo(-9, -27, -4, -27.5);
  ctx.closePath();
  const scarfGrad = ctx.createLinearGradient(-28, -28, -3, -15);
  scarfGrad.addColorStop(0, '#c0edf0');
  scarfGrad.addColorStop(0.55, '#68aab4');
  scarfGrad.addColorStop(1, '#3b6f7a');
  ctx.fillStyle = scarfGrad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = ENCRE;
  ctx.stroke();

  // Flowing back hair locks (depth layer behind neck & cloak)
  const hairSway = Math.sin(time * (running ? 13 : 2.8)) * (running ? 3.5 : 1.4);
  ctx.beginPath();
  ctx.moveTo(-6, -42);
  ctx.bezierCurveTo(-13 - hairSway * 0.4, -36, -15 - hairSway - (running ? 4 : 0), -27, -11 - hairSway, -20 + liftY * 0.5);
  ctx.quadraticCurveTo(-5, -24, -4, -34);
  ctx.closePath();
  ctx.fillStyle = '#241529';
  ctx.fill();

  // Legs with knee bend & cuffed leather boots
  const drawLeg = (hipX, footX, footY, isBack) => {
    const midX = (hipX + footX) * 0.5 + (jumping || running ? 2.4 : 0.8);
    const midY = (-12 + footY) * 0.5;
    trait(ctx, g => {
      g.moveTo(hipX, -12.5);
      g.lineTo(midX, midY);
      g.lineTo(footX, footY - 3);
    }, isBack ? '#c4a497' : '#ecc8b4', 2.8);
    // Stocking cuff + ankle boot
    trait(ctx, g => {
      g.moveTo(footX - 1.5, footY - 5);
      g.lineTo(footX, footY - 1.2);
      g.lineTo(footX + 4.4, footY - 1);
    }, isBack ? '#241a28' : '#3a2835', 3.4);
    trait(ctx, g => { g.moveTo(footX - 2.2, footY - 5); g.lineTo(footX + 1.4, footY - 5); }, '#8d6c53', 1);
  };

  if (jumping) {
    drawLeg(-3.5, -9, -3.5, true);
    drawLeg(2.5, 8.5, -5.5, false);
  } else if (falling) {
    drawLeg(-3.5, -7, -1, true);
    drawLeg(2, 6, -3.5, false);
  } else {
    drawLeg(-3.2, -4 + strideBack, -0.5, true);
    drawLeg(2.2, 2.5 + stride, -0.5, false);
  }

  // Cream ruffled underskirt peeking beneath tunic
  ctx.beginPath();
  ctx.moveTo(-10.5, -13);
  ctx.quadraticCurveTo(0, -6.5, 11.5, -12.5);
  ctx.lineTo(10, -16);
  ctx.lineTo(-9, -16);
  ctx.closePath();
  ctx.fillStyle = '#e7dfd0';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#332e3c';
  ctx.stroke();

  // Layered storybook coat / tunic dress with warm-cool volumetric shading
  const coatGrad = ctx.createLinearGradient(-11, -32, 11, -9);
  coatGrad.addColorStop(0, '#446d7e');
  coatGrad.addColorStop(0.5, '#243f50');
  coatGrad.addColorStop(1, '#12202c');
  ctx.beginPath();
  ctx.moveTo(-6, -31.5 + breath * 0.4);
  ctx.bezierCurveTo(-15, -24, -15 - stride * 0.14, -13, -12 - stride * 0.16, -10.5);
  ctx.quadraticCurveTo(0, -7, 12.5 + stride * 0.14, -11);
  ctx.bezierCurveTo(13, -17, 10, -25, 6, -31 + breath * 0.4);
  ctx.closePath();
  ctx.fillStyle = coatGrad;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = ENCRE;
  ctx.stroke();

  // Moonlight rim edge along back silhouette
  trait(ctx, g => {
    g.moveTo(-6, -31);
    g.bezierCurveTo(-14, -24, -14.5, -14, -11.5, -11);
  }, 'rgba(174, 232, 238, 0.65)', 1.2);

  // Gold embroidered hem & leather belt with tiny brass buckle
  trait(ctx, g => { g.moveTo(-11, -12.6); g.quadraticCurveTo(0, -9.2, 11, -13); }, OR, 1.25);
  trait(ctx, g => { g.moveTo(-5.8, -21.5); g.quadraticCurveTo(0, -20.2, 6, -21.8); }, '#3d2825', 2.4);
  roundedRect(ctx, -1.5, -22.8, 3.2, 2.8, 0.6);
  ctx.fillStyle = OR;
  ctx.fill();

  // Subtle shoulder capelet / mantle
  ctx.beginPath();
  ctx.moveTo(-7.5, -31 + breath * 0.4);
  ctx.quadraticCurveTo(-12.5, -25, -9, -23);
  ctx.quadraticCurveTo(0, -21.5, 9, -24);
  ctx.quadraticCurveTo(10.5, -27, 6.5, -31 + breath * 0.4);
  ctx.closePath();
  const mantleGrad = ctx.createLinearGradient(-10, -31, 9, -23);
  mantleGrad.addColorStop(0, '#5a8b9a');
  mantleGrad.addColorStop(1, '#264454');
  ctx.fillStyle = mantleGrad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#9fdcd9';
  ctx.stroke();

  // Back arm
  trait(ctx, g => {
    g.moveTo(-5.5, -26.5);
    g.quadraticCurveTo(-10, -22, -11, -18 - stride * 0.45);
  }, '#d8af99', 2.4);

  // Scarf collar & glowing star clasp
  trait(ctx, g => { g.moveTo(-6, -30.5); g.quadraticCurveTo(0.5, -27, 6.5, -30.5); }, '#89d1d4', 3.4);
  glow(ctx, 1, -28.2, 6, OR, '55');
  ellipse(ctx, 1, -28.2, 2, 2, '#ffe89c', ENCRE, 0.8);

  // Neck
  ctx.fillStyle = '#e7bda6';
  ctx.fillRect(-1.8, -34.5, 4, 4.2);

  // Sculpted head with directional shading (warm front, cool shadow back)
  ctx.save();
  ctx.translate(0.5, -40 + breath * 0.35);
  const headGrad = ctx.createRadialGradient(3, -1.5, 1, 0, 0, 10.5);
  headGrad.addColorStop(0, '#fde5d2');
  headGrad.addColorStop(0.65, '#f0c4ab');
  headGrad.addColorStop(1, '#cf9b86');
  ctx.beginPath();
  ctx.moveTo(-7.2, -2);
  ctx.bezierCurveTo(-8.2, -9.5, 4.5, -10.5, 7.6, -2.5);
  ctx.bezierCurveTo(8.6, 2, 6.8, 7.2, 2.6, 8.2);
  ctx.bezierCurveTo(-2.5, 8.8, -6.8, 5, -7.2, -2);
  ctx.closePath();
  ctx.fillStyle = headGrad;
  ctx.fill();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = ENCRE;
  ctx.stroke();

  // Warm cheek blush & subtle firefly rim glow when lit
  ctx.globalAlpha = 0.38;
  ellipse(ctx, 3.8, 3.2, 2.3, 1.2, '#e27f8f', null);
  if (lit) {
    ctx.globalAlpha = 0.28;
    ellipse(ctx, 4.8, 0, 3.8, 6.2, '#ffefc2', null);
  }
  ctx.globalAlpha = 1;

  // Periodic natural eye blink
  const blinkCycle = (time + blinkOffset) % 4.6;
  const isBlinking = blinkCycle > 4.44;
  const eyeY = -0.3 + Math.max(-1.2, Math.min(1.2, lookY * 0.01));

  if (isBlinking) {
    trait(ctx, g => { g.moveTo(1.6, eyeY + 0.5); g.quadraticCurveTo(3.4, eyeY + 1.5, 5.2, eyeY + 0.3); }, '#221b26', 1.3);
  } else {
    // Expressive sclera + iris + pupil + dual catchlight
    ellipse(ctx, 3.5, eyeY, 2.1, lowHp ? 2.5 : 2.2, '#fffcf5', '#1d1622', 0.9);
    ellipse(ctx, 3.9, eyeY + 0.1, 1.25, 1.65, '#3b5868', null);
    ellipse(ctx, 4.1, eyeY + 0.1, 0.72, 1.05, '#13111c', null);
    ellipse(ctx, 4.45, eyeY - 0.85, 0.55, 0.55, '#ffffff', null);
  }

  // Expressive eyebrow (determined in dash/attack, worried if low HP)
  trait(ctx, g => {
    if (dashing || atkProgress > 0) {
      g.moveTo(1.4, -3.5); g.lineTo(5.8, -2.5);
    } else if (lowHp) {
      g.moveTo(1.6, -2.6); g.quadraticCurveTo(3.8, -4.4, 5.8, -3.2);
    } else {
      g.moveTo(1.6, -3.1); g.quadraticCurveTo(3.8, -4.3, 5.8, -3.4);
    }
  }, '#3a2234', 1.15);

  // Delicate nose tip & mouth
  trait(ctx, g => { g.moveTo(6.9, 1.5); g.lineTo(7.5, 2.3); g.lineTo(6.6, 2.7); }, '#b88172', 0.85);
  if (lowHp) {
    trait(ctx, g => { g.moveTo(3.8, 5.4); g.quadraticCurveTo(5.1, 4.6, 6.2, 5.5); }, '#9e4c5a', 1);
  } else if (dashing || atkProgress > 0) {
    ellipse(ctx, 5.1, 4.9, 1.2, 0.8, '#8a3f4e', null);
  } else {
    trait(ctx, g => { g.moveTo(3.8, 4.9); g.quadraticCurveTo(5.2, 5.9, 6.4, 4.6); }, '#9e535d', 1.05);
  }

  // Layered chestnut-plum hair with bangs & luminous crown highlight
  const hairGrad = ctx.createLinearGradient(-10, -13, 9, 4);
  hairGrad.addColorStop(0, '#784e73');
  hairGrad.addColorStop(0.5, '#462a48');
  hairGrad.addColorStop(1, '#25152b');
  ctx.beginPath();
  ctx.moveTo(-7.8, 2);
  ctx.bezierCurveTo(-12.5, -4, -10.5, -13.5, 0.8, -12);
  ctx.bezierCurveTo(9.5, -11, 11.2, -4, 8.2, -0.5);
  // Wispy bangs curving gracefully across brow
  ctx.quadraticCurveTo(5.6, -5.8, 3.2, -3.2);
  ctx.quadraticCurveTo(1.4, -7.2, -1.2, -4);
  ctx.quadraticCurveTo(-2.8, -7, -4.5, -1.5);
  ctx.quadraticCurveTo(-6, 1.8, -7.8, 2);
  ctx.closePath();
  ctx.fillStyle = hairGrad;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = ENCRE;
  ctx.stroke();

  // Soft sheen arc on hair crown & golden hairpin
  trait(ctx, g => {
    g.moveTo(-6, -8.5);
    g.quadraticCurveTo(0, -11, 5.2, -8.2);
  }, 'rgba(232, 198, 226, 0.65)', 1.25);
  ellipse(ctx, -4.6, -4.8, 2.7, 1.5, OR, ENCRE, 0.8, -0.35);
  ctx.restore();

  // Front arm + visibly equipped weapon
  trait(ctx, g => {
    g.moveTo(4.8, -26);
    g.quadraticCurveTo(8, -22, 8.5, -20 + (atkProgress > 0 ? -2 : stride * 0.25));
  }, '#f6d4be', 2.4);
  drawHeldWeapon(ctx, arme, time, atkProgress, atkDirection);

  if (flash > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.6, flash);
    glow(ctx, 0, -22, 28, '#fff4d6', 'aa');
  }

  ctx.restore();
}

/* ---------- Tigre Blanc (anatomie féline sculptée) ---------- */
function drawTiger(ctx, x, foot, dir, time, action = 'idle', scale = 1, opts = {}) {
  const { enraged = false, blinkOffset = 1.1 } = opts;

  const tid = opts.boss ? 'tigre-boss' : 'tigre-blanc';
  const tcfg = TIGRE_SPRITES[tid];
  const timg = SPRITE_IMAGES[tid];
  if (timg && timg.complete && timg.naturalWidth) {
    const anim = action === 'charge' || action === 'saut' ? 'run'
      : action === 'prepare' || action === 'rire' ? 'attack' : 'idle';
    const tk = (66 / tcfg.corps) * scale;
    ctx.save();
    ctx.translate(x, foot);
    shadowGround(ctx, 0, 1, 34 * scale, 5.5 * scale, 0.46);
    if (enraged || action === 'prepare') glow(ctx, 0, -33 * scale, 42 * scale, '#f0a69e', enraged ? '44' : '55');
    ctx.restore();
    if (drawSpriteSheet(ctx, tcfg, tid, x, foot, dir, time, anim, tk, { squash: opts.squash, tilt: opts.tilt, flash: opts.flash })) {
      if (action === 'sonne') {
        for (let i = 0; i < 3; i++) {
          const a = time * 5 + i * (Math.PI * 2 / 3);
          label(ctx, '✦', x + Math.cos(a) * 24 * scale, foot - 76 * scale + Math.sin(a) * 5, 12, OR);
        }
      }
      if (action === 'prepare') label(ctx, '!', x + dir * 34 * scale, foot - 74 * scale, 24, '#ffc2c8');
      return;
    }
  }

  ctx.save();
  ctx.translate(x, foot);
  shadowGround(ctx, 0, 1, 34 * scale, 5.5 * scale, 0.46);
  ctx.scale(dir * scale, scale);

  const running = action === 'charge' || action === 'saut';
  const prepare = action === 'prepare';
  const dizzy = action === 'sonne';
  const roar = action === 'rire' || enraged;

  // Dynamic stance offsets
  const crouch = prepare ? 6.5 : dizzy ? 3 : 0;
  const bob = running ? Math.abs(Math.sin(time * 13)) * 5 : Math.sin(time * 2.1) * 1.1;
  const gait = running ? Math.sin(time * 13) * 8.5 : Math.sin(time * 2.1) * 1.1;
  const vibrate = prepare ? Math.sin(time * 48) * 1.1 : 0;
  ctx.translate(vibrate, -bob + crouch);

  if (prepare) ctx.rotate(0.08);
  else if (action === 'saut') ctx.rotate(-0.14);

  // Subtle crimson-gold aura when preparing a pounce
  if (prepare) {
    glow(ctx, 8, -28, 42, '#f0a69e', '55');
  }

  // Fluid muscular tail with tapered tip and ink rings
  const tailFreq = running ? 9 : prepare ? 12 : 2.5;
  const tailAmp = prepare ? 3.5 : 5.5;
  const tw = Math.sin(time * tailFreq) * tailAmp;
  trait(ctx, g => {
    g.moveTo(-24, -27);
    g.bezierCurveTo(-42, -32 + tw * 0.4, -52, -48 + tw, -43, -61 + tw * 0.5);
    g.bezierCurveTo(-38, -66 + tw * 0.5, -34, -58 + tw * 0.4, -39, -52 + tw * 0.3);
  }, '#1d2232', 7.4);
  trait(ctx, g => {
    g.moveTo(-24, -27);
    g.bezierCurveTo(-42, -32 + tw * 0.4, -52, -48 + tw, -43, -61 + tw * 0.5);
    g.bezierCurveTo(-38, -66 + tw * 0.5, -34, -58 + tw * 0.4, -39, -52 + tw * 0.3);
  }, '#ebe6dc', 4.6);
  // Dark tail tip & rings
  trait(ctx, g => {
    g.moveTo(-36, -34 + tw * 0.3); g.lineTo(-33, -38 + tw * 0.3);
    g.moveTo(-45, -45 + tw * 0.7); g.lineTo(-41, -48 + tw * 0.7);
    g.moveTo(-45, -56 + tw * 0.6); g.lineTo(-40, -61 + tw * 0.5);
  }, '#222638', 2.4);

  // Back articulated legs (cool blue-slate fur shadow for volumetric depth)
  const drawHindLeg = (offX, swing, isBack) => {
    const col = isBack ? '#c4cbd6' : '#f2ede3';
    ctx.beginPath();
    ctx.moveTo(offX - 7, -27);
    ctx.quadraticCurveTo(offX - 11 + swing * 0.4, -15, offX - 5 + swing * 0.7, -11);
    ctx.lineTo(offX - 2 + swing, -2);
    ctx.lineTo(offX + 7 + swing, -2);
    ctx.lineTo(offX + 4 + swing * 0.7, -12);
    ctx.quadraticCurveTo(offX + 6, -21, offX + 4, -27);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = '#1b1f2e';
    ctx.stroke();
    // Leg stripes
    trait(ctx, g => {
      g.moveTo(offX - 7, -21); g.lineTo(offX - 1, -20);
      g.moveTo(offX - 6 + swing * 0.4, -14); g.lineTo(offX - 1 + swing * 0.4, -13.5);
    }, '#24293b', 1.8);
  };

  const drawForeLeg = (offX, swing, isBack) => {
    const col = isBack ? '#cbd2dc' : '#f8f4ec';
    ctx.beginPath();
    ctx.moveTo(offX - 6, -24);
    ctx.lineTo(offX - 4 + swing * 0.6, -12);
    ctx.lineTo(offX - 3 + swing, -2);
    ctx.lineTo(offX + 6.5 + swing, -2);
    ctx.lineTo(offX + 4 + swing * 0.6, -13);
    ctx.lineTo(offX + 5.5, -24);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = '#1b1f2e';
    ctx.stroke();
    // Paw toes
    trait(ctx, g => {
      g.moveTo(offX + 2 + swing, -4.5); g.lineTo(offX + 2.5 + swing, -2);
      g.moveTo(offX + 4.8 + swing, -4.5); g.lineTo(offX + 5.2 + swing, -2);
    }, '#232838', 1.2);
    trait(ctx, g => {
      g.moveTo(offX - 4, -18); g.lineTo(offX + 1, -17.5);
    }, '#24293b', 1.8);
  };

  drawHindLeg(-18, -gait * 0.85, true);
  drawForeLeg(14, gait * 0.85, true);

  // Anatomically sculpted torso (shoulder withers, deep chest, tucked waist, muscular haunch)
  const torsoGrad = ctx.createLinearGradient(-28, -46, 22, -11);
  torsoGrad.addColorStop(0, '#ffffff');
  torsoGrad.addColorStop(0.45, '#f2ede3');
  torsoGrad.addColorStop(0.78, '#d7dde6');
  torsoGrad.addColorStop(1, '#aeb7c7');
  ctx.beginPath();
  ctx.moveTo(-27, -28);
  // Muscular rump to lower spine
  ctx.bezierCurveTo(-24, -42, -9, -43, 0, -40);
  // Shoulder hump (withers) rising toward neck
  ctx.bezierCurveTo(10, -45, 22, -44, 27, -33);
  // Deep barrel chest
  ctx.bezierCurveTo(28, -19, 14, -11, 2, -14);
  // Tucked feline belly
  ctx.bezierCurveTo(-8, -16, -21, -15, -27, -28);
  ctx.closePath();
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#181c2a';
  ctx.stroke();

  // Soft moonlight rim glow along spine
  trait(ctx, g => {
    g.moveTo(-20, -39);
    g.bezierCurveTo(-8, -41.5, 4, -41, 18, -42.5);
  }, 'rgba(255, 252, 240, 0.85)', 1.6);

  // Organic curved calligraphy stripes wrapping around ribcage & flank
  for (const [sx, len, w, curve] of [
    [-20, 13, 3.2, 3], [-12, 16, 3.4, 2], [-3, 14, 3, -1],
    [5, 17, 3.5, 2.5], [14, 15, 3.2, 2], [20, 11, 2.6, 1.5]
  ]) {
    trait(ctx, g => {
      g.moveTo(sx - 1.5, -40.5);
      g.quadraticCurveTo(sx + curve, -40.5 + len * 0.55, sx - 0.5, -40.5 + len);
    }, '#202435', w);
  }

  // Front near legs
  drawHindLeg(-12, gait, false);
  drawForeLeg(19, -gait, false);

  // Fluffy layered chest ruff
  ctx.beginPath();
  ctx.moveTo(13, -30);
  ctx.quadraticCurveTo(27, -28, 30, -39);
  ctx.lineTo(24, -45);
  ctx.quadraticCurveTo(18, -40, 13, -30);
  ctx.closePath();
  ctx.fillStyle = '#fcf9f2';
  ctx.fill();

  // Sculpted feline head (tilted slightly forward/down when stalking or stunned)
  ctx.save();
  ctx.translate(29, -41 + (prepare ? 5 : dizzy ? 6 : 0));
  ctx.rotate(prepare ? 0.16 : dizzy ? 0.25 : roar ? -0.08 : 0);

  // Back ear (pinned back during prepare/charge!)
  const earPin = prepare || running ? -0.45 : 0;
  ctx.save();
  ctx.translate(-9, -9);
  ctx.rotate(earPin);
  ctx.beginPath();
  ctx.moveTo(-4, 2); ctx.lineTo(-1, -11); ctx.lineTo(6, -1); ctx.closePath();
  ctx.fillStyle = '#e8e2d7'; ctx.fill();
  ctx.lineWidth = 1.7; ctx.strokeStyle = '#181c2a'; ctx.stroke();
  ctx.restore();

  // Sculpted head + fluffy cheek tufts
  const headGrad = ctx.createRadialGradient(2, -4, 2, -2, 0, 18);
  headGrad.addColorStop(0, '#ffffff');
  headGrad.addColorStop(0.65, '#f2ede3');
  headGrad.addColorStop(1, '#c3ccd9');
  ctx.beginPath();
  ctx.moveTo(-14, -7);
  ctx.bezierCurveTo(-12, -16, 4, -17, 10, -8);
  // Bridge of nose & muzzle
  ctx.lineTo(18, -2);
  ctx.quadraticCurveTo(20, 4, 15, 7);
  // Lower jaw (drops open when roaring!)
  if (roar || action === 'charge') {
    ctx.lineTo(9, 12);
    ctx.lineTo(3, 8);
  } else {
    ctx.lineTo(8, 9.5);
  }
  // Fluffy cheek ruff
  ctx.quadraticCurveTo(-2, 13, -12, 9);
  ctx.lineTo(-9, 4);
  ctx.quadraticCurveTo(-16, 1, -14, -7);
  ctx.closePath();
  ctx.fillStyle = headGrad;
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = '#181c2a';
  ctx.stroke();

  // Front ear with dusty rose inner ear
  ctx.save();
  ctx.translate(2, -11);
  ctx.rotate(earPin + Math.sin(time * 0.9) * 0.04);
  ctx.beginPath();
  ctx.moveTo(-5, 2); ctx.lineTo(-2, -12); ctx.lineTo(6, -1); ctx.closePath();
  ctx.fillStyle = '#f5f0e6'; ctx.fill();
  ctx.lineWidth = 1.7; ctx.strokeStyle = '#181c2a'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2.5, 0.5); ctx.lineTo(-1, -7.5); ctx.lineTo(3, -1); ctx.closePath();
  ctx.fillStyle = '#c894a1'; ctx.fill();
  ctx.restore();

  // Classic tiger forehead markings ("王" inspired) & cheek stripes
  trait(ctx, g => {
    g.moveTo(-3, -12); g.lineTo(2, -7);
    g.moveTo(2, -12.5); g.lineTo(4, -7);
    g.moveTo(-11, -3); g.lineTo(-5, -1);
    g.moveTo(-11, 2); g.lineTo(-5, 3);
    g.moveTo(-9, 6); g.lineTo(-4, 5.5);
  }, '#222637', 2);

  // Expressive eye: slit pupil + glowing iris (cyan normally, amber-crimson when enraged!)
  const eyeGlowCol = enraged || prepare ? '#ff9b8f' : '#85e4ee';
  const blink = (time + blinkOffset) % 5.4 > 5.26;
  if (dizzy) {
    trait(ctx, g => {
      g.moveTo(2.5, -5.5); g.lineTo(7, -1);
      g.moveTo(7, -5.5); g.lineTo(2.5, -1);
    }, '#222637', 2);
  } else if (blink && !roar) {
    trait(ctx, g => { g.moveTo(2, -3); g.quadraticCurveTo(5, -1.5, 8, -3.5); }, '#1e2230', 1.8);
  } else {
    glow(ctx, 5, -3.2, enraged || prepare ? 12 : 7, eyeGlowCol, enraged ? 'aa' : '66');
    ctx.beginPath();
    ctx.moveTo(1.5, -3.5);
    ctx.quadraticCurveTo(5.2, -7, 8.8, -3.5);
    ctx.quadraticCurveTo(5.2, -0.4, 1.5, -3.5);
    ctx.closePath();
    ctx.fillStyle = eyeGlowCol;
    ctx.fill();
    ctx.strokeStyle = '#181c2a';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Feline vertical slit pupil + glossy catchlight
    ellipse(ctx, 5.4, -3.4, 0.9, 2.1, '#10131d', null);
    ellipse(ctx, 6.2, -4.4, 0.65, 0.65, '#ffffff', null);
  }

  // Roaring jaw interior + fangs
  if (roar || action === 'charge') {
    ctx.beginPath();
    ctx.moveTo(9, 4.5); ctx.lineTo(15, 5.5); ctx.lineTo(10, 9.5); ctx.closePath();
    ctx.fillStyle = '#5e2330'; ctx.fill();
    // Sharp white fang
    ctx.beginPath();
    ctx.moveTo(13, 5.2); ctx.lineTo(12.2, 8.4); ctx.lineTo(11.3, 5); ctx.closePath();
    ctx.fillStyle = '#fffdf7'; ctx.fill();
  }

  // Nose pad & crisp tapered whiskers
  ctx.beginPath();
  ctx.moveTo(14.5, -1.5); ctx.lineTo(18.5, -0.5); ctx.lineTo(16.2, 2.2); ctx.closePath();
  ctx.fillStyle = '#bd7b88'; ctx.fill();
  ctx.strokeStyle = '#1f2130'; ctx.lineWidth = 0.9; ctx.stroke();
  trait(ctx, g => {
    g.moveTo(11, 2); g.lineTo(23, 0.2);
    g.moveTo(11, 3.5); g.lineTo(23, 4.2);
    g.moveTo(10, 5); g.lineTo(21, 7.5);
  }, 'rgba(24, 28, 42, 0.6)', 0.95);
  ctx.restore();
  ctx.restore();

  if (dizzy) {
    for (let i = 0; i < 3; i++) {
      const a = time * 5.2 + i * (Math.PI * 2 / 3);
      label(ctx, '✦', x + dir * 26 * scale + Math.cos(a) * 20 * scale, foot - 68 * scale + Math.sin(a) * 5.5 * scale, 11 * scale, OR);
    }
  }
}

/* ---------- Scarabée d'encre (Inconscient) ---------- */
function drawBug(ctx, x, foot, time, word) {
  ctx.save();
  ctx.translate(x, foot);
  shadowGround(ctx, 0, 1, 14, 3.5, 0.4);
  const bob = Math.sin(time * 5 + x * 0.1) * 1.4;
  ctx.translate(0, bob);

  // 6 articulated skittering legs
  const legA = Math.sin(time * 13 + x) * 2.8;
  for (const side of [-1, 1]) {
    trait(ctx, g => {
      g.moveTo(side * 6, -7); g.lineTo(side * 12, -5 + legA); g.lineTo(side * 15, -1 + legA * 0.6);
      g.moveTo(side * 8, -11); g.lineTo(side * 14, -10 - legA); g.lineTo(side * 16, -6 - legA * 0.6);
      g.moveTo(side * 7, -15); g.lineTo(side * 13, -17 + legA * 0.7);
    }, '#b8c4d0', 1.6);
  }

  // Ornate segmented scarab shell with moonlight sheen
  const shell = ctx.createRadialGradient(-3, -19, 1.5, 0, -14, 13);
  shell.addColorStop(0, '#eef4f5');
  shell.addColorStop(0.45, '#8a9aad');
  shell.addColorStop(0.85, '#343e52');
  shell.addColorStop(1, '#191e2b');
  ellipse(ctx, 0, -13.5, 11.5, 9.2, shell, '#0c0f18', 1.8);

  // Segmented carapace ridge plates
  trait(ctx, g => {
    g.moveTo(-1, -22.5); g.quadraticCurveTo(0, -13.5, -1, -4.5);
    g.moveTo(-8, -15); g.quadraticCurveTo(0, -12, 8, -15);
  }, 'rgba(20, 26, 40, 0.75)', 1.2);

  // Specular highlight curve on wing case
  trait(ctx, g => { g.moveTo(-6, -18.5); g.quadraticCurveTo(-2, -20.5, 3, -18); }, 'rgba(255,255,255,0.55)', 1.3);

  // Head hood + twitching antennae + glowing lantern eyes
  ellipse(ctx, 7.5, -14.5, 5.2, 4.8, '#283042', '#0b0e16', 1.5);
  const ant = Math.sin(time * 9 + x) * 2.2;
  trait(ctx, g => {
    g.moveTo(9, -18); g.quadraticCurveTo(13, -24 + ant, 16, -22 + ant);
    g.moveTo(10, -16); g.quadraticCurveTo(15, -20 - ant, 18, -18 - ant);
  }, '#d4dfe6', 1.1);
  glow(ctx, 9.5, -15, 7, '#a6e3ea', '88');
  ellipse(ctx, 9.5, -15, 1.8, 2.1, '#d6fbff', null);

  // Little hanging parchment tag attached by a thread
  trait(ctx, g => { g.moveTo(0, -23); g.lineTo(0, -30); }, 'rgba(236, 201, 120, 0.7)', 1.1);
  roundedRect(ctx, -31, -46, 62, 16.5, 4);
  ctx.fillStyle = 'rgba(13, 17, 28, 0.94)';
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(236, 201, 120, 0.7)';
  ctx.stroke();
  label(ctx, word, 0, -37.5, 9.5, '#faf3e4');
  ctx.restore();
}

/* ---------- Les 5 Boss — Direction artistique refondue ---------- */
function drawBossCracks(ctx, dmgRatio, yTop, yBot, halfW) {
  if (dmgRatio < 0.34) return;
  trait(ctx, g => {
    g.moveTo(-halfW * 0.45, yTop + 10);
    g.lineTo(-halfW * 0.1, (yTop + yBot) * 0.48);
    g.lineTo(-halfW * 0.35, (yTop + yBot) * 0.62);
    if (dmgRatio > 0.6) {
      g.moveTo(halfW * 0.5, yTop + 16);
      g.lineTo(halfW * 0.15, (yTop + yBot) * 0.52);
      g.lineTo(halfW * 0.35, yBot - 16);
    }
  }, 'rgba(15, 12, 22, 0.85)', 1.9);
}

export function drawBoss(ctx, b, time, dir = -1, camera = 0) {
  const x = b.x - camera + b.w / 2;
  const foot = b.y + b.h;
  const dmgRatio = 1 - Math.max(0, b.pv) / Math.max(1, b.max);
  const enraged = dmgRatio >= 0.5;
  const preparing = b.etat === 'prepare';
  const charging = b.etat === 'charge';
  const stunned = b.etat === 'sonne';

  // Telegraph directional ground streak when charging or preparing
  if (preparing || charging) {
    const gr = ctx.createLinearGradient(x, foot - 2, x + dir * 95, foot - 2);
    gr.addColorStop(0, 'rgba(233, 124, 140, 0.65)');
    gr.addColorStop(1, 'rgba(233, 124, 140, 0)');
    ctx.fillStyle = gr;
    ctx.fillRect(Math.min(x, x + dir * 95), foot - 5, 95, 6);
    glow(ctx, x, foot - b.h * 0.45, Math.max(b.w, b.h) * 0.9, '#e97c8c', charging ? '77' : '44');
  }

  const bcfg = BOSS_SPRITES[b.k];
  if (bcfg && SPRITE_IMAGES[b.k]?.complete && SPRITE_IMAGES[b.k].naturalWidth) {
    const anim = stunned ? 'hurt' : charging ? 'run' : preparing || b.etat === 'rire' ? 'attack' : 'idle';
    const bk = b.h / bcfg.corps;
    ctx.save();
    ctx.translate(x, foot);
    shadowGround(ctx, 0, 2, b.w * 0.56, 7, 0.48);
    if (enraged) glow(ctx, 0, -b.h * 0.45, b.w * 0.9, '#e97c8c', '33');
    ctx.restore();
    if (drawSpriteSheet(ctx, bcfg, b.k, x, foot, dir, time, anim, bk, {
      squash: stunned ? Math.sin(time * 16) * 0.4 : 0
    })) {
      drawBossCracks(ctx, dmgRatio, -b.h * 0.9, -b.h * 0.4, b.w * 0.45);
      if (stunned) {
        for (let i = 0; i < 3; i++) {
          const a = time * 5 + i * (Math.PI * 2 / 3);
          label(ctx, '✦', x + Math.cos(a) * 24, b.y - 6 + Math.sin(a) * 5, 12, OR);
        }
      }
      return;
    }
  }

  // Boss White Tiger
  if (b.k === 'tigre') {
    if (enraged) glow(ctx, x, foot - 34, 68, '#f0a69e', '33');
    drawTiger(ctx, x, foot, dir, time, b.etat, 1.5, { enraged, boss: true });
    if (preparing) label(ctx, '!', x + dir * 34, b.y - 16, 24, '#ffc2c8');
    else if (b.etat === 'rire') label(ctx, '?!', x + 28, b.y - 14, 19, '#e6d2f5');
    return;
  }

  // La Gomme — Monolithic Stone-and-Rubber Golem
  if (b.k === 'gomme') {
    const bob = charging ? Math.abs(Math.sin(time * 13)) * 6 : Math.sin(time * 2.8) * 1.8;
    const tilt = charging ? dir * 0.12 : preparing ? -dir * 0.08 : stunned ? Math.sin(time * 10) * 0.09 : 0;
    ctx.save();
    ctx.translate(x, foot - bob);
    shadowGround(ctx, 0, bob + 2, 36, 6, 0.48);
    ctx.rotate(tilt);

    // Floating peeling eraser shavings
    for (let i = 0; i < 4; i++) {
      const sx = Math.sin(time * 1.8 + i * 2) * 34;
      const sy = -18 - (i * 14 + time * 10) % 44;
      ellipse(ctx, sx, sy, 3.2, 1.6, '#d9cfc2', '#2b2430', 0.9, time + i);
    }

    // Articulated heavy golem fists
    for (const s of [-1, 1]) {
      const slam = charging ? -6 : Math.sin(time * 2.8 + s) * 2.5;
      ellipse(ctx, s * 36, -24 + slam, 9, 10, '#dfd6c8', '#151520', 2.2);
      trait(ctx, g => { g.moveTo(s * 31, -21 + slam); g.lineTo(s * 41, -21 + slam); }, '#5c5260', 1.4);
    }

    // Monolithic beveled body
    const g = ctx.createLinearGradient(-34, -68, 34, 0);
    g.addColorStop(0, '#f7f1e6'); g.addColorStop(0.55, '#dcd2c4'); g.addColorStop(1, '#9d9288');
    ctx.beginPath();
    ctx.moveTo(-30, -2); ctx.lineTo(-36, -50); ctx.quadraticCurveTo(-34, -66, -18, -66);
    ctx.lineTo(20, -66); ctx.quadraticCurveTo(35, -65, 34, -48); ctx.lineTo(29, -2);
    ctx.quadraticCurveTo(0, 4, -30, -2); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#12131d'; ctx.stroke();

    // Indigo stitched cardboard sleeve
    const sg = ctx.createLinearGradient(-35, -28, 34, -10);
    sg.addColorStop(0, '#5a4361'); sg.addColorStop(1, '#302338');
    ctx.fillStyle = sg; ctx.fillRect(-33, -27, 66, 19);
    trait(ctx, c => { c.rect(-33, -27, 66, 19); }, '#18111f', 1.6);
    label(ctx, 'GOMME', 0, -17.5, 10, '#fff5e6');

    // Damage cracks
    drawBossCracks(ctx, dmgRatio, -62, -28, 30);

    // Sculpted angry brow & glowing eyes
    const eyeCol = enraged ? '#ff99a2' : '#d6b6e8';
    glow(ctx, -9, -45, 9, eyeCol, '88');
    glow(ctx, 10, -45, 9, eyeCol, '88');
    ellipse(ctx, -9, -45, 3.8, stunned ? 1.5 : 4.2, eyeCol, '#14111c', 1.2);
    ellipse(ctx, 10, -45, 3.8, stunned ? 1.5 : 4.2, eyeCol, '#14111c', 1.2);
    trait(ctx, c => {
      c.moveTo(-17, -53); c.lineTo(-3, -47);
      c.moveTo(18, -53); c.lineTo(4, -47);
    }, '#241b2b', 3);
    ctx.restore();
    if (stunned) {
      for (let i = 0; i < 3; i++) {
        const a = time * 5 + i * (Math.PI * 2 / 3);
        label(ctx, '✦', x + Math.cos(a) * 24, foot - 76 + Math.sin(a) * 5, 12, OR);
      }
    }
    return;
  }

  // La Gomme-Censeure — Porcelain & Burgundy Censor Automaton
  if (b.k === 'gomme-censeure') {
    const bob = charging ? Math.abs(Math.sin(time * 13)) * 5.5 : Math.sin(time * 3) * 2;
    ctx.save();
    ctx.translate(x, foot - bob);
    shadowGround(ctx, 0, bob + 2, 36, 6, 0.48);

    // Orbiting crimson censor bars
    for (let i = 0; i < 2; i++) {
      const a = time * 2.2 + i * Math.PI;
      const bx = Math.cos(a) * 42;
      const by = -42 + Math.sin(a) * 14;
      roundedRect(ctx, bx - 10, by - 2.5, 20, 5, 2);
      ctx.fillStyle = '#201020'; ctx.fill();
      ctx.strokeStyle = '#df6880'; ctx.lineWidth = 1.2; ctx.stroke();
    }

    const g = ctx.createLinearGradient(-32, -72, 32, 0);
    g.addColorStop(0, '#fcf6ee'); g.addColorStop(0.6, '#d9cfc5'); g.addColorStop(1, '#988c91');
    ctx.beginPath();
    ctx.moveTo(-29, -3); ctx.lineTo(-35, -52); ctx.quadraticCurveTo(-33, -72, -18, -72);
    ctx.lineTo(22, -72); ctx.quadraticCurveTo(35, -70, 33, -50); ctx.lineTo(27, -3);
    ctx.quadraticCurveTo(0, 3, -29, -3); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#14111c'; ctx.lineWidth = 2.6; ctx.stroke();

    ctx.fillStyle = '#5c2640'; ctx.fillRect(-33, -32, 66, 20);
    trait(ctx, c => { c.rect(-33, -32, 66, 20); }, OR, 1.3);
    label(ctx, 'CENSEURE', 0, -22, 9.5, '#fff4e6');
    // Wax seal badge
    ellipse(ctx, 22, -10, 6.5, 6.5, '#b83c56', '#33101a', 1.4);
    label(ctx, '✕', 22, -10, 8, '#ffe6ea');

    drawBossCracks(ctx, dmgRatio, -68, -32, 30);

    // Crossed glowing censor eyes
    glow(ctx, 0, -52, 22, '#df6880', enraged ? '77' : '44');
    trait(ctx, c => {
      c.moveTo(-14, -55); c.lineTo(-5, -46); c.moveTo(-5, -55); c.lineTo(-14, -46);
      c.moveTo(6, -55); c.lineTo(15, -46); c.moveTo(15, -55); c.lineTo(6, -46);
    }, '#c94660', 2.8);
    label(ctx, '✕', 0, -64, 12, '#e0798d');
    ctx.restore();
    return;
  }

  // Le Correcteur — Aristocratic Crimson-Pencil Sentinel Knight
  if (b.k === 'correcteur') {
    const bob = charging ? Math.abs(Math.sin(time * 13)) * 5 : Math.sin(time * 2.8) * 1.8;
    const tilt = charging ? dir * 0.14 : 0;
    ctx.save();
    ctx.translate(x, foot - bob);
    shadowGround(ctx, 0, bob + 2, 30, 5.5, 0.48);
    ctx.rotate(tilt);

    // Flowing red-ink cape behind sentinel
    const cw = Math.sin(time * 5.5) * 6;
    ctx.beginPath();
    ctx.moveTo(-16, -62);
    ctx.bezierCurveTo(-36, -44 + cw, -42, -18 - cw * 0.5, -28, -4);
    ctx.lineTo(-12, -16);
    ctx.closePath();
    ctx.fillStyle = '#7e2838';
    ctx.fill();

    // Hexagonal ivory-wood pencil armor facets
    ctx.beginPath();
    ctx.moveTo(-25, 0); ctx.lineTo(-19, -66); ctx.lineTo(0, -88); ctx.lineTo(19, -66); ctx.lineTo(25, 0);
    ctx.closePath();
    const g = ctx.createLinearGradient(-24, -66, 24, 0);
    g.addColorStop(0, '#fcf4e7'); g.addColorStop(0.45, '#e8dcc8'); g.addColorStop(0.85, '#b8a894'); g.addColorStop(1, '#8c7d6e');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#14121d'; ctx.lineWidth = 2.4; ctx.stroke();

    // Vertical hexagonal facet lines
    trait(ctx, c => {
      c.moveTo(-9, -66); c.lineTo(-11, 0);
      c.moveTo(9, -66); c.lineTo(11, 0);
    }, 'rgba(60, 48, 42, 0.35)', 1.2);

    // Sharpened vermilion crown tip
    ctx.beginPath();
    ctx.moveTo(-10, -76); ctx.lineTo(0, -89); ctx.lineTo(10, -76); ctx.lineTo(0, -67); ctx.closePath();
    ctx.fillStyle = '#cc4352'; ctx.fill();
    glow(ctx, 0, -88, 16, '#ff8e99', enraged ? '99' : '55');

    // Ornate brass ferrule collar / pauldrons
    ctx.fillStyle = '#d4aa58';
    roundedRect(ctx, -26, -68, 52, 9, 3);
    ctx.fill();
    ctx.strokeStyle = '#2b1e10'; ctx.lineWidth = 1.4; ctx.stroke();

    // Red banner sash
    ctx.fillStyle = '#a83c4b'; ctx.fillRect(-24.5, -25, 49, 16);
    label(ctx, 'CORRECTEUR', 0, -17, 6.4, '#fff4ea');

    // Asymmetric monocle eyes: ✕ and ✓
    glow(ctx, -9, -46, 8, '#ff7d88', '77');
    glow(ctx, 9, -46, 8, '#a6e3ea', '55');
    label(ctx, '✕', -9, -46, 15, '#c83e4e');
    label(ctx, '✓', 9, -46, 15, '#2b3f54');

    drawBossCracks(ctx, dmgRatio, -64, -26, 20);
    ctx.restore();
    return;
  }

  // L'Effaceur / INCONNU — Cosmic-Ink Wraith Archivist
  if (b.k === 'effaceur') {
    const phase2 = b.phase === 2;
    const hover = Math.sin(time * 2.6) * 5 + (charging ? 2 : 0);
    ctx.save();
    ctx.translate(x, foot - 6 + hover);
    shadowGround(ctx, 0, 8 - hover, phase2 ? 44 : 36, 7, 0.56);
    glow(ctx, 0, -52, phase2 ? 84 : 60, phase2 ? '#b080f5' : '#7b61a6', phase2 ? '99' : '66');

    // Phase 2 shattered halo & unfurled calligraphic ink wings
    if (phase2) {
      ctx.save();
      ctx.translate(0, -64);
      ctx.rotate(time * 0.65);
      trait(ctx, c => { c.arc(0, 0, 42, 0.2, 2.3); c.moveTo(42 * Math.cos(3.3), 42 * Math.sin(3.3)); c.arc(0, 0, 42, 3.3, 5.6); }, '#e5c8ff', 2.4);
      ctx.restore();
      for (const s of [-1, 1]) {
        const flap = Math.sin(time * 4) * 8;
        ctx.beginPath();
        ctx.moveTo(s * 16, -54);
        ctx.bezierCurveTo(s * 54, -92 + flap, s * 68, -42 - flap, s * 46, -12);
        ctx.quadraticCurveTo(s * 30, -28, s * 16, -34);
        ctx.closePath();
        ctx.fillStyle = 'rgba(22, 12, 38, 0.88)';
        ctx.fill();
        ctx.strokeStyle = '#c8a2f2'; ctx.lineWidth = 1.6; ctx.stroke();
      }
    }

    // Orbiting torn pages / erased glyphs
    for (let i = 0; i < (phase2 ? 5 : 3); i++) {
      const a = time * (phase2 ? 2.1 : 1.3) + i * (Math.PI * 2 / (phase2 ? 5 : 3));
      const gx = Math.cos(a) * 44;
      const gy = -46 + Math.sin(a * 1.4) * 16;
      label(ctx, ['¨', 'a', 'n', '—', 'I'][i], gx, gy, 13, '#e8d4ff');
    }

    // Tattered floating hooded cloak
    const cloak = ctx.createLinearGradient(0, -100, 0, 0);
    cloak.addColorStop(0, phase2 ? '#2b184a' : '#251e38');
    cloak.addColorStop(0.6, '#120d1f');
    cloak.addColorStop(1, '#06040a');
    ctx.beginPath();
    ctx.moveTo(-36, -2);
    ctx.quadraticCurveTo(-40, -56, -25, -80);
    ctx.quadraticCurveTo(0, -104, 25, -80);
    ctx.quadraticCurveTo(40, -56, 36, -2);
    // Tattered waving hem teeth
    for (let i = 3; i >= -3; i--) {
      const wave = Math.sin(time * 4 + i * 1.1) * 4;
      ctx.lineTo(i * 11, i % 2 === 0 ? 6 + wave : -6 - wave);
    }
    ctx.closePath();
    ctx.fillStyle = cloak; ctx.fill();
    ctx.strokeStyle = phase2 ? '#e3c4ff' : '#bda0db'; ctx.lineWidth = 2.2; ctx.stroke();

    // Starlit void hood visage + twin radiant eyes
    ellipse(ctx, 0, -63, 18, 21, '#05030a', null);
    glow(ctx, -6.5, -64, 11, '#e8cfff', 'bb');
    glow(ctx, 6.5, -64, 11, '#e8cfff', 'bb');
    ellipse(ctx, -6.5, -64, 2.8, 4, '#f6ebff', null);
    ellipse(ctx, 6.5, -64, 2.8, 4, '#f6ebff', null);

    // Ornate giant fountain-pen nib staff dripping violet ink
    trait(ctx, c => { c.moveTo(28, -28); c.quadraticCurveTo(46, -64, 41, -98); }, '#ece2d4', 3.4);
    ctx.beginPath();
    ctx.moveTo(35, -92); ctx.lineTo(42, -110); ctx.lineTo(47, -92); ctx.closePath();
    ctx.fillStyle = '#d9b5ff'; ctx.fill(); ctx.strokeStyle = '#241838'; ctx.lineWidth = 1.2; ctx.stroke();
    glow(ctx, 42, -108, 16, '#c792ff', '99');

    label(ctx, phase2 ? 'INCONNU' : 'EFFACEUR', 0, -24, 10, '#ecd8ff');
    ctx.restore();
  }
}

/* ---------- Papillon guide & Luciole ---------- */
function drawButterfly(ctx, x, y, time, scale = 1) {
  const flap = 0.25 + Math.abs(Math.sin(time * 13)) * 0.75;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  glow(ctx, 0, 0, 28, '#9ce2ee', '77');

  for (let i = 1; i <= 4; i++) {
    ctx.globalAlpha = 0.45 / i;
    ellipse(ctx, -i * 5.2 + Math.sin(time * 6 + i) * 2.2, i * 2.4, 1.4, 1.4, '#ffebc0', null);
  }
  ctx.globalAlpha = 1;

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 6.8, -2.5, 7.6, 4.4 + flap * 4.2, side * 0.34, 0, Math.PI * 2);
    const wg = ctx.createRadialGradient(side * 4.8, -3, 1, side * 6.8, -2.5, 9.5);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(0.55, '#bdeaf0');
    wg.addColorStop(1, '#5fa3ba');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = '#283f52';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(side * 4.5, 2.8, 4.3, 2.8 + flap * 1.5, side * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(189, 234, 240, 0.85)';
    ctx.fill();
  }
  trait(ctx, g => {
    g.moveTo(0, -3.5); g.lineTo(0, 4.8);
    g.moveTo(-0.5, -3.5); g.quadraticCurveTo(-4, -9.8, -5.5, -9.8);
    g.moveTo(0.5, -3.5); g.quadraticCurveTo(4, -9.8, 5.5, -9.8);
  }, '#1d2534', 1.4);
  ctx.restore();
}

function drawFirefly(ctx, x, y, time, lit) {
  const pulse = lit ? 1 + Math.sin(time * 9) * 0.1 : 1;
  glow(ctx, x, y, (lit ? 72 : 22) * pulse, lit ? '#ffdf8c' : '#d8c995', lit ? 'bb' : '66');
  const wing = Math.sin(time * 30) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.78;
  ellipse(ctx, -3.2, -2 + wing * 0.3, 3.6, 1.5, '#f5efe2', null, 0, -0.5);
  ellipse(ctx, 3.2, -2 - wing * 0.3, 3.6, 1.5, '#f5efe2', null, 0, 0.5);
  ctx.globalAlpha = 1;
  ellipse(ctx, 0, 0, lit ? 4 : 2.9, lit ? 4 : 2.9, '#fff9de', OR, 0.9);
  ctx.restore();
}

/* ---------- Objets à ramasser ---------- */
function drawItem(ctx, o, time) {
  const x = o.x;
  const y = o.y + Math.sin(time * 3.2 + o.phase) * 4.2;
  const colors = {
    t: OR, c: '#a6e3ea', piece: '#ffd659', etoile: '#ffefc4',
    coeur: '#e99aa6', plume: '#bdeaf0', bouclier: '#9ce2ee',
    pollen: '#ffe694', piege: '#c7a4e0', encre: '#9ca8c2',
    inverse: '#b5b8e0', vitesse: '#f5cb86', aimant: '#e8a8a0',
    accent: '#fff0cc', page: '#f6eedb'
  };
  const col = colors[o.k] || IVOIRE;
  glow(ctx, x, y, o.k === 'etoile' ? 32 : o.k === 't' ? 28 : 19, col, o.k === 't' || o.k === 'etoile' ? 'bb' : '77');

  if (o.k === 't') {
    ellipse(ctx, x - 5.2, y, 3.7, 4.5, '#fff4cf', '#252028', 1.1);
    ellipse(ctx, x + 5.2, y, 3.7, 4.5, '#fff4cf', '#252028', 1.1);
    trait(ctx, g => { g.moveTo(x - 10, y + 6.5); g.quadraticCurveTo(x, y + 11.5, x + 10, y + 6.5); }, OR, 1.8);
  } else if (o.k === 'c') {
    ellipse(ctx, x, y, 6.2, 7.2, '#b98d4b', '#1c1820', 1.3);
    ellipse(ctx, x, y, 3.4, 4.4, '#d9f4f7', '#fff2cc', 0.9);
  } else if (o.k === 'coeur') {
    ctx.beginPath();
    ctx.moveTo(x, y + 7.5);
    ctx.bezierCurveTo(x - 13, y - 1, x - 7, y - 10.5, x, y - 4);
    ctx.bezierCurveTo(x + 7, y - 10.5, x + 13, y - 1, x, y + 7.5);
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = '#2d1c27'; ctx.lineWidth = 1.4; ctx.stroke();
    ellipse(ctx, x - 3.2, y - 3.2, 1.6, 1, 'rgba(255,255,255,0.6)', null);
  } else if (o.k === 'plume') {
    trait(ctx, g => {
      g.moveTo(x - 6, y + 8); g.quadraticCurveTo(x + 13, y, x + 1.5, y - 9.5);
      g.quadraticCurveTo(x - 7, y - 6, x - 6, y + 8);
      g.moveTo(x - 6, y + 8); g.lineTo(x + 5, y - 5);
    }, col, 2.2);
  } else if (o.k === 'etoile') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 2) * 0.16);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * i / 4 - Math.PI / 2;
      const r = i % 2 ? 4.8 : 10.8;
      i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffefc2'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#a87d2e'; ctx.stroke();
    ctx.restore();
  } else if (o.k === 'piece') {
    const squash = 0.72 + Math.abs(Math.cos(time * 3 + o.phase)) * 0.28;
    ellipse(ctx, x, y, 6.8 * squash, 7.2, '#b98324', '#2e1f0d', 1.2);
    ellipse(ctx, x, y, 4.4 * squash, 4.8, '#ffde73', '#fff4cc', 0.8);
  } else if (o.k === 'accent') {
    ellipse(ctx, x, y, 10, 10, '#221c2c', OR, 1.6);
    label(ctx, o.arg || '¨', x, y, 17, '#fff2cc');
  } else if (o.k === 'page') {
    drawPage(ctx, x, y, o.arg || 0, time);
  } else if (o.k === 'piege') {
    roundedRect(ctx, x - 7, y - 6, 14, 13, 2);
    ctx.fillStyle = '#33243f'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.stroke();
    trait(ctx, g => { g.moveTo(x, y - 6); g.lineTo(x, y + 7); g.moveTo(x - 7, y); g.lineTo(x + 7, y); }, OR, 1.3);
  } else {
    ellipse(ctx, x, y, 6.5, 7.2, '#1f2435', col, 1.5);
    trait(ctx, g => { g.moveTo(x, y - 3.5); g.lineTo(x, y + 3.5); g.moveTo(x - 3, y); g.lineTo(x + 3, y); }, col, 1.2);
  }
}

/* ---------- Plateformes & pierres ---------- */
function drawPlatform(ctx, x, y, w, h, theme, moving = false) {
  const pal = PALETTES[theme] || PALETTES.jardin;
  const rim = moving ? '#ffd888' : pal[4];
  const baseTop = moving ? '#323c54' : pal[5];
  const baseBot = '#0b0e16';

  const g = ctx.createLinearGradient(x, y, x, y + Math.min(h, 48));
  g.addColorStop(0, baseTop);
  g.addColorStop(1, baseBot);

  roundedRect(ctx, x, y, w, h, moving ? 4 : 3);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#07090f';
  ctx.stroke();

  trait(ctx, c => { c.moveTo(x + 3, y + 1.5); c.lineTo(x + w - 3, y + 1.5); }, rim, moving ? 2.4 : 2);
  if (moving) {
    ctx.globalAlpha = 0.25;
    trait(ctx, c => { c.moveTo(x + 4, y + 5); c.lineTo(x + w - 4, y + 5); }, '#ffecc2', 1);
    ctx.globalAlpha = 1;
  }

  ctx.globalAlpha = 0.28;
  for (let px = x + 18; px < x + w - 8; px += 26) {
    trait(ctx, c => { c.moveTo(px, y + 3); c.lineTo(px, y + Math.min(h - 2, 16)); }, '#8c97a8', 1);
  }
  ctx.globalAlpha = 1;

  if (h <= 20) {
    for (let px = x + 10; px < x + w - 8; px += 22) {
      const drop = 5 + hash(px * 0.37) * 9;
      trait(ctx, c => {
        c.moveTo(px, y + h);
        c.quadraticCurveTo(px + 2, y + h + drop * 0.6, px - 1, y + h + drop);
      }, hexAlpha(rim, '55'), 1.2);
    }
  }
}

/* ---------- Arrière-plans & biomes ---------- */
function drawWeepingTree(ctx, x, baseY, height, color, sway) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 9, baseY + 6);
  ctx.quadraticCurveTo(x - 4, baseY - height * 0.48, x - 2.5, baseY - height * 0.94);
  ctx.lineTo(x + 3.5, baseY - height * 0.94);
  ctx.quadraticCurveTo(x + 5, baseY - height * 0.48, x + 11, baseY + 6);
  ctx.closePath();
  ctx.fill();

  const cy = baseY - height * 0.96;
  const rx = height * 0.44;
  ctx.beginPath();
  ctx.arc(x - rx * 0.42, cy + 4, height * 0.19, 0, Math.PI * 2);
  ctx.arc(x, cy - 5, height * 0.24, 0, Math.PI * 2);
  ctx.arc(x + rx * 0.42, cy + 5, height * 0.18, 0, Math.PI * 2);
  ctx.fill();

  for (let i = -4; i <= 4; i++) {
    const sx = x + i * height * 0.088;
    const len = height * (0.34 + hash(i * 3.1 + x * 0.07) * 0.34);
    const curl = sway * (0.7 + hash(i + 9) * 0.6);
    ctx.globalAlpha = 0.72 + hash(i + 15) * 0.26;
    trait(ctx, g => {
      g.moveTo(sx, cy + 4);
      g.bezierCurveTo(sx + curl * 0.6, cy + len * 0.38, sx - curl * 0.3, cy + len * 0.72, sx + curl, cy + len);
    }, color, 2.2 - Math.abs(i) * 0.12);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawThemeDetails(ctx, theme, camera, width, height, oy, time) {
  const base = height - 122;
  const pal = PALETTES[theme] || PALETTES.jardin;

  if (theme === 'jardin') {
    for (let i = -1; i < Math.ceil(width / 220) + 2; i++) {
      const x = i * 220 - (camera * 0.26) % 220 + 60;
      const h = 76 + hash(i + 12) * 44;
      drawWeepingTree(ctx, x, base + 96, h, 'rgba(11, 18, 28, 0.78)', Math.sin(time * 0.9 + i) * 4);
      if (i % 2 === 0) {
        const lx = x + 18, ly = base + 96 - h * 0.55;
        glow(ctx, lx, ly, 16, OR, '66');
        ellipse(ctx, lx, ly, 2, 2.5, '#fff3cc', null);
      }
    }
  } else if (theme === 'grotte') {
    for (let i = -1; i < Math.ceil(width / 74) + 2; i++) {
      const x = i * 74 - (camera * 0.25) % 74;
      const len = 26 + hash(i + 41) * 58;
      ctx.beginPath();
      ctx.moveTo(x - 14, -oy - 2); ctx.lineTo(x + 2, len - oy); ctx.lineTo(x + 18, -oy - 2);
      ctx.closePath(); ctx.fillStyle = 'rgba(7, 10, 20, 0.76)'; ctx.fill();
      trait(ctx, g => { g.moveTo(x - 2, 10 - oy); g.lineTo(x + 2, len - oy); }, hexAlpha(pal[3], '44'), 1.2);
    }
  } else if (theme === 'temple') {
    for (let i = -1; i < Math.ceil(width / 138) + 2; i++) {
      const x = i * 138 - (camera * 0.26) % 138 + 30;
      ctx.fillStyle = 'rgba(22, 14, 24, 0.76)';
      ctx.fillRect(x, base - 95, 22, 200);
      ctx.fillRect(x - 5, base - 102, 32, 9);
      trait(ctx, g => {
        g.moveTo(x + 5, base - 95); g.lineTo(x + 5, base + 95);
        g.moveTo(x + 16, base - 95); g.lineTo(x + 16, base + 95);
      }, 'rgba(240, 199, 140, 0.2)', 1.2);
    }
  } else if (theme === 'repaire') {
    for (let i = -1; i < Math.ceil(width / 150) + 2; i++) {
      const x = i * 150 - (camera * 0.24) % 150;
      trait(ctx, g => {
        g.moveTo(x, height + 10); g.lineTo(x, base - 45);
        g.quadraticCurveTo(x + 35, base - 118, x + 75, base - 135);
        g.quadraticCurveTo(x + 115, base - 118, x + 150, base - 45);
      }, 'rgba(183, 152, 199, 0.24)', 3);
    }
  } else if (theme === 'bibliotheque') {
    for (let i = -1; i < Math.ceil(width / 96) + 2; i++) {
      const x = i * 96 - (camera * 0.26) % 96;
      ctx.fillStyle = 'rgba(20, 14, 26, 0.8)';
      ctx.fillRect(x, base - 122, 82, 150);
      trait(ctx, g => { g.rect(x, base - 122, 82, 150); }, 'rgba(215, 180, 131, 0.28)', 1.3);
      for (let row = 0; row < 4; row++) {
        const sy = base - 110 + row * 32;
        trait(ctx, g => { g.moveTo(x, sy + 28); g.lineTo(x + 82, sy + 28); }, 'rgba(186, 144, 102, 0.4)', 1.3);
        for (let k = 0; k < 6; k++) {
          const bw = 7.5 + hash(i * 31 + row * 7 + k) * 4.5;
          const bh = 18 + hash(i * 17 + row * 11 + k) * 8;
          ctx.fillStyle = ['#583f52', '#7d575d', '#9e7e5e', '#433852', '#6e5266'][(i + row + k + 10) % 5];
          ctx.fillRect(x + 5 + k * 12, sy + 28 - bh, bw, bh);
        }
      }
      if (i % 2 === 0) glow(ctx, x + 41, base - 126, 26, '#f0d098', '44');
    }
  } else if (theme === 'egouts') {
    for (let i = -1; i < Math.ceil(width / 116) + 2; i++) {
      const x = i * 116 - (camera * 0.28) % 116;
      ctx.beginPath();
      ctx.moveTo(x, height + 10); ctx.lineTo(x, base - 40);
      ctx.quadraticCurveTo(x + 58, base - 118, x + 116, base - 40);
      ctx.lineTo(x + 116, height + 10); ctx.closePath();
      ctx.fillStyle = 'rgba(8, 14, 22, 0.78)'; ctx.fill();
      trait(ctx, g => { g.moveTo(x + 8, base - 38); g.quadraticCurveTo(x + 58, base - 108, x + 108, base - 38); }, 'rgba(130, 203, 209, 0.3)', 1.6);
      const dropY = base - 94 + ((time * 24 + i * 29) % 54);
      ellipse(ctx, x + 58, dropY, 1.3, 2.5, 'rgba(156, 226, 238, 0.5)', null);
    }
  } else if (theme === 'pont') {
    for (let i = -1; i < Math.ceil(width / 130) + 2; i++) {
      const x = i * 130 - (camera * 0.3) % 130;
      ctx.fillStyle = 'rgba(12, 22, 34, 0.8)';
      ctx.fillRect(x, base - 86, 18, 220);
      trait(ctx, g => { g.moveTo(x + 3, base - 86); g.lineTo(x + 3, height); }, 'rgba(158, 198, 216, 0.35)', 1.4);
      trait(ctx, g => { g.moveTo(x + 18, base - 72); g.quadraticCurveTo(x + 65, base - 108, x + 112, base - 72); }, 'rgba(188, 224, 236, 0.3)', 2);
      glow(ctx, x + 9, base - 90, 14, '#ffebb8', '55');
      ellipse(ctx, x + 9, base - 90, 2, 2.4, '#fff2cb', null);
    }
  } else if (theme === 'forteresse') {
    for (let i = -1; i < Math.ceil(width / 102) + 2; i++) {
      const x = i * 102 - (camera * 0.22) % 102;
      ctx.fillStyle = 'rgba(18, 12, 10, 0.78)';
      ctx.fillRect(x, base - 130, 78, 180);
      for (let c = 0; c < 4; c++) ctx.fillRect(x + c * 21, base - 144, 14, 16);
      trait(ctx, g => { g.moveTo(x, base - 130); g.lineTo(x, height); }, 'rgba(201, 155, 108, 0.26)', 1.4);
      glow(ctx, x + 39, base - 86, 22, '#f0be7d', '44');
      ctx.fillStyle = 'rgba(240, 190, 125, 0.38)';
      ctx.beginPath();
      ctx.moveTo(x + 29, base - 72); ctx.lineTo(x + 29, base - 95);
      ctx.quadraticCurveTo(x + 39, base - 109, x + 49, base - 95); ctx.lineTo(x + 49, base - 72);
      ctx.closePath(); ctx.fill();
    }
  } else if (theme === 'encre') {
    for (let i = 0; i < 10; i++) {
      const y = 30 + i * 28 - oy * 0.2;
      const drift = (time * (4 + i * 0.6) + i * 47) % (width + 140) - 70;
      trait(ctx, g => { g.moveTo(drift - 65, y); g.lineTo(drift + 55 + hash(i) * 85, y); }, 'rgba(211, 178, 240, 0.22)', 1.4);
      label(ctx, ['A', 'n', 'a', 'ï', 's', '·', '—', '¨', '✦', 'I'][i], drift + 16, y - 6, 12 + hash(i) * 5, 'rgba(225, 200, 248, 0.38)');
    }
  }
}

function drawBackground(ctx, theme, camera, width, height, oy, time) {
  const pal = PALETTES[theme] || PALETTES.jardin;

  const sky = ctx.createLinearGradient(0, -oy, 0, height);
  sky.addColorStop(0, pal[0]);
  sky.addColorStop(0.54, pal[1]);
  sky.addColorStop(1, pal[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(-30, -oy - 20, width + 60, height + oy + 50);

  for (let i = 0; i < 64; i++) {
    const wx = i * 43 + hash(i + 73) * 26;
    const sx = ((wx - camera * 0.08) % (width + 120) + width + 120) % (width + 120) - 40;
    const sy = 16 + hash(i + 181) * Math.max(90, height * 0.5) - oy * 0.28;
    const twinkle = 0.35 + 0.65 * Math.sin(time * (1.2 + hash(i) * 2.2) + i * 2.7);
    const r = 0.8 + hash(i + 91) * 1.4;
    ctx.globalAlpha = twinkle * (0.35 + hash(i + 9) * 0.55);
    ellipse(ctx, sx, sy, r, r, i % 7 === 0 ? '#fff4d6' : pal[3], null);
    if (i % 13 === 0) {
      trait(ctx, g => {
        g.moveTo(sx - 4, sy); g.lineTo(sx + 4, sy);
        g.moveTo(sx, sy - 4); g.lineTo(sx, sy + 4);
      }, '#fff7e6', 0.7);
    }
  }
  ctx.globalAlpha = 1;

  // True luminous crescent moon
  const moonX = width * 0.76 - (camera * 0.02) % 40;
  const moonY = 74 - oy * 0.22;
  glow(ctx, moonX - 4, moonY + 2, 102, pal[3], '42');
  glow(ctx, moonX - 3, moonY + 2, 50, '#fff6df', '66');
  ctx.save();
  ctx.translate(moonX, moonY);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0.24 * Math.PI, 1.76 * Math.PI, false);
  ctx.quadraticCurveTo(-5, 0, 22 * Math.cos(0.24 * Math.PI), 22 * Math.sin(0.24 * Math.PI));
  ctx.closePath();
  const moonGrad = ctx.createRadialGradient(-10, -4, 2, -2, 0, 24);
  moonGrad.addColorStop(0, '#fffdf5');
  moonGrad.addColorStop(0.6, '#f2ead9');
  moonGrad.addColorStop(1, '#c8d6dc');
  ctx.fillStyle = moonGrad;
  ctx.fill();
  ctx.restore();

  // Feathery radial mist clouds
  for (let i = 0; i < 4; i++) {
    const cx = ((time * (3.5 + i * 1.1) + i * 175 - camera * 0.06) % (width + 280) + width + 280) % (width + 280) - 140;
    const cy = 62 + i * 40 - oy * 0.18;
    const rx = 98 + i * 18;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.18);
    const cg = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    cg.addColorStop(0, hexAlpha(pal[3], '24'));
    cg.addColorStop(0.55, hexAlpha(pal[3], '0e'));
    cg.addColorStop(1, hexAlpha(pal[3], '00'));
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const base = height - 118;
  ctx.beginPath();
  ctx.moveTo(-40, height + 30);
  for (let x = -40; x <= width + 80; x += 64) {
    const wx = x + camera * 0.13;
    const h = 70 + Math.sin(wx * 0.0085) * 34 + Math.cos(wx * 0.021) * 18;
    ctx.lineTo(x, base - h);
  }
  ctx.lineTo(width + 80, height + 30);
  ctx.closePath();
  ctx.fillStyle = hexAlpha(pal[2], '99');
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-40, height + 30);
  for (let x = -40; x <= width + 80; x += 52) {
    const wx = x + camera * 0.22;
    const h = 42 + Math.sin(wx * 0.011 + 1.4) * 26 + Math.cos(wx * 0.028) * 12;
    ctx.lineTo(x, base - h + 24);
  }
  ctx.lineTo(width + 80, height + 30);
  ctx.closePath();
  ctx.fillStyle = hexAlpha(pal[1], 'dd');
  ctx.fill();

  drawThemeDetails(ctx, theme, camera, width, height, oy, time);

  const mist = ctx.createLinearGradient(0, height - 170, 0, height);
  mist.addColorStop(0, hexAlpha(pal[3], '00'));
  mist.addColorStop(0.7, hexAlpha(pal[3], '16'));
  mist.addColorStop(1, hexAlpha(pal[0], '88'));
  ctx.fillStyle = mist;
  ctx.fillRect(-20, height - 170, width + 40, 190);

  for (let i = 0; i < 14; i++) {
    const px = ((i * 71 + time * (7 + i * 0.7) - camera * 0.35) % (width + 80) + width + 80) % (width + 80) - 40;
    const py = 50 + (hash(i + 201) * (height - 90)) + Math.sin(time * 1.4 + i) * 12;
    const a = 0.18 + 0.28 * Math.sin(time * 2.1 + i * 1.7);
    ctx.globalAlpha = a;
    ellipse(ctx, px, py, i % 3 === 0 ? 1.8 : 1.1, i % 3 === 0 ? 1.8 : 1.1, i % 2 === 0 ? OR : pal[3], null);
  }
  ctx.globalAlpha = 1;
}

/* ---------- Éléments interactifs spéciaux ---------- */
function drawMurEncre(ctx, x, y, w, h, time, near = false) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#141022'); g.addColorStop(1, '#07060d');
  roundedRect(ctx, x, y, w, h, 3);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = near ? '#d6b6f5' : '#8b7ca8';
  ctx.lineWidth = near ? 2.4 : 2;
  ctx.stroke();
  trait(ctx, c => {
    c.moveTo(x + 8, y + 10); c.lineTo(x + w * 0.55, y + h * 0.38); c.lineTo(x + w * 0.28, y + h * 0.64);
    c.moveTo(x + w - 7, y + 14); c.lineTo(x + w * 0.55, y + h * 0.38); c.lineTo(x + w - 8, y + h - 12);
  }, near ? '#ead8ff' : '#c2b0e0', 1.4);
  glow(ctx, x + w / 2, y + h / 2, near ? 34 : 24, '#c9a8e8', near ? '88' : '55');
  label(ctx, '🐯', x + w / 2, y + h / 2 + Math.sin(time * 3) * 2.2, 14, '#f0e3fb');
  if (near) drawKeyPrompt(ctx, x + w / 2, y - 16, 'T', '#d6b6f5', time);
}

function drawSocle(ctx, x, y, acc, actif, time, near = false) {
  roundedRect(ctx, x, y + 18, 32, 14, 3);
  ctx.fillStyle = actif ? '#28424a' : '#241e30';
  ctx.fill();
  ctx.strokeStyle = actif ? '#9de2d4' : near ? OR : '#9c8ba8';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (!actif) {
    glow(ctx, x + 16, y + 8, (near ? 28 : 20) + Math.sin(time * 4) * 3, OR, near ? '99' : '77');
    label(ctx, acc, x + 16, y + 8, 20, '#fff2cc');
  } else {
    glow(ctx, x + 16, y + 11, 16, '#8dd6bc', '66');
    label(ctx, '✧', x + 16, y + 11, 13, '#c8f5e6');
  }
}

function drawPage(ctx, x, y, idx, time) {
  const bob = Math.sin(time * 3 + idx) * 3.5;
  glow(ctx, x, y + bob, 24, '#f2deb3', '77');
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(time * 1.8 + idx) * 0.06);
  roundedRect(ctx, -10.5, -11.5, 21, 23, 2);
  ctx.fillStyle = '#f6eedb'; ctx.fill();
  trait(ctx, g => { g.rect(-10.5, -11.5, 21, 23); g.moveTo(0, -11.5); g.lineTo(0, 11.5); }, '#2e2433', 1.4);
  label(ctx, ['I', 'II', 'III', 'IV', 'V'][idx] || 'I', 0, 0, 10, '#2e2433');
  ctx.restore();
}

function drawAllyTiger(ctx, x, foot, dir, time, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha * 0.96;
  glow(ctx, x, foot - 30, 74, '#ffefc4', '88');
  glow(ctx, x, foot - 24, 46, '#9ce2ee', '44');
  // Floating spirit ink wisps orbiting the summoned tiger
  for (let i = 0; i < 4; i++) {
    const a = time * 2.8 + i * (Math.PI / 2);
    ellipse(ctx, x + Math.cos(a) * 34, foot - 28 + Math.sin(a * 1.5) * 14, 2.2, 2.2, '#fff5d4', null);
  }
  drawTiger(ctx, x, foot, dir, time, 'idle', 1.12);
  ctx.restore();
}

function drawExitPortal(ctx, ex, unlocked, time) {
  const pulse = 1 + Math.sin(time * 3) * 0.08;
  glow(ctx, ex + 24, 282, (unlocked ? 60 : 34) * pulse, unlocked ? OR : '#7f91a8', unlocked ? '99' : '44');

  ctx.beginPath();
  ctx.moveTo(ex - 4, 320); ctx.lineTo(ex - 4, 256);
  ctx.quadraticCurveTo(ex + 24, 216, ex + 52, 256); ctx.lineTo(ex + 52, 320);
  ctx.closePath();
  const portalBg = ctx.createLinearGradient(ex, 228, ex, 320);
  if (unlocked) {
    portalBg.addColorStop(0, '#ffefc4');
    portalBg.addColorStop(0.55, 'rgba(166, 227, 234, 0.45)');
    portalBg.addColorStop(1, 'rgba(20, 30, 48, 0.85)');
  } else {
    portalBg.addColorStop(0, 'rgba(22, 27, 42, 0.92)');
    portalBg.addColorStop(1, 'rgba(10, 13, 22, 0.95)');
  }
  ctx.fillStyle = portalBg; ctx.fill();

  trait(ctx, g => {
    g.moveTo(ex - 2, 320); g.lineTo(ex - 2, 256);
    g.quadraticCurveTo(ex + 24, 218, ex + 50, 256); g.lineTo(ex + 50, 320);
  }, unlocked ? OR : '#9ba6b8', 3.4);

  label(ctx, '¨', ex + 24, 268 + Math.sin(time * 2.5) * 3, 24, unlocked ? '#fff4cc' : '#8590a3');
}

/* ---------- Classe Rendu2D ---------- */
export class Rendu2D {
  dessinerJeu(ctx, { L, P, cam, temps, largeur, hauteur, oy, arme = 'craie', skin = 'anais', atkProgress = 0, atkDirection = 'devant', ondes = [] }) {
    const theme = L.d.theme;
    drawBackground(ctx, theme, cam, largeur, hauteur, oy, temps);

    ctx.fillStyle = '#06080f';
    ctx.fillRect(-cam - 40, 320, L.d.long * 32 + 160, Math.max(200, hauteur));

    L.sols.forEach(s => drawPlatform(ctx, s.x - cam, s.y, s.w, 120, theme));
    L.plats.forEach(p => {
      const shake = p.secoué > 0 && p.t < 0.55 ? Math.sin(temps * 55) * 2 : 0;
      drawPlatform(ctx, p.x - cam + shake, p.y, p.w, p.h, theme, Boolean(p.g));
    });

    (L.murs || []).forEach(m => {
      if (m.brise) return;
      const near = Math.hypot(P.x + P.w / 2 - (m.x + m.w / 2), P.y + P.h / 2 - (m.y + m.h / 2)) < 98;
      drawMurEncre(ctx, m.x - cam, m.y, m.w, m.h, temps, near);
    });
    (L.socles || []).forEach(s => {
      const near = Math.hypot(P.x + P.w / 2 - (s.x + 16), P.y + P.h / 2 - (s.y + 16)) < 68;
      drawSocle(ctx, s.x - cam, s.y, s.acc, s.actif, temps, near);
    });

    L.portes.forEach(o => {
      if (o.actif) return;
      drawPlatform(ctx, o.x - cam, 320 - o.h, 14, o.h, theme);
      glow(ctx, o.x - cam + 7, 320 - o.h / 2, 16, '#c9b3e6', '55');
      label(ctx, '✧', o.x - cam + 7, 320 - o.h / 2, 12, '#efe5fa');
    });

    L.leviers.forEach(v => {
      const vx = v.x - cam;
      ctx.save(); ctx.translate(vx, v.y);
      ellipse(ctx, 0, 5, 8, 5, v.actif ? '#6dc4b6' : '#5e4f68', ENCRE, 1.5);
      trait(ctx, g => { g.moveTo(0, 3); g.lineTo(v.actif ? 6 : -5, -11); }, '#e8e4dc', 2.6);
      glow(ctx, v.actif ? 6 : -5, -11, 11, v.actif ? '#8dd6bc' : '#e99aa6', '77');
      ellipse(ctx, v.actif ? 6 : -5, -11, 3.2, 3.2, v.actif ? '#b8f2df' : '#f0aeb6', ENCRE, 1);
      ctx.restore();
    });

    L.lanternes.forEach(a => {
      const x = a.x - cam, y = a.y;
      const nearUnlit = !a.allume && !P.allume && Math.hypot(P.x + 9 - a.x, P.y + 19 - a.y) < 64;
      trait(ctx, g => { g.moveTo(x, y + 13); g.lineTo(x, y + 30); }, '#9da6b5', 2);
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 3); ctx.lineTo(x - 6.5, y - 9); ctx.lineTo(x + 6.5, y - 9); ctx.lineTo(x + 8, y + 3);
      ctx.closePath();
      ctx.fillStyle = a.allume ? '#3f3524' : '#242938'; ctx.fill();
      ctx.strokeStyle = a.allume ? OR : nearUnlit ? '#ffe89e' : '#b8c0cd'; ctx.lineWidth = 1.5; ctx.stroke();
      if (a.allume) {
        glow(ctx, x, y - 3, 36 + Math.sin(temps * 5) * 4, '#ffd982', '99');
        ellipse(ctx, x, y - 3, 3.2, 5.2, '#fff5cc', null);
      } else if (nearUnlit) {
        drawKeyPrompt(ctx, x, y - 24, 'L', '#ffe494', temps);
      }
    });

    L.drapeaux.forEach(f => {
      const fx = f.x - cam;
      const flutter = Math.sin(temps * 4.5 + f.x) * 2.5;
      trait(ctx, g => { g.moveTo(fx, 320); g.lineTo(fx, 276); }, '#e5dfd3', 2.2);
      ctx.beginPath();
      ctx.moveTo(fx, 277); ctx.quadraticCurveTo(fx + 10, 280 + flutter, fx + 22, 285 + flutter); ctx.lineTo(fx, 294);
      ctx.closePath();
      ctx.fillStyle = f.pris ? OR : '#7c6f88'; ctx.fill();
      ctx.strokeStyle = ENCRE; ctx.lineWidth = 1.4; ctx.stroke();
      if (f.pris) glow(ctx, fx + 6, 285, 24, OR, '77');
    });

    L.d.pics.forEach(([x, w]) => {
      for (let i = 0; i < w; i++) {
        const px = x * 32 + i * 32 - cam;
        const sg = ctx.createLinearGradient(px, 296, px + 32, 320);
        sg.addColorStop(0, '#e8e5df'); sg.addColorStop(0.5, '#9ea5b2'); sg.addColorStop(1, '#585f6e');
        ctx.beginPath(); ctx.moveTo(px + 2, 320); ctx.lineTo(px + 16, 296); ctx.lineTo(px + 30, 320); ctx.closePath();
        ctx.fillStyle = sg; ctx.fill(); ctx.strokeStyle = '#12151f'; ctx.lineWidth = 1.8; ctx.stroke();
      }
    });

    L.d.scies.forEach(([x, y, range], i) => {
      const sx = x * 32 + Math.sin(temps * (1.6 + i * 0.2)) * range - cam;
      const sy = y * 32 + 16;
      glow(ctx, sx, sy, 22, '#e99aa6', '33');
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(temps * 5);
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, r = k % 2 ? 12.5 : 19.5;
        k ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fillStyle = '#d3d5da'; ctx.fill(); ctx.strokeStyle = '#1d202d'; ctx.lineWidth = 1.8; ctx.stroke();
      ellipse(ctx, 0, 0, 5.5, 5.5, '#2b2e3d', '#f5efe2', 1.2);
      ctx.restore();
    });

    L.d.feux.forEach((x, i) => {
      const on = (temps + i * 0.7) % 3 < 1.2;
      if (!on) return;
      const fx = x * 32 + 16 - cam;
      const sway = Math.sin(temps * 18 + i) * 3;
      glow(ctx, fx, 290, 38, '#f0a67c', '77');
      ctx.beginPath(); ctx.moveTo(fx - 11, 320); ctx.quadraticCurveTo(fx - 8, 294, fx + sway, 278); ctx.quadraticCurveTo(fx + 9, 296, fx + 11, 320); ctx.closePath();
      ctx.fillStyle = '#df8578'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - 6, 320); ctx.quadraticCurveTo(fx - 3, 299, fx + sway * 0.6, 289); ctx.quadraticCurveTo(fx + 4, 300, fx + 6, 320); ctx.closePath();
      ctx.fillStyle = '#f8d18a'; ctx.fill();
      ellipse(ctx, fx + sway * 0.2, 310, 2.2, 5.5, '#fff7dc', null);
    });

    L.chutes.forEach(c => {
      if (c.etat === 3) return;
      const cx = c.x + 16 - cam + (c.etat === 1 ? Math.sin(temps * 60) * 2 : 0);
      const cy = c.y + 17;
      ctx.beginPath(); ctx.moveTo(cx - 13, cy - 14); ctx.lineTo(cx + 13, cy - 14); ctx.lineTo(cx + 9, cy + 12); ctx.lineTo(cx - 9, cy + 12); ctx.closePath();
      ctx.fillStyle = '#9aa4b2'; ctx.fill(); ctx.strokeStyle = '#181c28'; ctx.lineWidth = 2; ctx.stroke();
      trait(ctx, g => { g.moveTo(cx - 8, cy - 8); g.lineTo(cx + 8, cy + 6); g.moveTo(cx + 7, cy - 8); g.lineTo(cx - 6, cy + 5); }, '#4e5563', 1.4);
    });

    L.dards.forEach(a => {
      const x = a.x - cam, y = a.y;
      trait(ctx, g => {
        g.moveTo(x, y - 13); g.lineTo(x, y + 13);
        g.moveTo(x - 6, y - 9); g.lineTo(x - 6, y + 9);
        g.moveTo(x + 6, y - 9); g.lineTo(x + 6, y + 9);
      }, '#9ba5b5', 2);
      a.bal.forEach(q => {
        trait(ctx, g => { g.moveTo(q.x - cam - 8, q.y); g.lineTo(q.x - cam + 8, q.y); }, '#f5efe2', 2);
        ellipse(ctx, q.x - cam + (q.vx > 0 ? 8 : -8), q.y, 2.2, 2.2, OR, null);
      });
    });

    L.objets.forEach(o => { if (!o.pris) drawItem(ctx, { ...o, x: o.x - cam }, temps); });

    // Expanding interactive shockwave rings (stomp, tiger summon, boss hit, weapon burst)
    for (const ring of ondes) {
      const p = 1 - ring.v / ring.maxV;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.85);
      ctx.beginPath();
      ctx.arc(ring.x - cam, ring.y, ring.r0 + p * ring.r1, 0, Math.PI * 2);
      ctx.strokeStyle = ring.col;
      ctx.lineWidth = Math.max(1, (1 - p) * ring.w);
      ctx.stroke();
      ctx.restore();
    }

    const cible = L.objets.find(o => o.k === 't' && !o.pris) || L.objets.find(o => o.k === 'etoile' && !o.pris);
    const dirPap = cible ? Math.sign(cible.x - P.x) || 1 : 1;
    drawButterfly(ctx, P.x - cam + P.w / 2 + dirPap * 26, P.y - 12 + Math.sin(temps * 5) * 5, temps, 0.88);
    drawFirefly(ctx, P.x - cam + P.w / 2 - P.dir * 20, P.y + 14 + Math.sin(temps * 4) * 3, temps, P.allume);

    L.ennemis.forEach(e => { if (!e.mort) drawBug(ctx, e.x - cam + 22, e.y + 22, temps + e.phase, e.mot); });
    if (L.boss && !L.boss.mort && L.boss.actif && !(L.boss.blesse > 0 && Math.floor(temps * 14) % 2)) {
      drawBoss(ctx, L.boss, temps, P.x < L.boss.x + L.boss.w / 2 ? -1 : 1, cam);
    }

    if (!L.boss) {
      drawExitPortal(ctx, (L.d.long - 2) * 32 - cam, L.trema >= L.total, temps);
    }

    if (L.tigreT > 0) {
      const alpha = Math.min(1, L.tigreT / 0.35);
      drawAllyTiger(ctx, P.x - cam + P.w / 2 - P.dir * 34, P.y + P.h, P.dir, temps, alpha);
    }

    const girlOpts = {
      vx: P.vx, vy: P.vy, arme, atkProgress, atkDirection, skin,
      squash: (P.atterri > 0 ? P.atterri / 0.14 : 0) + (P.squash || 0),
      tilt: P.tilt || 0, flash: P.flash || 0,
      lit: P.allume, lowHp: P.pv / P.pvmax < 0.35, lookY: P.vy * 0.2
    };

    P.images.forEach(im => {
      ctx.globalAlpha = im.v * 1.9;
      drawGirl(ctx, im.x - cam + P.w / 2, im.y + P.h, im.dir, temps, 'dash', 0.94, { arme, skin });
    });
    ctx.globalAlpha = 1;

    if (!(P.inv > 0 && Math.floor(temps * 16) % 2)) {
      const action = P.dash > 0 ? 'dash' : !P.sol ? (P.vy > 40 ? 'fall' : 'jump') : Math.abs(P.vx) > 25 ? 'run' : 'idle';
      drawGirl(ctx, P.x - cam + P.w / 2, P.y + P.h, P.dir, temps, action, 1, girlOpts);
    }

    L.proj.forEach(q => label(ctx, q.m, q.x - cam, q.y + 5, q.gardien ? 19 : q.onde ? 22 : q.arme ? 19 : 15, q.arme ? OR : q.gardien || q.onde ? '#e6c5ec' : IVOIRE));
  }

  dessinerCine(ctx, { stage, scT, temps, largeur, hauteur, oy }) {
    const TOME2_THEMES = {
      suite: 'jardin', corbeau: 'encre', pacte: 'repaire', appel: 'jardin',
      'fin-acte1': 'bibliotheque', 'fin-acte2': 'repaire', effaceur: 'encre',
      nom: 'encre', cliffhanger: 'encre', noel: 'jardin'
    };
    const theme = TOME2_THEMES[stage] || 'jardin';
    drawBackground(ctx, theme, 0, largeur, hauteur, oy, temps);
    drawPlatform(ctx, -10, 320, largeur + 20, 140, theme);

    const x = largeur / 2;
    if (TOME2_THEMES[stage]) {
      const hx = x - Math.min(72, largeur * 0.18);
      const tx = x + Math.min(72, largeur * 0.18);
      drawGirl(ctx, hx, 320, 1, temps, 'idle', 1.24, { lit: true });
      if (!['corbeau', 'effaceur', 'cliffhanger'].includes(stage)) {
        drawTiger(ctx, tx, 320, -1, temps, stage === 'noel' ? 'sonne' : 'idle', 1.32);
      }
      if (stage !== 'cliffhanger') {
        drawButterfly(ctx, hx + 30, 232 + Math.sin(temps * 3) * 6, temps, 1);
        drawFirefly(ctx, hx - 22, 254 + Math.sin(temps * 4) * 3, temps, true);
      }
      return;
    }

    const offset = Math.min(160, largeur * 0.31);
    const floor = 320;
    const board = ['ecrit', 'rire', 'fuite', 'corrige'].includes(stage);
    if (board) {
      const scale = Math.min(1, (largeur - 32) / 330);
      const w = 330 * scale, h = 124 * scale, y = 58 * scale;
      roundedRect(ctx, x - w / 2 - 4, y - 4, w + 8, h + 8, 5);
      ctx.fillStyle = '#090b12'; ctx.fill();
      ctx.strokeStyle = 'rgba(236, 201, 120, 0.5)'; ctx.lineWidth = 2 * scale; ctx.stroke();
    }

    const intro = ['excuse', 'corrige', 'victoire'].indexOf(stage) < 0;
    if (stage === 'calme') {
      drawGirl(ctx, x - 4, floor, 1, temps, 'idle', 1.24, { lit: true });
      drawButterfly(ctx, x + 28, floor - 86 + Math.sin(temps * 3) * 7, temps, 0.96);
    } else if (intro) {
      const heroineX = x - offset;
      let tigerX = x + Math.min(1.55 * 48, offset * 0.92);
      if (stage === 'fuite') tigerX += scT * 125;
      drawGirl(ctx, stage === 'heros' ? Math.min(x - 18, heroineX + scT * 52) : heroineX, floor, 1, temps, stage === 'heros' ? 'run' : 'idle', 1.24, { lit: true, vx: stage === 'heros' ? 140 : 0 });
      if (stage !== 'calme' && stage !== 'heros') {
        drawTiger(ctx, tigerX, floor, stage === 'fuite' ? 1 : -1, temps, stage === 'fuite' ? 'charge' : stage, 1.32);
      }
      if (stage === 'heros') drawTiger(ctx, x + 58, floor, -1, temps, 'idle', 1.12);
      drawButterfly(ctx, heroineX + 29, floor - 91 + Math.sin(temps * 3) * 8, temps, 1);
      drawFirefly(ctx, heroineX - 20, floor - 66 + Math.sin(temps * 4) * 3, temps, true);
    } else {
      const hx = x - offset * 0.45;
      drawGirl(ctx, hx, floor, 1, temps, 'idle', 1.3, { lit: true });
      drawTiger(ctx, x + offset * 0.42, floor, -1, temps, stage === 'victoire' ? 'sonne' : 'idle', 1.42);
      drawButterfly(ctx, hx + 30, floor - 86 + Math.sin(temps * 3) * 6, temps, 1);
      drawFirefly(ctx, hx - 22, floor - 64 + Math.sin(temps * 4) * 3, temps, true);
    }
  }

  dessinerMenu(ctx, { largeur, hauteur, oy, temps, ptrX = 0, ptrY = 0, arme = 'craie', skin = 'anais' }) {
    drawBackground(ctx, 'jardin', temps * 4 + ptrX * 22, largeur, hauteur, oy, temps);

    const x = largeur / 2;
    drawWeepingTree(ctx, Math.max(26, largeur * 0.1), 324, 138, 'rgba(8, 12, 22, 0.92)', Math.sin(temps * 0.7) * 5 + ptrX * 4);
    drawWeepingTree(ctx, Math.min(largeur - 26, largeur * 0.9), 324, 126, 'rgba(8, 12, 22, 0.92)', Math.cos(temps * 0.65) * 4.5 + ptrX * 3);

    drawPlatform(ctx, -12, 320, largeur + 24, 140, 'jardin');

    glow(ctx, x, 272, 136, '#a6e3ea', '44');
    glow(ctx, x - 44, 286, 62, OR, '33');

    for (let i = 0; i < 4; i++) {
      const tx = x + (i < 2 ? -1 : 1) * (95 + (i % 2) * 52) - ptrX * 10;
      const ty = 152 + (i % 2) * 58 + Math.sin(temps * 1.4 + i * 1.8) * 10 - ptrY * 6;
      ctx.globalAlpha = 0.28 + 0.22 * Math.sin(temps * 1.8 + i);
      label(ctx, '¨', tx, ty, 24, OR);
    }
    ctx.globalAlpha = 1;

    drawGirl(ctx, x - 48, 320, 1, temps, 'idle', 1.38, { lit: true, arme, skin, lookY: ptrY * 8 });
    drawTiger(ctx, x + 48, 320, -1, temps, 'idle', 1.36);
    drawButterfly(ctx, x - 8 + ptrX * 42, 224 + Math.sin(temps * 2.1) * 9 + ptrY * 22, temps, 1.08);
    drawFirefly(ctx, x - 82 - ptrX * 14, 248 + Math.sin(temps * 3.1) * 5 + ptrY * 12, temps, true);
  }

  dessinerTigreFinal(ctx, { largeur, hauteur, temps }) {
    ctx.clearRect(0, 0, largeur, hauteur);
    glow(ctx, largeur / 2, hauteur * 0.56, Math.min(largeur, hauteur) * 0.65, '#ffefc4', '66');
    const scale = Math.min(1.3, largeur / 108, hauteur / 74);
    drawTiger(ctx, largeur / 2, hauteur - 5, -1, temps, 'idle', scale);
  }
}

// Rendu Vignette Shader
export function dessinerVignette(ctx, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  let grad = ctx.createRadialGradient(w/2, h/2, Math.min(w, h) * 0.4, w/2, h/2, Math.max(w, h) * 0.8);
  grad.addColorStop(0, "rgba(0, 0, 0, 0)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0.65)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

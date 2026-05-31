/* ===== BEAGLE ADVENTURE — GAME.JS ===== */
'use strict';

// ═══════════════════════════════════════════════
//  AUDIO ENGINE
// ═══════════════════════════════════════════════
const Audio = (() => {
  let ctx = null;
  const init = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  };
  const play = (type) => {
    init();
    const now = ctx.currentTime;
    const g = ctx.createGain();
    g.connect(ctx.destination);
    const osc = ctx.createOscillator();
    osc.connect(g);
    switch (type) {
      case 'collect':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(900, now + 0.1);
        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.25);
        break;
      case 'sparkle':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(1800, now + 0.06);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now); osc.stop(now + 0.12);
        break;
      case 'bark':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
        g.gain.setValueAtTime(0.25, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 800;
        osc.connect(filter); filter.connect(g);
        osc.start(now); osc.stop(now + 0.2);
        break;
      case 'victory':
        [0,4,7,12].forEach((note, i) => {
          const o = ctx.createOscillator();
          const gn = ctx.createGain();
          o.connect(gn); gn.connect(ctx.destination);
          o.type = 'sine';
          o.frequency.value = 440 * Math.pow(2, note/12);
          gn.gain.setValueAtTime(0, now + i*0.12);
          gn.gain.linearRampToValueAtTime(0.2, now + i*0.12 + 0.05);
          gn.gain.exponentialRampToValueAtTime(0.001, now + i*0.12 + 0.4);
          o.start(now + i*0.12); o.stop(now + i*0.12 + 0.4);
        });
        break;
      case 'boss':
        osc.type = 'square';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.3);
        g.gain.setValueAtTime(0.3, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now); osc.stop(now + 0.4);
        break;
      case 'dance':
        [0,4,7,4,0].forEach((note, i) => {
          const o = ctx.createOscillator();
          const gn = ctx.createGain();
          o.connect(gn); gn.connect(ctx.destination);
          o.type = 'triangle';
          o.frequency.value = 523 * Math.pow(2, note/12);
          gn.gain.setValueAtTime(0.15, now + i*0.08);
          gn.gain.exponentialRampToValueAtTime(0.001, now + i*0.08 + 0.1);
          o.start(now + i*0.08); o.stop(now + i*0.08 + 0.1);
        });
        break;
      case 'candle':
        [0,7,12].forEach((note, i) => {
          const o = ctx.createOscillator();
          const gn = ctx.createGain();
          o.connect(gn); gn.connect(ctx.destination);
          o.type = 'sine';
          o.frequency.value = 440 * Math.pow(2, note/12);
          gn.gain.setValueAtTime(0.18, now + i*0.15);
          gn.gain.exponentialRampToValueAtTime(0.001, now + i*0.15 + 0.5);
          o.start(now + i*0.15); o.stop(now + i*0.15 + 0.5);
        });
        break;
    }
  };
  return { play, init };
})();

// ═══════════════════════════════════════════════
//  SAVE SYSTEM
// ═══════════════════════════════════════════════
const Save = {
  key: 'beagle_adventure_v2',
  load() {
    try { return JSON.parse(localStorage.getItem(this.key)) || this.defaults(); }
    catch { return this.defaults(); }
  },
  save(data) { localStorage.setItem(this.key, JSON.stringify(data)); },
  defaults() { return { completed: [], cosmetics: [], goldenBeagle: false, moonClicks: 0 }; },
  reset() { localStorage.removeItem(this.key); }
};

// ═══════════════════════════════════════════════
//  PARTICLE SYSTEM
// ═══════════════════════════════════════════════
class Particle {
  constructor(x, y, opts = {}) {
    this.x = x; this.y = y;
    this.vx = (Math.random() - 0.5) * (opts.spread || 4);
    this.vy = (Math.random() - 0.5) * (opts.spread || 4) - (opts.rise || 2);
    this.life = opts.life || 60;
    this.maxLife = this.life;
    this.size = opts.size || (Math.random() * 6 + 3);
    this.color = opts.color || `hsl(${Math.random()*60+300}, 90%, 70%)`;
    this.type = opts.type || 'circle';
    this.emoji = opts.emoji || null;
    this.gravity = opts.gravity || 0.05;
    this.alpha = 1;
  }
  update() {
    this.x += this.vx; this.y += this.vy;
    this.vy += this.gravity;
    this.life--;
    this.alpha = this.life / this.maxLife;
    this.vx *= 0.98;
  }
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    if (this.emoji) {
      ctx.font = `${this.size * 2}px serif`;
      ctx.textAlign = 'center';
      ctx.fillText(this.emoji, this.x, this.y);
    } else if (this.type === 'star') {
      ctx.fillStyle = this.color;
      drawStar(ctx, this.x, this.y, 5, this.size, this.size/2);
    } else {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * this.alpha, 0, Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
  get dead() { return this.life <= 0; }
}

function drawStar(ctx, cx, cy, spikes, outer, inner) {
  let rot = Math.PI/2*3, step = Math.PI/spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outer);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outer, cy + Math.sin(rot) * outer);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * inner, cy + Math.sin(rot) * inner);
    rot += step;
  }
  ctx.closePath(); ctx.fill();
}

// ═══════════════════════════════════════════════
//  BEAGLE RENDERER
// ═══════════════════════════════════════════════
function drawBeagle(ctx, x, y, scale, opts = {}) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);

  const golden = opts.golden || false;
  const dir = opts.dir || 1; // 1=right, -1=left
  if (dir === -1) ctx.scale(-1, 1);

  const t = opts.time || 0;
  const walk = opts.walking ? Math.sin(t * 0.18) * 3 * s : 0;
  const bounce = Math.sin(t * 0.08) * 1.5 * s;

  // Body color
  const bodyColor = golden ? '#FFD700' : '#D2A679';
  const bellyColor = golden ? '#FFE878' : '#F5E6D0';
  const spotColor = golden ? '#C8A000' : '#4A2800';

  // Shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(0, 16*s + bounce, 14*s, 5*s, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // Tail
  const tailWag = Math.sin(t * 0.15) * 25;
  ctx.save();
  ctx.translate(-12*s, -8*s + bounce);
  ctx.rotate((tailWag - 40) * Math.PI/180);
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 4*s, 8*s, 0.3, 0, Math.PI*2);
  ctx.fill();
  // Tail tip white
  ctx.fillStyle = bellyColor;
  ctx.beginPath();
  ctx.arc(0, -7*s, 3*s, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // Back legs
  const legSwing = walk;
  ctx.save();
  ctx.translate(0, bounce);
  // Back-left leg
  ctx.save(); ctx.translate(-6*s, 10*s);
  ctx.rotate(-legSwing * Math.PI/180);
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-3*s, 0, 6*s, 12*s, 3*s);
  ctx.fill();
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.arc(0, 12*s, 3.5*s, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
  // Back-right leg
  ctx.save(); ctx.translate(6*s, 10*s);
  ctx.rotate(legSwing * Math.PI/180);
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-3*s, 0, 6*s, 12*s, 3*s);
  ctx.fill();
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.arc(0, 12*s, 3.5*s, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Body
  ctx.save();
  ctx.translate(0, bounce);
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14*s, 11*s, 0, 0, Math.PI*2);
  ctx.fill();

  // Belly patch
  ctx.fillStyle = bellyColor;
  ctx.beginPath();
  ctx.ellipse(0, 2*s, 8*s, 7*s, 0, 0, Math.PI*2);
  ctx.fill();

  // Saddle spot
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.ellipse(2*s, -3*s, 7*s, 5*s, -0.2, 0, Math.PI*2);
  ctx.fill();

  // Front legs
  ctx.save(); ctx.translate(-7*s, 8*s);
  ctx.rotate(legSwing * Math.PI/180);
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-3*s, 0, 6*s, 12*s, 3*s);
  ctx.fill();
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.arc(0, 12*s, 3.5*s, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  ctx.save(); ctx.translate(7*s, 8*s);
  ctx.rotate(-legSwing * Math.PI/180);
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-3*s, 0, 6*s, 12*s, 3*s);
  ctx.fill();
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.arc(0, 12*s, 3.5*s, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // ---- HEAD ----
  const headBob = Math.sin(t * 0.08) * 1.5 * s;
  ctx.save();
  ctx.translate(0, -10*s + bounce + headBob);

  // Head
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(0, 0, 12*s, 0, Math.PI*2);
  ctx.fill();

  // Face spot
  ctx.fillStyle = bellyColor;
  ctx.beginPath();
  ctx.ellipse(0, 2*s, 7*s, 6*s, 0, 0, Math.PI*2);
  ctx.fill();

  // Top head spot
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.ellipse(2*s, -5*s, 6*s, 4*s, 0.3, 0, Math.PI*2);
  ctx.fill();

  // Ears (floppy)
  const earDangle = Math.sin(t * 0.08) * 3;
  // Left ear
  ctx.save();
  ctx.translate(-10*s, -4*s);
  ctx.rotate((-20 + earDangle) * Math.PI/180);
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.ellipse(-3*s, 8*s, 6*s, 11*s, -0.2, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = '#8B4000';
  ctx.beginPath();
  ctx.ellipse(-3*s, 8*s, 4*s, 9*s, -0.2, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
  // Right ear
  ctx.save();
  ctx.translate(10*s, -4*s);
  ctx.rotate((20 - earDangle) * Math.PI/180);
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.ellipse(3*s, 8*s, 6*s, 11*s, 0.2, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = '#8B4000';
  ctx.beginPath();
  ctx.ellipse(3*s, 8*s, 4*s, 9*s, 0.2, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // Eyes
  const blinkCycle = Math.floor(t / 90) % 2 === 0 && (t % 90) < 5;
  ctx.fillStyle = '#2A1500';
  if (!blinkCycle) {
    // Left eye
    ctx.beginPath(); ctx.arc(-4*s, -2*s, 4*s, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'white';
    ctx.beginPath(); ctx.arc(-3*s, -3*s, 1.5*s, 0, Math.PI*2); ctx.fill();
    // Right eye
    ctx.fillStyle = '#2A1500';
    ctx.beginPath(); ctx.arc(4*s, -2*s, 4*s, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'white';
    ctx.beginPath(); ctx.arc(5*s, -3*s, 1.5*s, 0, Math.PI*2); ctx.fill();
  } else {
    // Blink lines
    ctx.strokeStyle = '#2A1500'; ctx.lineWidth = 2*s;
    ctx.beginPath(); ctx.moveTo(-7*s, -2*s); ctx.lineTo(-1*s, -2*s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1*s, -2*s); ctx.lineTo(7*s, -2*s); ctx.stroke();
  }

  // Nose
  ctx.fillStyle = '#FF9999';
  ctx.beginPath();
  ctx.ellipse(0, 4*s, 4*s, 3*s, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = '#CC3366';
  ctx.beginPath();
  ctx.ellipse(-1.5*s, 3*s, 1.5*s, 1*s, 0, 0, Math.PI*2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = '#8B4000'; ctx.lineWidth = 1.5*s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4*s, 7*s); ctx.quadraticCurveTo(0, 10*s, 4*s, 7*s);
  ctx.stroke();

  // ===== COSMETICS =====
  const cosmetics = opts.cosmetics || [];

  // LEGO Crown
  if (cosmetics.includes('crown')) {
    ctx.save();
    ctx.translate(0, -13*s);
    // Crown base
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(-8*s, 0, 16*s, 6*s);
    // Crown points
    ctx.beginPath();
    ctx.moveTo(-8*s, 0); ctx.lineTo(-6*s, -7*s); ctx.lineTo(-2*s, 0);
    ctx.moveTo(-2*s, 0); ctx.lineTo(0, -9*s); ctx.lineTo(2*s, 0);
    ctx.moveTo(2*s, 0); ctx.lineTo(6*s, -7*s); ctx.lineTo(8*s, 0);
    ctx.fillStyle = '#FFD700'; ctx.fill();
    // Crown gems
    ['#FF3366','#33CCFF','#FF6600'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(-4*s + i*4*s, 3*s, 2*s, 0, Math.PI*2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Rainbow scarf
  if (cosmetics.includes('scarf')) {
    ctx.save();
    ctx.translate(0, 8*s);
    const scarfColors = ['#FF3366','#FF6600','#FFCC00','#33CC66','#3399FF','#CC33FF'];
    scarfColors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(0, i*1.2*s, (14-i)*s, 2*s, 0, 0, Math.PI*2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Star glasses
  if (cosmetics.includes('glasses')) {
    ctx.save();
    // Left star
    ctx.fillStyle = 'rgba(255,200,0,0.85)';
    drawStar(ctx, -4*s, -2*s, 5, 5*s, 2*s);
    // Right star
    drawStar(ctx, 4*s, -2*s, 5, 5*s, 2*s);
    // Bridge
    ctx.strokeStyle = '#CC8800'; ctx.lineWidth = 1.5*s;
    ctx.beginPath(); ctx.moveTo(-2*s, -2*s); ctx.lineTo(2*s, -2*s); ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // head
  ctx.restore(); // flip
}

// ═══════════════════════════════════════════════
//  LEVEL DEFINITIONS
// ═══════════════════════════════════════════════
const LEVELS = [
  {
    id: 0, name: 'LEGO Land', icon: '🧱',
    theme: 'lego',
    bgColors: ['#FFF8E1','#FFF3B0','#FFE78A'],
    collectIcon: '🧱', collectName: 'Bricks', collectGoal: 15,
    message: 'HAPPY BIRTHDAY!\n\nYou deserve all the LEGO sets in the worlddd. 🧱✨',
    bossName: 'The Giant Rolling Wheel',
    bossColor: '#E53935',
    reward: { name: 'LEGO Crown 👑', cosmetic: 'crown' },
    bgDraw: drawLegoWorld,
  },
  {
    id: 1, name: 'Art Garden', icon: '🎨',
    theme: 'art',
    bgColors: ['#FFF0F5','#FFE0EA','#FFD0E0'],
    collectIcon: '🎨', collectName: 'Paint Brushes', collectGoal: 10,
    message: 'The world is more interesting because you see it differently. 🎨',
    bossName: 'The Mischievous Paint Blob',
    bossColor: '#AA00FF',
    reward: { name: 'Rainbow Scarf 🌈', cosmetic: 'scarf' },
    bgDraw: drawArtGarden,
  },
  {
    id: 2, name: 'K-Pop City', icon: '💿',
    theme: 'kpop',
    bgColors: ['#1A0030','#2D0060','#0D0025'],
    collectIcon: '💿', collectName: 'Albums', collectGoal: 12,
    message: 'May your playlists always have the perfect song at exactly the right moment. 🎵✨',
    bossName: 'The Chaotic Concert Crowd',
    bossColor: '#FF00AA',
    reward: { name: 'Star Glasses ⭐', cosmetic: 'glasses' },
    bgDraw: drawKpopCity,
  },
  {
    id: 3, name: 'Birthday Sky', icon: '🎂',
    theme: 'sky',
    bgColors: ['#C8E8FF','#D8F0FF','#B8D8FF'],
    collectIcon: '🎂', collectName: 'Candles', collectGoal: 5,
    message: null, // Special — each candle has a message
    bossName: null,
    reward: null,
    bgDraw: drawBirthdaySky,
    candleMessages: [
      'Thanks for always making conversations more fun. 💬',
      'Thanks for putting up with my nonsense. 😅',
      'Thanks for being genuinely kind. 💕',
      'You deserve a great year. 🌟',
      'Happy 17th Birthday. 🎂✨'
    ]
  }
];

// ═══════════════════════════════════════════════
//  BACKGROUND DRAW FUNCTIONS
// ═══════════════════════════════════════════════
function drawLegoWorld(ctx, W, H, t) {
  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#FFF8E1');
  sky.addColorStop(1, '#FFFDE7');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Ground
  const ground = ctx.createLinearGradient(0, H*0.7, 0, H);
  ground.addColorStop(0, '#8BC34A');
  ground.addColorStop(1, '#558B2F');
  ctx.fillStyle = ground;
  ctx.fillRect(0, H*0.72, W, H*0.28);

  // LEGO studs on ground
  ctx.fillStyle = '#7CB342';
  for (let i = 0; i < W; i += 24) {
    for (let j = Math.floor(H*0.73); j < H; j += 24) {
      ctx.beginPath();
      ctx.arc(i + 12, j + 6, 5, 0, Math.PI*2);
      ctx.fill();
    }
  }

  // LEGO castle (background)
  drawLegoCastle(ctx, W*0.08, H*0.35, 0.8);
  drawLegoCastle(ctx, W*0.72, H*0.25, 1.0);

  // LEGO trees
  for (let tx of [W*0.22, W*0.45, W*0.6, W*0.85]) {
    drawLegoTree(ctx, tx, H*0.68);
  }

  // LEGO path
  ctx.fillStyle = '#FDD835';
  for (let px = -20; px < W+20; px += 40) {
    ctx.fillRect(px + ((t*0.5)%40 - 40), H*0.75, 30, 14);
    // Studs
    ctx.fillStyle = '#F9A825';
    ctx.beginPath(); ctx.arc(px + 10 + ((t*0.5)%40 - 40), H*0.75+5, 4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 22 + ((t*0.5)%40 - 40), H*0.75+5, 4, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#FDD835';
  }

  // LEGO flowers
  const flowerPositions = [W*0.18, W*0.35, W*0.55, W*0.78];
  flowerPositions.forEach((fx, i) => {
    drawLegoFlower(ctx, fx, H*0.7, ['#FF3D00','#FFAB00','#76FF03','#00B0FF'][i % 4]);
  });

  // Clouds (LEGO-style: rectangular)
  [W*0.15, W*0.45, W*0.75].forEach((cx, i) => {
    const cy = H*0.15 + i*H*0.04 + Math.sin(t*0.01 + i)*5;
    drawLegoCloud(ctx, cx, cy);
  });
}

function drawLegoCastle(ctx, x, y, scale) {
  const w = 80*scale, h = 90*scale;
  ctx.fillStyle = '#BDBDBD';
  ctx.fillRect(x - w/2, y - h, w, h);
  // Battlements
  ctx.fillStyle = '#9E9E9E';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x - w/2 + i*(w/5), y - h - 12*scale, w/5*0.6, 12*scale);
  }
  // Tower
  ctx.fillStyle = '#BDBDBD';
  ctx.fillRect(x - 10*scale, y - h - 30*scale, 20*scale, 30*scale);
  // Windows
  ctx.fillStyle = '#FFD54F';
  ctx.fillRect(x - 8*scale, y - h*0.6, 8*scale, 10*scale);
  ctx.fillRect(x + 2*scale, y - h*0.6, 8*scale, 10*scale);
  // LEGO studs on top
  ctx.fillStyle = '#E0E0E0';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x - w/2 + w/8 + i*(w/4), y - h - 5*scale, 4*scale, 0, Math.PI*2);
    ctx.fill();
  }
}

function drawLegoTree(ctx, x, y) {
  // Trunk
  ctx.fillStyle = '#795548';
  ctx.fillRect(x - 5, y - 30, 10, 30);
  // Foliage layers
  [[0,'#4CAF50',40],[-12,'#388E3C',50],[-22,'#66BB6A',32]].forEach(([dy, color, w]) => {
    ctx.fillStyle = color;
    ctx.fillRect(x - w/2, y - 60 + dy, w, 20);
    // Studs
    ctx.fillStyle = color === '#4CAF50' ? '#43A047' : '#2E7D32';
    for (let sx = x - w/2 + 5; sx < x + w/2; sx += 10) {
      ctx.beginPath(); ctx.arc(sx, y - 60 + dy + 4, 4, 0, Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = color;
  });
}

function drawLegoFlower(ctx, x, y, color) {
  ctx.fillStyle = '#8BC34A';
  ctx.fillRect(x - 2, y - 25, 4, 25);
  for (let a = 0; a < 6; a++) {
    const angle = a * Math.PI/3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(angle)*8, y - 25 + Math.sin(angle)*8, 6, 4, angle, 0, Math.PI*2);
    ctx.fill();
  }
  ctx.fillStyle = '#FFFF00';
  ctx.beginPath(); ctx.arc(x, y - 25, 5, 0, Math.PI*2); ctx.fill();
}

function drawLegoCloud(ctx, x, y) {
  const parts = [[0,0,35,22],[30,-8,28,18],[-28,-6,28,18],[58,0,22,16]];
  ctx.fillStyle = 'white';
  parts.forEach(([dx, dy, w, h]) => {
    ctx.fillRect(x + dx - w/2, y + dy - h/2, w, h);
  });
  ctx.fillStyle = '#F5F5F5';
  parts.forEach(([dx, dy, w, h]) => {
    for (let sx = 0; sx < w; sx += 10) {
      ctx.beginPath(); ctx.arc(x + dx - w/2 + sx + 5, y + dy - h/2 + 5, 3, 0, Math.PI*2); ctx.fill();
    }
  });
}

function drawArtGarden(ctx, W, H, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#FCE4EC'); sky.addColorStop(1, '#F8BBD0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Grass
  const g = ctx.createLinearGradient(0, H*0.7, 0, H);
  g.addColorStop(0, '#A5D6A7'); g.addColorStop(1, '#66BB6A');
  ctx.fillStyle = g; ctx.fillRect(0, H*0.72, W, H);

  // Paint splash ground decorations
  const splashColors = ['#FF80AB','#EA80FC','#80D8FF','#CCFF90','#FFD180'];
  for (let i = 0; i < 8; i++) {
    const sx = (i * W/7) % W;
    const sy = H*0.73 + Math.random()*H*0.1;
    ctx.fillStyle = splashColors[i % splashColors.length] + '88';
    ctx.beginPath();
    ctx.arc(sx, sy, 20 + Math.random()*15, 0, Math.PI*2);
    ctx.fill();
  }

  // Giant pencil
  drawPencil(ctx, W*0.15, H*0.55, -0.3);
  drawPencil(ctx, W*0.78, H*0.48, 0.2);

  // Sketchbooks
  drawSketchbook(ctx, W*0.38, H*0.6);

  // Paint tubes
  ['#FF3D00','#2196F3','#FFEB3B','#4CAF50'].forEach((c, i) => {
    drawPaintTube(ctx, W*0.55 + i*28, H*0.65, c);
  });

  // Floating paint splashes animated
  for (let i = 0; i < 5; i++) {
    const px = W*0.1 + i*W*0.18;
    const py = H*0.2 + Math.sin(t*0.02 + i*1.2)*20;
    ctx.fillStyle = splashColors[i] + 'CC';
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(px, py, 12, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Trees (paint-brush style)
  [W*0.25, W*0.65].forEach(tx => {
    ctx.fillStyle = '#795548';
    ctx.fillRect(tx - 4, H*0.5, 8, H*0.22);
    const canopy = ctx.createRadialGradient(tx, H*0.45, 5, tx, H*0.45, 35);
    canopy.addColorStop(0, '#FF80AB'); canopy.addColorStop(1, '#F48FB1');
    ctx.fillStyle = canopy;
    ctx.beginPath(); ctx.arc(tx, H*0.45, 35, 0, Math.PI*2); ctx.fill();
  });
}

function drawPencil(ctx, x, y, angle) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = '#FFEB3B'; ctx.fillRect(-6, -50, 12, 80);
  ctx.fillStyle = '#FF8F00'; ctx.fillRect(-6, 30, 12, 10);
  ctx.fillStyle = '#FFCCBC';
  ctx.beginPath(); ctx.moveTo(-6,40); ctx.lineTo(6,40); ctx.lineTo(0,56); ctx.fill();
  ctx.fillStyle = '#795548';
  ctx.beginPath(); ctx.moveTo(-2,52); ctx.lineTo(2,52); ctx.lineTo(0,56); ctx.fill();
  ctx.restore();
}

function drawSketchbook(ctx, x, y) {
  ctx.fillStyle = '#FFFDE7';
  ctx.fillRect(x-30, y-40, 60, 75);
  ctx.fillStyle = '#FFF9C4';
  for (let i = 0; i < 4; i++) { ctx.fillRect(x-25, y-30+i*14, 50, 1); }
  ctx.strokeStyle = '#FF80AB'; ctx.lineWidth = 2;
  // Scribbles
  ctx.beginPath(); ctx.moveTo(x-15, y-25); ctx.bezierCurveTo(x-5,y-30,x+5,y-20,x+15,y-25); ctx.stroke();
  ctx.strokeStyle = '#80D8FF';
  ctx.beginPath(); ctx.arc(x-5, y-10, 8, 0, Math.PI*2); ctx.stroke();
  ctx.fillStyle = '#E0E0E0'; ctx.fillRect(x-32, y-35, 5, 65);
}

function drawPaintTube(ctx, x, y, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.3);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(-5, -20, 10, 28, 3); ctx.fill();
  ctx.fillStyle = '#757575'; ctx.fillRect(-3, -24, 6, 6);
  ctx.fillStyle = '#BDBDBD';
  ctx.beginPath(); ctx.moveTo(-3,-24); ctx.lineTo(3,-24); ctx.lineTo(2,-30); ctx.lineTo(-2,-30); ctx.fill();
  ctx.restore();
}

function drawKpopCity(ctx, W, H, t) {
  // Night sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0D0025'); sky.addColorStop(1, '#1A004F');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Stars
  for (let i = 0; i < 60; i++) {
    const sx = (i * 137.5) % W;
    const sy = (i * 53.7) % (H * 0.6);
    const ss = Math.sin(t*0.04 + i)*0.5 + 1;
    ctx.fillStyle = `rgba(255,255,255,${0.3+Math.sin(t*0.03+i)*0.3})`;
    ctx.beginPath(); ctx.arc(sx, sy, ss, 0, Math.PI*2); ctx.fill();
  }

  // Buildings
  const buildings = [
    {x:0, w:60, h:H*0.55, color:'#1A0040'},
    {x:55, w:80, h:H*0.7, color:'#200050'},
    {x:130, w:55, h:H*0.5, color:'#150035'},
    {x:W-230, w:65, h:H*0.65, color:'#1A0040'},
    {x:W-165, w:70, h:H*0.8, color:'#200050'},
    {x:W-90, w:90, h:H*0.6, color:'#150035'},
  ];
  buildings.forEach(b => {
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, H - b.h, b.w, b.h);
    // Windows
    for (let wy = H - b.h + 15; wy < H - 5; wy += 18) {
      for (let wx = b.x + 6; wx < b.x + b.w - 6; wx += 14) {
        if (Math.random() > 0.3) {
          const bri = Math.sin(t*0.02 + wx + wy)*0.5 + 0.5;
          ctx.fillStyle = `rgba(255,${200+Math.floor(bri*55)},100,${0.4+bri*0.5})`;
          ctx.fillRect(wx, wy, 8, 10);
        }
      }
    }
  });

  // Concert stage
  ctx.fillStyle = '#2D0060';
  ctx.fillRect(W*0.25, H*0.55, W*0.5, H*0.18);
  // Stage lights
  const lightColors = ['#FF00AA','#00FFCC','#FFCC00','#FF3366','#AA00FF'];
  for (let i = 0; i < 5; i++) {
    const lx = W*0.3 + i*(W*0.5/4);
    const angle = Math.sin(t*0.04 + i*1.2)*0.4;
    ctx.save();
    ctx.translate(lx, H*0.55);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(0, 0, 0, -H*0.3);
    g.addColorStop(0, lightColors[i] + 'AA');
    g.addColorStop(1, lightColors[i] + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.lineTo(40, -H*0.3); ctx.lineTo(-40, -H*0.3);
    ctx.fill();
    ctx.restore();
  }

  // Heart lights
  for (let i = 0; i < 8; i++) {
    const hx = W*0.1 + i*(W*0.8/7);
    const hy = H*0.12 + Math.sin(t*0.03+i)*10;
    const alpha = Math.sin(t*0.05+i)*0.5+0.7;
    ctx.fillStyle = `rgba(255,80,150,${alpha})`;
    ctx.font = '20px serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', hx, hy);
  }

  // Neon signs
  drawNeonSign(ctx, W*0.12, H*0.3, 'STAR', '#FF00AA', t);
  drawNeonSign(ctx, W*0.82, H*0.25, 'POP', '#00FFCC', t);

  // Ground / road
  ctx.fillStyle = '#120030';
  ctx.fillRect(0, H*0.73, W, H*0.27);
  // Road stripes
  ctx.fillStyle = '#FFCC00';
  for (let rx = -40 + (t*0.5)%40; rx < W; rx += 40) {
    ctx.fillRect(rx, H*0.73 + H*0.135, 28, 4);
  }
}

function drawNeonSign(ctx, x, y, text, color, t) {
  const alpha = Math.sin(t*0.05)*0.3+0.7;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 15;
  ctx.fillStyle = color.replace(')', `,${alpha})`).replace('rgb','rgba');
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.font = 'bold 18px Fredoka One, cursive';
  ctx.textAlign = 'center';
  // Border box
  ctx.strokeRect(x-30, y-22, 60, 28);
  ctx.globalAlpha = alpha;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawBirthdaySky(ctx, W, H, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#B3E5FC'); sky.addColorStop(0.5, '#E1F5FE'); sky.addColorStop(1, '#E8F5E9');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Clouds
  const cloudPositions = [
    {x:W*0.1, y:H*0.1, s:1.2},
    {x:W*0.4, y:H*0.18, s:0.9},
    {x:W*0.7, y:H*0.08, s:1.4},
    {x:W*0.9, y:H*0.22, s:1.0},
  ];
  cloudPositions.forEach((c, i) => {
    const cx = c.x + Math.sin(t*0.01+i)*15;
    drawCloud(ctx, cx, c.y, c.s);
  });

  // Sky islands
  drawSkyIsland(ctx, W*0.2, H*0.35, 100, t);
  drawSkyIsland(ctx, W*0.75, H*0.3, 80, t + 20);

  // Balloons
  const balloonColors = ['#FF4081','#7C4DFF','#00BCD4','#FFD740','#FF6D00'];
  for (let i = 0; i < 10; i++) {
    const bx = W*0.05 + i*(W*0.9/9);
    const by = H*0.55 + Math.sin(t*0.015 + i*0.8)*30;
    drawBalloon(ctx, bx, by, balloonColors[i%5]);
  }

  // Stars (daytime sparkly)
  for (let i = 0; i < 15; i++) {
    const sx = (i*WW/14 + t*0.3) % (WW + 40) - 20;
    const sy = H * (0.1 + (i%4)*0.08);
    ctx.fillStyle = `rgba(255,220,50,${Math.sin(t*0.04+i)*0.4+0.6})`;
    drawStar(ctx, sx, sy, 5, 8, 3);
  }

  // Birthday decorations
  ctx.font = '24px serif';
  ctx.textAlign = 'center';
  ['🎉','✨','🎊','⭐','💖'].forEach((e, i) => {
    const ex = W*0.1 + i*(W*0.8/4);
    const ey = H*0.65 + Math.sin(t*0.02+i)*10;
    ctx.fillText(e, ex, ey);
  });
}

let WW = 800; // will be updated
function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  [[0,0,40],[30,-10,30],[-25,-8,28],[55,0,25]].forEach(([dx,dy,r]) => {
    ctx.beginPath(); ctx.arc(x+dx, y+dy, r*scale, 0, Math.PI*2); ctx.fill();
  });
}

function drawSkyIsland(ctx, x, y, r, t) {
  // Island top
  const ig = ctx.createRadialGradient(x, y, 0, x, y, r);
  ig.addColorStop(0, '#A5D6A7'); ig.addColorStop(1, '#66BB6A');
  ctx.fillStyle = ig;
  ctx.beginPath(); ctx.ellipse(x, y, r, r*0.35, 0, 0, Math.PI*2); ctx.fill();
  // Island bottom
  const soil = ctx.createLinearGradient(x, y, x, y+r*0.6);
  soil.addColorStop(0, '#8D6E63'); soil.addColorStop(1, '#5D4037');
  ctx.fillStyle = soil;
  ctx.beginPath();
  ctx.ellipse(x, y+2, r*0.95, r*0.3, 0, 0, Math.PI);
  ctx.ellipse(x, y+r*0.55, r*0.6, r*0.25, 0, Math.PI, 0);
  ctx.fill();
  // Flowers on island
  [x-r*0.5, x, x+r*0.5].forEach((fx, i) => {
    const fy = y - r*0.25 - 5;
    drawFlower(ctx, fx, fy, ['#FF4081','#FFEB3B','#80D8FF'][i]);
  });
}

function drawFlower(ctx, x, y, color) {
  ctx.fillStyle = '#4CAF50';
  ctx.fillRect(x-1, y, 2, 15);
  [0,60,120,180,240,300].forEach(a => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x+Math.cos(a*Math.PI/180)*7, y+Math.sin(a*Math.PI/180)*7, 5, 3, a*Math.PI/180, 0, Math.PI*2);
    ctx.fill();
  });
  ctx.fillStyle = '#FFFF00';
  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI*2); ctx.fill();
}

function drawBalloon(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, 12, 15, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath(); ctx.ellipse(x-3, y-5, 4, 6, -0.3, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, y+15);
  ctx.bezierCurveTo(x+5, y+25, x-5, y+35, x, y+45); ctx.stroke();
}

// ═══════════════════════════════════════════════
//  COLLECTIBLE ICONS
// ═══════════════════════════════════════════════
function drawCollectible(ctx, x, y, t, icon, collected, nearby) {
  if (collected) return;
  const bob = Math.sin(t * 0.07) * 4;
  const scale = nearby ? 1.2 + Math.sin(t*0.1)*0.1 : 1;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);

  if (nearby) {
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 20 + Math.sin(t*0.1)*5;
  }

  ctx.font = '24px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, 0, 0);

  if (nearby) {
    // Sparkle ring
    for (let i = 0; i < 6; i++) {
      const a = (t*0.05 + i*Math.PI/3);
      const sx = Math.cos(a)*22, sy = Math.sin(a)*22;
      ctx.font = '10px serif';
      ctx.fillText('✦', sx, sy);
    }
  }

  ctx.restore();
}

// ═══════════════════════════════════════════════
//  BOSS CLASSES
// ═══════════════════════════════════════════════
class LegoWheelBoss {
  constructor(W, H) {
    this.x = W + 60; this.y = H * 0.75 - 35;
    this.radius = 35;
    this.speed = 1.4;
    this.angle = 0;
    this.health = 5;
    this.maxHealth = 5;
    this.alive = true;
    this.color = '#E53935';
    this.W = W; this.H = H;
    this.dir = -1;
    this.hits = 0;
    this.stunTime = 0;
  }
  update(px, py) {
    if (!this.alive) return;
    if (this.stunTime > 0) { this.stunTime--; return; }
    this.x += this.dir * this.speed;
    this.angle += 0.05;
    if (this.x < -this.radius - 20) { this.x = this.W + this.radius + 20; this.speed += 0.1; }
    // Slight tracking
    if (Math.abs(this.y - py) > 20) this.y += (py - this.y) * 0.008;
  }
  draw(ctx, t) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    // Wheel
    ctx.fillStyle = this.stunTime > 0 ? '#FFFF00' : this.color;
    ctx.beginPath(); ctx.arc(0, 0, this.radius, 0, Math.PI*2); ctx.fill();
    // Studs
    ctx.fillStyle = '#C62828';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI/4;
      ctx.beginPath(); ctx.arc(Math.cos(a)*this.radius*0.65, Math.sin(a)*this.radius*0.65, 6, 0, Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = '#FFECB3';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI*2); ctx.fill();
    ctx.restore();
    // Health bar
    this.drawHealthBar(ctx);
  }
  drawHealthBar(ctx) {
    const bw = 80, bh = 10;
    const bx = this.x - bw/2, by = this.y - this.radius - 20;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(bx-2, by-2, bw+4, bh+4);
    ctx.fillStyle = '#FF5252';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#69F0AE';
    ctx.fillRect(bx, by, bw * (this.health/this.maxHealth), bh);
  }
  hit() {
    this.health--;
    this.stunTime = 40;
    if (this.health <= 0) this.alive = false;
  }
  collides(px, py, pr) {
    const dx = this.x - px, dy = this.y - py;
    return Math.sqrt(dx*dx+dy*dy) < this.radius + pr;
  }
}

class PaintBlobBoss {
  constructor(W, H) {
    this.x = W * 0.8; this.y = H * 0.55;
    this.radius = 40;
    this.speed = 1.2;
    this.health = 5; this.maxHealth = 5;
    this.alive = true;
    this.color = '#AA00FF';
    this.W = W; this.H = H;
    this.wobble = 0;
    this.stunTime = 0;
  }
  update(px, py) {
    if (!this.alive || this.stunTime > 0) { if (this.stunTime > 0) this.stunTime--; return; }
    this.wobble += 0.08;
    const dx = px - this.x, dy = py - this.y;
    const dist = Math.sqrt(dx*dx+dy*dy);
    if (dist > 5) {
      this.x += (dx/dist)*this.speed;
      this.y += (dy/dist)*this.speed;
    }
    this.x = Math.max(this.radius, Math.min(this.W-this.radius, this.x));
    this.y = Math.max(this.radius+50, Math.min(this.H-this.radius-60, this.y));
  }
  draw(ctx, t) {
    if (!this.alive) return;
    ctx.save(); ctx.translate(this.x, this.y);
    const colors = this.stunTime > 0 ? ['#FFFF00','#FFFFFF'] : ['#AA00FF','#7B00EE','#EA00FF'];
    // Blob body with wobble
    ctx.fillStyle = colors[0];
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = i * Math.PI/18;
      const r = this.radius + Math.sin(a*3 + this.wobble)*10 + Math.cos(a*5 + this.wobble*0.7)*5;
      i === 0 ? ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r) : ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
    }
    ctx.closePath(); ctx.fill();
    // Eyes
    ctx.fillStyle = 'white';
    ctx.beginPath(); ctx.arc(-12, -8, 8, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -8, 8, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1A0030';
    ctx.beginPath(); ctx.arc(-10, -8, 5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -8, 5, 0, Math.PI*2); ctx.fill();
    // Mouth
    ctx.strokeStyle = '#1A0030'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 8, 12, 0.1, Math.PI-0.1); ctx.stroke();
    ctx.restore();
    this.drawHealthBar(ctx);
  }
  drawHealthBar(ctx) {
    const bw = 80, bh = 10;
    const bx = this.x - bw/2, by = this.y - this.radius - 30;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(bx-2, by-2, bw+4, bh+4);
    ctx.fillStyle = '#FF5252'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#69F0AE'; ctx.fillRect(bx, by, bw*(this.health/this.maxHealth), bh);
  }
  hit() { this.health--; this.stunTime = 40; if (this.health <= 0) this.alive = false; }
  collides(px, py, pr) {
    const dx = this.x-px, dy = this.y-py;
    return Math.sqrt(dx*dx+dy*dy) < this.radius + pr - 5;
  }
}

class CrowdBoss {
  constructor(W, H) {
    this.members = [];
    for (let i = 0; i < 8; i++) {
      this.members.push({
        x: W*0.5 + (Math.random()-0.5)*200,
        y: H*0.5 + (Math.random()-0.5)*150,
        speed: 0.8 + Math.random()*0.6,
        color: `hsl(${Math.random()*360},90%,60%)`,
        angle: Math.random()*Math.PI*2,
      });
    }
    this.health = 5; this.maxHealth = 5;
    this.alive = true;
    this.W = W; this.H = H;
    this.stunTime = 0;
  }
  update(px, py) {
    if (!this.alive) return;
    if (this.stunTime > 0) { this.stunTime--; return; }
    this.members.forEach(m => {
      const dx = px - m.x, dy = py - m.y;
      const dist = Math.sqrt(dx*dx+dy*dy);
      if (dist > 5) { m.x += (dx/dist)*m.speed; m.y += (dy/dist)*m.speed; }
      m.x = Math.max(20, Math.min(this.W-20, m.x));
      m.y = Math.max(70, Math.min(this.H-70, m.y));
    });
  }
  draw(ctx, t) {
    if (!this.alive) return;
    this.members.forEach((m, i) => {
      ctx.save(); ctx.translate(m.x, m.y);
      ctx.fillStyle = this.stunTime > 0 ? '#FFFF00' : m.color;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '14px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const emojis = ['😵','🤩','😍','🥳','🎤','💃','🕺','🎵'];
      ctx.fillText(emojis[i % emojis.length], 0, 0);
      ctx.restore();
    });
    // Combined health bar
    if (this.members.length > 0) {
      const cx = this.W/2;
      const bw = 100, bh = 10;
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx-bw/2-2, 56, bw+4, bh+4);
      ctx.fillStyle = '#FF5252'; ctx.fillRect(cx-bw/2, 58, bw, bh);
      ctx.fillStyle = '#69F0AE'; ctx.fillRect(cx-bw/2, 58, bw*(this.health/this.maxHealth), bh);
    }
  }
  hit() {
    this.health--;
    this.stunTime = 40;
    if (this.health <= 0) { this.alive = false; this.members = []; }
    else if (this.members.length > 0) this.members.pop();
  }
  collides(px, py, pr) {
    return this.members.some(m => {
      const dx=m.x-px, dy=m.y-py;
      return Math.sqrt(dx*dx+dy*dy) < 18+pr;
    });
  }
}

// ═══════════════════════════════════════════════
//  MAIN GAME ENGINE
// ═══════════════════════════════════════════════
class BeagleGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.saveData = Save.load();
    this.currentLevel = 0;
    this.particles = [];
    this.pawprints = [];
    this.time = 0;
    this.paused = false;
    this.phase = 'menu'; // menu, game, complete, boss, cutscene
    this.keys = {};
    this.touchDirs = {};
    this.danceSequence = [];
    this.danceTarget = ['space','space','left','right','space'];
    this.danceComboActive = false;
    this.danceBoost = 0;
    this.screenShake = 0;
    this.gameOver = false;
    this.bossActive = false;
    this.bossWarningTimer = 0;
    this.player = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, speed: 2.5 };
    this.collectibles = [];
    this.boss = null;
    this.collected = 0;
    this.levelRef = null;
    this.moonClickCount = 0;
    this.secretTyped = '';
    this.invincibleTime = 0;
    this.hitCooldown = 0;
    this.candleIndex = 0;
    this.speedBoostTiles = [];
    this.paintPuddles = [];
    this.musicNoteTimer = 0;
    this.crowdAvoidObstacles = [];

    this.resize();
    this.setupEvents();
    this.setupMenu();
    this.setupUI();
    this.loop();
  }

  resize() {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    WW = this.W;
  }

  setupMenu() {
    const saveData = this.saveData;
    // Show/hide continue button
    if (saveData.completed.length > 0) {
      document.getElementById('btn-continue').style.display = 'block';
    }

    // Build level cards
    const container = document.getElementById('level-cards');
    container.innerHTML = '';
    LEVELS.forEach((lvl, i) => {
      const unlocked = i === 0 || saveData.completed.includes(i-1);
      const completed = saveData.completed.includes(i);
      const card = document.createElement('div');
      card.className = `level-card ${lvl.theme}${!unlocked ? ' locked' : ''}${completed ? ' completed' : ''}`;
      card.innerHTML = `
        <div class="level-icon">${lvl.icon}</div>
        <div class="level-name">${lvl.name}</div>
        <div class="level-desc">${lvl.collectGoal} ${lvl.collectName}</div>
        <div class="level-status">${completed ? '⭐' : unlocked ? '' : '🔒'}</div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => { Audio.init(); this.startLevel(i); });
      }
      container.appendChild(card);
    });

    // Moon easter egg
    const menuCanvas = document.getElementById('menu-sparkles');
    let moonEl = document.getElementById('menu-moon');
    if (!moonEl) {
      moonEl = document.createElement('div');
      moonEl.id = 'menu-moon';
      moonEl.textContent = '🌙';
      moonEl.style.cssText = 'position:absolute;right:20px;top:20px;font-size:32px;cursor:pointer;z-index:5;filter:drop-shadow(0 2px 8px rgba(200,180,255,0.5));transition:transform 0.2s;';
      moonEl.addEventListener('click', () => {
        moonEl.style.transform = 'scale(1.3) rotate(20deg)';
        setTimeout(() => moonEl.style.transform = '', 300);
        this.saveData.moonClicks = (this.saveData.moonClicks || 0) + 1;
        Save.save(this.saveData);
        if (this.saveData.moonClicks >= 5) {
          this.saveData.moonClicks = 0;
          Save.save(this.saveData);
          document.getElementById('secret-moon').classList.remove('hidden');
          Audio.play('sparkle');
        }
      });
      document.getElementById('main-menu').appendChild(moonEl);
    }

    // Menu beagle preview
    const previewCanvas = document.getElementById('menu-beagle');
    if (!previewCanvas._canvas) {
      const c = document.createElement('canvas');
      c.width = 120; c.height = 120;
      c.style.cssText = 'width:120px;height:120px;';
      previewCanvas.appendChild(c);
      previewCanvas._canvas = c;
    }
    this.menuBeagleCanvas = previewCanvas._canvas;

    // Floating sparkles
    this.generateMenuSparkles();
  }

  generateMenuSparkles() {
    const container = document.getElementById('menu-sparkles');
    container.innerHTML = '';
    const emojis = ['✨','⭐','🌟','💫','🎀','🌸','💕','🎵','🎨'];
    for (let i = 0; i < 18; i++) {
      const el = document.createElement('div');
      el.className = 'sparkle';
      el.textContent = emojis[Math.floor(Math.random()*emojis.length)];
      el.style.cssText = `
        left: ${Math.random()*100}%;
        top: ${Math.random()*100}%;
        --size: ${12 + Math.random()*14}px;
        animation-duration: ${3 + Math.random()*4}s;
        animation-delay: ${Math.random()*4}s;
      `;
      container.appendChild(el);
    }
  }

  setupUI() {
    document.getElementById('btn-start').addEventListener('click', () => {
      Audio.init();
      this.showScreen('level-select');
      this.setupMenu();
    });

    document.getElementById('btn-continue').addEventListener('click', () => {
      Audio.init();
      const next = this.saveData.completed.length;
      if (next < LEVELS.length) this.startLevel(next);
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      if (confirm('Reset all progress?')) {
        Save.reset();
        this.saveData = Save.defaults();
        this.setupMenu();
        location.reload();
      }
    });

    document.getElementById('btn-credits').addEventListener('click', () => this.showScreen('credits-screen'));
    document.getElementById('btn-credits-back').addEventListener('click', () => this.showScreen('main-menu'));
    document.getElementById('btn-back-menu').addEventListener('click', () => this.showScreen('main-menu'));
    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-quit-level').addEventListener('click', () => {
      document.getElementById('pause-menu').classList.add('hidden');
      this.paused = false;
      this.endLevel(false);
    });

    document.getElementById('btn-next-level').addEventListener('click', () => {
      document.getElementById('level-complete').classList.add('hidden');
      if (this.currentLevel + 1 < LEVELS.length) {
        this.startLevel(this.currentLevel + 1);
      } else {
        this.startCutscene();
      }
    });

    document.getElementById('btn-level-menu').addEventListener('click', () => {
      document.getElementById('level-complete').classList.add('hidden');
      this.endLevel(false);
    });

    document.getElementById('btn-candle-ok').addEventListener('click', () => {
      document.getElementById('candle-popup').classList.add('hidden');
    });

    document.getElementById('btn-golden-ok').addEventListener('click', () => {
      document.getElementById('secret-golden').classList.add('hidden');
    });
    document.getElementById('btn-moon-ok').addEventListener('click', () => {
      document.getElementById('secret-moon').classList.add('hidden');
    });
    document.getElementById('btn-devroom-ok').addEventListener('click', () => {
      document.getElementById('secret-devroom').classList.add('hidden');
    });

    document.getElementById('btn-replay').addEventListener('click', () => {
      this.showScreen('main-menu');
      this.setupMenu();
    });

    document.getElementById('btn-dance').addEventListener('click', () => {
      if (this.phase === 'game') this.handleDanceInput('space');
    });

    // Mobile D-pad
    document.querySelectorAll('.dpad-btn').forEach(btn => {
      const dir = btn.dataset.dir;
      btn.addEventListener('touchstart', e => { e.preventDefault(); this.touchDirs[dir] = true; }, { passive: false });
      btn.addEventListener('touchend', e => { e.preventDefault(); this.touchDirs[dir] = false; }, { passive: false });
    });
  }

  setupEvents() {
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('keydown', e => {
      this.keys[e.key.toLowerCase()] = true;
      if (['arrowleft','arrowright','arrowup','arrowdown',' '].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      // Dance input
      const danceMap = {' ':'space','arrowleft':'left','arrowright':'right','arrowup':'up','arrowdown':'down'};
      const mapped = danceMap[e.key.toLowerCase()];
      if (mapped && this.phase === 'game' && this.levelRef?.id === 2) {
        this.handleDanceInput(mapped);
      }
      // Secret typing
      this.handleSecretTyping(e.key);
    });
    window.addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
  }

  handleSecretTyping(key) {
    if (key.length !== 1) return;
    this.secretTyped += key.toUpperCase();
    if (this.secretTyped.length > 15) this.secretTyped = this.secretTyped.slice(-15);
    if (this.secretTyped.includes('BEAGLE') && !this.saveData.goldenBeagle) {
      this.saveData.goldenBeagle = true;
      Save.save(this.saveData);
      document.getElementById('secret-golden').classList.remove('hidden');
      Audio.play('victory');
      this.showAchievement('✨', 'Golden Beagle Unlocked!');
    }
    if (this.secretTyped.includes('HAPPYBIRTHDAY')) {
      this.secretTyped = '';
      document.getElementById('secret-devroom').classList.remove('hidden');
      Audio.play('victory');
    }
  }

  handleDanceInput(input) {
    this.danceSequence.push(input);
    if (this.danceSequence.length > this.danceTarget.length) {
      this.danceSequence.shift();
    }
    if (this.danceSequence.length === this.danceTarget.length &&
        this.danceSequence.every((v,i) => v === this.danceTarget[i])) {
      this.danceSequence = [];
      this.triggerDanceCombo();
    }
  }

  triggerDanceCombo() {
    this.danceComboActive = true;
    this.danceBoost = 180;
    Audio.play('dance');
    this.spawnParticleBurst(this.player.x, this.player.y, 30, {
      type:'star', spread:8, life:80, size:6,
      color: null, // will use random
    });
    this.showAchievement('💃', 'Dance Combo! Speed Boost!');
    this.screenShake = 15;
  }

  showAchievement(icon, text) {
    const el = document.getElementById('achievement');
    document.getElementById('achievement-icon').textContent = icon;
    document.getElementById('achievement-text').textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this._achTimer);
    this._achTimer = setTimeout(() => {
      el.style.animation = 'slideInRight 0.4s reverse';
      setTimeout(() => {
        el.classList.add('hidden');
        el.style.animation = '';
      }, 400);
    }, 2500);
  }

  showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => { s.classList.remove('active'); s.style.display = ''; });
    const el = document.getElementById(id);
    el.classList.add('active');
    if (id === 'game-screen') {
      el.style.display = 'block';
    }
  }

  togglePause() {
    this.paused = !this.paused;
    document.getElementById('pause-menu').classList.toggle('hidden', !this.paused);
  }

  // ─────────────────────────────────────────────
  //  LEVEL INITIALIZATION
  // ─────────────────────────────────────────────
  startLevel(levelIdx) {
    this.currentLevel = levelIdx;
    this.levelRef = LEVELS[levelIdx];
    this.collected = 0;
    this.particles = [];
    this.pawprints = [];
    this.speedBoostTiles = [];
    this.paintPuddles = [];
    this.bossActive = false;
    this.bossWarningTimer = 0;
    this.boss = null;
    this.gameOver = false;
    this.danceSequence = [];
    this.danceComboActive = false;
    this.danceBoost = 0;
    this.invincibleTime = 0;
    this.hitCooldown = 0;
    this.candleIndex = 0;
    this.phase = 'game';

    // Player start
    this.player.x = this.W * 0.15;
    this.player.y = this.levelRef.id === 2 ? this.H * 0.6 : this.H * 0.72 - 25;
    this.player.vx = 0; this.player.vy = 0;

    // Generate collectibles
    this.collectibles = this.generateCollectibles(levelIdx);

    // Level 2: paint puddles
    if (levelIdx === 1) {
      for (let i = 0; i < 5; i++) {
        this.paintPuddles.push({
          x: this.W * (0.2 + i*0.15),
          y: this.H * 0.68 - 5,
          r: 22, color: `hsl(${i*60},90%,60%)`
        });
      }
    }

    // Level 2: K-pop crowd obstacles
    if (levelIdx === 2) {
      this.crowdAvoidObstacles = [];
      for (let i = 0; i < 6; i++) {
        this.crowdAvoidObstacles.push({
          x: this.W * (0.3 + i*0.1),
          y: this.H * 0.55 + (i%2)*40,
          vx: (Math.random()-0.5)*1.5,
          vy: (Math.random()-0.5)*1,
          r: 18
        });
      }
    }

    // Update HUD
    document.getElementById('hud-level').textContent = `Level ${levelIdx+1}: ${this.levelRef.name}`;
    document.getElementById('hud-task').textContent = `Collect ${this.levelRef.collectGoal} ${this.levelRef.collectName}`;
    this.updateHudCollect();

    // Level 4 candle dots
    this.updateCandleDots();

    this.showScreen('game-screen');
  }

  generateCollectibles(levelIdx) {
    const lvl = LEVELS[levelIdx];
    const items = [];
    const groundY = levelIdx === 2 ? this.H * 0.62 : (levelIdx === 3 ? this.H * 0.4 : this.H * 0.7);
    const startX = this.W * 0.2;
    const spread = this.W * 0.7;

    for (let i = 0; i < lvl.collectGoal; i++) {
      let x, y;
      // Spread them out
      x = startX + (i / lvl.collectGoal) * spread + (Math.random()-0.5) * (spread / lvl.collectGoal * 0.7);
      y = groundY - 30 - Math.random() * (levelIdx === 3 ? 200 : 80);
      x = Math.max(40, Math.min(this.W - 40, x));
      items.push({ x, y, collected: false });
    }
    return items;
  }

  updateHudCollect() {
    const lvl = this.levelRef;
    document.getElementById('hud-collect').textContent = `${this.levelRef?.collectIcon} ${this.collected}/${lvl?.collectGoal}`;
  }

  updateCandleDots() {
    const existing = document.getElementById('candle-count');
    if (existing) existing.remove();
    if (this.currentLevel !== 3) return;
    const div = document.createElement('div');
    div.id = 'candle-count';
    for (let i = 0; i < 5; i++) {
      const dot = document.createElement('div');
      dot.className = 'candle-dot' + (i < this.collected ? ' lit' : '');
      dot.id = `cdot-${i}`;
      div.appendChild(dot);
    }
    document.body.appendChild(div);
  }

  // ─────────────────────────────────────────────
  //  MAIN LOOP
  // ─────────────────────────────────────────────
  loop() {
    requestAnimationFrame(() => this.loop());
    this.time++;

    if (this.phase === 'menu') {
      this.drawMenuBeagle();
      return;
    }
    if (this.phase === 'cutscene') {
      this.updateCutscene();
      return;
    }
    if (this.paused || this.phase !== 'game') return;

    this.update();
    this.render();
  }

  drawMenuBeagle() {
    if (!this.menuBeagleCanvas) return;
    const c = this.menuBeagleCanvas.getContext('2d');
    c.clearRect(0, 0, 120, 120);
    const cosmetics = [];
    if (this.saveData.completed.includes(0)) cosmetics.push('crown');
    if (this.saveData.completed.includes(1)) cosmetics.push('scarf');
    if (this.saveData.completed.includes(2)) cosmetics.push('glasses');
    drawBeagle(c, 60, 72, 0.9, {
      time: this.time, cosmetics,
      golden: this.saveData.goldenBeagle
    });
  }

  // ─────────────────────────────────────────────
  //  GAME UPDATE
  // ─────────────────────────────────────────────
  update() {
    const p = this.player;
    const speed = p.speed + (this.danceBoost > 0 ? 1.5 : 0);

    // Input
    const left  = this.keys['a'] || this.keys['arrowleft'] || this.touchDirs.left;
    const right = this.keys['d'] || this.keys['arrowright'] || this.touchDirs.right;
    const up    = this.keys['w'] || this.keys['arrowup'] || this.touchDirs.up;
    const down  = this.keys['s'] || this.keys['arrowdown'] || this.touchDirs.down;

    p.vx = 0; p.vy = 0;
    if (left)  { p.vx = -speed; p.dir = -1; }
    if (right) { p.vx =  speed; p.dir =  1; }
    if (up)    p.vy = -speed;
    if (down)  p.vy =  speed;

    // Normalize diagonal
    if (p.vx && p.vy) { p.vx *= 0.707; p.vy *= 0.707; }

    // Paint puddle speed boost
    if (this.currentLevel === 1) {
      this.paintPuddles.forEach(pd => {
        const dx = p.x - pd.x, dy = p.y - pd.y;
        if (Math.sqrt(dx*dx+dy*dy) < pd.r + 15) {
          p.vx *= 1.6; p.vy *= 1.6;
        }
      });
    }

    p.x += p.vx; p.y += p.vy;

    // Bounds
    p.x = Math.max(20, Math.min(this.W - 20, p.x));
    p.y = Math.max(55, Math.min(this.H - 55, p.y));

    // Pawprints (level 1 & 2)
    if ((this.currentLevel === 0 || this.currentLevel === 1) && (p.vx || p.vy) && this.time % 15 === 0) {
      this.pawprints.push({
        x: p.x, y: p.y + 22,
        alpha: 1,
        color: this.currentLevel === 1 ? `hsl(${Math.random()*360},80%,65%)` : 'rgba(150,100,80,0.4)'
      });
      if (this.pawprints.length > 40) this.pawprints.shift();
    }

    // Music notes for K-pop level
    if (this.currentLevel === 2 && (p.vx || p.vy)) {
      this.musicNoteTimer++;
      if (this.musicNoteTimer % 20 === 0) {
        this.particles.push(new Particle(p.x, p.y - 20, {
          emoji: ['🎵','🎶','♪','♬'][Math.floor(Math.random()*4)],
          size: 8, life: 50, rise: 3, spread: 2, gravity: -0.05
        }));
      }
    }

    // Dance boost timer
    if (this.danceBoost > 0) {
      this.danceBoost--;
      if (this.danceBoost % 6 === 0) {
        this.spawnParticleBurst(p.x, p.y, 3, {type:'star', size:4, life:30, spread:5});
      }
    }

    // Crowd obstacles (K-pop level)
    if (this.currentLevel === 2) {
      this.crowdAvoidObstacles.forEach(o => {
        o.x += o.vx; o.y += o.vy;
        if (o.x < 30 || o.x > this.W-30) o.vx *= -1;
        if (o.y < 70 || o.y > this.H-70) o.vy *= -1;
      });
    }

    // Screen shake decay
    if (this.screenShake > 0) this.screenShake *= 0.85;

    // Invincibility
    if (this.invincibleTime > 0) this.invincibleTime--;
    if (this.hitCooldown > 0) this.hitCooldown--;

    // Collectibles check
    if (!this.bossActive) this.checkCollectibles();

    // Boss phase
    if (this.bossActive && this.boss) {
      this.boss.update(p.x, p.y);
      // Boss hit player
      if (this.boss.alive && this.hitCooldown === 0 && this.boss.collides(p.x, p.y, 14)) {
        this.hitCooldown = 90;
        this.screenShake = 20;
        Audio.play('boss');
        this.spawnParticleBurst(p.x, p.y, 10, {color:'#FF4444', size:5});
        // Push player back
        const dx = p.x - this.boss.x, dy = p.y - this.boss.y;
        const dist = Math.sqrt(dx*dx+dy*dy) || 1;
        p.x += (dx/dist)*40; p.y += (dy/dist)*20;
        p.x = Math.max(20, Math.min(this.W-20, p.x));
        p.y = Math.max(55, Math.min(this.H-55, p.y));
      }
      // Player dodge boss (move away = deal damage)
      if (this.bossActive && this.boss.alive) {
        if (this.currentLevel !== 2) {
          // Dodge mechanic: if player was near boss and is now far after a dodge direction key press
          if (this.time % 90 === 0 && this.boss.collides(p.x + 60, p.y, 14)) {
            // Auto-stagger hint — no auto damage; let player just outlast
          }
        }
        // Actually: hitting the boss requires player to "dodge" past it
        // For simplicity: player auto-damages boss every 90 ticks when the boss is stunned
        if (this.boss.stunTime === 0 && (left || right) && this.time % 80 === 0) {
          this.boss.hit();
          Audio.play('collect');
          this.spawnParticleBurst(this.boss.x, this.boss.y, 8, {type:'star', size:5, spread:6});
          if (!this.boss.alive) this.onBossDefeated();
        }
      }
    }

    // Update particles
    this.particles = this.particles.filter(p => { p.update(); return !p.dead; });
  }

  checkCollectibles() {
    const p = this.player;
    this.collectibles.forEach(item => {
      if (item.collected) return;
      const dx = p.x - item.x, dy = p.y - item.y;
      const dist = Math.sqrt(dx*dx+dy*dy);
      item.nearby = dist < 60;
      if (dist < 28) {
        item.collected = true;
        this.collected++;
        Audio.play('collect');
        this.spawnParticleBurst(item.x, item.y, 12, {
          type: 'star', size: 6, spread: 6, life: 50,
          color: `hsl(${Math.random()*360},90%,70%)`
        });
        this.updateHudCollect();

        // Level 4 candle messages
        if (this.currentLevel === 3) {
          this.updateCandleDots();
          const msg = this.levelRef.candleMessages[this.collected - 1];
          document.getElementById('candle-message').textContent = msg;
          document.getElementById('candle-popup').classList.remove('hidden');
          Audio.play('candle');
        }

        // Check level complete
        if (this.collected >= this.levelRef.collectGoal) {
          this.onCollectionComplete();
        }
      }
    });
  }

  onCollectionComplete() {
    if (this.levelRef.bossName) {
      // Show boss warning
      this.bossWarningTimer = 120;
      document.getElementById('boss-warning').classList.remove('hidden');
      document.getElementById('boss-name').textContent = this.levelRef.bossName;
      Audio.play('boss');
      this.screenShake = 25;
      setTimeout(() => {
        document.getElementById('boss-warning').classList.add('hidden');
        this.spawnBoss();
      }, 2500);
    } else {
      this.completeLevel();
    }
  }

  spawnBoss() {
    this.bossActive = true;
    switch (this.currentLevel) {
      case 0: this.boss = new LegoWheelBoss(this.W, this.H); break;
      case 1: this.boss = new PaintBlobBoss(this.W, this.H); break;
      case 2: this.boss = new CrowdBoss(this.W, this.H); break;
    }
  }

  onBossDefeated() {
    Audio.play('victory');
    this.screenShake = 30;
    this.spawnParticleBurst(this.W/2, this.H/2, 40, {
      type:'star', spread:12, life:100, size:8
    });
    setTimeout(() => this.completeLevel(), 1200);
  }

  completeLevel() {
    if (!this.saveData.completed.includes(this.currentLevel)) {
      this.saveData.completed.push(this.currentLevel);
    }
    // Grant cosmetic
    if (this.levelRef.reward?.cosmetic && !this.saveData.cosmetics.includes(this.levelRef.reward.cosmetic)) {
      this.saveData.cosmetics.push(this.levelRef.reward.cosmetic);
    }
    Save.save(this.saveData);
    Audio.play('victory');

    // Show level complete UI
    const overlay = document.getElementById('level-complete');
    document.getElementById('complete-title').textContent = `Level ${this.currentLevel+1} Complete! ✨`;

    if (this.currentLevel === 3) {
      document.getElementById('complete-message').textContent = '🎂 Happy 17th Birthday! 🎂\nYou collected all the candles!';
    } else {
      document.getElementById('complete-message').textContent = this.levelRef.message;
    }

    const rewardArea = document.getElementById('reward-area');
    if (this.levelRef.reward) {
      document.getElementById('reward-icon').textContent = this.levelRef.reward.cosmetic === 'crown' ? '👑' : this.levelRef.reward.cosmetic === 'scarf' ? '🌈' : '⭐';
      document.getElementById('reward-text').textContent = `Unlocked: ${this.levelRef.reward.name}`;
      rewardArea.classList.remove('hidden');
    } else {
      rewardArea.classList.add('hidden');
    }

    // Change button for last level
    const nextBtn = document.getElementById('btn-next-level');
    if (this.currentLevel >= 3) {
      nextBtn.textContent = '🎬 Watch Ending';
    } else {
      nextBtn.textContent = 'Next Level ➡️';
    }

    overlay.classList.remove('hidden');

    // Confetti burst
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        this.spawnParticleBurst(Math.random()*this.W, -10, 15, {
          gravity: 0.12, rise: -4, spread: 8, life: 120, size: 8,
          color: `hsl(${Math.random()*360},90%,65%)`
        });
      }, i * 300);
    }

    this.phase = 'complete';
    this.setupMenu(); // refresh level cards
  }

  endLevel(save = false) {
    this.phase = 'menu';
    const cd = document.getElementById('candle-count');
    if (cd) cd.remove();
    this.showScreen('main-menu');
    this.setupMenu();
  }

  spawnParticleBurst(x, y, count, opts) {
    for (let i = 0; i < count; i++) {
      const color = opts.color || `hsl(${Math.random()*360},90%,70%)`;
      this.particles.push(new Particle(x, y, { ...opts, color }));
    }
  }

  // ─────────────────────────────────────────────
  //  RENDERING
  // ─────────────────────────────────────────────
  render() {
    const ctx = this.ctx;
    const W = this.W, H = this.H;

    // Screen shake
    ctx.save();
    if (this.screenShake > 1) {
      ctx.translate(
        (Math.random()-0.5)*this.screenShake,
        (Math.random()-0.5)*this.screenShake
      );
    }

    ctx.clearRect(-20, -20, W+40, H+40);

    // Draw background
    const lvl = this.levelRef;
    if (lvl) lvl.bgDraw(ctx, W, H, this.time);

    // Pawprints
    this.pawprints.forEach(pp => {
      pp.alpha -= 0.005;
      ctx.globalAlpha = Math.max(0, pp.alpha);
      ctx.fillStyle = pp.color;
      // Simple paw
      ctx.beginPath(); ctx.arc(pp.x-4, pp.y, 4, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(pp.x+4, pp.y, 4, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(pp.x, pp.y+4, 5, 0, Math.PI*2); ctx.fill();
      ctx.globalAlpha = 1;
    });

    // Paint puddles
    this.paintPuddles.forEach(pd => {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = pd.color;
      ctx.beginPath(); ctx.ellipse(pd.x, pd.y, pd.r, pd.r*0.5, 0, 0, Math.PI*2); ctx.fill();
      ctx.globalAlpha = 1;
    });

    // Crowd obstacles
    if (this.currentLevel === 2) {
      this.crowdAvoidObstacles.forEach(o => {
        ctx.fillStyle = 'rgba(255,100,180,0.4)';
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI*2); ctx.fill();
        ctx.font = '14px serif'; ctx.textAlign = 'center';
        ctx.fillText('👤', o.x, o.y+5);
      });
    }

    // Collectibles
    this.collectibles.forEach(item => {
      drawCollectible(ctx, item.x, item.y, this.time, lvl.collectIcon, item.collected, item.nearby);
    });

    // Boss
    if (this.bossActive && this.boss) {
      this.boss.draw(ctx, this.time);
    }

    // Particles
    this.particles.forEach(p => p.draw(ctx));

    // Player beagle
    const p = this.player;
    const isWalking = !!(p.vx || p.vy);
    const flash = this.hitCooldown > 0 && Math.floor(this.hitCooldown / 5) % 2 === 0;
    if (!flash) {
      drawBeagle(ctx, p.x, p.y, 0.85, {
        time: this.time,
        dir: p.dir,
        walking: isWalking,
        golden: this.saveData.goldenBeagle,
        cosmetics: this.saveData.cosmetics,
      });
    }

    // Dance visual
    if (this.danceBoost > 0) {
      ctx.save();
      ctx.globalAlpha = (this.danceBoost/180)*0.6;
      const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 60);
      grd.addColorStop(0, 'rgba(255,100,200,0.8)');
      grd.addColorStop(1, 'rgba(255,100,200,0)');
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.arc(p.x, p.y, 60, 0, Math.PI*2); ctx.fill();
      ctx.restore();
    }

    // K-pop dance hint
    if (this.currentLevel === 2 && !this.danceBoost) {
      let danceEl = document.getElementById('dance-indicator');
      if (!danceEl) {
        danceEl = document.createElement('div');
        danceEl.id = 'dance-indicator';
        danceEl.textContent = '💃 SPACE SPACE ← → SPACE to dance!';
        document.body.appendChild(danceEl);
      }
      danceEl.style.display = 'block';
    } else {
      const danceEl = document.getElementById('dance-indicator');
      if (danceEl) danceEl.style.display = 'none';
    }

    ctx.restore(); // screen shake
  }

  // ─────────────────────────────────────────────
  //  FINAL CUTSCENE
  // ─────────────────────────────────────────────
  startCutscene() {
    this.phase = 'cutscene';
    this.cutsceneTime = 0;
    this.cutsceneStep = 0;
    this.cutsceneParticles = [];
    const cd = document.getElementById('candle-count');
    if (cd) cd.remove();
    const di = document.getElementById('dance-indicator');
    if (di) di.style.display = 'none';
    this.showScreen('final-cutscene');

    const cutCanvas = document.getElementById('cutsceneCanvas');
    cutCanvas.width = this.W;
    cutCanvas.height = this.H;
    this.cutsceneCtx = cutCanvas.getContext('2d');
  }

  updateCutscene() {
    const ctx = this.cutsceneCtx;
    const W = this.W, H = this.H;
    if (!ctx) return;
    this.cutsceneTime++;
    const t = this.cutsceneTime;

    ctx.clearRect(0, 0, W, H);

    // Background
    const alpha = Math.min(1, t/60);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, `rgba(10,10,30,${alpha})`);
    bg.addColorStop(1, `rgba(30,10,50,${alpha})`);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Stars
    for (let i = 0; i < 80; i++) {
      const sx = (i*137.5)%W, sy = (i*73.7)%(H*0.8);
      const sa = Math.min(1, t/80) * (Math.sin(t*0.03+i)*0.4+0.6);
      ctx.fillStyle = `rgba(255,255,255,${sa})`;
      ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, Math.PI*2); ctx.fill();
    }

    // Beagle walks to center (step 1, t 30-90)
    let beagleX = W + 80;
    if (t > 30) beagleX = W + 80 - Math.min(W + 80 - W/2, (t-30) * 5);
    beagleX = Math.max(W/2, beagleX);
    const beagleY = H * 0.62;
    const walking = beagleX > W/2 + 5;

    // Confetti (after t=200)
    if (t > 200 && t % 4 === 0) {
      this.cutsceneParticles.push(new Particle(
        Math.random()*W, -10, {
          color: `hsl(${Math.random()*360},90%,65%)`,
          gravity: 0.1, rise: -3, spread: 5, life: 180, size: 6,
          type: Math.random() > 0.5 ? 'star' : 'circle'
        }
      ));
    }
    this.cutsceneParticles = this.cutsceneParticles.filter(p => { p.update(); return !p.dead; });
    this.cutsceneParticles.forEach(p => p.draw(ctx));

    // Icons appear (step 2: t=100-150)
    const iconAlpha = Math.max(0, Math.min(1, (t-100)/40));
    if (iconAlpha > 0) {
      ctx.globalAlpha = iconAlpha;
      ctx.font = '36px serif'; ctx.textAlign = 'center';
      const icons = ['🧱','🎨','🎵'];
      icons.forEach((ic, i) => {
        const ix = W/2 - 80 + i*80;
        const iy = H*0.3 + Math.sin(t*0.04+i)*8;
        ctx.fillText(ic, ix, iy);
      });
      ctx.globalAlpha = 1;
    }

    // Icons merge into heart (t=160-200)
    if (t > 160) {
      const ha = Math.min(1, (t-160)/40);
      const hs = 1 + Math.sin(t*0.05)*0.15;
      ctx.save();
      ctx.globalAlpha = ha;
      ctx.font = `${60*hs}px serif`; ctx.textAlign = 'center';
      // Glow
      ctx.shadowColor = '#FF69B4'; ctx.shadowBlur = 30 + Math.sin(t*0.05)*10;
      ctx.fillText('💖', W/2, H*0.32);
      ctx.restore();
    }

    // Draw beagle
    if (t > 30) {
      drawBeagle(ctx, beagleX, beagleY, 1.0, {
        time: t,
        walking,
        dir: 1,
        golden: this.saveData.goldenBeagle,
        cosmetics: this.saveData.cosmetics,
      });
    }

    // Bark at t=180
    if (t === 180) { Audio.play('bark'); Audio.play('sparkle'); }

    // Text steps
    const textEl = document.getElementById('cutscene-text');
    if (t > 220 && t < 280) {
      textEl.textContent = '"This adventure was fun.';
      textEl.classList.add('visible');
    } else if (t >= 280 && t < 360) {
      textEl.textContent = 'But my favorite thing I found was you."';
    } else if (t >= 360 && t < 440) {
      textEl.textContent = '💖 Happy Birthday 💖';
      textEl.style.fontSize = 'clamp(28px, 5vw, 44px)';
      textEl.style.color = '#FFB5C8';
    } else if (t >= 440) {
      textEl.style.fontSize = '';
      textEl.style.color = '';
      document.getElementById('btn-replay').style.display = 'block';
      textEl.textContent = '🎉 Happy 17th Birthday! 🎉';
      Audio.play('victory');
    }
  }
}

// ═══════════════════════════════════════════════
//  BOOT
// ═══════════════════════════════════════════════
let game;
window.addEventListener('DOMContentLoaded', () => {
  // Transition overlay
  const tOverlay = document.createElement('div');
  tOverlay.id = 'transition-overlay';
  document.body.appendChild(tOverlay);

  game = new BeagleGame();

  // Show menu
  game.showScreen('main-menu');
  game.phase = 'menu';

  // Audio unlock on first interaction
  document.body.addEventListener('pointerdown', () => Audio.init(), { once: true });
});

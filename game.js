// ระบบเติบโต เควส และมินิเกม
const STAGES = [
  { id: 'baby', name: '🍼 ลูกสัตว์', xp: 0 },
  { id: 'child', name: '🧸 วัยเด็ก', xp: 120 },
  { id: 'adult', name: '🌟 วัยโต', xp: 400 }
];
const QUESTS = [
  { key: 'food', name: 'ให้อาหาร 2 ครั้ง', goal: 2, xp: 20 },
  { key: 'water', name: 'ให้น้ำ 2 ครั้ง', goal: 2, xp: 20 },
  { key: 'bath', name: 'อาบน้ำ 1 ครั้ง', goal: 1, xp: 20 },
  { key: 'play', name: 'เล่นด้วย 1 ครั้ง', goal: 1, xp: 20 },
  { key: 'mini', name: 'มินิเกมใดก็ได้ 10 คะแนน', goal: 10, xp: 40 }
];
const TRICKS = [
  { anim: 'spin', label: '🌀 หมุนตัว', stage: 1 },
  { anim: 'dance', label: '💃 เต้น', stage: 2 }
];

const stageIndex = () => STAGES.reduce((found, s, i) => (game.xp >= s.xp ? i : found), 0);
const stageId = () => STAGES[stageIndex()].id;

// เติมข้อมูลใหม่ให้เซฟเก่า และรีเซ็ตเควสเมื่อขึ้นวันใหม่
function checkDaily() {
  ensureData();
  game.xp = game.xp || 0;
  const today = new Date().toLocaleDateString('sv');
  if (!game.daily || game.daily.date !== today) game.daily = { date: today, count: {}, claimed: {} };
}

function addXp(amount) {
  const before = stageIndex();
  game.xp += amount;
  if (stageIndex() > before) {
    animate('jump', '🎉', 'happy');
    return `${game.pet.name} โตเป็น${STAGES[stageIndex()].name} แล้ว!`;
  }
  return '';
}

function renderGame() {
  checkDaily();
  const i = stageIndex();
  const now = STAGES[i];
  const next = STAGES[i + 1];
  $('stage').textContent = now.name;
  $('xp-fill').style.width = next ? ((game.xp - now.xp) / (next.xp - now.xp) * 100) + '%' : '100%';
  $('xp-text').textContent = next ? `${game.xp} / ${next.xp} แต้มเติบโต` : `โตเต็มวัยแล้ว (${game.xp} แต้ม)`;
  renderQuests();
  renderTricks();
}

// สร้างปุ่มใหม่เฉพาะตอนข้อมูลเปลี่ยน
let questKey = '';
function renderQuests() {
  const key = JSON.stringify(game.daily);
  if (key === questKey) return;
  questKey = key;
  $('quests').replaceChildren(...QUESTS.map(q => {
    const done = Math.min(q.goal, game.daily.count[q.key] || 0);
    const row = document.createElement('div');
    row.className = 'card quest';
    row.innerHTML = `<div>${q.name}<br><small>${done}/${q.goal} • +${q.xp} แต้ม 🪙${q.xp}</small></div>`;
    if (game.daily.claimed[q.key]) {
      row.append('✅');
    } else if (done >= q.goal) {
      const b = document.createElement('button');
      b.className = 'primary';
      b.textContent = 'รับรางวัล';
      b.onclick = () => {
        game.daily.claimed[q.key] = true;
        game.coins += q.xp;
        const grew = addXp(q.xp);
        $('message').textContent = grew || `ได้ ${q.xp} แต้ม และ ${q.xp} เหรียญ`;
        render();
        save();
      };
      row.append(b);
    }
    return row;
  }));
}

let trickStage = -1;
function renderTricks() {
  const i = stageIndex();
  if (i === trickStage) return;
  trickStage = i;
  $('tricks').replaceChildren(...TRICKS.map(t => {
    if (i < t.stage) {
      const note = document.createElement('small');
      note.textContent = `🔒 ${t.label} เมื่อโตเป็น${STAGES[t.stage].name}`;
      return note;
    }
    const b = document.createElement('button');
    b.textContent = t.label;
    b.onclick = () => animate(t.anim, '✨', 'happy');
    return b;
  }));
}

// ---------- มินิเกม ----------
let mini = null;
const TIMES = { catch: 30, bubble: 20, memory: 45 };

function startMini(type) {
  applyTime();
  if (game.sick) return say('ป่วยอยู่ พาไปหาหมอก่อนนะ');
  if (game.stats.energy < 10) return say('เหนื่อยเกินไป ให้พักก่อนนะ');
  show('play');
  window.scrollTo(0, 0);
  const field = $('field');
  field.className = 'field-' + type;
  field.innerHTML = '';
  mini = { type, score: 0, left: TIMES[type], spawn: 0, x: 0, items: [], open: [], pairs: 0, last: performance.now() };
  if (type === 'catch') {
    field.innerHTML = '<div id="catcher"><div id="catch-pet" class="hero"></div></div>';
    mini.x = field.clientWidth / 2;
    $('catcher').style.left = mini.x + 'px';
    petView($('catch-pet'), { mood: 'happy' });
  }
  if (type === 'memory') dealCards(field);
  hud();
  mini.frame = requestAnimationFrame(tick);
}

function hud() {
  $('score').textContent = '⭐ ' + mini.score;
  $('time').textContent = '⏱️ ' + Math.ceil(mini.left);
}

function spawn(text, x, y, speed, bad) {
  const el = document.createElement('span');
  el.className = 'item';
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  const item = { el, bad, x, y, speed };
  if (mini.type === 'bubble') {
    el.onpointerdown = () => {
      mini.score = Math.max(0, mini.score + (bad ? -2 : 1));
      el.remove();
      mini.items = mini.items.filter(i => i !== item);
      hud();
    };
  }
  $('field').appendChild(el);
  mini.items.push(item);
}

function tick(t) {
  const field = $('field');
  const dt = Math.min(0.05, Math.max(0, (t - mini.last) / 1000));
  mini.last = t;
  mini.left -= dt;
  mini.spawn -= dt;
  const rx = () => 30 + Math.random() * (field.clientWidth - 60);
  if (mini.type !== 'memory' && mini.spawn <= 0) {
    const bad = Math.random() < 0.22;
    if (mini.type === 'catch') {
      mini.spawn = 0.6;
      spawn(bad ? '🧦' : ['🦴', '🍖', '🍪'][Math.floor(Math.random() * 3)], rx(), -20, 150 + Math.random() * 90, bad);
    } else {
      mini.spawn = 0.5;
      spawn(bad ? '🐝' : '🫧', rx(), field.clientHeight + 25, -(90 + Math.random() * 80), bad);
    }
  }
  const catchY = field.clientHeight - 70;
  mini.items = mini.items.filter(item => {
    item.y += item.speed * dt;
    item.el.style.top = item.y + 'px';
    const caught = mini.type === 'catch' && item.y > catchY - 25 && item.y < catchY + 35 && Math.abs(item.x - mini.x) < 52;
    if (caught) mini.score = Math.max(0, mini.score + (item.bad ? -2 : 1));
    if (caught || item.y > field.clientHeight + 40 || item.y < -40) {
      item.el.remove();
      return false;
    }
    return true;
  });
  hud();
  if (mini.left <= 0) return endMini();
  mini.frame = requestAnimationFrame(tick);
}

function dealCards(field) {
  const icons = ['🦴', '🎾', '🐟', '🥕', '🧸', '🍪'];
  const deck = [...icons, ...icons];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  deck.forEach(icon => {
    const b = document.createElement('button');
    b.className = 'flip';
    b.dataset.icon = icon;
    b.textContent = '🐾';
    b.onclick = () => flip(b);
    field.appendChild(b);
  });
}

function flip(card) {
  if (!mini || mini.open.length === 2 || mini.open.includes(card) || card.classList.contains('done')) return;
  card.textContent = card.dataset.icon;
  mini.open.push(card);
  if (mini.open.length < 2) return;
  const [a, b] = mini.open;
  const round = mini;
  if (a.dataset.icon === b.dataset.icon) {
    a.classList.add('done');
    b.classList.add('done');
    mini.open = [];
    mini.pairs++;
    mini.score += 3;
    if (mini.pairs === 6) {
      mini.score += Math.ceil(mini.left / 4);
      cancelAnimationFrame(mini.frame);
      endMini();
    } else hud();
  } else {
    setTimeout(() => {
      if (mini !== round) return;
      a.textContent = b.textContent = '🐾';
      mini.open = [];
    }, 700);
  }
}

function endMini() {
  const score = mini.score;
  mini = null;
  applyTime();
  const prize = Math.min(30, score);
  game.stats.happy = clamp(game.stats.happy + Math.min(25, score));
  game.stats.energy = clamp(game.stats.energy - 10);
  game.daily.count.mini = Math.max(game.daily.count.mini || 0, score);
  game.coins += prize;
  const grew = addXp(prize);
  save();
  const card = document.createElement('div');
  card.className = 'card result';
  card.innerHTML = `<h2>ได้ ${score} คะแนน</h2><p>+${prize} แต้มเติบโต และ 🪙 ${prize}</p><p></p>`;
  card.lastChild.textContent = grew;
  const back = document.createElement('button');
  back.className = 'primary';
  back.textContent = 'กลับห้อง';
  back.onclick = leaveMini;
  card.appendChild(back);
  $('field').className = '';
  $('field').replaceChildren(card);
}

function leaveMini() {
  if (mini) cancelAnimationFrame(mini.frame);
  mini = null;
  show('room');
  render();
  window.scrollTo(0, 0);
}

function initGame() {
  document.querySelectorAll('[data-game]').forEach(b => b.onclick = () => startMini(b.dataset.game));
  $('btn-quit').onclick = leaveMini;
  const move = e => {
    if (!mini || mini.type !== 'catch') return;
    const box = $('field').getBoundingClientRect();
    mini.x = Math.max(40, Math.min(box.width - 40, e.clientX - box.left));
    $('catcher').style.left = mini.x + 'px';
  };
  $('field').onpointerdown = move;
  $('field').onpointermove = move;
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.toggle('active', x === b));
    document.querySelectorAll('.tab').forEach(t => t.hidden = t.id !== 'tab-' + b.dataset.tab);
  });
}

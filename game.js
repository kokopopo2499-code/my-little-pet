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
  { key: 'mini', name: 'เกมรับขนมให้ได้ 10 คะแนน', goal: 10, xp: 40 }
];
const TRICKS = [
  { anim: 'spin', label: '🌀 หมุนตัว', stage: 1 },
  { anim: 'dance', label: '💃 เต้น', stage: 2 }
];

const stageIndex = () => STAGES.reduce((found, s, i) => (game.xp >= s.xp ? i : found), 0);
const stageId = () => STAGES[stageIndex()].id;

// เติมข้อมูลใหม่ให้เซฟเก่า และรีเซ็ตเควสเมื่อขึ้นวันใหม่
function checkDaily() {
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
    row.innerHTML = `<div>${q.name}<br><small>${done}/${q.goal} • +${q.xp} แต้ม</small></div>`;
    if (game.daily.claimed[q.key]) {
      row.append('✅');
    } else if (done >= q.goal) {
      const b = document.createElement('button');
      b.className = 'primary';
      b.textContent = 'รับรางวัล';
      b.onclick = () => {
        game.daily.claimed[q.key] = true;
        const grew = addXp(q.xp);
        $('message').textContent = grew || `ได้ ${q.xp} แต้มเติบโต`;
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

// ---------- มินิเกมรับขนม ----------
let mini = null;

function startMini() {
  applyTime();
  if (game.stats.energy < 10) {
    $('message').textContent = 'เหนื่อยเกินไป ให้พักก่อนนะ';
    return;
  }
  show('play');
  window.scrollTo(0, 0);
  const field = $('field');
  field.innerHTML = `<div id="catcher">${drawPet(game.pet.type, 'happy', game.pet.look, stageId())}</div>`;
  mini = { score: 0, left: 30, spawn: 0, x: field.clientWidth / 2, items: [], last: performance.now() };
  $('catcher').style.left = mini.x + 'px';
  hud();
  mini.frame = requestAnimationFrame(tick);
}

function hud() {
  $('score').textContent = '🦴 ' + mini.score;
  $('time').textContent = '⏱️ ' + Math.ceil(mini.left);
}

function tick(t) {
  const field = $('field');
  const dt = Math.min(0.05, Math.max(0, (t - mini.last) / 1000));
  mini.last = t;
  mini.left -= dt;
  mini.spawn -= dt;
  if (mini.spawn <= 0) {
    mini.spawn = 0.6;
    const bad = Math.random() < 0.25;
    const el = document.createElement('span');
    el.className = 'item';
    el.textContent = bad ? '🧦' : ['🦴', '🍖', '🍪'][Math.floor(Math.random() * 3)];
    const item = { el, bad, x: 30 + Math.random() * (field.clientWidth - 60), y: -20, speed: 150 + Math.random() * 90 };
    el.style.left = item.x + 'px';
    el.style.top = item.y + 'px';
    field.appendChild(el);
    mini.items.push(item);
  }
  const catchY = field.clientHeight - 70;
  mini.items = mini.items.filter(item => {
    item.y += item.speed * dt;
    item.el.style.top = item.y + 'px';
    const caught = item.y > catchY - 25 && item.y < catchY + 35 && Math.abs(item.x - mini.x) < 52;
    if (caught) mini.score = Math.max(0, mini.score + (item.bad ? -2 : 1));
    if (caught || item.y > field.clientHeight) {
      item.el.remove();
      return false;
    }
    return true;
  });
  hud();
  if (mini.left <= 0) return endMini();
  mini.frame = requestAnimationFrame(tick);
}

function endMini() {
  const score = mini.score;
  mini = null;
  applyTime();
  game.stats.happy = clamp(game.stats.happy + Math.min(25, score));
  game.stats.energy = clamp(game.stats.energy - 10);
  game.daily.count.mini = Math.max(game.daily.count.mini || 0, score);
  const gained = Math.min(30, score);
  const grew = addXp(gained);
  save();
  const card = document.createElement('div');
  card.className = 'card result';
  card.innerHTML = `<h2>ได้ ${score} คะแนน</h2><p>+${gained} แต้มเติบโต</p><p></p>`;
  card.lastChild.textContent = grew;
  const back = document.createElement('button');
  back.className = 'primary';
  back.textContent = 'กลับห้อง';
  back.onclick = leaveMini;
  card.appendChild(back);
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
  $('btn-game').onclick = startMini;
  $('btn-quit').onclick = leaveMini;
  const move = e => {
    if (!mini) return;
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

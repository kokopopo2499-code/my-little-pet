// ควบคุมเกม
const STATS = { food: 'ความอิ่ม', water: 'น้ำ', happy: 'ความสุข', clean: 'ความสะอาด', energy: 'พลังงาน' };
const DECAY_PER_HOUR = { food: 6, water: 8, happy: 4, clean: 3, energy: 4 };
const ACTIONS = [
  { label: '🍖 ให้อาหาร', change: { food: 25 }, text: 'อร่อยจัง!' },
  { label: '💧 ให้น้ำ', change: { water: 30 }, text: 'ชื่นใจ!' },
  { label: '🛁 อาบน้ำ', change: { clean: 35, happy: -3 }, text: 'ตัวหอมแล้ว' },
  { label: '🎾 เล่น', change: { happy: 25, energy: -15, food: -5 }, text: 'สนุกมาก!', need: 15 },
  { label: '😴 พักผ่อน', change: { energy: 35 }, text: 'ครอกฟี้...', mood: 'sleep' }
];

let game = Storage.load();
let moodTimer = null;
let tempMood = null;

const $ = id => document.getElementById(id);
const clamp = n => Math.max(0, Math.min(100, n));

function show(name) {
  ['start', 'create', 'room'].forEach(s => $('screen-' + s).hidden = s !== name);
}

// ค่าสถานะลดลงตามเวลาจริง แม้ปิดเกม
function applyTime() {
  const now = Date.now();
  const hours = Math.max(0, (now - game.updatedAt) / 3600000);
  for (const key in STATS) game.stats[key] = clamp(game.stats[key] - DECAY_PER_HOUR[key] * hours);
  game.updatedAt = now;
}

function save() {
  if (!Storage.save(game)) $('message').textContent = 'บันทึกไม่ได้ ลองปิดโหมดไม่ระบุตัวตน';
}

function render() {
  $('title').textContent = game.pet.name;
  $('owner').textContent = 'ผู้ดูแล: ' + game.player;
  $('stats').innerHTML = Object.keys(STATS).map(key => {
    const v = Math.round(game.stats[key]);
    return `<div class="stat"><span>${STATS[key]}</span><div class="bar"><i class="${v < 30 ? 'low' : ''}" style="width:${v}%"></i></div><span>${v}</span></div>`;
  }).join('');
  const sad = Object.values(game.stats).some(v => v < 30);
  $('room-pet').innerHTML = drawPet(game.pet.type, tempMood || (sad ? 'sad' : 'happy'));
}

function act(action) {
  applyTime();
  if (action.need && game.stats.energy < action.need) {
    $('message').textContent = 'เหนื่อยเกินไป ให้พักก่อนนะ';
    render();
    return;
  }
  for (const key in action.change) game.stats[key] = clamp(game.stats[key] + action.change[key]);
  $('message').textContent = action.text;
  tempMood = action.mood || 'happy';
  clearTimeout(moodTimer);
  moodTimer = setTimeout(() => { tempMood = null; render(); }, 2000);
  render();
  save();
  const box = $('room-pet');
  box.classList.remove('jump');
  if (!action.mood) { void box.offsetWidth; box.classList.add('jump'); }
}

function enterRoom() {
  applyTime();
  show('room');
  render();
  save();
}

ACTIONS.forEach(action => {
  const b = document.createElement('button');
  b.textContent = action.label;
  b.onclick = () => act(action);
  $('actions').appendChild(b);
});

$('start-pet').innerHTML = drawPet('cat', 'happy');
if (game) $('btn-start').textContent = 'เล่นต่อ';
$('btn-start').onclick = () => game ? enterRoom() : show('create');

$('form-create').onsubmit = e => {
  e.preventDefault();
  const player = $('player-name').value.trim();
  const name = $('pet-name').value.trim();
  if (!player || !name) return alert('กรุณาใส่ชื่อให้ครบ');
  game = {
    player,
    pet: { name, type: $('pet-type').value },
    stats: { food: 70, water: 70, happy: 70, clean: 70, energy: 70 },
    updatedAt: Date.now()
  };
  enterRoom();
};

$('btn-reset').onclick = () => {
  if (!confirm('ลบเซฟทั้งหมดใช่ไหม?')) return;
  Storage.clear();
  location.reload();
};

setInterval(() => {
  if (game && !$('screen-room').hidden) { applyTime(); render(); save(); }
}, 30000);

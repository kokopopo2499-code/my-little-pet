// ควบคุมเกม
const STATS = { food: 'ความอิ่ม', water: 'น้ำ', happy: 'ความสุข', clean: 'ความสะอาด', energy: 'พลังงาน' };
const ICONS = { food: '🍖', water: '💧', happy: '💖', clean: '🫧', energy: '⚡' };
const DECAY_PER_HOUR = { food: 6, water: 8, happy: 4, clean: 3, energy: 4 };
const ACTIONS = [
  { label: '🍖 ให้อาหาร', change: { food: 25 }, text: 'อร่อยจัง!', anim: 'food', prop: '🍖' },
  { label: '💧 ให้น้ำ', change: { water: 30 }, text: 'ชื่นใจ!', anim: 'water', prop: '💧' },
  { label: '🛁 อาบน้ำ', change: { clean: 35, happy: -3 }, text: 'ตัวหอมแล้ว', anim: 'bath', prop: '🫧' },
  { label: '🎾 เล่น', change: { happy: 25, energy: -15, food: -5 }, text: 'สนุกมาก!', need: 15, anim: 'play', prop: '🎾' },
  { label: '😴 พักผ่อน', change: { energy: 35 }, text: 'ครอกฟี้...', mood: 'sleep', anim: 'sleep', prop: '💤' }
];

let game = Storage.load();
let moodTimer = null;
let tempMood = null;
let tempAnim = null;

const $ = id => document.getElementById(id);
const clamp = n => Math.max(0, Math.min(100, n));

function show(name) {
  ['start', 'create', 'room', 'edit', 'play', 'vet'].forEach(s => $('screen-' + s).hidden = s !== name);
}

// ค่าสถานะลดลงตามเวลาจริง แม้ปิดเกม
function applyTime() {
  const now = Date.now();
  const hours = Math.max(0, (now - game.updatedAt) / 3600000);
  for (const key in STATS) game.stats[key] = clamp(game.stats[key] - DECAY_PER_HOUR[key] * hours);
  game.updatedAt = now;
  checkHealth();
}

// แสดงตัวสัตว์ 3D (ถ้าเครื่องไม่รองรับจะใช้ภาพ 2D)
function petView(el, options = {}) {
  const o = Object.assign({
    type: game ? game.pet.type : 'cat',
    stage: game ? stageId() : 'baby',
    mood: 'happy',
    anim: 'idle',
    wear: game ? game.wear : {},
    walk: false
  }, options);
  o.look = Object.assign(defaultLook(o.type), options.look || (game && game.pet.look));
  if (Pet3D.ok) Pet3D.show(el, o);
  else el.innerHTML = drawPet(o.type, o.mood === 'sick' ? 'sad' : o.mood, o.look, o.stage);
}

function save() {
  if (!Storage.save(game)) $('message').textContent = 'บันทึกไม่ได้ ลองปิดโหมดไม่ระบุตัวตน';
}

function render() {
  renderGame();
  $('title').textContent = game.pet.name;
  $('owner').textContent = `ผู้ดูแล: ${game.player} • 🪙 ${game.coins}`;
  $('sickbar').hidden = !game.sick;
  renderShop();
  $('stats').innerHTML = Object.keys(STATS).map(key => {
    const v = Math.round(game.stats[key]);
    return `<div class="stat" title="${STATS[key]}"><b>${ICONS[key]}</b><div class="bar"><i class="${v < 30 ? 'low' : ''}" style="width:${v}%"></i></div>${v}</div>`;
  }).join('');
  const sad = Object.values(game.stats).some(v => v < 30);
  const hasPhoto = Boolean(game.pet.photo);
  $('room-pet').className = 'hero ' + (tempAnim ? 'act-' + tempAnim : 'idle');
  const showPhoto = hasPhoto && game.view === 'photo';
  if (showPhoto) {
    const img = document.createElement('img');
    img.className = 'photo';
    img.alt = 'รูปจริงของ ' + game.pet.name;
    img.src = game.pet.photo;
    $('room-pet').replaceChildren(img);
  } else {
    petView($('room-pet'), {
      mood: tempMood || (game.sick ? 'sick' : sad ? 'sad' : 'happy'),
      anim: tempAnim || 'idle',
      walk: true
    });
    $('room-pet').className = 'hero ' + (Pet3D.ok ? '' : tempAnim ? 'act-' + tempAnim : 'idle');
  }
  $('btn-view').hidden = !hasPhoto;
  $('btn-view').textContent = showPhoto ? '🎨 ดูตัวการ์ตูน' : '📷 ดูรูปจริง';
  $('btn-photo').textContent = hasPhoto ? '🖼️ เปลี่ยนรูป' : '🖼️ ใส่รูปสัตว์เลี้ยง';
}

// ย่อรูปให้เล็กลง เพื่อให้เก็บในเครื่องได้
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return reject(new Error('ใช้ได้เฉพาะรูป JPG, PNG หรือ WebP'));
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 600 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น'));
    };
    img.src = url;
  });
}

let newPhoto = null;
let photoJob = Promise.resolve();

$('create-photo').onchange = e => {
  const file = e.target.files[0];
  newPhoto = null;
  $('preview').hidden = true;
  if (!file) return;
  photoJob = readPhoto(file).then(data => {
    newPhoto = data;
    $('preview').src = data;
    $('preview').hidden = false;
  }).catch(err => { e.target.value = ''; alert(err.message); });
};

$('btn-photo').onclick = () => $('room-photo').click();

$('room-photo').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = await readPhoto(file);
    const old = { photo: game.pet.photo, view: game.view };
    game.pet.photo = data;
    game.view = 'photo';
    if (Storage.save(game)) {
      $('message').textContent = 'บันทึกรูปแล้ว';
    } else {
      game.pet.photo = old.photo;
      game.view = old.view;
      $('message').textContent = 'พื้นที่ไม่พอ บันทึกรูปไม่ได้';
    }
    render();
  } catch (err) {
    $('message').textContent = err.message;
  }
};

$('btn-view').onclick = () => {
  game.view = game.view === 'photo' ? 'cartoon' : 'photo';
  render();
  save();
};

function act(action) {
  applyTime();
  if (action.need && game.stats.energy < action.need) {
    $('message').textContent = 'เหนื่อยเกินไป ให้พักก่อนนะ';
    render();
    return;
  }
  checkDaily();
  if (game.sick && action.anim === 'play') {
    $('message').textContent = 'ป่วยอยู่ เล่นไม่ไหว พาไปหาหมอก่อนนะ';
    return;
  }
  // เควสนับทุกครั้ง แต่แต้มโบนัสได้เฉพาะตอนที่สัตว์ต้องการจริง
  const main = Object.keys(action.change)[0];
  const needed = game.stats[main] < 90;
  game.daily.count[action.anim] = (game.daily.count[action.anim] || 0) + 1;
  for (const key in action.change) game.stats[key] = clamp(game.stats[key] + action.change[key]);
  animate(action.anim, action.prop, action.mood || 'happy');
  const grew = needed ? addXp(5) : '';
  $('message').textContent = grew || action.text + (needed ? ' +5 แต้ม' : ' (ยังไม่ต้องการ ไม่ได้แต้ม)');
  render();
  save();
}

// เล่นท่าทางชั่วคราว แล้วกลับมาเดินเล่น
function animate(anim, prop, mood) {
  tempAnim = anim;
  tempMood = mood;
  $('prop').textContent = prop;
  clearTimeout(moodTimer);
  moodTimer = setTimeout(() => {
    tempAnim = null;
    tempMood = null;
    $('prop').textContent = '';
    render();
  }, 3000);
  render();
}

function enterRoom() {
  applyTime();
  checkDaily();
  show('room');
  render();
  save();
}

ACTIONS.forEach(action => {
  const b = document.createElement('button');
  const [icon, ...words] = action.label.split(' ');
  b.innerHTML = `${icon}<span>${words.join(' ')}</span>`;
  b.onclick = () => act(action);
  $('actions').appendChild(b);
});

initGame();
initShop();
if (game) checkDaily();
petView($('start-pet'));
if (game) $('btn-start').textContent = 'เล่นต่อ';
$('btn-start').onclick = () => game ? enterRoom() : show('create');

$('form-create').onsubmit = async e => {
  e.preventDefault();
  await photoJob;
  const player = $('player-name').value.trim();
  const name = $('pet-name').value.trim();
  if (!player || !name) return alert('กรุณาใส่ชื่อให้ครบ');
  game = {
    player,
    pet: { name, type: $('pet-type').value, photo: newPhoto },
    view: newPhoto ? 'photo' : 'cartoon',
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

$('room-pet').onclick = () => animate('jump', '💕', 'happy');

// ---------- ปั้นตัวการ์ตูน ----------
const LOOK_KEYS = ['ears', 'muzzle', 'pattern', 'tail', 'main', 'patch'];
let pickTarget = 'main';

const readLook = () => Object.fromEntries(LOOK_KEYS.map(k => [k, $('look-' + k).value]));
const preview = () => petView($('edit-pet'), { look: readLook() });

function setPick(target) {
  pickTarget = target;
  $('pick-main').classList.toggle('on', target === 'main');
  $('pick-patch').classList.toggle('on', target === 'patch');
}

$('btn-edit').onclick = () => {
  const look = Object.assign(defaultLook(game.pet.type), game.pet.look);
  LOOK_KEYS.forEach(k => $('look-' + k).value = look[k]);
  $('picker').hidden = !game.pet.photo;
  if (game.pet.photo) {
    const img = new Image();
    img.onload = () => {
      const canvas = $('pick-canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext('2d').drawImage(img, 0, 0);
    };
    img.src = game.pet.photo;
  }
  setPick('main');
  preview();
  show('edit');
  window.scrollTo(0, 0);
};

$('form-look').oninput = preview;
$('pick-main').onclick = () => setPick('main');
$('pick-patch').onclick = () => setPick('patch');

// ดูดสีเฉลี่ยจากจุดที่แตะ
$('pick-canvas').onclick = e => {
  const canvas = $('pick-canvas');
  const box = canvas.getBoundingClientRect();
  const x = Math.round((e.clientX - box.left) * canvas.width / box.width);
  const y = Math.round((e.clientY - box.top) * canvas.height / box.height);
  const data = canvas.getContext('2d').getImageData(Math.max(0, x - 4), Math.max(0, y - 4), 9, 9).data;
  const sum = [0, 0, 0];
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    for (let c = 0; c < 3; c++) sum[c] += data[i + c];
    count++;
  }
  if (!count) return;
  $('look-' + pickTarget).value = '#' + sum.map(v => Math.round(v / count).toString(16).padStart(2, '0')).join('');
  preview();
};

$('form-look').onsubmit = e => {
  e.preventDefault();
  const old = { look: game.pet.look, view: game.view };
  game.pet.look = readLook();
  game.view = 'cartoon';
  const ok = Storage.save(game);
  if (!ok) { game.pet.look = old.look; game.view = old.view; }
  show('room');
  $('message').textContent = ok ? 'บันทึกตัวการ์ตูนแล้ว' : 'บันทึกไม่ได้ พื้นที่ไม่พอ';
  render();
  window.scrollTo(0, 0);
};

$('btn-cancel').onclick = () => { show('room'); render(); window.scrollTo(0, 0); };

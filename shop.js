// ร้านค้า กระเป๋า เสื้อผ้า และสุขภาพ
const FOODS = [
  { id: 'milk', name: '🥛 นมอุ่น', price: 10, info: 'น้ำ +50 พลังงาน +10', change: { water: 50, energy: 10 }, anim: 'water' },
  { id: 'meat', name: '🥩 เนื้อย่าง', price: 15, info: 'อิ่ม +50 ความสุข +5', change: { food: 50, happy: 5 }, anim: 'food' },
  { id: 'cake', name: '🍰 เค้กสัตว์เลี้ยง', price: 25, info: 'อิ่ม +25 ความสุข +35', change: { food: 25, happy: 35 }, anim: 'food' },
  { id: 'medicine', name: '💊 ยา', price: 25, info: 'รักษาอาการป่วยที่บ้าน', change: {}, anim: 'water' }
];
const CLOTHES = [
  { id: 'bow', slot: 'neck', name: '🎀 โบว์', price: 40 },
  { id: 'cap', slot: 'hat', name: '🧢 หมวกแก๊ป', price: 50 },
  { id: 'party', slot: 'hat', name: '🥳 หมวกปาร์ตี้', price: 60 },
  { id: 'glasses', slot: 'face', name: '👓 แว่นตา', price: 80 },
  { id: 'sweater-red', slot: 'body', name: '🧥 เสื้อแดง', price: 100 },
  { id: 'sweater-blue', slot: 'body', name: '👕 เสื้อฟ้า', price: 100 },
  { id: 'crown', slot: 'hat', name: '👑 มงกุฎ', price: 200 }
];
const VET_PRICE = 30;

// เติมข้อมูลให้เซฟเก่า
function ensureData() {
  game.coins = game.coins === undefined ? 100 : game.coins;
  game.inv = game.inv || {};
  game.owned = game.owned || [];
  game.wear = game.wear || {};
}

function checkHealth() {
  const s = game.stats;
  if (!game.sick && (s.clean < 25 || s.food < 20 || s.water < 20)) game.sick = true;
}

function cure() {
  game.sick = false;
  game.stats.clean = Math.max(game.stats.clean, 60);
  game.stats.food = Math.max(game.stats.food, 50);
  game.stats.water = Math.max(game.stats.water, 50);
}

function say(text) {
  $('message').textContent = text;
}

function commit(text) {
  say(text);
  render();
  save();
}

function buy(item) {
  if (game.coins < item.price) return say('เหรียญไม่พอ ทำเควสหรือเล่นมินิเกมเพิ่มนะ');
  game.coins -= item.price;
  if (item.slot) {
    game.owned.push(item.id);
    game.wear[item.slot] = item.id;
    game.view = 'cartoon';
  } else {
    game.inv[item.id] = (game.inv[item.id] || 0) + 1;
  }
  commit('ซื้อ ' + item.name + ' แล้ว');
}

function useFood(item) {
  applyTime();
  if (item.id === 'medicine') {
    if (!game.sick) return say('ไม่ได้ป่วย ไม่ต้องกินยา');
    cure();
  }
  game.inv[item.id]--;
  for (const key in item.change) game.stats[key] = clamp(game.stats[key] + item.change[key]);
  game.view = 'cartoon';
  animate(item.anim, item.name.split(' ')[0], 'happy');
  commit(item.id === 'medicine' ? 'หายป่วยแล้ว!' : 'อร่อยมาก!');
}

let shopKey = '';
function renderShop() {
  const key = JSON.stringify([game.coins, game.inv, game.owned, game.wear]);
  if (key === shopKey) return;
  shopKey = key;
  const card = (title, sub, buttons) => {
    const row = document.createElement('div');
    row.className = 'card quest';
    row.innerHTML = `<div>${title}<br><small>${sub}</small></div>`;
    buttons.forEach(([label, fn, primary]) => {
      const b = document.createElement('button');
      b.textContent = label;
      if (primary) b.className = 'primary';
      b.onclick = fn;
      row.append(b);
    });
    return row;
  };
  $('shop-food').replaceChildren(...FOODS.map(item => {
    const n = game.inv[item.id] || 0;
    const buttons = [[`🪙 ${item.price}`, () => buy(item), true]];
    if (n) buttons.push(['ใช้', () => useFood(item)]);
    return card(item.name, `${item.info} • มี ${n}`, buttons);
  }));
  $('shop-clothes').replaceChildren(...CLOTHES.map(item => {
    if (!game.owned.includes(item.id)) return card(item.name, 'ยังไม่มี', [[`🪙 ${item.price}`, () => buy(item), true]]);
    const on = game.wear[item.slot] === item.id;
    return card(item.name, on ? 'กำลังใส่' : 'อยู่ในตู้', [[on ? 'ถอด' : 'ใส่', () => {
      if (on) delete game.wear[item.slot];
      else game.wear[item.slot] = item.id;
      game.view = 'cartoon';
      commit(on ? 'ถอดแล้ว' : 'ใส่แล้ว สวยมาก!');
    }]]);
  }));
}

// ---------- หาหมอ ----------
let checked = false;

function renderVet() {
  petView($('vet-pet'), { mood: game.sick ? 'sick' : 'happy' });
  $('btn-check').hidden = checked;
  $('btn-treat').hidden = !(checked && game.sick);
  $('btn-treat').textContent = game.coins >= VET_PRICE ? `💉 รักษา (🪙 ${VET_PRICE})` : '💉 รักษาฟรี (เหรียญไม่พอ)';
}

function openVet() {
  applyTime();
  checked = false;
  show('vet');
  $('vet-text').textContent = 'สวัสดีครับ ให้หมอดูอาการหน่อยนะ';
  renderVet();
  window.scrollTo(0, 0);
}

function initShop() {
  $('btn-vet').onclick = openVet;
  $('btn-check').onclick = () => {
    checked = true;
    const low = Object.keys(STATS).reduce((a, b) => (game.stats[a] <= game.stats[b] ? a : b));
    $('vet-text').textContent = game.sick
      ? '🤒 ป่วยเพราะขาดการดูแล หมอรักษาให้ได้ครับ'
      : `💪 แข็งแรงดี! เรื่องที่ควรดูต่อคือ${STATS[low]} (${Math.round(game.stats[low])})`;
    renderVet();
  };
  $('btn-treat').onclick = () => {
    game.coins = Math.max(0, game.coins - VET_PRICE);
    cure();
    save();
    $('vet-text').textContent = '✨ รักษาหายแล้ว! อย่าลืมให้อาหาร น้ำ และอาบน้ำนะครับ';
    renderVet();
  };
  $('btn-leave').onclick = () => { show('room'); say(''); render(); window.scrollTo(0, 0); };
}

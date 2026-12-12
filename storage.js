// บันทึกและโหลดข้อมูลเกม
const SAVE_KEY = 'mlp_save_v1';

const Storage = {
  load() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY));
      return data && data.pet && data.stats ? data : null;
    } catch (e) {
      return null;
    }
  },
  save(data) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  },
  clear() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }
};

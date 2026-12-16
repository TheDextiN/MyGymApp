export const now = new Date();
export const todayIdx = (now.getDay() + 6) % 7;
const mon = new Date(now);
mon.setDate(now.getDate() - todayIdx);
export const dayDate = i => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; };
export const parseKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
export const dkey =i => { const d = dayDate(i); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

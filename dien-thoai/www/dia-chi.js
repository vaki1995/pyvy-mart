/** "192.168.1.20" thành "http://192.168.1.20:3000", "pyvymart.vn" thành "https://pyvymart.vn". Không đọc được thì trả về chuỗi rỗng. */
function docDiaChi(s) {
  let t = String(s ?? '').trim().replace(/\s+/g, '');
  if (!t) return '';
  const coGiaoThuc = /^https?:\/\//i.test(t), ten = t.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].replace(/:\d+$/, ''), trongTiem = /^\d+(\.\d+){3}$/.test(ten) || !ten.includes('.') || ten.endsWith('.local');
  if (!coGiaoThuc) t = (trongTiem ? 'http://' : 'https://') + t;
  let u; try { u = new URL(t); } catch { return ''; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname || u.username) return '';
  if (/^\d+(\.\d+)*$/.test(ten) && u.hostname !== ten) return '';
  if (!trongTiem && u.protocol === 'http:') u.protocol = 'https:';
  if (trongTiem && !u.port && u.protocol === 'http:' && !/:80(\/|$)/.test(t)) u.port = '3000';
  return u.origin;
}
if (typeof module !== 'undefined') module.exports = { docDiaChi };

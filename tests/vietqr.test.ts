import jsQR from 'jsqr';
import { expect, it } from 'vitest';
import { crc, noiDungQr, veQr } from '../lib/vietqr';

const tk = { bin: '970436', so: '0123456789', ten: 'TIEM THU' };
it('crc đúng với giá trị kiểm tra chuẩn', () => expect(crc('123456789')).toBe('29B1'));
it('mã có đủ ngân hàng, tài khoản, số tiền và lời nhắn', () => {
  const s = noiDungQr(tk, 125000, 'PYVY ĐƠN 12');
  expect(s).toBe('00020101021238540010A00000072701240006970436011001234567890208QRIBFTTA530370454061250005802VN62130809PYVY N 126304' + s.slice(-4));
  expect(crc(s.slice(0, -4))).toBe(s.slice(-4));
});
it('máy quét đọc lại được đúng nội dung', () => {
  const s = noiDungQr(tk, 125000, 'PYVY DON 12'), { size, d } = veQr(s), k = 6, w = (size + 8) * k, px = new Uint8ClampedArray(w * w * 4).fill(255);
  for (const [, x, y] of d.matchAll(/M(\d+) (\d+)/g)) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) px.fill(0, (((+y + 4) * k + i) * w + (+x + 4) * k + j) * 4, (((+y + 4) * k + i) * w + (+x + 4) * k + j) * 4 + 3);
  expect(jsQR(px, w, w)?.data).toBe(s);
});

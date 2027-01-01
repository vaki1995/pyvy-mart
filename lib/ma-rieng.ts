/** Mã ngẫu nhiên. Không dùng crypto.randomUUID vì trình duyệt tắt hàm đó khi mở tiệm qua địa chỉ trong mạng wifi (http). */
export const maRieng = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

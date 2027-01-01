import { afterEach, expect, it, vi } from 'vitest';
import { linkAnh, luuAnh } from '../lib/kho-anh';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
it('tải ảnh lên Supabase Storage bằng khóa bí mật', async () => {
  vi.stubEnv('SUPABASE_URL', 'https://thu.supabase.co/'); vi.stubEnv('SUPABASE_SECRET_KEY', 'khoa-thu');
  const goi = vi.fn(async (_u: string, _o: RequestInit) => new Response('{}')); vi.stubGlobal('fetch', goi);
  const ten = (await luuAnh(new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'a.jpg'))).replace('/anh/', '');
  expect(goi.mock.calls[0][0]).toBe(`https://thu.supabase.co/storage/v1/object/anh/${ten}`);
  expect(goi.mock.calls[0][1].headers).toMatchObject({ apikey: 'khoa-thu', 'content-type': 'image/jpeg' });
  expect(linkAnh(ten)).toBe(`https://thu.supabase.co/storage/v1/object/public/anh/${ten}`);
  goi.mockResolvedValueOnce(new Response('x', { status: 403 })); vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(luuAnh(new File([new Uint8Array([0xff, 0xd8, 0xff])], 'a.jpg'))).rejects.toThrow('Kho ảnh không nhận');
});

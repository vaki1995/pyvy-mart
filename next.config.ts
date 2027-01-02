import type { NextConfig } from 'next';

const config: NextConfig = {
  // App Windows cần bản gọn có sẵn máy chủ, xem may-tinh/.
  ...(process.env.PYVY_DONG_GOI ? { output: 'standalone', outputFileTracingExcludes: { '/**': ['./.data/**', './du-lieu/**', './.env*', './may-tinh/**', './dien-thoai/**'] } } : {}),
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  outputFileTracingIncludes: { '/**': ['./db/migrations/*.sql'] },
  experimental: { serverActions: { bodySizeLimit: '20mb' } },
};
export default config;

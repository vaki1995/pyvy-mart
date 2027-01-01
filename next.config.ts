import type { NextConfig } from 'next';

const config: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  outputFileTracingIncludes: { '/**': ['./db/migrations/*.sql'] },
  experimental: { serverActions: { bodySizeLimit: '20mb' } },
};
export default config;

import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

export default {
  devIndicators: false,
  outputFileTracingRoot: root,
  turbopack: { root },
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
};

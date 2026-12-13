import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'enlace-turnos-mineria',
    compatibilityDate: '2026-12-08',
    domains: ['turnos.redenlace.cl'],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      notFoundHandling: 'single-page-application',
    },
  },
});

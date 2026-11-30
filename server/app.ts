import fs from 'node:fs';
import path from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { pingDatabase } from './mysql.js';
import {
  buildFlaggingCsv,
  getFlaggingReportRows,
  getPatientDetailByNorm,
  listPatientsSummary,
  type SortDirection,
  type SortField,
} from './service.js';
import { FLAG_RULES_MATRIX, type FlagLevel } from '../shared/rules.js';

const VALID_FLAGS = new Set<string>(['overdue', 'cycle_limit', 'mid_eval', 'safe']);
const VALID_SORTS = new Set<string>(['priority', 'norm', 'name', 'kunjunganKe', 'periodeKe', 'tglAwal', 'tglAkhir']);

function parseFlag(raw: string | undefined): FlagLevel | 'all' {
  if (raw && VALID_FLAGS.has(raw)) {
    return raw as FlagLevel;
  }
  return 'all';
}

function parseSort(raw: string | undefined): SortField {
  if (raw && VALID_SORTS.has(raw)) {
    return raw as SortField;
  }
  return 'priority';
}

function parsePeriod(raw: string | undefined): number | 'all' {
  if (!raw || raw === 'all') return 'all';
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 'all';
}

function parseIsoDate(raw: string | undefined): string {
  if (!raw) return '';
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '';
}

function handleDbError(c: { json: (body: unknown, status?: 503) => Response }, err: unknown): Response {
  const msg = err instanceof Error ? err.message : 'Unknown database error';
  console.error('[RehabMed DB Error]', msg);
  return c.json(
    {
      error: 'Koneksi database SIMRS gagal',
      message: 'Tidak dapat mengambil data monitoring dari server MySQL saat ini.',
    },
    503
  );
}

export function createApp(): Hono {
  const app = new Hono();

  app.get('/api/health', async (c) => {
    try {
      await pingDatabase();
      return c.json({ ok: true, engine: 'mysql', mode: 'read-only-monitoring' });
    } catch (err) {
      return handleDbError(c, err);
    }
  });

  app.get('/api/patients', async (c) => {
    const search = c.req.query('q') ?? '';
    const flag = parseFlag(c.req.query('flag'));
    const period = parsePeriod(c.req.query('period'));
    const dateFrom = parseIsoDate(c.req.query('dateFrom'));
    const dateTo = parseIsoDate(c.req.query('dateTo'));
    const sortBy = parseSort(c.req.query('sortBy'));
    const sortDir: SortDirection = c.req.query('sortDir') === 'desc' ? 'desc' : 'asc';
    const page = Number.parseInt(c.req.query('page') ?? '1', 10) || 1;
    const pageSize = Number.parseInt(c.req.query('pageSize') ?? '15', 10) || 15;
    const forceRefresh = c.req.query('refresh') === '1';

    try {
      const result = await listPatientsSummary({
        search,
        flag,
        period,
        dateFrom,
        dateTo,
        sortBy,
        sortDir,
        page,
        pageSize,
        forceRefresh,
      });

      return c.json(result);
    } catch (err) {
      return handleDbError(c, err);
    }
  });

  app.get('/api/patients/:norm', async (c) => {
    const norm = decodeURIComponent(c.req.param('norm'));
    try {
      const detail = await getPatientDetailByNorm(norm);
      if (!detail) {
        return c.json(
          {
            error: 'Data pasien tidak ditemukan',
            message: `NORM ${norm} tidak terdaftar pada monitoring rehabilitasi medik.`,
          },
          404
        );
      }
      return c.json(detail);
    } catch (err) {
      return handleDbError(c, err);
    }
  });

  app.get('/api/reports/flagging', async (c) => {
    const search = c.req.query('q') ?? '';
    const flag = parseFlag(c.req.query('flag'));
    const period = parsePeriod(c.req.query('period'));
    const dateFrom = parseIsoDate(c.req.query('dateFrom'));
    const dateTo = parseIsoDate(c.req.query('dateTo'));
    const forceRefresh = c.req.query('refresh') === '1';
    try {
      const data = await getFlaggingReportRows({ search, flag, period, dateFrom, dateTo, forceRefresh });
      return c.json({
        rules: FLAG_RULES_MATRIX,
        summary: data.summary,
        rows: data.rows,
      });
    } catch (err) {
      return handleDbError(c, err);
    }
  });

  app.get('/api/reports/flagging.csv', async (c) => {
    const search = c.req.query('q') ?? '';
    const flag = parseFlag(c.req.query('flag'));
    const period = parsePeriod(c.req.query('period'));
    const dateFrom = parseIsoDate(c.req.query('dateFrom'));
    const dateTo = parseIsoDate(c.req.query('dateTo'));
    const forceRefresh = c.req.query('refresh') === '1';
    try {
      const data = await getFlaggingReportRows({ search, flag, period, dateFrom, dateTo, forceRefresh });
      const csv = buildFlaggingCsv(data.rows);
      const stamp = data.summary.referenceDate;

      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="laporan-flagging-rehabmed-${stamp}.csv"`,
        },
      });
    } catch (err) {
      return handleDbError(c, err);
    }
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use('/*', serveStatic({ root: './dist' }));
    app.get('*', (c) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        return c.html(fs.readFileSync(indexPath, 'utf-8'));
      }
      return c.notFound();
    });
  }

  return app;
}

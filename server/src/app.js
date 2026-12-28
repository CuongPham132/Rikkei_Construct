import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import { pingDb } from './config/db.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';
import authRoutes from './modules/auth/auth.routes.js';
import systemLogsRoutes from './modules/system-logs/systemLogs.routes.js';
import accountsRoutes from './modules/accounts/accounts.routes.js';
import rolesRoutes from './modules/roles/roles.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import attachmentsRoutes from './modules/attachments/attachments.routes.js';
import hrRoutes from './modules/hr/hr.routes.js';
import projectsRoutes from './modules/projects/projects.routes.js';
import progressRoutes from './modules/progress/progress.routes.js';
import siteRoutes from './modules/site/site.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import contractsRoutes from './modules/contracts/contracts.routes.js';
import financeRoutes from './modules/finance/finance.routes.js';
import attendanceRoutes from './modules/hr/attendance.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin }));
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res) => {
    if (await pingDb()) return res.json({ status: 'ok', db: true });
    res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Không kết nối được database' } });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/system-logs', systemLogsRoutes);
  app.use('/api/accounts', accountsRoutes);
  app.use('/api/roles', rolesRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/attachments', attachmentsRoutes);
  app.use('/api/hr', hrRoutes);
  app.use('/api/projects', projectsRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/site', siteRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/contracts', contractsRoutes);
  app.use('/api/finance', financeRoutes);
  app.use('/api/hr/attendance', attendanceRoutes);
  app.use('/api/reports', reportsRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

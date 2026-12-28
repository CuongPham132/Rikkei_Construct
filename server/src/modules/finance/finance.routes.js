import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { financeController } from './finance.controller.js';
import {
  createBudgetSchema,
  createBudgetAdjustmentSchema,
  createTransactionSchema,
  createAdvanceSchema,
  createSettlementSchema,
  createPayrollSchema,
} from './finance.schema.js';

const router = Router();
router.use(requireAuth, requireActiveUser);

router.get('/overview', requirePermission('CN04_VIEW'), asyncHandler(financeController.getOverview));
router.get('/categories', requirePermission('CN04_VIEW'), asyncHandler(financeController.listCategories));

router.get('/budgets', requirePermission('CN04_VIEW'), asyncHandler(financeController.listBudgets));
router.post('/budgets', requirePermission('CN04_MANAGE'), validate({ body: createBudgetSchema }), asyncHandler(financeController.createBudget));
router.post('/budgets/:id/adjustments', requirePermission('CN04_VIEW'), validate({ body: createBudgetAdjustmentSchema }), asyncHandler(financeController.proposeAdjustment));
router.post('/budget-adjustments/:id/approve', requirePermission('CN04_APPROVE'), asyncHandler(financeController.approveAdjustment));

router.get('/transactions', requirePermission('CN04_VIEW'), asyncHandler(financeController.listTransactions));
router.post('/transactions', requirePermission('CN04_MANAGE'), validate({ body: createTransactionSchema }), asyncHandler(financeController.createTransaction));

router.get('/advances', requirePermission('CN04_VIEW'), asyncHandler(financeController.listAdvances));
router.post('/advances', validate({ body: createAdvanceSchema }), asyncHandler(financeController.createAdvance));
router.post('/advances/:id/approve', requirePermission('CN04_APPROVE'), asyncHandler(financeController.approveAdvance));
router.post('/advances/:id/disburse', requirePermission('CN04_MANAGE'), asyncHandler(financeController.disburseAdvance));
router.post('/advances/:id/settle', requirePermission('CN04_MANAGE'), validate({ body: createSettlementSchema }), asyncHandler(financeController.settleAdvance));

router.get('/receivables', requirePermission('CN04_VIEW'), asyncHandler(financeController.listReceivables));
router.get('/payables', requirePermission('CN04_VIEW'), asyncHandler(financeController.listPayables));

router.get('/payrolls', requirePermission('CN04_VIEW'), asyncHandler(financeController.listPayrolls));
router.post('/payrolls', requirePermission('CN04_MANAGE'), validate({ body: createPayrollSchema }), asyncHandler(financeController.generatePayroll));

export default router;

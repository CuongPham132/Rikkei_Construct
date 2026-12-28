import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { query, execute, pool } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import { hrRepository } from './hr.repository.js';

const recordSchema = z.object({
  project_id: z.coerce.number().int().positive().optional().nullable(),
  attendance_date: z.string().trim().min(1),
  work_days: z.coerce.number().min(0.25).max(1).default(1),
  attendance_status: z.enum(['BINH_THUONG', 'NGHI_PHEP', 'NGHI_KHONG_PHEP', 'NGHI_KHAC']).default('BINH_THUONG'),
  note: z.string().trim().optional().nullable(),
});

const correctionSchema = z.object({
  requested_work_days: z.coerce.number().min(0).max(1),
  reason: z.string().trim().min(1, 'Vui lòng nhập lý do điều chỉnh'),
});

const router = Router();
router.use(requireAuth, requireActiveUser);

router.get('/', asyncHandler(async (req, res) => {
  const canConfirm = req.user.permissions.includes('CN05_ATTENDANCE_CONFIRM') || req.user.permissions.includes('CN05_VIEW');
  if (canConfirm) {
    const rows = await query(
      `SELECT a.*, e.employee_code, e.full_name, p.project_name
       FROM attendance a
       INNER JOIN employees e ON e.id = a.employee_id
       LEFT JOIN projects p ON p.id = a.project_id
       ORDER BY a.attendance_date DESC, a.id DESC`,
    );
    return res.json({ data: rows });
  }
  const emp = await hrRepository.findEmployeeByUserId(req.user.id);
  if (!emp) return res.json({ data: [] });
  const rows = await query(
    `SELECT a.*, p.project_name
     FROM attendance a
     LEFT JOIN projects p ON p.id = a.project_id
     WHERE a.employee_id = ?
     ORDER BY a.attendance_date DESC, a.id DESC`,
    [emp.id],
  );
  res.json({ data: rows });
}));

router.post('/', requirePermission('CN05_ATTENDANCE_RECORD'), validate({ body: recordSchema }), asyncHandler(async (req, res) => {
  const emp = await hrRepository.findEmployeeByUserId(req.user.id);
  if (!emp) throw new AppError(400, 'NO_EMPLOYEE', 'Tài khoản chưa liên kết hồ sơ nhân viên');
  const d = req.body;
  const r = await execute(
    `INSERT INTO attendance (employee_id, project_id, attendance_date, work_days, attendance_status, confirmation_status, note)
     VALUES (?, ?, ?, ?, ?, 'CHO_XAC_NHAN', ?)`,
    [emp.id, d.project_id || null, d.attendance_date, d.work_days, d.attendance_status, d.note || null],
  );
  res.status(201).json({ data: { id: r.insertId } });
}));

router.post('/:id/confirm', requirePermission('CN05_ATTENDANCE_CONFIRM'), asyncHandler(async (req, res) => {
  const r = await execute(
    "UPDATE attendance SET confirmation_status = 'DA_XAC_NHAN', confirmed_by = ?, confirmed_at = NOW(3) WHERE id = ? AND confirmation_status = 'CHO_XAC_NHAN'",
    [req.user.id, Number(req.params.id)],
  );
  if (r.affectedRows === 0) throw new AppError(422, 'INVALID_STATUS', 'Bản ghi chấm công không tồn tại hoặc đã xác nhận');
  res.json({ message: 'Đã xác nhận chấm công' });
}));

router.post('/:id/corrections', requirePermission('CN05_ATTENDANCE_RECORD'), validate({ body: correctionSchema }), asyncHandler(async (req, res) => {
  const emp = await hrRepository.findEmployeeByUserId(req.user.id);
  if (!emp) throw new AppError(400, 'NO_EMPLOYEE', 'Tài khoản chưa liên kết hồ sơ nhân viên');
  const r = await execute(
    `INSERT INTO attendance_corrections (attendance_id, employee_id, requested_work_days, reason, status)
     VALUES (?, ?, ?, ?, 'CHO_XU_LY')`,
    [Number(req.params.id), emp.id, req.body.requested_work_days, req.body.reason],
  );
  res.status(201).json({ data: { id: r.insertId } });
}));

router.post('/corrections/:id/approve', requirePermission('CN05_ATTENDANCE_CONFIRM'), asyncHandler(async (req, res) => {
  const [corr] = await query('SELECT * FROM attendance_corrections WHERE id = ? LIMIT 1', [Number(req.params.id)]);
  if (!corr || corr.status !== 'CHO_XU_LY') throw new AppError(422, 'INVALID_STATUS', 'Yêu cầu điều chỉnh không hợp lệ');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("UPDATE attendance_corrections SET status = 'CHAP_NHAN', reviewed_by = ?, reviewed_at = NOW(3) WHERE id = ?", [req.user.id, corr.id]);
    await conn.query('UPDATE attendance SET work_days = ? WHERE id = ?', [corr.requested_work_days, corr.attendance_id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  res.json({ message: 'Đã chấp thuận điều chỉnh chấm công' });
}));

export default router;

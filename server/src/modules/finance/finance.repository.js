import { query, execute, pool } from '../../config/db.js';

export const financeRepository = {
  async getOverview() {
    const [inc] = await query("SELECT COALESCE(SUM(amount), 0) AS total FROM financial_transactions WHERE transaction_type = 'INCOME'");
    const [exp] = await query("SELECT COALESCE(SUM(amount), 0) AS total FROM financial_transactions WHERE transaction_type = 'EXPENSE'");
    const [bud] = await query('SELECT COALESCE(SUM(total_budget), 0) AS total FROM project_budgets');
    const [rec] = await query('SELECT COALESCE(SUM(total_amount - paid_amount), 0) AS total FROM receivables');
    const [pay] = await query('SELECT COALESCE(SUM(total_amount - paid_amount), 0) AS total FROM payables');
    return {
      totalIncome: Number(inc.total),
      totalExpense: Number(exp.total),
      totalBudget: Number(bud.total),
      totalReceivable: Number(rec.total),
      totalPayable: Number(pay.total),
    };
  },

  async findCategories() {
    return query('SELECT * FROM financial_categories ORDER BY transaction_type, id');
  },

  async findBudgets() {
    return query(
      `SELECT pb.*, p.project_code, p.project_name
       FROM project_budgets pb
       INNER JOIN projects p ON p.id = pb.project_id
       ORDER BY pb.id DESC`,
    );
  },

  async findBudgetById(id) {
    const rows = await query('SELECT * FROM project_budgets WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async createBudget(data, createdBy) {
    const code = `NS-${Date.now().toString().slice(-6)}`;
    const res = await execute(
      'INSERT INTO project_budgets (project_id, budget_code, total_budget, created_by) VALUES (?, ?, ?, ?)',
      [data.project_id, code, data.total_budget, createdBy],
    );
    return res.insertId;
  },

  async createBudgetAdjustment(budgetId, oldAmount, data, proposedBy) {
    const res = await execute(
      'INSERT INTO budget_adjustments (budget_id, old_amount, proposed_amount, reason, proposed_by, status) VALUES (?, ?, ?, ?, ?, ?)',
      [budgetId, oldAmount, data.proposed_amount, data.reason, proposedBy, 'CHO_DUYET'],
    );
    return res.insertId;
  },

  async findAdjustmentById(id) {
    const rows = await query('SELECT * FROM budget_adjustments WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async approveBudgetAdjustment(adj, reviewerId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        "UPDATE budget_adjustments SET status = 'DA_DUYET', reviewed_by = ?, reviewed_at = NOW(3) WHERE id = ?",
        [reviewerId, adj.id],
      );
      await conn.query('UPDATE project_budgets SET total_budget = ? WHERE id = ?', [adj.proposed_amount, adj.budget_id]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async findTransactions() {
    return query(
      `SELECT ft.*, fc.name AS category_name, p.project_code, p.project_name, u.name AS created_by_name
       FROM financial_transactions ft
       INNER JOIN financial_categories fc ON fc.id = ft.category_id
       LEFT JOIN projects p ON p.id = ft.project_id
       LEFT JOIN users u ON u.id = ft.created_by
       ORDER BY ft.transaction_date DESC, ft.id DESC`,
    );
  },

  async createTransaction(data, createdBy) {
    const res = await execute(
      `INSERT INTO financial_transactions (project_id, category_id, transaction_type, amount, transaction_date, description, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [data.project_id || null, data.category_id, data.transaction_type, data.amount, data.transaction_date, data.description, createdBy],
    );
    return res.insertId;
  },

  async findAdvances() {
    return query(
      `SELECT a.*, p.project_name, e.full_name AS employee_name
       FROM advances a
       INNER JOIN projects p ON p.id = a.project_id
       INNER JOIN employees e ON e.id = a.employee_id
       ORDER BY a.id DESC`,
    );
  },

  async findAdvanceById(id) {
    const rows = await query('SELECT * FROM advances WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async createAdvance(projectId, employeeId, amount, reason, createdBy) {
    const res = await execute(
      `INSERT INTO advances (project_id, employee_id, amount, advance_date, reason, status, created_by)
       VALUES (?, ?, ?, CURDATE(), ?, 'CHO_DUYET', ?)`,
      [projectId, employeeId, amount, reason, createdBy],
    );
    return res.insertId;
  },

  async updateAdvanceStatus(id, status) {
    await execute('UPDATE advances SET status = ? WHERE id = ?', [status, id]);
  },

  async createSettlement(advanceId, settledAmount, note, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        'INSERT INTO advance_settlements (advance_id, settled_amount, settlement_date, note, created_by) VALUES (?, ?, CURDATE(), ?, ?)',
        [advanceId, settledAmount, note || null, actorId],
      );
      await conn.query("UPDATE advances SET status = 'DA_QUYET_TOAN' WHERE id = ?", [advanceId]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async findReceivables() {
    return query('SELECT r.*, p.project_name FROM receivables r INNER JOIN projects p ON p.id = r.project_id ORDER BY r.id DESC');
  },

  async findPayables() {
    return query('SELECT pa.*, p.project_name FROM payables pa LEFT JOIN projects p ON p.id = pa.project_id ORDER BY pa.id DESC');
  },

  async findConfirmedWorkDays(employeeId, month, year) {
    const [row] = await query(
      `SELECT COALESCE(SUM(work_days), 0) AS total_days
       FROM (
         SELECT attendance_date, LEAST(1.00, SUM(work_days)) AS work_days
         FROM attendance
         WHERE employee_id = ? AND MONTH(attendance_date) = ? AND YEAR(attendance_date) = ? AND confirmation_status = 'DA_XAC_NHAN'
         GROUP BY attendance_date
       ) daily`,
      [employeeId, month, year],
    );
    return Number(row?.total_days || 0);
  },

  async findPayrolls() {
    return query(
      `SELECT pr.*, e.employee_code, e.full_name
       FROM payrolls pr
       INNER JOIN employees e ON e.id = pr.employee_id
       ORDER BY pr.payroll_year DESC, pr.payroll_month DESC, pr.id DESC`,
    );
  },

  async createPayroll(data, workDays, actorId) {
    const code = `BL-${data.payroll_year}${String(data.payroll_month).padStart(2, '0')}-${data.employee_id}`;
    const totalSalary = Number(data.base_salary) + Number(data.allowance_amount || 0) - Number(data.deduction_amount || 0);
    const res = await execute(
      `INSERT INTO payrolls (payroll_code, employee_id, payroll_month, payroll_year, work_days, base_salary, allowance_amount, deduction_amount, total_salary, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?)`,
      [code, data.employee_id, data.payroll_month, data.payroll_year, workDays, data.base_salary, data.allowance_amount || 0, data.deduction_amount || 0, totalSalary, actorId],
    );
    return res.insertId;
  },
};

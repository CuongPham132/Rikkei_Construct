import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { getTestConnection } from './_guard.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(here, '../../../uploads');
const TEST_PASSWORD_HASH = bcrypt.hashSync('Test@12345', 10);

async function upsertAndGetId(conn, selectSql, selectParams, insertSql, insertParams) {
  const [existing] = await conn.query(selectSql, selectParams);
  if (existing.length > 0) return existing[0].id;
  const [res] = await conn.query(insertSql, insertParams);
  return res.insertId;
}

async function ensureLink(conn, selectSql, selectParams, insertSql, insertParams) {
  const [existing] = await conn.query(selectSql, selectParams);
  if (existing.length === 0) {
    await conn.query(insertSql, insertParams);
  }
}

async function run() {
  const conn = await getTestConnection();
  try {
    await conn.beginTransaction();

    // 1. Roles lookup
    const [roleRows] = await conn.query('SELECT id, code FROM roles');
    const roleMap = Object.fromEntries(roleRows.map((r) => [r.code, r.id]));
    for (const rc of ['DIRECTOR', 'MANAGER', 'ACCOUNTANT', 'EMPLOYEE', 'ADMIN']) {
      if (!roleMap[rc]) throw new Error(`Missing role ${rc} in base_app`);
    }

    // 2. 14 Employees + 14 Users (keeping existing TEST_NV01 & TEST_NV14 intact)
    const staffDefs = [
      { code: 'TEST_NV01', name: 'Nguyễn Văn Giám Đốc', email: 'test_director@rikkei.vn', role: 'DIRECTOR', status: 'ACTIVE', pos: 'Giám đốc' },
      { code: 'TEST_NV02', name: 'Trần Văn Quản Lý 1', email: 'test_manager1@rikkei.vn', role: 'MANAGER', status: 'ACTIVE', pos: 'Chỉ huy trưởng' },
      { code: 'TEST_NV03', name: 'Lê Thị Quản Lý 2', email: 'test_manager2@rikkei.vn', role: 'MANAGER', status: 'ACTIVE', pos: 'Quản lý dự án' },
      { code: 'TEST_NV04', name: 'Phạm Minh Quản Lý 3', email: 'test_manager3@rikkei.vn', role: 'MANAGER', status: 'ACTIVE', pos: 'Quản lý dự án' },
      { code: 'TEST_NV05', name: 'Phạm Thị Kế Toán 1', email: 'test_accountant1@rikkei.vn', role: 'ACCOUNTANT', status: 'ACTIVE', pos: 'Kế toán trưởng' },
      { code: 'TEST_NV06', name: 'Hoàng Văn Kế Toán 2', email: 'test_accountant2@rikkei.vn', role: 'ACCOUNTANT', status: 'ACTIVE', pos: 'Kế toán viên' },
      { code: 'TEST_NV07', name: 'Vũ Văn Nhân Viên 1', email: 'test_staff1@rikkei.vn', role: 'EMPLOYEE', status: 'ACTIVE', pos: 'Kỹ sư hiện trường' },
      { code: 'TEST_NV08', name: 'Đặng Thị Nhân Viên 2', email: 'test_staff2@rikkei.vn', role: 'EMPLOYEE', status: 'ACTIVE', pos: 'Kỹ sư QS' },
      { code: 'TEST_NV09', name: 'Bùi Văn Nhân Viên 3', email: 'test_staff3@rikkei.vn', role: 'EMPLOYEE', status: 'ACTIVE', pos: 'Giám sát thi công' },
      { code: 'TEST_NV10', name: 'Đỗ Thị Nhân Viên 4', email: 'test_staff4@rikkei.vn', role: 'EMPLOYEE', status: 'ACTIVE', pos: 'Thủ kho' },
      { code: 'TEST_NV11', name: 'Ngô Văn Nhân Viên 5', email: 'test_staff5@rikkei.vn', role: 'EMPLOYEE', status: 'ACTIVE', pos: 'Kỹ thuật viên' },
      { code: 'TEST_NV12', name: 'Dương Thị Nhân Viên 6', email: 'test_staff6@rikkei.vn', role: 'EMPLOYEE', status: 'ACTIVE', pos: 'Kỹ sư MEP' },
      { code: 'TEST_NV13', name: 'Lý Văn Nhân Viên 7', email: 'test_staff7@rikkei.vn', role: 'EMPLOYEE', status: 'ACTIVE', pos: 'Kỹ sư mới' },
      { code: 'TEST_NV14', name: 'Phan Văn Quản Trị', email: 'test_admin@rikkei.vn', role: 'ADMIN', status: 'ACTIVE', pos: 'Quản trị hệ thống' },
    ];

    const empIds = {};
    const userIds = {};
    for (const s of staffDefs) {
      const userId = await upsertAndGetId(
        conn,
        'SELECT id FROM users WHERE email = ?',
        [s.email],
        'INSERT INTO users (name, email, password_hash, status) VALUES (?, ?, ?, ?)',
        [s.name, s.email, TEST_PASSWORD_HASH, 'ACTIVE']
      );
      userIds[s.email] = userId;

      await ensureLink(
        conn,
        'SELECT 1 FROM user_roles WHERE user_id = ? AND role_id = ?',
        [userId, roleMap[s.role]],
        'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
        [userId, roleMap[s.role]]
      );

      const empId = await upsertAndGetId(
        conn,
        'SELECT id FROM employees WHERE employee_code = ?',
        [s.code],
        'INSERT INTO employees (employee_code, full_name, email, position, status, user_id) VALUES (?, ?, ?, ?, ?, ?)',
        [s.code, s.name, s.email, s.pos, s.status, userId]
      );
      empIds[s.code] = empId;
    }

    const directorId = userIds['test_director@rikkei.vn'];
    const manager1Id = userIds['test_manager1@rikkei.vn'];
    const manager2Id = userIds['test_manager2@rikkei.vn'];
    const manager3Id = userIds['test_manager3@rikkei.vn'];
    const accountant1Id = userIds['test_accountant1@rikkei.vn'];
    const staff1Id = userIds['test_staff1@rikkei.vn'];
    const keeperId = userIds['test_staff4@rikkei.vn'];

    // 3. CN01: Proposals & 3 Projects
    for (const [code, name, investor, loc, val, sDate, eDate, st, propBy, revBy] of [
      ['TEST_PP001', 'Đề xuất Tòa nhà văn phòng', 'Tập đoàn Rikkei', 'Hà Nội', 5000000000, '2026-01-01', '2026-12-31', 'DA_DUYET', manager1Id, directorId],
      ['TEST_PP002', 'Đề xuất Xây dựng nhà xưởng', 'KCN Yên Phong', 'Bắc Ninh', 3200000000, '2026-06-01', '2027-06-30', 'DA_DUYET', manager2Id, directorId],
      ['TEST_PP003', 'Đề xuất Cải tạo trường học', 'Sở GD Đà Nẵng', 'Đà Nẵng', 1500000000, '2027-01-01', '2027-09-30', 'DA_DUYET', manager3Id, directorId],
      ['TEST_PP004', 'Đề xuất Kho bãi logistics (Chờ duyệt)', 'Công ty ABC', 'Hải Phòng', 2200000000, '2027-03-01', '2027-11-30', 'CHO_DUYET', manager1Id, null],
    ]) {
      await upsertAndGetId(
        conn,
        'SELECT id FROM project_proposals WHERE proposal_code = ?',
        [code],
        `INSERT INTO project_proposals (proposal_code, project_name, investor_name, location, estimated_value, expected_start_date, expected_end_date, status, proposed_by, reviewed_by, reviewed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [code, name, investor, loc, val, sDate, eDate, st, propBy, revBy, revBy ? new Date() : null]
      );
    }

    const p1Id = await upsertAndGetId(
      conn,
      'SELECT id FROM projects WHERE project_code = ?',
      ['TEST_CT001'],
      'INSERT INTO projects (project_code, project_name, investor_name, address, budget, start_date, expected_end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ['TEST_CT001', 'Xây dựng tòa nhà văn phòng', 'Tập đoàn Rikkei', 'Hà Nội', 5000000000, '2026-01-01', '2026-12-31', 'IN_PROGRESS']
    );
    const p2Id = await upsertAndGetId(
      conn,
      'SELECT id FROM projects WHERE project_code = ?',
      ['TEST_CT002'],
      'INSERT INTO projects (project_code, project_name, investor_name, address, budget, start_date, expected_end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ['TEST_CT002', 'Xây dựng nhà xưởng', 'KCN Yên Phong', 'Bắc Ninh', 3200000000, '2026-06-01', '2027-06-30', 'IN_PROGRESS']
    );
    const p3Id = await upsertAndGetId(
      conn,
      'SELECT id FROM projects WHERE project_code = ?',
      ['TEST_CT003'],
      'INSERT INTO projects (project_code, project_name, investor_name, address, budget, start_date, expected_end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      ['TEST_CT003', 'Cải tạo trường học', 'Sở GD Đà Nẵng', 'Đà Nẵng', 1500000000, '2027-01-01', '2027-09-30', 'PLANNING']
    );

    // Project Managers (PRIMARY)
    for (const [pId, empCode] of [
      [p1Id, 'TEST_NV02'],
      [p2Id, 'TEST_NV03'],
      [p3Id, 'TEST_NV04'],
    ]) {
      await ensureLink(
        conn,
        'SELECT 1 FROM project_managers WHERE project_id = ? AND employee_id = ? AND manager_type = ?',
        [pId, empIds[empCode], 'PRIMARY'],
        'INSERT INTO project_managers (project_id, employee_id, manager_type, assigned_by) VALUES (?, ?, ?, ?)',
        [pId, empIds[empCode], 'PRIMARY', directorId]
      );
    }

    // Project Members
    for (const [pId, empCode, roleName] of [
      [p1Id, 'TEST_NV02', 'Chỉ huy trưởng'],
      [p1Id, 'TEST_NV07', 'Kỹ sư hiện trường'],
      [p1Id, 'TEST_NV08', 'Kỹ sư QS'],
      [p1Id, 'TEST_NV09', 'Giám sát thi công'],
      [p1Id, 'TEST_NV10', 'Thủ kho'],
      [p2Id, 'TEST_NV03', 'Quản lý dự án'],
      [p2Id, 'TEST_NV07', 'Kỹ sư hiện trường'],
      [p2Id, 'TEST_NV10', 'Thủ kho'],
      [p2Id, 'TEST_NV11', 'Kỹ thuật viên'],
      [p3Id, 'TEST_NV04', 'Quản lý dự án'],
      [p3Id, 'TEST_NV12', 'Kỹ sư MEP'],
    ]) {
      await ensureLink(
        conn,
        'SELECT 1 FROM project_members WHERE project_id = ? AND employee_id = ?',
        [pId, empIds[empCode]],
        'INSERT INTO project_members (project_id, employee_id, role_in_project, assigned_by) VALUES (?, ?, ?, ?)',
        [pId, empIds[empCode], roleName, directorId]
      );
    }

    // 4. CN02: Work categories, Tasks, Assignees (all in project_members), Reports
    const cat1Id = await upsertAndGetId(conn, 'SELECT id FROM work_categories WHERE project_id = ? AND name = ?', [p1Id, 'TEST_HM01 Phần móng & kết cấu'], 'INSERT INTO work_categories (project_id, name, description) VALUES (?, ?, ?)', [p1Id, 'TEST_HM01 Phần móng & kết cấu', 'Thi công móng cọc và khung']);
    const cat2Id = await upsertAndGetId(conn, 'SELECT id FROM work_categories WHERE project_id = ? AND name = ?', [p2Id, 'TEST_HM02 Khung thép nhà xưởng'], 'INSERT INTO work_categories (project_id, name, description) VALUES (?, ?, ?)', [p2Id, 'TEST_HM02 Khung thép nhà xưởng', 'Gia công và lắp dựng khung']);
    const cat3Id = await upsertAndGetId(conn, 'SELECT id FROM work_categories WHERE project_id = ? AND name = ?', [p3Id, 'TEST_HM03 Khảo sát & chuẩn bị'], 'INSERT INTO work_categories (project_id, name, description) VALUES (?, ?, ?)', [p3Id, 'TEST_HM03 Khảo sát & chuẩn bị', 'Chuẩn bị cải tạo trường học']);

    const taskDefs = [
      [p1Id, cat1Id, 'TEST_CV01 Ép cọc đại trà', '2026-01-10', '2026-03-30', 100, 'DONE', manager1Id, 'TEST_NV07'],
      [p1Id, cat1Id, 'TEST_CV02 Đổ bê tông dầm sàn T1 (Quá hạn)', '2026-04-01', '2026-12-01', 65, 'IN_PROGRESS', manager1Id, 'TEST_NV08'],
      [p1Id, cat1Id, 'TEST_CV03 Lắp dựng cốt thép T2', '2026-12-10', '2027-02-28', 30, 'IN_PROGRESS', manager1Id, 'TEST_NV09'],
      [p1Id, cat1Id, 'TEST_CV04 Hoàn thiện mặt ngoài', '2027-03-01', '2027-06-30', 0, 'TODO', manager1Id, 'TEST_NV07'],
      [p2Id, cat2Id, 'TEST_CV05 San lấp mặt bằng', '2026-06-05', '2026-08-15', 100, 'DONE', manager2Id, 'TEST_NV07'],
      [p2Id, cat2Id, 'TEST_CV06 Lắp dựng kèo thép', '2026-09-01', '2027-01-30', 45, 'IN_PROGRESS', manager2Id, 'TEST_NV11'],
      [p2Id, cat2Id, 'TEST_CV07 Lợp mái tôn nhà xưởng', '2027-02-01', '2027-03-30', 0, 'TODO', manager2Id, 'TEST_NV11'],
      [p3Id, cat3Id, 'TEST_CV08 Khảo sát hiện trạng lớp học', '2027-01-05', '2027-01-25', 0, 'TODO', manager3Id, 'TEST_NV12'],
    ];

    let firstTaskId = null;
    for (const [pId, cId, title, sDate, eDate, pct, st, cBy, empCode] of taskDefs) {
      const tId = await upsertAndGetId(
        conn,
        'SELECT id FROM tasks WHERE project_id = ? AND title = ?',
        [pId, title],
        'INSERT INTO tasks (project_id, work_category_id, title, start_date, end_date, progress_percent, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [pId, cId, title, sDate, eDate, pct, st, cBy]
      );
      if (!firstTaskId) firstTaskId = tId;
      await ensureLink(
        conn,
        'SELECT 1 FROM task_assignees WHERE task_id = ? AND employee_id = ?',
        [tId, empIds[empCode]],
        'INSERT INTO task_assignees (task_id, employee_id) VALUES (?, ?)',
        [tId, empIds[empCode]]
      );
    }

    await upsertAndGetId(
      conn,
      'SELECT id FROM task_reports WHERE task_id = ? AND report_content = ?',
      [firstTaskId, 'TEST_BC01 Đã hoàn thành ép cọc 100% đạt yêu cầu'],
      'INSERT INTO task_reports (task_id, employee_id, report_content) VALUES (?, ?, ?)',
      [firstTaskId, empIds['TEST_NV07'], 'TEST_BC01 Đã hoàn thành ép cọc 100% đạt yêu cầu']
    );

    // 5. CN03: Suppliers, Materials, Warehouses, Inventory, Vouchers, Equipment
    const [unitRows] = await conn.query('SELECT id FROM units LIMIT 1');
    const unitId = unitRows[0].id;

    await upsertAndGetId(conn, 'SELECT id FROM suppliers WHERE supplier_code = ?', ['TEST_NCC01'], 'INSERT INTO suppliers (supplier_code, supplier_name, phone, address) VALUES (?, ?, ?, ?)', ['TEST_NCC01', 'Công ty Thép Hòa Phát (Test)', '0901234567', 'Hà Nội']);
    await upsertAndGetId(conn, 'SELECT id FROM suppliers WHERE supplier_code = ?', ['TEST_NCC02'], 'INSERT INTO suppliers (supplier_code, supplier_name, phone, address) VALUES (?, ?, ?, ?)', ['TEST_NCC02', 'Xi măng Hoàng Thạch (Test)', '0907654321', 'Hải Dương']);

    const mat1Id = await upsertAndGetId(conn, 'SELECT id FROM materials WHERE material_code = ?', ['TEST_VT01'], 'INSERT INTO materials (material_code, name, unit_id, min_stock) VALUES (?, ?, ?, ?)', ['TEST_VT01', 'Thép phi 16 (Test)', unitId, 50]);
    const mat2Id = await upsertAndGetId(conn, 'SELECT id FROM materials WHERE material_code = ?', ['TEST_VT02'], 'INSERT INTO materials (material_code, name, unit_id, min_stock) VALUES (?, ?, ?, ?)', ['TEST_VT02', 'Xi măng PCB40 (Test)', unitId, 100]);

    const whMainId = await upsertAndGetId(conn, 'SELECT id FROM warehouses WHERE warehouse_code = ?', ['TEST_KHO_TONG'], 'INSERT INTO warehouses (warehouse_code, warehouse_name, warehouse_type) VALUES (?, ?, ?)', ['TEST_KHO_TONG', 'Kho Tổng Công Ty (Test)', 'CENTRAL']);
    const whP1Id = await upsertAndGetId(conn, 'SELECT id FROM warehouses WHERE warehouse_code = ?', ['TEST_KHO_CT001'], 'INSERT INTO warehouses (warehouse_code, warehouse_name, warehouse_type, project_id) VALUES (?, ?, ?, ?)', ['TEST_KHO_CT001', 'Kho CT001 (Test)', 'PROJECT', p1Id]);
    const whP2Id = await upsertAndGetId(conn, 'SELECT id FROM warehouses WHERE warehouse_code = ?', ['TEST_KHO_CT002'], 'INSERT INTO warehouses (warehouse_code, warehouse_name, warehouse_type, project_id) VALUES (?, ?, ?, ?)', ['TEST_KHO_CT002', 'Kho CT002 (Test)', 'PROJECT', p2Id]);

    await ensureLink(conn, 'SELECT 1 FROM inventory WHERE warehouse_id = ? AND material_id = ?', [whMainId, mat1Id], 'INSERT INTO inventory (warehouse_id, material_id, quantity) VALUES (?, ?, ?)', [whMainId, mat1Id, 200]);
    await ensureLink(conn, 'SELECT 1 FROM inventory WHERE warehouse_id = ? AND material_id = ?', [whP2Id, mat2Id], 'INSERT INTO inventory (warehouse_id, material_id, quantity) VALUES (?, ?, ?)', [whP2Id, mat2Id, 30]);

    await upsertAndGetId(conn, 'SELECT id FROM inventory_transactions WHERE transaction_code = ?', ['TEST_PN001'], `INSERT INTO inventory_transactions (transaction_code, transaction_type, transaction_date, destination_warehouse_id, status, created_by, confirmed_by, confirmed_at) VALUES (?, 'RECEIPT', '2026-12-20', ?, 'DA_XAC_NHAN', ?, ?, NOW(3))`, ['TEST_PN001', whMainId, keeperId, manager1Id]);
    await upsertAndGetId(conn, 'SELECT id FROM inventory_transactions WHERE transaction_code = ?', ['TEST_PDC001'], `INSERT INTO inventory_transactions (transaction_code, transaction_type, transaction_date, source_warehouse_id, destination_warehouse_id, status, created_by) VALUES (?, 'TRANSFER', '2026-12-21', ?, ?, 'CHO_XAC_NHAN', ?)`, ['TEST_PDC001', whMainId, whP1Id, keeperId]);
    await upsertAndGetId(conn, 'SELECT id FROM inventory_transactions WHERE transaction_code = ?', ['TEST_PX002'], `INSERT INTO inventory_transactions (transaction_code, transaction_type, transaction_date, source_warehouse_id, project_id, status, created_by, reject_reason) VALUES (?, 'ISSUE', '2026-12-23', ?, ?, 'TU_CHOI', ?, ?)`, ['TEST_PX002', whMainId, p2Id, keeperId, 'Chưa đủ chứng từ đề xuất']);

    const [existingPx] = await conn.query('SELECT id FROM inventory_transactions WHERE transaction_code = ?', ['TEST_PX001']);
    if (existingPx.length === 0) {
      const [pxRes] = await conn.query(
        `INSERT INTO inventory_transactions (transaction_code, transaction_type, transaction_date, source_warehouse_id, project_id, status, created_by, confirmed_by, confirmed_at)
         VALUES (?, 'ISSUE', '2026-12-22', ?, ?, 'DA_XAC_NHAN', ?, ?, NOW(3))`,
        ['TEST_PX001', whMainId, p1Id, keeperId, manager1Id]
      );
      await conn.query('INSERT INTO inventory_transaction_details (transaction_id, material_id, quantity) VALUES (?, ?, ?)', [pxRes.insertId, mat1Id, 50]);
      await conn.query('UPDATE inventory SET quantity = quantity - ? WHERE warehouse_id = ? AND material_id = ? AND quantity >= ?', [50, whMainId, mat1Id, 50]);
    }

    await upsertAndGetId(conn, 'SELECT id FROM equipment WHERE equipment_code = ?', ['TEST_TB001'], 'INSERT INTO equipment (equipment_code, equipment_name, warehouse_id, project_id, current_status) VALUES (?, ?, ?, ?, ?)', ['TEST_TB001', 'Máy trộn bê tông 500L (Test)', whP1Id, p1Id, 'IN_USE']);
    await upsertAndGetId(conn, 'SELECT id FROM equipment WHERE equipment_code = ?', ['TEST_TB002'], 'INSERT INTO equipment (equipment_code, equipment_name, warehouse_id, project_id, current_status) VALUES (?, ?, ?, ?, ?)', ['TEST_TB002', 'Máy đầm dùi (Test)', whP2Id, p2Id, 'MAINTENANCE']);

    // 6. CN04: Budgets, Transactions, Advances, Receivables, Payables, Payroll
    await upsertAndGetId(conn, 'SELECT id FROM project_budgets WHERE budget_code = ?', ['TEST_NS001'], 'INSERT INTO project_budgets (budget_code, project_id, total_budget, created_by) VALUES (?, ?, ?, ?)', ['TEST_NS001', p1Id, 5000000000, accountant1Id]);
    await upsertAndGetId(conn, 'SELECT id FROM project_budgets WHERE budget_code = ?', ['TEST_NS002'], 'INSERT INTO project_budgets (budget_code, project_id, total_budget, created_by) VALUES (?, ?, ?, ?)', ['TEST_NS002', p2Id, 3200000000, accountant1Id]);
    await upsertAndGetId(conn, 'SELECT id FROM project_budgets WHERE budget_code = ?', ['TEST_NS003'], 'INSERT INTO project_budgets (budget_code, project_id, total_budget, created_by) VALUES (?, ?, ?, ?)', ['TEST_NS003', p3Id, 1500000000, accountant1Id]);

    const [finCats] = await conn.query('SELECT id, transaction_type FROM financial_categories');
    const incCatId = finCats.find((c) => c.transaction_type === 'INCOME')?.id;
    const expCatId = finCats.find((c) => c.transaction_type === 'EXPENSE')?.id;
    if (incCatId) {
      await upsertAndGetId(conn, 'SELECT id FROM financial_transactions WHERE description = ?', ['TEST_THU01 Tạm ứng đợt 1 CT001'], 'INSERT INTO financial_transactions (transaction_type, category_id, project_id, amount, transaction_date, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', ['INCOME', incCatId, p1Id, 1500000000, '2026-02-01', 'TEST_THU01 Tạm ứng đợt 1 CT001', accountant1Id]);
      await upsertAndGetId(conn, 'SELECT id FROM financial_transactions WHERE description = ?', ['TEST_THU02 Tạm ứng khởi công CT002'], 'INSERT INTO financial_transactions (transaction_type, category_id, project_id, amount, transaction_date, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', ['INCOME', incCatId, p2Id, 800000000, '2026-07-01', 'TEST_THU02 Tạm ứng khởi công CT002', accountant1Id]);
    }
    if (expCatId) {
      await upsertAndGetId(conn, 'SELECT id FROM financial_transactions WHERE description = ?', ['TEST_CHI01 Thanh toán vật tư CT001'], 'INSERT INTO financial_transactions (transaction_type, category_id, project_id, amount, transaction_date, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', ['EXPENSE', expCatId, p1Id, 450000000, '2026-02-15', 'TEST_CHI01 Thanh toán vật tư CT001', accountant1Id]);
      await upsertAndGetId(conn, 'SELECT id FROM financial_transactions WHERE description = ?', ['TEST_CHI02 Chi phí san lấp CT002'], 'INSERT INTO financial_transactions (transaction_type, category_id, project_id, amount, transaction_date, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', ['EXPENSE', expCatId, p2Id, 120000000, '2026-08-01', 'TEST_CHI02 Chi phí san lấp CT002', accountant1Id]);
    }

    await upsertAndGetId(conn, 'SELECT id FROM advances WHERE reason = ?', ['TEST_TU01 Tạm ứng hiện trường CT001'], 'INSERT INTO advances (employee_id, project_id, advance_date, amount, reason, status) VALUES (?, ?, ?, ?, ?, ?)', [empIds['TEST_NV07'], p1Id, '2026-12-15', 20000000, 'TEST_TU01 Tạm ứng hiện trường CT001', 'DA_DUYET']);
    await upsertAndGetId(conn, 'SELECT id FROM advances WHERE reason = ?', ['TEST_TU02 Tạm ứng khảo sát CT002'], 'INSERT INTO advances (employee_id, project_id, advance_date, amount, reason, status) VALUES (?, ?, ?, ?, ?, ?)', [empIds['TEST_NV11'], p2Id, '2026-12-20', 15000000, 'TEST_TU02 Tạm ứng khảo sát CT002', 'CHO_DUYET']);
    await upsertAndGetId(conn, 'SELECT id FROM advances WHERE reason = ?', ['TEST_TU03 Tạm ứng giải ngân CT001'], 'INSERT INTO advances (employee_id, project_id, advance_date, amount, reason, status) VALUES (?, ?, ?, ?, ?, ?)', [empIds['TEST_NV08'], p1Id, '2026-12-21', 10000000, 'TEST_TU03 Tạm ứng giải ngân CT001', 'DA_GIAI_NGAN']);

    await upsertAndGetId(conn, 'SELECT id FROM receivables WHERE debtor_name = ? AND project_id = ?', ['Tập đoàn Rikkei (Test)', p1Id], 'INSERT INTO receivables (project_id, debtor_name, total_amount, due_date, status) VALUES (?, ?, ?, ?, ?)', [p1Id, 'Tập đoàn Rikkei (Test)', 1000000000, '2026-12-30', 'UNPAID']);
    await upsertAndGetId(conn, 'SELECT id FROM payables WHERE creditor_name = ? AND project_id = ?', ['Công ty Thép Hòa Phát (Test)', p1Id], 'INSERT INTO payables (project_id, creditor_name, total_amount, due_date, status) VALUES (?, ?, ?, ?, ?)', [p1Id, 'Công ty Thép Hòa Phát (Test)', 250000000, '2026-12-28', 'UNPAID']);

    // 7. CN05: Attendance (confirmed & pending), Corrections (CHO_DUYET, CHAP_NHAN), Payroll matching confirmed days
    const att1Id = await upsertAndGetId(conn, 'SELECT id FROM attendance WHERE employee_id = ? AND project_id = ? AND attendance_date = ?', [empIds['TEST_NV07'], p1Id, '2026-12-20'], 'INSERT INTO attendance (employee_id, project_id, attendance_date, work_days, confirmation_status, confirmed_by, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, NOW(3))', [empIds['TEST_NV07'], p1Id, '2026-12-20', 1.0, 'DA_XAC_NHAN', manager1Id]);
    const att2Id = await upsertAndGetId(conn, 'SELECT id FROM attendance WHERE employee_id = ? AND project_id = ? AND attendance_date = ?', [empIds['TEST_NV07'], p2Id, '2026-12-21'], 'INSERT INTO attendance (employee_id, project_id, attendance_date, work_days, confirmation_status, confirmed_by, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, NOW(3))', [empIds['TEST_NV07'], p2Id, '2026-12-21', 1.0, 'DA_XAC_NHAN', manager2Id]);
    const att3Id = await upsertAndGetId(conn, 'SELECT id FROM attendance WHERE employee_id = ? AND project_id = ? AND attendance_date = ?', [empIds['TEST_NV08'], p1Id, '2026-12-22'], 'INSERT INTO attendance (employee_id, project_id, attendance_date, work_days, confirmation_status) VALUES (?, ?, ?, ?, ?)', [empIds['TEST_NV08'], p1Id, '2026-12-22', 0.5, 'CHO_XAC_NHAN']);
    await upsertAndGetId(conn, 'SELECT id FROM attendance WHERE employee_id = ? AND project_id = ? AND attendance_date = ?', [empIds['TEST_NV09'], p1Id, '2026-12-22'], 'INSERT INTO attendance (employee_id, project_id, attendance_date, work_days, confirmation_status, confirmed_by, confirmed_at) VALUES (?, ?, ?, ?, ?, ?, NOW(3))', [empIds['TEST_NV09'], p1Id, '2026-12-22', 1.0, 'DA_XAC_NHAN', manager1Id]);

    await upsertAndGetId(conn, 'SELECT id FROM attendance_corrections WHERE attendance_id = ? AND reason = ?', [att3Id, 'TEST_DC01 Quên chấm công ca chiều'], 'INSERT INTO attendance_corrections (attendance_id, employee_id, requested_work_days, reason, status) VALUES (?, ?, ?, ?, ?)', [att3Id, empIds['TEST_NV08'], 1.0, 'TEST_DC01 Quên chấm công ca chiều', 'CHO_DUYET']);
    await upsertAndGetId(conn, 'SELECT id FROM attendance_corrections WHERE attendance_id = ? AND reason = ?', [att1Id, 'TEST_DC02 Điều chỉnh đủ công'], 'INSERT INTO attendance_corrections (attendance_id, employee_id, requested_work_days, reason, status, reviewed_by, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, NOW(3))', [att1Id, empIds['TEST_NV07'], 1.0, 'TEST_DC02 Điều chỉnh đủ công', 'CHAP_NHAN', manager1Id]);
    void att2Id;

    // Payroll for TEST_NV07 matching 2.00 confirmed work_days in Dec 2026
    await upsertAndGetId(conn, 'SELECT id FROM payrolls WHERE payroll_code = ?', ['TEST_BL_202612_NV07'], 'INSERT INTO payrolls (payroll_code, employee_id, payroll_month, payroll_year, work_days, base_salary, total_salary, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', ['TEST_BL_202612_NV07', empIds['TEST_NV07'], 12, 2026, 2.0, 15000000, 15000000, accountant1Id]);

    // 8. CN06: Sites, Diaries, Incidents (CHO_XU_LY, DANG_XU_LY, DA_XU_LY), Acceptance (PASSED, FAILED)
    const site1Id = await upsertAndGetId(conn, 'SELECT id FROM construction_sites WHERE project_id = ?', [p1Id], 'INSERT INTO construction_sites (project_id, site_code, site_name, address) VALUES (?, ?, ?, ?)', [p1Id, 'TEST_SITE_001', 'Công trường Tòa nhà văn phòng', 'Hà Nội']);
    const site2Id = await upsertAndGetId(conn, 'SELECT id FROM construction_sites WHERE project_id = ?', [p2Id], 'INSERT INTO construction_sites (project_id, site_code, site_name, address) VALUES (?, ?, ?, ?)', [p2Id, 'TEST_SITE_002', 'Công trường Nhà xưởng', 'Bắc Ninh']);

    await upsertAndGetId(conn, 'SELECT id FROM site_diaries WHERE diary_code = ?', ['TEST_NK001'], 'INSERT INTO site_diaries (site_id, project_id, diary_code, diary_date, weather, workforce_count, work_description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [site1Id, p1Id, 'TEST_NK001', '2026-12-20', 'Nắng ráo', 25, 'Ép cọc và đổ bê tông lót', staff1Id]);
    await upsertAndGetId(conn, 'SELECT id FROM site_diaries WHERE diary_code = ?', ['TEST_NK002'], 'INSERT INTO site_diaries (site_id, project_id, diary_code, diary_date, weather, workforce_count, work_description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [site2Id, p2Id, 'TEST_NK002', '2026-12-21', 'Nhiều mây', 18, 'Lắp dựng khung kèo thép trục A', staff1Id]);

    await upsertAndGetId(conn, 'SELECT id FROM site_incidents WHERE incident_code = ?', ['TEST_SC001'], 'INSERT INTO site_incidents (site_id, incident_code, incident_title, incident_description, severity, status, reported_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [site1Id, 'TEST_SC001', 'Mất điện cục bộ', 'Mất điện 2 giờ khu vực thi công', 'HIGH', 'DANG_XU_LY', staff1Id]);
    await upsertAndGetId(conn, 'SELECT id FROM site_incidents WHERE incident_code = ?', ['TEST_SC002'], 'INSERT INTO site_incidents (site_id, incident_code, incident_title, incident_description, severity, status, reported_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [site2Id, 'TEST_SC002', 'Sụt lún hàng rào tạm', 'Cần gia cố hàng rào phía Đông', 'LOW', 'CHO_XU_LY', staff1Id]);
    await upsertAndGetId(conn, 'SELECT id FROM site_incidents WHERE incident_code = ?', ['TEST_SC003'], 'INSERT INTO site_incidents (site_id, incident_code, incident_title, incident_description, severity, status, reported_by, resolved_at, resolution_note) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(3), ?)', [site1Id, 'TEST_SC003', 'Hỏng bơm nước hố móng', 'Đã thay thế bơm dự phòng', 'MEDIUM', 'DA_XU_LY', staff1Id, 'Đã thay bơm mới']);

    await upsertAndGetId(conn, 'SELECT id FROM acceptance_records WHERE acceptance_code = ?', ['TEST_NT001'], 'INSERT INTO acceptance_records (site_id, project_id, acceptance_code, acceptance_name, acceptance_date, acceptance_content, result, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [site1Id, p1Id, 'TEST_NT001', 'Nghiệm thu cọc đại trà', '2026-12-18', 'Đạt yêu cầu kỹ thuật', 'PASSED', manager1Id]);
    await upsertAndGetId(conn, 'SELECT id FROM acceptance_records WHERE acceptance_code = ?', ['TEST_NT002'], 'INSERT INTO acceptance_records (site_id, project_id, acceptance_code, acceptance_name, acceptance_date, acceptance_content, result, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [site1Id, p1Id, 'TEST_NT002', 'Nghiệm thu cốt thép đài M1', '2026-12-22', 'Thiếu con kê bê tông', 'FAILED', manager1Id]);

    // 9. CN07: Contract Proposals, Contracts, Appendices
    const cp1Id = await upsertAndGetId(conn, 'SELECT id FROM contract_proposals WHERE proposal_code = ?', ['TEST_DXHD001'], 'INSERT INTO contract_proposals (proposal_code, project_id, contract_name, customer_name, proposed_value, status, proposed_by, reviewed_by, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(3))', ['TEST_DXHD001', p1Id, 'Hợp đồng thi công Tòa nhà văn phòng', 'Tập đoàn Rikkei', 5000000000, 'DA_DUYET', manager1Id, directorId]);
    const cp2Id = await upsertAndGetId(conn, 'SELECT id FROM contract_proposals WHERE proposal_code = ?', ['TEST_DXHD002'], 'INSERT INTO contract_proposals (proposal_code, project_id, contract_name, customer_name, proposed_value, status, proposed_by, reviewed_by, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(3))', ['TEST_DXHD002', p2Id, 'Hợp đồng thi công Nhà xưởng', 'KCN Yên Phong', 3200000000, 'DA_DUYET', manager2Id, directorId]);
    await upsertAndGetId(conn, 'SELECT id FROM contract_proposals WHERE proposal_code = ?', ['TEST_DXHD003'], 'INSERT INTO contract_proposals (proposal_code, project_id, contract_name, customer_name, proposed_value, status, proposed_by) VALUES (?, ?, ?, ?, ?, ?, ?)', ['TEST_DXHD003', p3Id, 'Đề xuất Hợp đồng Cải tạo trường học', 'Sở GD Đà Nẵng', 1500000000, 'CHO_DUYET', manager3Id]);

    const c1Id = await upsertAndGetId(conn, 'SELECT id FROM contracts WHERE contract_code = ?', ['TEST_HD001'], 'INSERT INTO contracts (contract_code, proposal_id, project_id, contract_name, customer_name, original_value, current_value, status, approved_by, approved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3))', ['TEST_HD001', cp1Id, p1Id, 'Hợp đồng thi công Tòa nhà văn phòng', 'Tập đoàn Rikkei', 5000000000, 5200000000, 'DANG_THUC_HIEN', directorId]);
    await upsertAndGetId(conn, 'SELECT id FROM contracts WHERE contract_code = ?', ['TEST_HD002'], 'INSERT INTO contracts (contract_code, proposal_id, project_id, contract_name, customer_name, original_value, current_value, status, approved_by, approved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3))', ['TEST_HD002', cp2Id, p2Id, 'Hợp đồng thi công Nhà xưởng', 'KCN Yên Phong', 3200000000, 3200000000, 'DANG_THUC_HIEN', directorId]);

    await upsertAndGetId(conn, 'SELECT id FROM contract_appendices WHERE appendix_code = ?', ['TEST_PL001'], 'INSERT INTO contract_appendices (appendix_code, contract_id, appendix_name, value_adjustment, status, proposed_by, approved_by, approved_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(3))', ['TEST_PL001', c1Id, 'Phụ lục bổ sung hạng mục sân vườn', 200000000, 'DA_DUYET', manager1Id, directorId]);
    await upsertAndGetId(conn, 'SELECT id FROM contract_appendices WHERE appendix_code = ?', ['TEST_PL002'], 'INSERT INTO contract_appendices (appendix_code, contract_id, appendix_name, value_adjustment, status, proposed_by) VALUES (?, ?, ?, ?, ?, ?)', ['TEST_PL002', c1Id, 'Phụ lục gia hạn tiến độ (Chờ duyệt)', 0, 'CHO_PHE_DUYET', manager1Id]);

    // 10. CN09: Notifications & Attachments
    for (const [uId, title, content, isRead] of [
      [directorId, 'TEST_TB01 Đề xuất công trình mới chờ duyệt', 'Đề xuất TEST_PP004 đang chờ Giám đốc phê duyệt.', 0],
      [manager1Id, 'TEST_TB02 Phiếu điều chuyển kho chờ xác nhận', 'Phiếu TEST_PDC001 từ Kho Tổng sang Kho CT001 đang chờ xác nhận.', 0],
      [staff1Id, 'TEST_TB03 Phân công công việc mới', 'Bạn đã được giao công việc TEST_CV01 Ép cọc đại trà.', 1],
      [accountant1Id, 'TEST_TB04 Tạm ứng chờ giải ngân', 'Khoản tạm ứng TEST_TU01 đã được duyệt, chờ kế toán giải ngân.', 0],
    ]) {
      await upsertAndGetId(conn, 'SELECT id FROM notifications WHERE user_id = ? AND title = ?', [uId, title], 'INSERT INTO notifications (user_id, title, content, is_read) VALUES (?, ?, ?, ?)', [uId, title, content, isRead]);
    }

    await fs.mkdir(uploadDir, { recursive: true });
    for (const [entityType, entityId, fileName, content, uploadedBy] of [
      ['PROJECT', p1Id, 'test-ho-so-ct001.txt', 'Ho so ky thuat cong trinh TEST_CT001 - Rikkei Construct\n', manager1Id],
      ['CONTRACT', c1Id, 'test-hop-dong-hd001.txt', 'Hop dong thi cong TEST_HD001 - Rikkei Construct\n', directorId],
    ]) {
      const filePath = path.join(uploadDir, fileName);
      await fs.writeFile(filePath, content, 'utf8');
      const stat = await fs.stat(filePath);
      await upsertAndGetId(conn, 'SELECT id FROM attachments WHERE entity_type = ? AND entity_id = ? AND file_name = ?', [entityType, entityId, fileName], 'INSERT INTO attachments (entity_type, entity_id, file_name, file_path, file_type, file_size, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [entityType, entityId, fileName, filePath, 'text/plain', stat.size, uploadedBy]);
    }

    await conn.commit();
    console.log('[test-data.seed] Seeded comprehensive test data successfully into base_app.');
  } catch (err) {
    await conn.rollback();
    console.error('[test-data.seed] Failed:', err.message, err.sql || '');
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
}

run();

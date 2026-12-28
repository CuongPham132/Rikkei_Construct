import { getTestConnection } from './_guard.js';

async function run() {
  if (process.env.CONFIRM_RESET_TEST_DATA !== 'YES') {
    console.error('[test-data.reset] Aborted: set CONFIRM_RESET_TEST_DATA=YES to confirm deleting TEST_ records.');
    process.exitCode = 1;
    return;
  }
  const conn = await getTestConnection();
  try {
    await conn.beginTransaction();

    const [testProjects] = await conn.query("SELECT id FROM projects WHERE project_code LIKE 'TEST_%'");
    const projectIds = testProjects.map((p) => p.id);

    const [testUsers] = await conn.query("SELECT id FROM users WHERE email LIKE 'test_%@rikkei.vn'");
    const userIds = testUsers.map((u) => u.id);

    const [testEmps] = await conn.query("SELECT id FROM employees WHERE employee_code LIKE 'TEST_%'");
    const empIds = testEmps.map((e) => e.id);

    if (projectIds.length > 0) {
      // CN07
      await conn.query('DELETE ca FROM contract_appendices ca JOIN contracts c ON ca.contract_id = c.id WHERE c.project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM contracts WHERE project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM contract_proposals WHERE project_id IN (?)', [projectIds]);

      // CN06
      await conn.query('DELETE ar FROM acceptance_records ar JOIN construction_sites cs ON ar.site_id = cs.id WHERE cs.project_id IN (?)', [projectIds]);
      await conn.query('DELETE si FROM site_incidents si JOIN construction_sites cs ON si.site_id = cs.id WHERE cs.project_id IN (?)', [projectIds]);
      await conn.query('DELETE sl FROM site_diaries sl JOIN construction_sites cs ON sl.site_id = cs.id WHERE cs.project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM construction_sites WHERE project_id IN (?)', [projectIds]);

      // CN04
      await conn.query('DELETE FROM receivables WHERE project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM payables WHERE project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM advances WHERE project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM financial_transactions WHERE project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM project_budgets WHERE project_id IN (?)', [projectIds]);

      // CN02
      await conn.query('DELETE tr FROM task_reports tr JOIN tasks t ON tr.task_id = t.id WHERE t.project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM tasks WHERE project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM work_categories WHERE project_id IN (?)', [projectIds]);

      // CN01 members, managers, history
      await conn.query('DELETE FROM project_history WHERE project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM project_managers WHERE project_id IN (?)', [projectIds]);
      await conn.query('DELETE FROM project_members WHERE project_id IN (?)', [projectIds]);
    }

    // CN05
    if (empIds.length > 0) {
      await conn.query('DELETE FROM payrolls WHERE employee_id IN (?)', [empIds]);
      await conn.query('DELETE FROM attendance_corrections WHERE employee_id IN (?)', [empIds]);
      await conn.query('DELETE FROM attendance WHERE employee_id IN (?)', [empIds]);
    }

    // CN03
    await conn.query("DELETE FROM equipment WHERE equipment_code LIKE 'TEST_%'");
    await conn.query("DELETE itd FROM inventory_transaction_details itd JOIN inventory_transactions it ON itd.transaction_id = it.id WHERE it.transaction_code LIKE 'TEST_%'");
    await conn.query("DELETE FROM inventory_transactions WHERE transaction_code LIKE 'TEST_%'");
    await conn.query("DELETE ib FROM inventory ib JOIN warehouses w ON ib.warehouse_id = w.id WHERE w.warehouse_code LIKE 'TEST_%'");
    await conn.query("DELETE FROM warehouses WHERE warehouse_code LIKE 'TEST_%'");
    await conn.query("DELETE FROM materials WHERE material_code LIKE 'TEST_%'");
    await conn.query("DELETE FROM suppliers WHERE supplier_code LIKE 'TEST_%'");

    // CN01
    await conn.query("DELETE FROM projects WHERE project_code LIKE 'TEST_%'");
    await conn.query("DELETE FROM project_proposals WHERE proposal_code LIKE 'TEST_%'");

    // CN09 & CN05 users/employees
    if (userIds.length > 0) {
      await conn.query('DELETE FROM project_history WHERE changed_by IN (?)', [userIds]);
      await conn.query('DELETE FROM attachments WHERE uploaded_by IN (?)', [userIds]);
      await conn.query('DELETE FROM notifications WHERE user_id IN (?)', [userIds]);
      await conn.query('DELETE FROM user_roles WHERE user_id IN (?)', [userIds]);
      await conn.query('DELETE FROM users WHERE id IN (?)', [userIds]);
    }
    if (empIds.length > 0) {
      await conn.query('DELETE FROM employees WHERE id IN (?)', [empIds]);
    }

    await conn.commit();
    console.log('[test-data.reset] Reset test data successfully in base_app_test.');
  } catch (err) {
    await conn.rollback();
    console.error('[test-data.reset] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
}

run();

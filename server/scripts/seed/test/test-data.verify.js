import fs from 'node:fs';
import { getTestConnection } from './_guard.js';

async function run() {
  const conn = await getTestConnection();
  const failures = [];
  try {
    const check = async (label, sql, expectedFn) => {
      const [rows] = await conn.query(sql);
      const val = rows[0]?.cnt ?? rows.length;
      const ok = expectedFn(val, rows);
      console.log(`${ok ? 'PASS' : 'FAIL'} | ${label}: ${val}`);
      if (!ok) failures.push(`${label} (got ${val})`);
    };

    await check('14 test users', "SELECT COUNT(*) AS cnt FROM users WHERE email LIKE 'test_%@rikkei.vn'", (v) => v === 14);
    await check('14 test employees', "SELECT COUNT(*) AS cnt FROM employees WHERE employee_code LIKE 'TEST_%'", (v) => v === 14);
    await check('3 test projects', "SELECT COUNT(*) AS cnt FROM projects WHERE project_code LIKE 'TEST_%'", (v) => v === 3);
    await check('All 3 projects have PRIMARY manager', "SELECT COUNT(*) AS cnt FROM project_managers pm JOIN projects p ON p.id = pm.project_id WHERE p.project_code LIKE 'TEST_%' AND pm.manager_type = 'PRIMARY'", (v) => v === 3);
    await check('0 invalid task_assignees (all in project_members)', 'SELECT COUNT(*) AS cnt FROM task_assignees ta JOIN tasks t ON t.id = ta.task_id LEFT JOIN project_members pm ON pm.project_id = t.project_id AND pm.employee_id = ta.employee_id WHERE pm.id IS NULL', (v) => v === 0);
    await check('Non-negative inventory balances', 'SELECT COUNT(*) AS cnt FROM inventory WHERE quantity < 0', (v) => v === 0);
    await check('TEST_VT01 in TEST_KHO_TONG is 150.000', "SELECT COUNT(*) AS cnt FROM inventory i JOIN warehouses w ON w.id = i.warehouse_id JOIN materials m ON m.id = i.material_id WHERE w.warehouse_code = 'TEST_KHO_TONG' AND m.material_code = 'TEST_VT01' AND i.quantity = 150", (v) => v === 1);
    await check('No duplicate test project_code', "SELECT COUNT(*) AS cnt FROM (SELECT project_code FROM projects WHERE project_code LIKE 'TEST_%' GROUP BY project_code HAVING COUNT(*) > 1) t", (v) => v === 0);
    await check('Advances cover 3 statuses', "SELECT COUNT(DISTINCT status) AS cnt FROM advances WHERE reason LIKE 'TEST_%'", (v) => v === 3);
    await check('Site incidents cover 3 statuses', "SELECT COUNT(DISTINCT status) AS cnt FROM site_incidents WHERE incident_code LIKE 'TEST_%'", (v) => v === 3);
    await check('Contracts & appendices exist', "SELECT COUNT(*) AS cnt FROM contract_appendices WHERE appendix_code LIKE 'TEST_%'", (v) => v >= 2);

    const [atts] = await conn.query("SELECT file_name, file_path FROM attachments WHERE file_name LIKE 'test-%'");
    const allFilesExist = atts.length >= 2 && atts.every((a) => fs.existsSync(a.file_path));
    console.log(`${allFilesExist ? 'PASS' : 'FAIL'} | Physical attachment files exist: ${atts.length}`);
    if (!allFilesExist) failures.push('Physical attachment files missing');

    if (failures.length > 0) {
      console.error('[test-data.verify] FAILED:', failures.join('; '));
      process.exitCode = 1;
    } else {
      console.log('[test-data.verify] ALL CHECKS PASSED.');
    }
  } finally {
    await conn.end();
  }
}

run();

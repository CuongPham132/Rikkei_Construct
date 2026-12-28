import { query, execute, pool } from '../../config/db.js';

export const contractsRepository = {
  async findProposals() {
    return query(
      `SELECT cp.*, p.project_code, p.project_name, u.name AS proposed_by_name
       FROM contract_proposals cp
       INNER JOIN projects p ON p.id = cp.project_id
       INNER JOIN users u ON u.id = cp.proposed_by
       ORDER BY cp.id DESC`,
    );
  },

  async findProposalById(id) {
    const rows = await query('SELECT * FROM contract_proposals WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async createProposal(data, proposedBy) {
    const code = `DXHD-${Date.now().toString().slice(-6)}`;
    const res = await execute(
      `INSERT INTO contract_proposals (proposal_code, project_id, contract_name, customer_name, proposed_value, start_date, end_date, contract_content, proposed_by, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'CHO_DUYET')`,
      [code, data.project_id, data.contract_name, data.customer_name, data.proposed_value, data.start_date || null, data.end_date || null, data.contract_content || null, proposedBy],
    );
    return res.insertId;
  },

  async approveProposal(proposal, reviewerId, reviewNote) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `UPDATE contract_proposals SET status = 'DA_DUYET', reviewed_by = ?, reviewed_at = NOW(3), review_note = ? WHERE id = ?`,
        [reviewerId, reviewNote || null, proposal.id],
      );
      const code = `HD-${Date.now().toString().slice(-6)}`;
      const [res] = await conn.query(
        `INSERT INTO contracts (contract_code, proposal_id, project_id, contract_name, customer_name, original_value, current_value, start_date, end_date, status, approved_by, approved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'DANG_THUC_HIEN', ?, NOW(3))`,
        [code, proposal.id, proposal.project_id, proposal.contract_name, proposal.customer_name, proposal.proposed_value, proposal.proposed_value, proposal.start_date, proposal.end_date, reviewerId],
      );
      const contractId = res.insertId;
      await conn.query(
        `INSERT INTO contract_history (contract_id, changed_by, action_type, new_value, reason)
         VALUES (?, ?, 'CREATE_CONTRACT', ?, ?)`,
        [contractId, reviewerId, String(proposal.proposed_value), `Phê duyệt từ ${proposal.proposal_code}`],
      );
      await conn.commit();
      return contractId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async rejectProposal(id, reviewerId, reviewNote) {
    await execute(
      `UPDATE contract_proposals SET status = 'TU_CHOI', reviewed_by = ?, reviewed_at = NOW(3), review_note = ? WHERE id = ?`,
      [reviewerId, reviewNote, id],
    );
  },

  async findContracts() {
    return query(
      `SELECT c.*, p.project_code, p.project_name
       FROM contracts c
       INNER JOIN projects p ON p.id = c.project_id
       ORDER BY c.id DESC`,
    );
  },

  async findContractById(id) {
    const rows = await query('SELECT * FROM contracts WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async findAppendices(contractId) {
    return query('SELECT * FROM contract_appendices WHERE contract_id = ? ORDER BY id DESC', [contractId]);
  },

  async findAppendixById(id) {
    const rows = await query('SELECT * FROM contract_appendices WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async createAppendix(contractId, data, proposedBy) {
    const code = `PL-${Date.now().toString().slice(-6)}`;
    const res = await execute(
      `INSERT INTO contract_appendices (contract_id, appendix_code, appendix_name, content, value_adjustment, new_end_date, status, proposed_by)
       VALUES (?, ?, ?, ?, ?, ?, 'CHO_PHE_DUYET', ?)`,
      [contractId, code, data.appendix_name, data.content || null, data.value_adjustment ?? 0, data.new_end_date || null, proposedBy],
    );
    return res.insertId;
  },

  async approveAppendix(appendix, contract, reviewerId, reviewNote) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `UPDATE contract_appendices SET status = 'DA_DUYET', approved_by = ?, approved_at = NOW(3), review_note = ? WHERE id = ?`,
        [reviewerId, reviewNote || null, appendix.id],
      );
      const newValue = Number(contract.current_value) + Number(appendix.value_adjustment);
      await conn.query(
        `UPDATE contracts SET current_value = ?, end_date = COALESCE(?, end_date) WHERE id = ?`,
        [newValue, appendix.new_end_date, contract.id],
      );
      await conn.query(
        `INSERT INTO contract_history (contract_id, changed_by, action_type, old_value, new_value, reason)
         VALUES (?, ?, 'APPROVE_APPENDIX', ?, ?, ?)`,
        [contract.id, reviewerId, String(contract.current_value), String(newValue), `Duyệt phụ lục ${appendix.appendix_code}`],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async updateStatus(id, oldStatus, newStatus, reason, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('UPDATE contracts SET status = ? WHERE id = ?', [newStatus, id]);
      await conn.query(
        `INSERT INTO contract_history (contract_id, changed_by, action_type, old_value, new_value, reason)
         VALUES (?, ?, 'CHANGE_STATUS', ?, ?, ?)`,
        [id, actorId, oldStatus, newStatus, reason || null],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};

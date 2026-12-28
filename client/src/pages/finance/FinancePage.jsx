import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Select, Space, Tag, Modal, Form, Input, InputNumber, Tabs, Card, Row, Col, Statistic, Typography, message,
} from 'antd';
import { PlusOutlined, CheckOutlined } from '@ant-design/icons';
import { financeApi } from '../../api/financeContracts.js';
import { projectsApi, hrApi } from '../../api/projectsHr.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function FinancePage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canManage = perms.includes('CN04_MANAGE');
  const canApprove = perms.includes('CN04_APPROVE');

  const [overview, setOverview] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [advances, setAdvances] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [receivables, setReceivables] = useState([]);
  const [payables, setPayables] = useState([]);
  const [categories, setCategories] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);

  const [txOpen, setTxOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [adjTarget, setAdjTarget] = useState(null);
  const [advOpen, setAdvOpen] = useState(false);
  const [settleTarget, setSettleTarget] = useState(null);
  const [payrollOpen, setPayrollOpen] = useState(false);
  const [txForm] = Form.useForm();
  const [budgetForm] = Form.useForm();
  const [adjForm] = Form.useForm();
  const [advForm] = Form.useForm();
  const [settleForm] = Form.useForm();
  const [payrollForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, tx, b, adv, pr, cat, rec, pay] = await Promise.all([
        financeApi.getOverview(),
        financeApi.listTransactions(),
        financeApi.listBudgets(),
        financeApi.listAdvances(),
        financeApi.listPayrolls(),
        financeApi.listCategories(),
        financeApi.listReceivables(),
        financeApi.listPayables(),
      ]);
      setOverview(ov);
      setTransactions(tx);
      setBudgets(b);
      setAdvances(adv);
      setPayrolls(pr);
      setCategories(cat);
      setReceivables(rec);
      setPayables(pay);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    projectsApi.listProjects({ page: 1, limit: 100 }).then((r) => setProjects(r.data)).catch(() => {});
    if (canManage) {
      hrApi.listEmployees({ page: 1, limit: 100, status: 'ACTIVE' }).then((r) => setEmployees(r.data)).catch(() => {});
    }
  }, [load, canManage]);

  const handleCreateTx = async (values) => {
    try {
      await financeApi.createTransaction(values);
      message.success('Ghi nhận giao dịch thành công');
      setTxOpen(false);
      txForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateBudget = async (values) => {
    try {
      await financeApi.createBudget(values);
      message.success('Lập ngân sách thành công');
      setBudgetOpen(false);
      budgetForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleProposeAdjustment = async (values) => {
    try {
      await financeApi.proposeAdjustment(adjTarget.id, values);
      message.success('Đã gửi đề xuất điều chỉnh ngân sách');
      setAdjTarget(null);
      adjForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateAdvance = async (values) => {
    try {
      await financeApi.createAdvance(values);
      message.success('Đã gửi đề nghị tạm ứng');
      setAdvOpen(false);
      advForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleSettleAdvance = async (values) => {
    try {
      await financeApi.settleAdvance(settleTarget.id, values);
      message.success('Đã quyết toán tạm ứng');
      setSettleTarget(null);
      settleForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleGeneratePayroll = async (values) => {
    try {
      await financeApi.generatePayroll(values);
      message.success('Đã tổng hợp bảng lương');
      setPayrollOpen(false);
      payrollForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Quản lý tài chính (CN04)</Typography.Title>
        <Space wrap>
          <Button icon={<PlusOutlined />} onClick={() => setAdvOpen(true)}>Đề nghị tạm ứng</Button>
          {canManage && (
            <>
              <Button icon={<PlusOutlined />} onClick={() => setBudgetOpen(true)}>Lập ngân sách</Button>
              <Button icon={<PlusOutlined />} onClick={() => setPayrollOpen(true)}>Tổng hợp lương</Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setTxOpen(true)}>Ghi nhận Thu / Chi</Button>
            </>
          )}
        </Space>
      </Space>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="Tổng thu" value={overview.totalIncome || 0} suffix="đ" /></Card></Col>
        <Col span={6}><Card><Statistic title="Tổng chi" value={overview.totalExpense || 0} suffix="đ" /></Card></Col>
        <Col span={6}><Card><Statistic title="Tổng ngân sách" value={overview.totalBudget || 0} suffix="đ" /></Card></Col>
        <Col span={6}><Card><Statistic title="Phải thu / Phải trả" value={`${(overview.totalReceivable || 0).toLocaleString()} / ${(overview.totalPayable || 0).toLocaleString()}`} /></Card></Col>
      </Row>

      <Tabs
        items={[
          {
            key: 'tx',
            label: 'Thu / Chi',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={transactions}
                columns={[
                  { title: 'Ngày', dataIndex: 'transaction_date', render: (v) => String(v).slice(0, 10) },
                  { title: 'Loại', dataIndex: 'transaction_type', render: (t) => t === 'INCOME' ? <Tag color="green">Thu</Tag> : <Tag color="red">Chi</Tag> },
                  { title: 'Danh mục', dataIndex: 'category_name' },
                  { title: 'Công trình', dataIndex: 'project_name' },
                  { title: 'Số tiền', dataIndex: 'amount', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                  { title: 'Nội dung', dataIndex: 'description' },
                ]}
              />
            ),
          },
          {
            key: 'budgets',
            label: 'Ngân sách công trình',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={budgets}
                columns={[
                  { title: 'Mã NS', dataIndex: 'budget_code' },
                  { title: 'Công trình', dataIndex: 'project_name' },
                  { title: 'Tổng ngân sách', dataIndex: 'total_budget', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                  {
                    title: 'Thao tác',
                    render: (_, r) => (
                      <Button size="small" onClick={() => setAdjTarget(r)}>Điều chỉnh</Button>
                    ),
                  },
                ]}
              />
            ),
          },
          {
            key: 'advances',
            label: 'Tạm ứng & Hoàn ứng',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={advances}
                columns={[
                  { title: 'Nhân viên', dataIndex: 'employee_name' },
                  { title: 'Công trình', dataIndex: 'project_name' },
                  { title: 'Số tiền', dataIndex: 'amount', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                  { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag>{s}</Tag> },
                  {
                    title: 'Thao tác',
                    render: (_, r) => (
                      <Space>
                        {canApprove && r.status === 'CHO_DUYET' && <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => financeApi.approveAdvance(r.id).then(load)}>Duyệt</Button>}
                        {canManage && r.status === 'DA_DUYET' && <Button size="small" onClick={() => financeApi.disburseAdvance(r.id).then(load)}>Giải ngân</Button>}
                        {canManage && r.status === 'DA_GIAI_NGAN' && <Button size="small" onClick={() => setSettleTarget(r)}>Quyết toán</Button>}
                      </Space>
                    ),
                  },
                ]}
              />
            ),
          },
          {
            key: 'payrolls',
            label: 'Bảng lương',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={payrolls}
                columns={[
                  { title: 'Mã BL', dataIndex: 'payroll_code' },
                  { title: 'Nhân viên', dataIndex: 'full_name' },
                  { title: 'Kỳ', render: (_, r) => `${r.payroll_month}/${r.payroll_year}` },
                  { title: 'Ngày công', dataIndex: 'work_days' },
                  { title: 'Tổng lương', dataIndex: 'total_salary', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                ]}
              />
            ),
          },
          {
            key: 'receivables',
            label: 'Công nợ phải thu',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={receivables}
                columns={[
                  { title: 'Công trình', dataIndex: 'project_name' },
                  { title: 'Khách hàng', dataIndex: 'customer_name' },
                  { title: 'Số tiền', dataIndex: 'amount', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                  { title: 'Hạn thu', dataIndex: 'due_date', render: (v) => v ? String(v).slice(0, 10) : '-' },
                  { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag>{s}</Tag> },
                ]}
              />
            ),
          },
          {
            key: 'payables',
            label: 'Công nợ phải trả',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={payables}
                columns={[
                  { title: 'Công trình', dataIndex: 'project_name' },
                  { title: 'Nhà cung cấp', dataIndex: 'supplier_name' },
                  { title: 'Số tiền', dataIndex: 'amount', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                  { title: 'Hạn trả', dataIndex: 'due_date', render: (v) => v ? String(v).slice(0, 10) : '-' },
                  { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag>{s}</Tag> },
                ]}
              />
            ),
          },
        ]}
      />

      <Modal title="Ghi nhận Thu / Chi" open={txOpen} onCancel={() => setTxOpen(false)} onOk={() => txForm.submit()} destroyOnClose>
        <Form form={txForm} layout="vertical" onFinish={handleCreateTx}>
          <Form.Item name="transaction_type" label="Loại giao dịch" rules={[{ required: true }]}>
            <Select options={[{ value: 'INCOME', label: 'Khoản thu' }, { value: 'EXPENSE', label: 'Khoản chi' }]} />
          </Form.Item>
          <Form.Item name="category_id" label="Danh mục" rules={[{ required: true }]}>
            <Select options={categories.map((c) => ({ value: c.id, label: `${c.name} (${c.transaction_type})` }))} />
          </Form.Item>
          <Form.Item name="project_id" label="Công trình" rules={[{ required: true }]}>
            <Select options={projects.map((p) => ({ value: p.id, label: p.project_name }))} />
          </Form.Item>
          <Form.Item name="amount" label="Số tiền" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="transaction_date" label="Ngày (YYYY-MM-DD)" rules={[{ required: true }]}><Input placeholder="2026-12-25" /></Form.Item>
          <Form.Item name="description" label="Nội dung" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Lập ngân sách công trình" open={budgetOpen} onCancel={() => setBudgetOpen(false)} onOk={() => budgetForm.submit()} destroyOnClose>
        <Form form={budgetForm} layout="vertical" onFinish={handleCreateBudget}>
          <Form.Item name="project_id" label="Công trình" rules={[{ required: true }]}>
            <Select options={projects.map((p) => ({ value: p.id, label: p.project_name }))} />
          </Form.Item>
          <Form.Item name="total_budget" label="Tổng ngân sách (VNĐ)" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Điều chỉnh ngân sách: ${adjTarget?.budget_code || ''}`} open={Boolean(adjTarget)} onCancel={() => setAdjTarget(null)} onOk={() => adjForm.submit()} destroyOnClose>
        <Form form={adjForm} layout="vertical" onFinish={handleProposeAdjustment}>
          <Form.Item name="adjustment_amount" label="Số tiền điều chỉnh (+/- VNĐ)" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="reason" label="Lý do điều chỉnh" rules={[{ required: true }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="Đề nghị tạm ứng" open={advOpen} onCancel={() => setAdvOpen(false)} onOk={() => advForm.submit()} destroyOnClose>
        <Form form={advForm} layout="vertical" onFinish={handleCreateAdvance}>
          <Form.Item name="project_id" label="Công trình" rules={[{ required: true }]}>
            <Select options={projects.map((p) => ({ value: p.id, label: p.project_name }))} />
          </Form.Item>
          <Form.Item name="amount" label="Số tiền tạm ứng (VNĐ)" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="reason" label="Lý do tạm ứng" rules={[{ required: true }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="Quyết toán tạm ứng" open={Boolean(settleTarget)} onCancel={() => setSettleTarget(null)} onOk={() => settleForm.submit()} destroyOnClose>
        <Form form={settleForm} layout="vertical" onFinish={handleSettleAdvance}>
          <Form.Item name="actual_spent" label="Số tiền thực chi (VNĐ)" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú quyết toán"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Tổng hợp bảng lương" open={payrollOpen} onCancel={() => setPayrollOpen(false)} onOk={() => payrollForm.submit()} destroyOnClose>
        <Form form={payrollForm} layout="vertical" onFinish={handleGeneratePayroll}>
          <Form.Item name="employee_id" label="Nhân viên" rules={[{ required: true }]}>
            <Select options={employees.map((e) => ({ value: e.id, label: `${e.employee_code} - ${e.full_name}` }))} />
          </Form.Item>
          <Form.Item name="payroll_month" label="Tháng" initialValue={12} rules={[{ required: true }]}>
            <InputNumber min={1} max={12} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="payroll_year" label="Năm" initialValue={2026} rules={[{ required: true }]}>
            <InputNumber min={2020} max={2100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="base_salary" label="Lương cơ bản (VNĐ)" initialValue={15000000} rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

import { useEffect, useState, useCallback } from 'react';
import { Card, Row, Col, Statistic, Tabs, Table, Select, Space, Tag, Button, Typography, message } from 'antd';
import { DownloadOutlined, PrinterOutlined } from '@ant-design/icons';
import http, { errorMessage } from '../../api/http.js';
import { projectsApi } from '../../api/projectsHr.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ReportsPage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const has = (c) => perms.includes(c);

  const [dashboard, setDashboard] = useState(null);
  const [generatedAt, setGeneratedAt] = useState('');
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState();

  const [projRep, setProjRep] = useState([]);
  const [progRep, setProgRep] = useState([]);
  const [invRep, setInvRep] = useState([]);
  const [finRep, setFinRep] = useState([]);
  const [hrRep, setHrRep] = useState([]);
  const [siteRep, setSiteRep] = useState([]);
  const [conRep, setConRep] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (has('CN01_VIEW')) {
      projectsApi.listProjects({ page: 1, limit: 100 }).then((r) => setProjects(r.data)).catch(() => {});
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = projectId ? { project_id: projectId } : {};
      const d = await http.get('/reports/dashboard').then((r) => r.data);
      setDashboard(d.data);
      setGeneratedAt(d.generatedAt);

      const tasks = [];
      if (has('CN01_VIEW')) tasks.push(http.get('/reports/projects', { params }).then((r) => setProjRep(r.data.data)));
      if (has('CN02_VIEW')) tasks.push(http.get('/reports/progress', { params }).then((r) => setProgRep(r.data.data)));
      if (has('CN03_VIEW')) tasks.push(http.get('/reports/inventory').then((r) => setInvRep(r.data.data)));
      if (has('CN04_VIEW')) tasks.push(http.get('/reports/finance', { params }).then((r) => setFinRep(r.data.data)));
      if (has('CN05_VIEW')) tasks.push(http.get('/reports/hr').then((r) => setHrRep(r.data.data)));
      if (has('CN06_VIEW')) tasks.push(http.get('/reports/site', { params }).then((r) => setSiteRep(r.data.data)));
      if (has('CN07_VIEW')) tasks.push(http.get('/reports/contracts', { params }).then((r) => setConRep(r.data.data)));
      await Promise.all(tasks);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const totalProjects = (dashboard?.projectsByStatus || []).reduce((acc, r) => acc + Number(r.count), 0);

  const handleExportExcel = async () => {
    try {
      const params = { type: 'projects', ...(projectId ? { project_id: projectId } : {}) };
      const res = await http.get('/reports/export', { params, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bao-cao-cong-trinh.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <div>
          <Typography.Title level={4} style={{ margin: 0 }}>Báo cáo & Thống kê (CN08)</Typography.Title>
          {generatedAt && <Typography.Text type="secondary">Cập nhật lúc: {new Date(generatedAt).toLocaleString('vi-VN')}</Typography.Text>}
        </div>
        <Space className="no-print">
          <Select
            placeholder="Lọc theo công trình"
            allowClear
            style={{ width: 260 }}
            value={projectId}
            onChange={setProjectId}
            options={projects.map((p) => ({ value: p.id, label: `${p.project_code} - ${p.project_name}` }))}
          />
          {has('CN08_EXPORT') && (
            <>
              <Button icon={<DownloadOutlined />} onClick={handleExportExcel}>Xuất Excel</Button>
              <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Xuất PDF</Button>
            </>
          )}
        </Space>
      </Space>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="Tổng công trình" value={totalProjects} /></Card></Col>
        <Col span={6}><Card><Statistic title="Việc quá hạn" value={dashboard?.overdueTasksCount || 0} /></Card></Col>
        <Col span={6}><Card><Statistic title="Sự cố chưa xử lý" value={dashboard?.openIncidentsCount || 0} /></Card></Col>
        <Col span={6}><Card><Statistic title="Vật tư sắp thiếu" value={dashboard?.materialShortagesCount || 0} /></Card></Col>
      </Row>

      <Tabs
        items={[
          ...(has('CN01_VIEW') ? [{
            key: 'projects',
            label: 'Công trình',
            children: <Table rowKey="id" loading={loading} dataSource={projRep} columns={[
              { title: 'Mã CT', dataIndex: 'project_code' },
              { title: 'Tên công trình', dataIndex: 'project_name' },
              { title: 'Quản lý chính', dataIndex: 'primary_manager_name' },
              { title: 'Ngân sách', dataIndex: 'budget', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
              { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag>{s}</Tag> },
            ]} />,
          }] : []),
          ...(has('CN02_VIEW') ? [{
            key: 'progress',
            label: 'Tiến độ',
            children: <Table rowKey="project_id" loading={loading} dataSource={progRep} columns={[
              { title: 'Công trình', dataIndex: 'project_name' },
              { title: 'Tổng công việc', dataIndex: 'total_tasks' },
              { title: 'Hoàn thành', dataIndex: 'done_tasks' },
              { title: 'Quá hạn', dataIndex: 'overdue_tasks', render: (v) => Number(v) > 0 ? <Tag color="red">{v}</Tag> : 0 },
            ]} />,
          }] : []),
          ...(has('CN03_VIEW') ? [{
            key: 'inventory',
            label: 'Vật tư & Kho',
            children: <Table rowKey={(r) => `${r.warehouse_code}-${r.material_code}`} loading={loading} dataSource={invRep} columns={[
              { title: 'Kho', dataIndex: 'warehouse_name' },
              { title: 'Vật tư', dataIndex: 'material_name' },
              { title: 'ĐVT', dataIndex: 'unit_name' },
              { title: 'Tồn kho', dataIndex: 'quantity' },
              { title: 'Tối thiểu', dataIndex: 'min_stock' },
            ]} />,
          }] : []),
          ...(has('CN04_VIEW') ? [{
            key: 'finance',
            label: 'Tài chính',
            children: <Table rowKey="project_id" loading={loading} dataSource={finRep} columns={[
              { title: 'Công trình', dataIndex: 'project_name' },
              { title: 'Ngân sách', dataIndex: 'budget', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
              { title: 'Tổng thu', dataIndex: 'total_income', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
              { title: 'Tổng chi', dataIndex: 'total_expense', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
            ]} />,
          }] : []),
          ...(has('CN05_VIEW') ? [{
            key: 'hr',
            label: 'Nhân sự & Chấm công',
            children: <Table rowKey="id" loading={loading} dataSource={hrRep} columns={[
              { title: 'Mã NV', dataIndex: 'employee_code' },
              { title: 'Họ tên', dataIndex: 'full_name' },
              { title: 'Chức vụ', dataIndex: 'position' },
              { title: 'Ngày công đã duyệt', dataIndex: 'confirmed_work_days' },
            ]} />,
          }] : []),
          ...(has('CN06_VIEW') ? [{
            key: 'site',
            label: 'Công trường',
            children: <Table rowKey="project_id" loading={loading} dataSource={siteRep} columns={[
              { title: 'Công trình', dataIndex: 'project_name' },
              { title: 'Số nhật ký', dataIndex: 'diary_count' },
              { title: 'Số sự cố', dataIndex: 'incident_count' },
              { title: 'Số nghiệm thu', dataIndex: 'acceptance_count' },
            ]} />,
          }] : []),
          ...(has('CN07_VIEW') ? [{
            key: 'contracts',
            label: 'Hợp đồng',
            children: <Table rowKey="id" loading={loading} dataSource={conRep} columns={[
              { title: 'Số HĐ', dataIndex: 'contract_code' },
              { title: 'Tên hợp đồng', dataIndex: 'contract_name' },
              { title: 'Giá trị hiện tại', dataIndex: 'current_value', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
              { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag>{s}</Tag> },
            ]} />,
          }] : []),
        ]}
      />
    </div>
  );
}

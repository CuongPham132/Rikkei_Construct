import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Input, Select, Space, Tag, Modal, Form, Tabs, Popconfirm, Typography, message,
} from 'antd';
import { PlusOutlined, EditOutlined, TeamOutlined } from '@ant-design/icons';
import { hrApi, projectsApi } from '../../api/projectsHr.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';

const EMP_STATUS = {
  ACTIVE: <Tag color="green">Đang làm việc</Tag>,
  ON_LEAVE: <Tag color="orange">Tạm nghỉ</Tag>,
  RESIGNED: <Tag color="red">Đã nghỉ việc</Tag>,
};

export default function EmployeesPage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canManage = perms.includes('CN05_MANAGE');
  const canAssign = perms.includes('CN05_ASSIGN');

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState();

  const [assignments, setAssignments] = useState([]);
  const [projects, setProjects] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [form] = Form.useForm();
  const [assignForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, assignRes] = await Promise.all([
        hrApi.listEmployees({ page, limit: 10, keyword: keyword || undefined, status: statusFilter }),
        hrApi.listAssignments({ page: 1, limit: 50 }),
      ]);
      setRows(empRes.data);
      setTotal(empRes.total);
      setAssignments(assignRes.data);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (canAssign) {
      projectsApi.listProjects({ page: 1, limit: 100 }).then((r) => setProjects(r.data)).catch(() => {});
    }
  }, [canAssign]);

  const handleSave = async (values) => {
    try {
      if (editing) {
        await hrApi.updateEmployee(editing.id, values);
        message.success('Cập nhật hồ sơ thành công');
      } else {
        await hrApi.createEmployee(values);
        message.success('Thêm nhân viên thành công');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await hrApi.updateEmployeeStatus(id, status);
      message.success('Đã cập nhật trạng thái nhân viên');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleAssign = async (values) => {
    try {
      await hrApi.assignToProject(values);
      message.success('Phân công nhân viên thành công');
      setAssignOpen(false);
      assignForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleEndAssignment = async (id) => {
    try {
      await hrApi.endAssignment(id);
      message.success('Đã kết thúc phân công');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const empColumns = [
    { title: 'Mã NV', dataIndex: 'employee_code', width: 110 },
    { title: 'Họ tên', dataIndex: 'full_name' },
    { title: 'Chức vụ', dataIndex: 'position' },
    { title: 'Bộ phận', dataIndex: 'department' },
    { title: 'SĐT', dataIndex: 'phone' },
    { title: 'Trạng thái', dataIndex: 'status', render: (s) => EMP_STATUS[s] || s },
    ...(canManage
      ? [{
          title: 'Thao tác',
          render: (_, r) => (
            <Space>
              <Button size="small" icon={<EditOutlined />} onClick={() => { setEditing(r); form.setFieldsValue(r); setModalOpen(true); }}>Sửa</Button>
              <Select
                size="small"
                value={r.status}
                style={{ width: 130 }}
                onChange={(val) => handleStatusChange(r.id, val)}
                options={[
                  { value: 'ACTIVE', label: 'Đang làm việc' },
                  { value: 'ON_LEAVE', label: 'Tạm nghỉ' },
                  { value: 'RESIGNED', label: 'Đã nghỉ việc' },
                ]}
              />
            </Space>
          ),
        }]
      : []),
  ];

  const assignColumns = [
    { title: 'Mã NV', dataIndex: 'employee_code', width: 100 },
    { title: 'Nhân viên', dataIndex: 'full_name' },
    { title: 'Công trình', dataIndex: 'project_name' },
    { title: 'Vai trò', dataIndex: 'role_in_project' },
    { title: 'Ngày vào', dataIndex: 'joined_at', render: (v) => v ? String(v).slice(0, 10) : '' },
    { title: 'Trạng thái', dataIndex: 'status', render: (s) => s === 'ACTIVE' ? <Tag color="green">Đang tham gia</Tag> : <Tag>Đã kết thúc</Tag> },
    ...(canAssign
      ? [{
          title: 'Thao tác',
          render: (_, r) => r.status === 'ACTIVE' && (
            <Popconfirm title="Kết thúc phân công này?" onConfirm={() => handleEndAssignment(r.id)}>
              <Button size="small">Kết thúc</Button>
            </Popconfirm>
          ),
        }]
      : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Quản lý nhân sự (CN05)</Typography.Title>
        <Space>
          {canAssign && <Button icon={<TeamOutlined />} onClick={() => setAssignOpen(true)}>Phân công công trình</Button>}
          {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); form.resetFields(); setModalOpen(true); }}>Thêm nhân viên</Button>}
        </Space>
      </Space>

      <Tabs
        items={[
          {
            key: 'employees',
            label: 'Danh sách nhân viên',
            children: (
              <>
                <Space style={{ marginBottom: 16 }}>
                  <Input.Search placeholder="Tìm mã NV, tên, SĐT" allowClear onSearch={(v) => { setPage(1); setKeyword(v); }} style={{ width: 250 }} />
                  <Select
                    placeholder="Trạng thái"
                    allowClear
                    style={{ width: 160 }}
                    onChange={(v) => { setPage(1); setStatusFilter(v); }}
                    options={[
                      { value: 'ACTIVE', label: 'Đang làm việc' },
                      { value: 'ON_LEAVE', label: 'Tạm nghỉ' },
                      { value: 'RESIGNED', label: 'Đã nghỉ việc' },
                    ]}
                  />
                </Space>
                <Table rowKey="id" loading={loading} columns={empColumns} dataSource={rows} pagination={{ current: page, pageSize: 10, total, onChange: setPage }} />
              </>
            ),
          },
          {
            key: 'assignments',
            label: 'Lịch sử phân công công trình',
            children: <Table rowKey="id" loading={loading} columns={assignColumns} dataSource={assignments} pagination={false} />,
          },
        ]}
      />

      <Modal title={editing ? 'Cập nhật nhân viên' : 'Thêm nhân viên mới'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          {!editing && (
            <Form.Item name="employee_code" label="Mã nhân viên" rules={[{ required: true, message: 'Nhập mã NV' }]}>
              <Input />
            </Form.Item>
          )}
          <Form.Item name="full_name" label="Họ và tên" rules={[{ required: true, message: 'Nhập họ tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="position" label="Chức vụ"><Input /></Form.Item>
          <Form.Item name="department" label="Bộ phận"><Input /></Form.Item>
          <Form.Item name="phone" label="Số điện thoại"><Input /></Form.Item>
          <Form.Item name="email" label="Email"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Phân công nhân viên vào công trình" open={assignOpen} onCancel={() => setAssignOpen(false)} onOk={() => assignForm.submit()} destroyOnClose>
        <Form form={assignForm} layout="vertical" onFinish={handleAssign}>
          <Form.Item name="project_id" label="Công trình" rules={[{ required: true, message: 'Chọn công trình' }]}>
            <Select options={projects.map((p) => ({ value: p.id, label: `${p.project_code} - ${p.project_name}` }))} />
          </Form.Item>
          <Form.Item name="employee_id" label="Nhân viên" rules={[{ required: true, message: 'Chọn nhân viên' }]}>
            <Select options={rows.filter((e) => e.status === 'ACTIVE').map((e) => ({ value: e.id, label: `${e.employee_code} - ${e.full_name}` }))} />
          </Form.Item>
          <Form.Item name="role_in_project" label="Vai trò tại công trình" rules={[{ required: true, message: 'Nhập vai trò' }]}>
            <Input placeholder="VD: Kỹ sư giám sát, Thợ chính..." />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

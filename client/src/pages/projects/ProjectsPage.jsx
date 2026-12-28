import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Input, Select, Space, Tag, Drawer, Tabs, Descriptions, Modal, Form, InputNumber, Popconfirm, Typography, message,
} from 'antd';
import { EyeOutlined, UserSwitchOutlined, StopOutlined, EditOutlined } from '@ant-design/icons';
import { projectsApi, hrApi } from '../../api/projectsHr.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';
import AttachmentPanel from '../../components/AttachmentPanel.jsx';

const PROJECT_STATUS_TAG = {
  CHO_CHUAN_BI: <Tag color="default">Chờ chuẩn bị</Tag>,
  DANG_CHUAN_BI: <Tag color="cyan">Đang chuẩn bị</Tag>,
  DANG_THI_CONG: <Tag color="blue">Đang thi công</Tag>,
  TAM_DUNG: <Tag color="orange">Tạm dừng</Tag>,
  HOAN_THANH: <Tag color="green">Hoàn thành</Tag>,
  DA_DONG: <Tag color="purple">Đã đóng</Tag>,
};

export default function ProjectsPage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canAssignMgr = perms.includes('CN01_ASSIGN_MANAGER');
  const canClose = perms.includes('CN01_CLOSE');
  const canUpdate = perms.includes('CN01_UPDATE') || perms.includes('CN01_APPROVE');

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState();

  const [detail, setDetail] = useState(null);
  const [history, setHistory] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [mgrModalOpen, setMgrModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mgrForm] = Form.useForm();
  const [editForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectsApi.listProjects({ page, limit: 10, keyword: keyword || undefined, status: statusFilter });
      setRows(res.data);
      setTotal(res.total);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id) => {
    try {
      const [p, h] = await Promise.all([projectsApi.getProject(id), projectsApi.getHistory(id)]);
      setDetail(p);
      setHistory(h);
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const openAssignManager = async () => {
    if (!employees.length) {
      const res = await hrApi.listEmployees({ page: 1, limit: 100, status: 'ACTIVE' }).catch(() => ({ data: [] }));
      setEmployees(res.data);
    }
    setMgrModalOpen(true);
  };

  const handleAssignManager = async (values) => {
    try {
      await projectsApi.assignManager(detail.id, values);
      message.success('Phân công quản lý thành công');
      setMgrModalOpen(false);
      mgrForm.resetFields();
      openDetail(detail.id);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleStatusChange = async (status) => {
    try {
      await projectsApi.updateStatus(detail.id, { status, reason: status === 'TAM_DUNG' ? 'Tạm dừng theo yêu cầu quản lý' : undefined });
      message.success('Đã cập nhật trạng thái');
      openDetail(detail.id);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCloseProject = async () => {
    try {
      await projectsApi.closeProject(detail.id);
      message.success('Đã đóng công trình');
      openDetail(detail.id);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const openEditProject = () => {
    editForm.setFieldsValue({
      project_name: detail.project_name,
      investor_name: detail.investor_name,
      investor_phone: detail.investor_phone,
      address: detail.address,
      budget: Number(detail.budget || 0),
    });
    setEditModalOpen(true);
  };

  const handleUpdateProject = async (values) => {
    setSaving(true);
    try {
      await projectsApi.updateProject(detail.id, values);
      message.success('Cập nhật thông tin công trình thành công');
      setEditModalOpen(false);
      openDetail(detail.id);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { title: 'Mã CT', dataIndex: 'project_code', width: 120 },
    { title: 'Tên công trình', dataIndex: 'project_name' },
    { title: 'Địa điểm', dataIndex: 'address' },
    { title: 'Quản lý chính', dataIndex: 'primary_manager_name', render: (v) => v || <Typography.Text type="secondary">Chưa phân công</Typography.Text> },
    { title: 'Ngân sách', dataIndex: 'budget', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
    { title: 'Trạng thái', dataIndex: 'status', render: (s) => PROJECT_STATUS_TAG[s] || s },
    {
      title: 'Thao tác',
      render: (_, r) => <Button size="small" icon={<EyeOutlined />} onClick={() => openDetail(r.id)}>Chi tiết</Button>,
    },
  ];

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 16 }}>Danh sách công trình (CN01)</Typography.Title>
      <Space style={{ marginBottom: 16 }}>
        <Input.Search placeholder="Tìm mã, tên, địa điểm" allowClear onSearch={(v) => { setPage(1); setKeyword(v); }} style={{ width: 260 }} />
        <Select
          placeholder="Trạng thái"
          allowClear
          style={{ width: 170 }}
          onChange={(v) => { setPage(1); setStatusFilter(v); }}
          options={[
            { value: 'CHO_CHUAN_BI', label: 'Chờ chuẩn bị' },
            { value: 'DANG_CHUAN_BI', label: 'Đang chuẩn bị' },
            { value: 'DANG_THI_CONG', label: 'Đang thi công' },
            { value: 'TAM_DUNG', label: 'Tạm dừng' },
            { value: 'HOAN_THANH', label: 'Hoàn thành' },
            { value: 'DA_DONG', label: 'Đã đóng' },
          ]}
        />
      </Space>

      <Table rowKey="id" loading={loading} columns={columns} dataSource={rows} pagination={{ current: page, pageSize: 10, total, onChange: setPage }} />

      <Drawer
        title={detail ? `${detail.project_code} – ${detail.project_name}` : ''}
        width={720}
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        extra={
          detail && detail.status !== 'DA_DONG' && (
            <Space>
              {canUpdate && <Button icon={<EditOutlined />} onClick={openEditProject}>Sửa thông tin</Button>}
              {canAssignMgr && <Button icon={<UserSwitchOutlined />} onClick={openAssignManager}>Phân công QL</Button>}
              {canClose && detail.status === 'HOAN_THANH' && (
                <Popconfirm title="Xác nhận đóng công trình này?" onConfirm={handleCloseProject}>
                  <Button danger icon={<StopOutlined />}>Đóng công trình</Button>
                </Popconfirm>
              )}
            </Space>
          )
        }
      >
        {detail && (
          <Tabs
            items={[
              {
                key: 'info',
                label: 'Thông tin chung',
                children: (
                  <>
                    <Descriptions bordered column={1} size="small">
                      <Descriptions.Item label="Mã công trình">{detail.project_code}</Descriptions.Item>
                      <Descriptions.Item label="Chủ đầu tư">{detail.investor_name || '-'}</Descriptions.Item>
                      <Descriptions.Item label="Địa điểm">{detail.address}</Descriptions.Item>
                      <Descriptions.Item label="Ngân sách">{Number(detail.budget || 0).toLocaleString('vi-VN')} VNĐ</Descriptions.Item>
                      <Descriptions.Item label="Trạng thái">{PROJECT_STATUS_TAG[detail.status] || detail.status}</Descriptions.Item>
                    </Descriptions>
                    {canUpdate && detail.status !== 'DA_DONG' && (
                      <Space style={{ marginTop: 16 }}>
                        <Typography.Text strong>Chuyển trạng thái:</Typography.Text>
                        <Select
                          value={detail.status}
                          style={{ width: 180 }}
                          onChange={handleStatusChange}
                          options={[
                            { value: 'CHO_CHUAN_BI', label: 'Chờ chuẩn bị' },
                            { value: 'DANG_CHUAN_BI', label: 'Đang chuẩn bị' },
                            { value: 'DANG_THI_CONG', label: 'Đang thi công' },
                            { value: 'TAM_DUNG', label: 'Tạm dừng' },
                            { value: 'HOAN_THANH', label: 'Hoàn thành' },
                          ]}
                        />
                      </Space>
                    )}
                  </>
                ),
              },
              {
                key: 'managers',
                label: 'Quản lý phụ trách',
                children: (
                  <Table
                    rowKey="id"
                    size="small"
                    pagination={false}
                    dataSource={detail.managers || []}
                    columns={[
                      { title: 'Nhân viên', dataIndex: 'full_name' },
                      { title: 'Vai trò', dataIndex: 'manager_type', render: (t) => t === 'PRIMARY' ? <Tag color="blue">Quản lý chính</Tag> : <Tag>Hỗ trợ</Tag> },
                      { title: 'Trạng thái', dataIndex: 'end_date', render: (d) => d ? <Tag>Đã kết thúc</Tag> : <Tag color="green">Đang phụ trách</Tag> },
                    ]}
                  />
                ),
              },
              {
                key: 'history',
                label: 'Lịch sử',
                children: (
                  <Table
                    rowKey="id"
                    size="small"
                    pagination={false}
                    dataSource={history}
                    columns={[
                      { title: 'Thời gian', dataIndex: 'created_at', render: (v) => new Date(v).toLocaleString('vi-VN') },
                      { title: 'Người thực hiện', dataIndex: 'changed_by_name' },
                      { title: 'Thao tác', dataIndex: 'action_type' },
                      { title: 'Giá trị mới', dataIndex: 'new_value' },
                      { title: 'Lý do', dataIndex: 'reason' },
                    ]}
                  />
                ),
              },
              {
                key: 'attachments',
                label: 'Tệp đính kèm',
                children: <AttachmentPanel entityType="PROJECT" entityId={detail.id} />,
              },
            ]}
          />
        )}
      </Drawer>

      <Modal title="Phân công quản lý công trình" open={mgrModalOpen} onCancel={() => setMgrModalOpen(false)} onOk={() => mgrForm.submit()} destroyOnClose>
        <Form form={mgrForm} layout="vertical" onFinish={handleAssignManager}>
          <Form.Item name="employee_id" label="Nhân viên quản lý" rules={[{ required: true, message: 'Chọn nhân viên' }]}>
            <Select options={employees.map((e) => ({ value: e.id, label: `${e.employee_code} - ${e.full_name}` }))} />
          </Form.Item>
          <Form.Item name="manager_type" label="Vai trò" initialValue="PRIMARY">
            <Select options={[{ value: 'PRIMARY', label: 'Quản lý chính' }, { value: 'SUPPORT', label: 'Quản lý hỗ trợ' }]} />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Cập nhật thông tin công trình" open={editModalOpen} onCancel={() => setEditModalOpen(false)} onOk={() => editForm.submit()} confirmLoading={saving} destroyOnClose>
        <Form form={editForm} layout="vertical" onFinish={handleUpdateProject}>
          <Form.Item name="project_name" label="Tên công trình" rules={[{ required: true, message: 'Nhập tên công trình' }]}><Input /></Form.Item>
          <Form.Item name="address" label="Địa điểm" rules={[{ required: true, message: 'Nhập địa điểm' }]}><Input /></Form.Item>
          <Form.Item name="investor_name" label="Chủ đầu tư"><Input /></Form.Item>
          <Form.Item name="investor_phone" label="SĐT chủ đầu tư"><Input /></Form.Item>
          <Form.Item name="budget" label="Ngân sách (VNĐ)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

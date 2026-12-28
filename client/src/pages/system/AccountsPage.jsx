import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Input, Select, Space, Tag, Modal, Form, message, Popconfirm, Typography,
} from 'antd';
import { PlusOutlined, EditOutlined, LockOutlined, UnlockOutlined, SafetyOutlined } from '@ant-design/icons';
import { accountsApi, rolesApi } from '../../api/system.js';
import { errorMessage } from '../../api/http.js';

const STATUS_TAG = {
  ACTIVE: <Tag color="green">Hoạt động</Tag>,
  LOCKED: <Tag color="red">Đã khóa</Tag>,
  INACTIVE: <Tag color="default">Ngừng hoạt động</Tag>,
};

export default function AccountsPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState();
  const [roles, setRoles] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState([]);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await accountsApi.list({ page, limit: 10, keyword: keyword || undefined, status: statusFilter });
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

  useEffect(() => {
    rolesApi.list().then(setRoles).catch(() => {});
  }, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({ email: record.email, name: record.name });
    setModalOpen(true);
  };

  const handleSave = async (values) => {
    try {
      if (editing) {
        await accountsApi.update(editing.id, values);
        message.success('Cập nhật tài khoản thành công');
      } else {
        await accountsApi.create(values);
        message.success('Tạo tài khoản thành công');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleToggleLock = async (record) => {
    const nextStatus = record.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    try {
      await accountsApi.updateStatus(record.id, { status: nextStatus });
      message.success(nextStatus === 'LOCKED' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const openRoleModal = (record) => {
    setRoleTarget(record);
    setSelectedRoleIds(record.roleIds || []);
    setRoleModalOpen(true);
  };

  const handleSaveRoles = async () => {
    try {
      await accountsApi.assignRoles(roleTarget.id, selectedRoleIds);
      message.success('Cập nhật vai trò thành công');
      setRoleModalOpen(false);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    { title: 'Họ tên', dataIndex: 'name' },
    { title: 'Email', dataIndex: 'email' },
    {
      title: 'Vai trò',
      dataIndex: 'roleNames',
      render: (v) => v || <Typography.Text type="secondary">Chưa gán</Typography.Text>,
    },
    { title: 'Trạng thái', dataIndex: 'status', render: (s) => STATUS_TAG[s] || s },
    {
      title: 'Thao tác',
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>Sửa</Button>
          <Button size="small" icon={<SafetyOutlined />} onClick={() => openRoleModal(record)}>Vai trò</Button>
          <Popconfirm
            title={record.status === 'ACTIVE' ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?'}
            onConfirm={() => handleToggleLock(record)}
          >
            <Button
              size="small"
              danger={record.status === 'ACTIVE'}
              icon={record.status === 'ACTIVE' ? <LockOutlined /> : <UnlockOutlined />}
            >
              {record.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Quản lý tài khoản</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo tài khoản</Button>
      </Space>

      <Space style={{ marginBottom: 16 }}>
        <Input.Search
          placeholder="Tìm theo tên hoặc email"
          allowClear
          onSearch={(v) => { setPage(1); setKeyword(v); }}
          style={{ width: 260 }}
        />
        <Select
          placeholder="Trạng thái"
          allowClear
          style={{ width: 160 }}
          onChange={(v) => { setPage(1); setStatusFilter(v); }}
          options={[
            { value: 'ACTIVE', label: 'Hoạt động' },
            { value: 'LOCKED', label: 'Đã khóa' },
            { value: 'INACTIVE', label: 'Ngừng hoạt động' },
          ]}
        />
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={{ current: page, pageSize: 10, total, onChange: setPage }}
      />

      <Modal
        title={editing ? 'Cập nhật tài khoản' : 'Tạo tài khoản mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="name" label="Họ tên" rules={[{ required: true, message: 'Nhập họ tên' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Email không hợp lệ' }]}>
            <Input />
          </Form.Item>
          {!editing && (
            <>
              <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, min: 8, message: 'Tối thiểu 8 ký tự' }]}>
                <Input.Password />
              </Form.Item>
              <Form.Item name="roleIds" label="Vai trò">
                <Select
                  mode="multiple"
                  placeholder="Chọn vai trò"
                  options={roles.map((r) => ({ value: r.id, label: `${r.name} (${r.code})` }))}
                />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>

      <Modal
        title={`Gán vai trò: ${roleTarget?.name || ''}`}
        open={roleModalOpen}
        onCancel={() => setRoleModalOpen(false)}
        onOk={handleSaveRoles}
      >
        <Select
          mode="multiple"
          style={{ width: '100%' }}
          value={selectedRoleIds}
          onChange={setSelectedRoleIds}
          options={roles.map((r) => ({ value: r.id, label: `${r.name} (${r.code})` }))}
        />
      </Modal>
    </div>
  );
}

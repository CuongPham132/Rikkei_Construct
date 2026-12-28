import { useEffect, useState, useCallback } from 'react';
import { Table, Button, Modal, Checkbox, Space, Tag, Typography, message } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import { rolesApi } from '../../api/system.js';
import { errorMessage } from '../../api/http.js';

export default function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [selectedPermIds, setSelectedPermIds] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, p] = await Promise.all([rolesApi.list(), rolesApi.listPermissions()]);
      setRoles(r);
      setPermissions(p);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openPermModal = (role) => {
    setEditingRole(role);
    setSelectedPermIds(role.permissionIds || []);
  };

  const handleSave = async () => {
    try {
      await rolesApi.updatePermissions(editingRole.id, selectedPermIds);
      message.success('Cập nhật quyền thành công');
      setEditingRole(null);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const columns = [
    { title: 'Mã vai trò', dataIndex: 'code', width: 130, render: (c) => <Tag color="blue">{c}</Tag> },
    { title: 'Tên vai trò', dataIndex: 'name', width: 180 },
    { title: 'Mô tả', dataIndex: 'description' },
    {
      title: 'Quyền hiện tại',
      dataIndex: 'permissions',
      render: (perms) => (
        <Space wrap>
          {perms?.length ? perms.map((p) => <Tag key={p.id}>{p.code}</Tag>) : <Typography.Text type="secondary">Chưa cấp quyền</Typography.Text>}
        </Space>
      ),
    },
    {
      title: 'Thao tác',
      width: 140,
      render: (_, record) => (
        <Button size="small" icon={<SettingOutlined />} onClick={() => openPermModal(record)}>
          Phân quyền
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 16 }}>Quản lý vai trò và phân quyền</Typography.Title>
      <Table rowKey="id" loading={loading} columns={columns} dataSource={roles} pagination={false} />

      <Modal
        title={`Phân quyền cho vai trò: ${editingRole?.name || ''}`}
        open={Boolean(editingRole)}
        onCancel={() => setEditingRole(null)}
        onOk={handleSave}
      >
        <Checkbox.Group
          style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          value={selectedPermIds}
          onChange={setSelectedPermIds}
        >
          {permissions.map((p) => (
            <Checkbox key={p.id} value={p.id}>
              <strong>{p.code}</strong> — {p.name} ({p.module_code})
            </Checkbox>
          ))}
        </Checkbox.Group>
      </Modal>
    </div>
  );
}

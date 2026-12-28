import { useEffect, useState, useCallback } from 'react';
import { Table, Input, Select, Space, Tag, Typography, message } from 'antd';
import { systemLogsApi } from '../../api/system.js';
import { errorMessage } from '../../api/http.js';

export default function SystemLogsPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [moduleCode, setModuleCode] = useState();
  const [actionType, setActionType] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await systemLogsApi.list({
        page,
        limit: 20,
        moduleCode,
        actionType: actionType || undefined,
      });
      setRows(res.data);
      setTotal(res.total);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, moduleCode, actionType]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    { title: 'Thời gian', dataIndex: 'created_at', width: 180, render: (v) => new Date(v).toLocaleString('vi-VN') },
    { title: 'Người thực hiện', dataIndex: 'user_email', render: (v, r) => v ? `${r.user_name} (${v})` : 'Hệ thống' },
    { title: 'Phân hệ', dataIndex: 'module_code', width: 90, render: (v) => <Tag>{v}</Tag> },
    { title: 'Hành động', dataIndex: 'action_type', width: 170, render: (v) => <Tag color="blue">{v}</Tag> },
    { title: 'Mô tả', dataIndex: 'description' },
    { title: 'IP', dataIndex: 'ip_address', width: 130 },
  ];

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 16 }}>Nhật ký hoạt động hệ thống</Typography.Title>
      <Space style={{ marginBottom: 16 }}>
        <Select
          placeholder="Phân hệ"
          allowClear
          style={{ width: 140 }}
          onChange={(v) => { setPage(1); setModuleCode(v); }}
          options={[{ value: 'CN09', label: 'CN09' }, { value: 'CN01', label: 'CN01' }]}
        />
        <Input.Search
          placeholder="Mã hành động (vd: LOGIN)"
          allowClear
          onSearch={(v) => { setPage(1); setActionType(v); }}
          style={{ width: 220 }}
        />
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={{ current: page, pageSize: 20, total, onChange: setPage }}
      />
    </div>
  );
}

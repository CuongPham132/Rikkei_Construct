import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Input, Select, Space, Tag, Modal, Form, InputNumber, Typography, message,
} from 'antd';
import { PlusOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { projectsApi } from '../../api/projectsHr.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';

const PROPOSAL_STATUS = {
  CHO_DUYET: <Tag color="orange">Chờ phê duyệt</Tag>,
  DA_DUYET: <Tag color="green">Đã phê duyệt</Tag>,
  TU_CHOI: <Tag color="red">Từ chối</Tag>,
  DA_HUY: <Tag>Đã hủy</Tag>,
};

export default function ProposalsPage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canPropose = perms.includes('CN01_PROPOSE');
  const canApprove = perms.includes('CN01_APPROVE');

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState();
  const [modalOpen, setModalOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectsApi.listProposals({ page, limit: 10, status: statusFilter });
      setRows(res.data);
      setTotal(res.total);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (values) => {
    try {
      await projectsApi.createProposal(values);
      message.success('Đã gửi đề xuất công trình');
      setModalOpen(false);
      form.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleApprove = async (id) => {
    try {
      await projectsApi.approveProposal(id, 'Đồng ý triển khai');
      message.success('Đã phê duyệt và tạo công trình chính thức');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return message.warning('Vui lòng nhập lý do từ chối');
    try {
      await projectsApi.rejectProposal(rejectTarget.id, rejectReason);
      message.success('Đã từ chối đề xuất');
      setRejectTarget(null);
      setRejectReason('');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const columns = [
    { title: 'Mã ĐX', dataIndex: 'proposal_code', width: 120 },
    { title: 'Tên công trình dự kiến', dataIndex: 'project_name' },
    { title: 'Chủ đầu tư', dataIndex: 'investor_name' },
    { title: 'Địa điểm', dataIndex: 'location' },
    { title: 'Giá trị dự kiến', dataIndex: 'estimated_value', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
    { title: 'Người đề xuất', dataIndex: 'proposed_by_name' },
    { title: 'Trạng thái', dataIndex: 'status', render: (s) => PROPOSAL_STATUS[s] || s },
    ...(canApprove
      ? [{
          title: 'Phê duyệt',
          render: (_, r) => r.status === 'CHO_DUYET' && (
            <Space>
              <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => handleApprove(r.id)}>Duyệt</Button>
              <Button size="small" danger icon={<CloseOutlined />} onClick={() => setRejectTarget(r)}>Từ chối</Button>
            </Space>
          ),
        }]
      : []),
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Đề xuất công trình (CN01)</Typography.Title>
        {canPropose && <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>Đề xuất công trình mới</Button>}
      </Space>

      <Space style={{ marginBottom: 16 }}>
        <Select
          placeholder="Trạng thái"
          allowClear
          style={{ width: 180 }}
          onChange={(v) => { setPage(1); setStatusFilter(v); }}
          options={[
            { value: 'CHO_DUYET', label: 'Chờ phê duyệt' },
            { value: 'DA_DUYET', label: 'Đã phê duyệt' },
            { value: 'TU_CHOI', label: 'Từ chối' },
          ]}
        />
      </Space>

      <Table rowKey="id" loading={loading} columns={columns} dataSource={rows} pagination={{ current: page, pageSize: 10, total, onChange: setPage }} />

      <Modal title="Đề xuất công trình mới" open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="project_name" label="Tên công trình" rules={[{ required: true, message: 'Nhập tên công trình' }]}><Input /></Form.Item>
          <Form.Item name="location" label="Địa điểm xây dựng" rules={[{ required: true, message: 'Nhập địa điểm' }]}><Input /></Form.Item>
          <Form.Item name="investor_name" label="Chủ đầu tư"><Input /></Form.Item>
          <Form.Item name="investor_phone" label="SĐT chủ đầu tư"><Input /></Form.Item>
          <Form.Item name="estimated_value" label="Giá trị dự kiến (VNĐ)"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Từ chối đề xuất: ${rejectTarget?.proposal_code || ''}`} open={Boolean(rejectTarget)} onCancel={() => setRejectTarget(null)} onOk={handleReject}>
        <Input.TextArea rows={3} placeholder="Nhập lý do từ chối..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
      </Modal>
    </div>
  );
}

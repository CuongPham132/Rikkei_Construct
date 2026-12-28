import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Select, Space, Tag, Modal, Form, Input, InputNumber, Tabs, Drawer, Typography, message,
} from 'antd';
import { PlusOutlined, CheckOutlined, EyeOutlined } from '@ant-design/icons';
import { contractsApi } from '../../api/financeContracts.js';
import { projectsApi } from '../../api/projectsHr.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';
import AttachmentPanel from '../../components/AttachmentPanel.jsx';

export default function ContractsPage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canPropose = perms.includes('CN07_PROPOSE');
  const canApprove = perms.includes('CN07_APPROVE');

  const [contracts, setContracts] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  const [propOpen, setPropOpen] = useState(false);
  const [appOpen, setAppOpen] = useState(false);
  const [propForm] = Form.useForm();
  const [appForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, p] = await Promise.all([contractsApi.listContracts(), contractsApi.listProposals()]);
      setContracts(c);
      setProposals(p);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    projectsApi.listProjects({ page: 1, limit: 100 }).then((r) => setProjects(r.data)).catch(() => {});
  }, [load]);

  const handleCreateProposal = async (values) => {
    try {
      await contractsApi.createProposal(values);
      message.success('Đã gửi đề xuất hợp đồng');
      setPropOpen(false);
      propForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleApproveProposal = async (id) => {
    try {
      await contractsApi.approveProposal(id, 'Đồng ý');
      message.success('Đã phê duyệt và tạo hợp đồng chính thức');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const openDetail = async (id) => {
    try {
      setDetail(await contractsApi.getContract(id));
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateAppendix = async (values) => {
    try {
      await contractsApi.createAppendix(detail.id, values);
      message.success('Đã tạo phụ lục hợp đồng');
      setAppOpen(false);
      appForm.resetFields();
      openDetail(detail.id);
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleApproveAppendix = async (appId) => {
    try {
      await contractsApi.approveAppendix(appId);
      message.success('Đã phê duyệt phụ lục và cập nhật hợp đồng');
      openDetail(detail.id);
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Quản lý hợp đồng (CN07)</Typography.Title>
        {canPropose && <Button type="primary" icon={<PlusOutlined />} onClick={() => setPropOpen(true)}>Đề xuất hợp đồng</Button>}
      </Space>

      <Tabs
        items={[
          {
            key: 'contracts',
            label: 'Hợp đồng chính thức',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={contracts}
                columns={[
                  { title: 'Số HĐ', dataIndex: 'contract_code', width: 120 },
                  { title: 'Tên hợp đồng', dataIndex: 'contract_name' },
                  { title: 'Công trình', dataIndex: 'project_name' },
                  { title: 'Chủ đầu tư', dataIndex: 'customer_name' },
                  { title: 'Giá trị hiện tại', dataIndex: 'current_value', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                  { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag color="blue">{s}</Tag> },
                  { title: 'Thao tác', render: (_, r) => <Button size="small" icon={<EyeOutlined />} onClick={() => openDetail(r.id)}>Chi tiết</Button> },
                ]}
              />
            ),
          },
          {
            key: 'proposals',
            label: 'Đề xuất hợp đồng',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={proposals}
                columns={[
                  { title: 'Mã ĐX', dataIndex: 'proposal_code', width: 120 },
                  { title: 'Tên hợp đồng', dataIndex: 'contract_name' },
                  { title: 'Công trình', dataIndex: 'project_name' },
                  { title: 'Giá trị đề xuất', dataIndex: 'proposed_value', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                  { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag color={s === 'DA_DUYET' ? 'green' : s === 'TU_CHOI' ? 'red' : 'orange'}>{s}</Tag> },
                  ...(canApprove
                    ? [{
                        title: 'Phê duyệt',
                        render: (_, r) => r.status === 'CHO_DUYET' && (
                          <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => handleApproveProposal(r.id)}>Duyệt</Button>
                        ),
                      }]
                    : []),
                ]}
              />
            ),
          },
        ]}
      />

      <Modal title="Đề xuất hợp đồng mới" open={propOpen} onCancel={() => setPropOpen(false)} onOk={() => propForm.submit()} destroyOnClose>
        <Form form={propForm} layout="vertical" onFinish={handleCreateProposal}>
          <Form.Item name="project_id" label="Công trình" rules={[{ required: true }]}>
            <Select options={projects.map((p) => ({ value: p.id, label: `${p.project_code} - ${p.project_name}` }))} />
          </Form.Item>
          <Form.Item name="contract_name" label="Tên hợp đồng" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="customer_name" label="Chủ đầu tư / Khách hàng" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="proposed_value" label="Giá trị hợp đồng (VNĐ)" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer title={detail ? `${detail.contract_code} – ${detail.contract_name}` : ''} width={680} open={Boolean(detail)} onClose={() => setDetail(null)}>
        {detail && (
          <Tabs
            items={[
              {
                key: 'appendices',
                label: 'Phụ lục hợp đồng',
                children: (
                  <>
                    {canPropose && (
                      <Button type="primary" size="small" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => setAppOpen(true)}>
                        Tạo phụ lục
                      </Button>
                    )}
                    <Table
                      rowKey="id"
                      size="small"
                      dataSource={detail.appendices || []}
                      columns={[
                        { title: 'Mã PL', dataIndex: 'appendix_code' },
                        { title: 'Tên phụ lục', dataIndex: 'appendix_name' },
                        { title: 'Điều chỉnh giá trị', dataIndex: 'value_adjustment', render: (v) => Number(v || 0).toLocaleString('vi-VN') },
                        { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag color={s === 'DA_DUYET' ? 'green' : 'orange'}>{s}</Tag> },
                        ...(canApprove
                          ? [{
                              title: 'Thao tác',
                              render: (_, r) => r.status === 'CHO_PHE_DUYET' && (
                                <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => handleApproveAppendix(r.id)}>Duyệt</Button>
                              ),
                            }]
                          : []),
                      ]}
                    />
                  </>
                ),
              },
              {
                key: 'attachments',
                label: 'Tài liệu hợp đồng',
                children: <AttachmentPanel entityType="CONTRACT" entityId={detail.id} />,
              },
            ]}
          />
        )}
      </Drawer>

      <Modal title="Tạo phụ lục hợp đồng" open={appOpen} onCancel={() => setAppOpen(false)} onOk={() => appForm.submit()} destroyOnClose>
        <Form form={appForm} layout="vertical" onFinish={handleCreateAppendix}>
          <Form.Item name="appendix_name" label="Tên phụ lục" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="value_adjustment" label="Điều chỉnh giá trị (VNĐ)" initialValue={0}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="new_end_date" label="Gia hạn đến ngày (YYYY-MM-DD)"><Input placeholder="2027-06-30" /></Form.Item>
          <Form.Item name="reason" label="Lý do / Nội dung"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

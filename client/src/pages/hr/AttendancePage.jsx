import { useEffect, useState, useCallback } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Input, InputNumber, Typography, message } from 'antd';
import { PlusOutlined, CheckOutlined } from '@ant-design/icons';
import { attendanceApi } from '../../api/financeContracts.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AttendancePage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canRecord = perms.includes('CN05_ATTENDANCE_RECORD');
  const canConfirm = perms.includes('CN05_ATTENDANCE_CONFIRM');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [open, setOpen] = useState(false);
  const [corrTarget, setCorrTarget] = useState(null);
  const [form] = Form.useForm();
  const [corrForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await attendanceApi.list());
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRecord = async (values) => {
    setSubmitting(true);
    try {
      await attendanceApi.record(values);
      message.success('Đã ghi nhận chấm công');
      setOpen(false);
      form.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (id) => {
    try {
      await attendanceApi.confirm(id);
      message.success('Đã xác nhận chấm công');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleRequestCorrection = async (values) => {
    setSubmitting(true);
    try {
      await attendanceApi.requestCorrection(corrTarget.id, values);
      message.success('Đã gửi yêu cầu điều chỉnh chấm công');
      setCorrTarget(null);
      corrForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Chấm công (CN05)</Typography.Title>
        {canRecord && <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>Ghi nhận chấm công</Button>}
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={rows}
        columns={[
          { title: 'Ngày', dataIndex: 'attendance_date', render: (v) => String(v).slice(0, 10) },
          { title: 'Nhân viên', dataIndex: 'full_name', render: (v) => v || user?.name },
          { title: 'Số công', dataIndex: 'work_days' },
          { title: 'Trạng thái', dataIndex: 'confirmation_status', render: (s) => s === 'DA_XAC_NHAN' ? <Tag color="green">Đã xác nhận</Tag> : <Tag color="orange">Chờ xác nhận</Tag> },
          {
            title: 'Thao tác',
            render: (_, r) => (
              <Space>
                {canConfirm && r.confirmation_status === 'CHO_XAC_NHAN' && (
                  <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => handleConfirm(r.id)}>Xác nhận</Button>
                )}
                {canRecord && (
                  <Button size="small" onClick={() => { setCorrTarget(r); corrForm.setFieldsValue({ work_days: r.work_days }); }}>Điều chỉnh</Button>
                )}
              </Space>
            ),
          },
        ]}
      />

      <Modal title="Ghi nhận chấm công" open={open} onCancel={() => setOpen(false)} onOk={() => form.submit()} confirmLoading={submitting} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={handleRecord}>
          <Form.Item name="attendance_date" label="Ngày (YYYY-MM-DD)" rules={[{ required: true }]}><Input placeholder="2026-12-25" /></Form.Item>
          <Form.Item name="work_days" label="Số công (0.25 - 1.0)" initialValue={1}><InputNumber min={0.25} max={1} step={0.25} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="note" label="Ghi chú"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Yêu cầu điều chỉnh chấm công" open={Boolean(corrTarget)} onCancel={() => setCorrTarget(null)} onOk={() => corrForm.submit()} confirmLoading={submitting} destroyOnClose>
        <Form form={corrForm} layout="vertical" onFinish={handleRequestCorrection}>
          <Form.Item name="work_days" label="Số công đề nghị (0.25 - 1.0)" rules={[{ required: true }]}>
            <InputNumber min={0.25} max={1} step={0.25} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="reason" label="Lý do điều chỉnh" rules={[{ required: true }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Select, Space, Tag, Modal, Form, Input, InputNumber, Tabs, Typography, message,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { siteApi } from '../../api/progressSite.js';
import { projectsApi } from '../../api/projectsHr.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function SitePage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canManage = perms.includes('CN06_MANAGE');
  const canDiary = perms.includes('CN06_DIARY_CREATE');
  const canIncident = perms.includes('CN06_INCIDENT_REPORT');

  const [projects, setProjects] = useState([]);
  const [sites, setSites] = useState([]);
  const [selectedSite, setSelectedSite] = useState();
  const [diaries, setDiaries] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [acceptances, setAcceptances] = useState([]);
  const [loading, setLoading] = useState(false);

  const [siteOpen, setSiteOpen] = useState(false);
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [incOpen, setIncOpen] = useState(false);
  const [incStatusTarget, setIncStatusTarget] = useState(null);
  const [accOpen, setAccOpen] = useState(false);
  const [siteForm] = Form.useForm();
  const [diaryForm] = Form.useForm();
  const [incForm] = Form.useForm();
  const [incStatusForm] = Form.useForm();
  const [accForm] = Form.useForm();

  useEffect(() => {
    projectsApi.listProjects({ page: 1, limit: 100 }).then((r) => setProjects(r.data)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const s = await siteApi.listSites();
      setSites(s);
      const sid = selectedSite || s[0]?.id;
      if (sid && !selectedSite) setSelectedSite(sid);
      const [d, i, a] = await Promise.all([
        siteApi.listDiaries({ site_id: sid }),
        siteApi.listIncidents({ site_id: sid }),
        siteApi.listAcceptances({ site_id: sid }),
      ]);
      setDiaries(d);
      setIncidents(i);
      setAcceptances(a);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [selectedSite]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateSite = async (values) => {
    try {
      await siteApi.createSite(values);
      message.success('Tạo công trường thành công');
      setSiteOpen(false);
      siteForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateDiary = async (values) => {
    try {
      await siteApi.createDiary({ ...values, site_id: selectedSite });
      message.success('Ghi nhật ký thành công');
      setDiaryOpen(false);
      diaryForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateIncident = async (values) => {
    try {
      await siteApi.createIncident({ ...values, site_id: selectedSite });
      message.success('Đã báo cáo sự cố');
      setIncOpen(false);
      incForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleUpdateIncidentStatus = async (values) => {
    try {
      await siteApi.updateIncidentStatus(incStatusTarget.id, values);
      message.success('Đã cập nhật trạng thái sự cố');
      setIncStatusTarget(null);
      incStatusForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateAcceptance = async (values) => {
    try {
      await siteApi.createAcceptance({ ...values, site_id: selectedSite });
      message.success('Đã lập biên bản nghiệm thu');
      setAccOpen(false);
      accForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Quản lý công trường (CN06)</Typography.Title>
        <Space>
          <Select
            placeholder="Chọn công trường"
            style={{ width: 250 }}
            value={selectedSite}
            onChange={setSelectedSite}
            options={sites.map((s) => ({ value: s.id, label: `${s.site_code} - ${s.site_name}` }))}
          />
          {canManage && <Button icon={<PlusOutlined />} onClick={() => setSiteOpen(true)}>Tạo công trường</Button>}
        </Space>
      </Space>

      <Tabs
        items={[
          {
            key: 'diaries',
            label: 'Nhật ký công trường',
            children: (
              <>
                {canDiary && selectedSite && <Button type="primary" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => setDiaryOpen(true)}>Ghi nhật ký</Button>}
                <Table
                  rowKey="id"
                  loading={loading}
                  dataSource={diaries}
                  columns={[
                    { title: 'Mã NK', dataIndex: 'diary_code', width: 110 },
                    { title: 'Ngày', dataIndex: 'diary_date', render: (v) => String(v).slice(0, 10) },
                    { title: 'Thời tiết', dataIndex: 'weather' },
                    { title: 'Nội dung thi công', dataIndex: 'work_description' },
                    { title: 'Nhân lực', dataIndex: 'workforce_count' },
                    { title: 'Người ghi', dataIndex: 'created_by_name' },
                  ]}
                />
              </>
            ),
          },
          {
            key: 'incidents',
            label: 'Sự cố công trường',
            children: (
              <>
                {canIncident && selectedSite && <Button danger icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => setIncOpen(true)}>Báo cáo sự cố</Button>}
                <Table
                  rowKey="id"
                  loading={loading}
                  dataSource={incidents}
                  columns={[
                    { title: 'Mã SC', dataIndex: 'incident_code', width: 110 },
                    { title: 'Tiêu đề', dataIndex: 'incident_title' },
                    { title: 'Mức độ', dataIndex: 'severity', render: (s) => <Tag color={s === 'CRITICAL' || s === 'HIGH' ? 'red' : 'orange'}>{s}</Tag> },
                    { title: 'Trạng thái', dataIndex: 'status', render: (s) => <Tag color={s === 'DA_XU_LY' ? 'green' : 'blue'}>{s}</Tag> },
                    { title: 'Người báo cáo', dataIndex: 'reported_by_name' },
                    ...(canManage
                      ? [{
                          title: 'Thao tác',
                          render: (_, r) => r.status !== 'DA_XU_LY' && (
                            <Button size="small" onClick={() => { setIncStatusTarget(r); incStatusForm.setFieldsValue({ status: r.status }); }}>Xử lý</Button>
                          ),
                        }]
                      : []),
                  ]}
                />
              </>
            ),
          },
          {
            key: 'acceptances',
            label: 'Biên bản nghiệm thu',
            children: (
              <>
                {canManage && selectedSite && <Button type="primary" icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => setAccOpen(true)}>Lập nghiệm thu</Button>}
                <Table
                  rowKey="id"
                  loading={loading}
                  dataSource={acceptances}
                  columns={[
                    { title: 'Mã BB', dataIndex: 'acceptance_code', width: 110 },
                    { title: 'Tên nghiệm thu', dataIndex: 'acceptance_name' },
                    { title: 'Ngày', dataIndex: 'acceptance_date', render: (v) => String(v).slice(0, 10) },
                    { title: 'Kết quả', dataIndex: 'result', render: (r) => r === 'DAT' ? <Tag color="green">Đạt</Tag> : <Tag color="red">Không đạt</Tag> },
                    { title: 'Khắc phục', dataIndex: 'corrective_action' },
                  ]}
                />
              </>
            ),
          },
        ]}
      />

      <Modal title="Tạo công trường" open={siteOpen} onCancel={() => setSiteOpen(false)} onOk={() => siteForm.submit()} destroyOnClose>
        <Form form={siteForm} layout="vertical" onFinish={handleCreateSite}>
          <Form.Item name="project_id" label="Công trình" rules={[{ required: true }]}>
            <Select options={projects.map((p) => ({ value: p.id, label: `${p.project_code} - ${p.project_name}` }))} />
          </Form.Item>
          <Form.Item name="site_name" label="Tên công trường" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="address" label="Địa chỉ"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Ghi nhật ký công trường" open={diaryOpen} onCancel={() => setDiaryOpen(false)} onOk={() => diaryForm.submit()} destroyOnClose>
        <Form form={diaryForm} layout="vertical" onFinish={handleCreateDiary}>
          <Form.Item name="diary_date" label="Ngày ghi nhận (YYYY-MM-DD)" rules={[{ required: true }]}><Input placeholder="2026-12-25" /></Form.Item>
          <Form.Item name="weather" label="Thời tiết"><Input /></Form.Item>
          <Form.Item name="work_description" label="Nội dung công việc" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="workforce_count" label="Số nhân lực"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Báo cáo sự cố" open={incOpen} onCancel={() => setIncOpen(false)} onOk={() => incForm.submit()} destroyOnClose>
        <Form form={incForm} layout="vertical" onFinish={handleCreateIncident}>
          <Form.Item name="incident_title" label="Tiêu đề sự cố" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="severity" label="Mức độ" initialValue="MEDIUM">
            <Select options={[{ value: 'LOW', label: 'Thấp' }, { value: 'MEDIUM', label: 'Trung bình' }, { value: 'HIGH', label: 'Cao' }, { value: 'CRITICAL', label: 'Nghiêm trọng' }]} />
          </Form.Item>
          <Form.Item name="incident_description" label="Mô tả chi tiết" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Lập biên bản nghiệm thu" open={accOpen} onCancel={() => setAccOpen(false)} onOk={() => accForm.submit()} destroyOnClose>
        <Form form={accForm} layout="vertical" onFinish={handleCreateAcceptance}>
          <Form.Item name="acceptance_name" label="Tên nội dung nghiệm thu" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="acceptance_date" label="Ngày nghiệm thu (YYYY-MM-DD)" rules={[{ required: true }]}><Input placeholder="2026-12-25" /></Form.Item>
          <Form.Item name="acceptance_content" label="Nội dung kiểm tra" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="result" label="Kết quả" rules={[{ required: true }]}>
            <Select options={[{ value: 'DAT', label: 'Đạt' }, { value: 'KHONG_DAT', label: 'Không đạt' }]} />
          </Form.Item>
          <Form.Item name="corrective_action" label="Nội dung khắc phục (bắt buộc nếu Không đạt)"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Xử lý sự cố: ${incStatusTarget?.incident_code || ''}`} open={Boolean(incStatusTarget)} onCancel={() => setIncStatusTarget(null)} onOk={() => incStatusForm.submit()} destroyOnClose>
        <Form form={incStatusForm} layout="vertical" onFinish={handleUpdateIncidentStatus}>
          <Form.Item name="status" label="Trạng thái mới" rules={[{ required: true }]}>
            <Select options={[
              { value: 'CHO_XU_LY', label: 'Chờ xử lý' },
              { value: 'DANG_XU_LY', label: 'Đang xử lý' },
              { value: 'DA_XU_LY', label: 'Đã xử lý' },
            ]} />
          </Form.Item>
          <Form.Item name="resolution_note" label="Kết quả / Phương án xử lý"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

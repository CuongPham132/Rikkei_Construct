import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Select, Space, Tag, Modal, Form, Input, InputNumber, Checkbox, Tabs, Progress, Typography, Drawer, List, message,
} from 'antd';
import { PlusOutlined, UserAddOutlined, EditOutlined, FileTextOutlined, ClockCircleOutlined, HistoryOutlined } from '@ant-design/icons';
import { progressApi } from '../../api/progressSite.js';
import { projectsApi, hrApi } from '../../api/projectsHr.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';

const TASK_STATUS = {
  TODO: <Tag>Chưa bắt đầu</Tag>,
  IN_PROGRESS: <Tag color="blue">Đang thực hiện</Tag>,
  PAUSED: <Tag color="orange">Tạm dừng</Tag>,
  DONE: <Tag color="green">Hoàn thành</Tag>,
};

export default function ProgressPage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canManage = perms.includes('CN02_MANAGE');
  const canUpdate = perms.includes('CN02_UPDATE_PROGRESS');

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState();
  const [categories, setCategories] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);

  const [catOpen, setCatOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [progTarget, setProgTarget] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [deadlineTarget, setDeadlineTarget] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [taskHistory, setTaskHistory] = useState([]);
  const [taskReports, setTaskReports] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [catForm] = Form.useForm();
  const [taskForm] = Form.useForm();
  const [assignForm] = Form.useForm();
  const [progForm] = Form.useForm();
  const [reportForm] = Form.useForm();
  const [deadlineForm] = Form.useForm();

  useEffect(() => {
    projectsApi.listProjects({ page: 1, limit: 100 }).then((r) => {
      setProjects(r.data);
      if (r.data.length > 0) setSelectedProject(r.data[0].id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (canManage && selectedProject) {
      projectsApi.getProject(selectedProject)
        .then((p) => {
          const members = (p?.members || []).map((m) => ({
            id: m.employee_id,
            employee_code: m.employee_code,
            full_name: m.full_name,
          }));
          setEmployees(members);
        })
        .catch(() => setEmployees([]));
    }
  }, [canManage, selectedProject]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mt, t] = await Promise.all([
        progressApi.myTasks(),
        progressApi.listTasks({ project_id: selectedProject }),
      ]);
      setMyTasks(mt);
      setTasks(t);
      if (selectedProject) {
        setCategories(await progressApi.listCategories(selectedProject));
      }
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [selectedProject]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateCat = async (values) => {
    try {
      await progressApi.createCategory({ ...values, project_id: selectedProject });
      message.success('Tạo hạng mục thành công');
      setCatOpen(false);
      catForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateTask = async (values) => {
    try {
      await progressApi.createTask({ ...values, project_id: selectedProject });
      message.success('Tạo công việc thành công');
      setTaskOpen(false);
      taskForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleAssign = async (values) => {
    try {
      await progressApi.assignTask(assignTarget.id, values);
      message.success('Giao việc thành công');
      setAssignTarget(null);
      assignForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleUpdateProgress = async (values) => {
    try {
      await progressApi.updateProgress(progTarget.id, values);
      message.success('Cập nhật tiến độ thành công');
      setProgTarget(null);
      progForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateReport = async (values) => {
    try {
      await progressApi.createReport(reportTarget.id, values);
      message.success('Gửi báo cáo công việc thành công');
      setReportTarget(null);
      reportForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleAdjustDeadline = async (values) => {
    try {
      await progressApi.adjustDeadline(deadlineTarget.id, values);
      message.success('Điều chỉnh thời hạn thành công');
      setDeadlineTarget(null);
      deadlineForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const openTaskHistory = async (record) => {
    setHistoryTarget(record);
    setHistoryLoading(true);
    try {
      const [h, rep] = await Promise.all([
        progressApi.listHistory(record.id),
        progressApi.listReports(record.id),
      ]);
      setTaskHistory(h);
      setTaskReports(rep);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setHistoryLoading(false);
    }
  };

  const taskColumns = [
    { title: 'Công việc', dataIndex: 'title', render: (t, r) => <>{t} {r.is_extra ? <Tag color="volcano">Phát sinh</Tag> : null}</> },
    { title: 'Hạng mục', dataIndex: 'category_name' },
    { title: 'Phụ trách', dataIndex: 'assignee_name', render: (v) => v || <Typography.Text type="secondary">Chưa giao</Typography.Text> },
    { title: 'Hạn hoàn thành', dataIndex: 'end_date', render: (v) => v ? String(v).slice(0, 10) : '-' },
    { title: 'Tiến độ', dataIndex: 'progress_percent', width: 140, render: (p) => <Progress percent={Number(p || 0)} size="small" /> },
    { title: 'Trạng thái', dataIndex: 'status', render: (s) => TASK_STATUS[s] || s },
    {
      title: 'Thao tác',
      render: (_, r) => (
        <Space wrap>
          {r.status !== 'DONE' && canManage && <Button size="small" icon={<UserAddOutlined />} onClick={() => setAssignTarget(r)}>Giao việc</Button>}
          {r.status !== 'DONE' && canManage && <Button size="small" icon={<ClockCircleOutlined />} onClick={() => { setDeadlineTarget(r); deadlineForm.setFieldsValue({ end_date: r.end_date ? String(r.end_date).slice(0, 10) : '' }); }}>Đổi hạn</Button>}
          {r.status !== 'DONE' && canUpdate && <Button size="small" icon={<EditOutlined />} onClick={() => { setProgTarget(r); progForm.setFieldsValue({ progress_percent: r.progress_percent, status: r.status }); }}>Cập nhật</Button>}
          {r.status !== 'DONE' && canUpdate && <Button size="small" icon={<FileTextOutlined />} onClick={() => setReportTarget(r)}>Báo cáo</Button>}
          <Button size="small" icon={<HistoryOutlined />} onClick={() => openTaskHistory(r)}>Lịch sử</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Quản lý tiến độ (CN02)</Typography.Title>
        <Space>
          <Select
            placeholder="Chọn công trình"
            style={{ width: 260 }}
            value={selectedProject}
            onChange={setSelectedProject}
            options={projects.map((p) => ({ value: p.id, label: `${p.project_code} - ${p.project_name}` }))}
          />
          {canManage && selectedProject && (
            <>
              <Button icon={<PlusOutlined />} onClick={() => setCatOpen(true)}>Tạo hạng mục</Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setTaskOpen(true)}>Tạo công việc</Button>
            </>
          )}
        </Space>
      </Space>

      <Tabs
        items={[
          { key: 'all', label: 'Kế hoạch công việc', children: <Table rowKey="id" loading={loading} columns={taskColumns} dataSource={tasks} /> },
          { key: 'my', label: 'Việc được giao của tôi', children: <Table rowKey="id" loading={loading} columns={taskColumns} dataSource={myTasks} /> },
        ]}
      />

      <Modal title="Tạo hạng mục công việc" open={catOpen} onCancel={() => setCatOpen(false)} onOk={() => catForm.submit()} destroyOnClose>
        <Form form={catForm} layout="vertical" onFinish={handleCreateCat}>
          <Form.Item name="name" label="Tên hạng mục" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Tạo công việc chi tiết" open={taskOpen} onCancel={() => setTaskOpen(false)} onOk={() => taskForm.submit()} destroyOnClose>
        <Form form={taskForm} layout="vertical" onFinish={handleCreateTask}>
          <Form.Item name="work_category_id" label="Hạng mục" rules={[{ required: true }]}>
            <Select options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="title" label="Tên công việc" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="end_date" label="Hạn hoàn thành (YYYY-MM-DD)"><Input placeholder="2026-12-31" /></Form.Item>
          <Form.Item name="is_extra" valuePropName="checked"><Checkbox>Công việc phát sinh ngoài kế hoạch</Checkbox></Form.Item>
          <Form.Item name="extra_reason" label="Lý do phát sinh (nếu có)"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Giao việc: ${assignTarget?.title || ''}`} open={Boolean(assignTarget)} onCancel={() => setAssignTarget(null)} onOk={() => assignForm.submit()} destroyOnClose>
        <Form form={assignForm} layout="vertical" onFinish={handleAssign}>
          <Form.Item name="employee_id" label="Nhân viên (phải thuộc công trình)" rules={[{ required: true }]}>
            <Select options={employees.map((e) => ({ value: e.id, label: `${e.employee_code} - ${e.full_name}` }))} />
          </Form.Item>
          <Form.Item name="reason" label="Ghi chú"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Cập nhật tiến độ: ${progTarget?.title || ''}`} open={Boolean(progTarget)} onCancel={() => setProgTarget(null)} onOk={() => progForm.submit()} destroyOnClose>
        <Form form={progForm} layout="vertical" onFinish={handleUpdateProgress}>
          <Form.Item name="progress_percent" label="Phần trăm hoàn thành (0-100)" rules={[{ required: true }]}>
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái" rules={[{ required: true }]}>
            <Select options={[
              { value: 'TODO', label: 'Chưa bắt đầu' },
              { value: 'IN_PROGRESS', label: 'Đang thực hiện' },
              { value: 'PAUSED', label: 'Tạm dừng' },
              { value: 'DONE', label: 'Hoàn thành (100%)' },
            ]} />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Gửi báo cáo: ${reportTarget?.title || ''}`} open={Boolean(reportTarget)} onCancel={() => setReportTarget(null)} onOk={() => reportForm.submit()} destroyOnClose>
        <Form form={reportForm} layout="vertical" onFinish={handleCreateReport}>
          <Form.Item name="report_content" label="Nội dung báo cáo" rules={[{ required: true }]}>
            <Input.TextArea rows={3} placeholder="Mô tả tình trạng thực hiện, kết quả đạt được..." />
          </Form.Item>
          <Form.Item name="issue_note" label="Vướng mắc / Ghi chú thêm"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Điều chỉnh thời hạn: ${deadlineTarget?.title || ''}`} open={Boolean(deadlineTarget)} onCancel={() => setDeadlineTarget(null)} onOk={() => deadlineForm.submit()} destroyOnClose>
        <Form form={deadlineForm} layout="vertical" onFinish={handleAdjustDeadline}>
          <Form.Item name="end_date" label="Hạn hoàn thành mới (YYYY-MM-DD)" rules={[{ required: true }]}>
            <Input placeholder="2026-12-31" />
          </Form.Item>
          <Form.Item name="reason" label="Lý do điều chỉnh" rules={[{ required: true }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title={`Lịch sử & Báo cáo: ${historyTarget?.title || ''}`}
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        width={620}
      >
        <Tabs
          items={[
            {
              key: 'reports',
              label: `Báo cáo (${taskReports.length})`,
              children: (
                <List
                  loading={historyLoading}
                  dataSource={taskReports}
                  locale={{ emptyText: 'Chưa có báo cáo' }}
                  renderItem={(item) => (
                    <List.Item>
                      <List.Item.Meta
                        title={`${item.reporter_name || 'Nhân viên'} — ${String(item.created_at || '').slice(0, 16).replace('T', ' ')}`}
                        description={
                          <>
                            <div>{item.report_content}</div>
                            {item.issue_note && <Typography.Text type="secondary">Ghi chú: {item.issue_note}</Typography.Text>}
                          </>
                        }
                      />
                    </List.Item>
                  )}
                />
              ),
            },
            {
              key: 'history',
              label: `Lịch sử điều chỉnh (${taskHistory.length})`,
              children: (
                <List
                  loading={historyLoading}
                  dataSource={taskHistory}
                  locale={{ emptyText: 'Chưa có lịch sử điều chỉnh' }}
                  renderItem={(item) => (
                    <List.Item>
                      <List.Item.Meta
                        title={`${item.action_type || 'Cập nhật'} — ${String(item.created_at || '').slice(0, 16).replace('T', ' ')}`}
                        description={
                          <>
                            <div>Người thực hiện: {item.actor_name || item.changed_by || '-'}</div>
                            {item.reason && <div>Lý do: {item.reason}</div>}
                            {(item.old_value || item.new_value) && (
                              <Typography.Text type="secondary">{item.old_value || ''} → {item.new_value || ''}</Typography.Text>
                            )}
                          </>
                        }
                      />
                    </List.Item>
                  )}
                />
              ),
            },
          ]}
        />
      </Drawer>
    </div>
  );
}

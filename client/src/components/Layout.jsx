import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Layout as AntLayout, Menu, Badge, Popover, List, Button, Space, Typography } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  SafetyOutlined,
  FileSearchOutlined,
  BellOutlined,
  LogoutOutlined,
  AppstoreOutlined,
  ProjectOutlined,
  FileAddOutlined,
  TeamOutlined,
  ScheduleOutlined,
  EnvironmentOutlined,
  InboxOutlined,
  FileTextOutlined,
  DollarOutlined,
  ClockCircleOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { useAuth } from '../context/AuthContext.jsx';
import { notificationsApi } from '../api/system.js';

const { Header, Sider, Content } = AntLayout;

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);

  const perms = user?.permissions || [];
  const hasPerm = (code) => perms.includes(code);

  const loadNotifications = useCallback(async () => {
    try {
      const [count, list] = await Promise.all([
        notificationsApi.unreadCount(),
        notificationsApi.list({ page: 1, limit: 10 }),
      ]);
      setUnreadCount(count);
      setNotifications(list.data);
    } catch {
      // ignore polling errors
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    await notificationsApi.markRead(id);
    loadNotifications();
  };

  const handleMarkAllRead = async () => {
    await notificationsApi.markAllRead();
    loadNotifications();
  };

  const menuItems = [
    { key: '/', icon: <DashboardOutlined />, label: 'Tổng quan' },
    ...(hasPerm('CN01_VIEW')
      ? [{ key: '/projects', icon: <ProjectOutlined />, label: 'Công trình' }]
      : []),
    ...(hasPerm('CN01_VIEW') || hasPerm('CN01_PROPOSE')
      ? [{ key: '/proposals', icon: <FileAddOutlined />, label: 'Đề xuất công trình' }]
      : []),
    ...(hasPerm('CN05_VIEW')
      ? [{ key: '/hr/employees', icon: <TeamOutlined />, label: 'Nhân sự' }]
      : []),
    ...(hasPerm('CN02_VIEW')
      ? [{ key: '/progress', icon: <ScheduleOutlined />, label: 'Tiến độ' }]
      : []),
    ...(hasPerm('CN06_VIEW')
      ? [{ key: '/site', icon: <EnvironmentOutlined />, label: 'Công trường' }]
      : []),
    ...(hasPerm('CN03_VIEW')
      ? [{ key: '/inventory', icon: <InboxOutlined />, label: 'Vật tư & Kho' }]
      : []),
    ...(hasPerm('CN07_VIEW')
      ? [{ key: '/contracts', icon: <FileTextOutlined />, label: 'Hợp đồng' }]
      : []),
    ...(hasPerm('CN04_VIEW')
      ? [{ key: '/finance', icon: <DollarOutlined />, label: 'Tài chính' }]
      : []),
    ...(hasPerm('CN05_ATTENDANCE_RECORD') || hasPerm('CN05_ATTENDANCE_CONFIRM')
      ? [{ key: '/hr/attendance', icon: <ClockCircleOutlined />, label: 'Chấm công' }]
      : []),
    ...(hasPerm('CN08_VIEW')
      ? [{ key: '/reports', icon: <BarChartOutlined />, label: 'Báo cáo' }]
      : []),
    ...(hasPerm('CN09_ACCOUNT_MANAGE')
      ? [{ key: '/system/accounts', icon: <UserOutlined />, label: 'Tài khoản' }]
      : []),
    ...(hasPerm('CN09_ROLE_MANAGE')
      ? [{ key: '/system/roles', icon: <SafetyOutlined />, label: 'Vai trò & Quyền' }]
      : []),
    ...(hasPerm('CN09_LOG_VIEW')
      ? [{ key: '/system/logs', icon: <FileSearchOutlined />, label: 'Nhật ký hệ thống' }]
      : []),
  ];

  const notifContent = (
    <div style={{ width: 320 }}>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 8 }}>
        <Typography.Text strong>Thông báo</Typography.Text>
        <Button type="link" size="small" onClick={handleMarkAllRead}>Đọc tất cả</Button>
      </Space>
      <List
        size="small"
        dataSource={notifications}
        locale={{ emptyText: 'Không có thông báo' }}
        renderItem={(n) => (
          <List.Item
            style={{ background: n.is_read ? 'transparent' : '#f0f7ff', cursor: 'pointer', padding: '8px' }}
            onClick={() => !n.is_read && handleMarkRead(n.id)}
          >
            <List.Item.Meta title={n.title} description={n.content} />
          </List.Item>
        )}
      />
    </div>
  );

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed} style={{ background: '#17365D' }}>
        <div style={{ color: '#fff', padding: '16px', fontWeight: 700, fontSize: 16, textAlign: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <svg width="22" height="22" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="32" height="32" rx="6" fill="#1677ff" />
              <path d="M8 24V12l8-5 8 5v12h-5v-6h-6v6H8z" fill="#fff" />
            </svg>
            {!collapsed && <span>Rikkei Construct</span>}
          </span>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ background: '#17365D' }}
        />
      </Sider>
      <AntLayout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 16 }}>
          <Popover content={notifContent} trigger="click" placement="bottomRight">
            <Badge count={unreadCount} size="small">
              <Button type="text" icon={<BellOutlined style={{ fontSize: 18 }} />} />
            </Badge>
          </Popover>
          <Typography.Text>{user?.name}</Typography.Text>
          <Button
            icon={<LogoutOutlined />}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Đăng xuất
          </Button>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#fff', borderRadius: 8 }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  );
}

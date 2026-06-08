import { useState, useEffect, useMemo } from 'react'
import { Layout, Menu, Avatar, Badge, Dropdown, Typography } from 'antd'
import {
  DashboardOutlined,
  RocketOutlined,
  InboxOutlined,
  ScheduleOutlined,
  AuditOutlined,
  ShoppingCartOutlined,
  NodeIndexOutlined,
  ToolOutlined,
  TeamOutlined,
  DeleteOutlined,
  BarChartOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import dayjs from 'dayjs'
import useStore from '../store/useStore'

const { Sider, Header, Content } = Layout
const { Text } = Typography

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '仪表盘' },
  { key: '/flights', icon: <RocketOutlined />, label: '航班管理' },
  { key: '/inventory', icon: <InboxOutlined />, label: '库存管理' },
  { key: '/production', icon: <ScheduleOutlined />, label: '生产计划' },
  { key: '/approval', icon: <AuditOutlined />, label: '审批中心' },
  { key: '/procurement', icon: <ShoppingCartOutlined />, label: '采购管理' },
  { key: '/tracking', icon: <NodeIndexOutlined />, label: '生产跟踪' },
  { key: '/equipment', icon: <ToolOutlined />, label: '设备维保' },
  { key: '/personnel', icon: <TeamOutlined />, label: '人员排班' },
  { key: '/waste', icon: <DeleteOutlined />, label: '损耗管理' },
  { key: '/statistics', icon: <BarChartOutlined />, label: '统计报表' },
]

export default function LayoutComponent() {
  const [collapsed, setCollapsed] = useState(false)
  const [currentTime, setCurrentTime] = useState(dayjs().format('YYYY年MM月DD日 HH:mm:ss'))
  const navigate = useNavigate()
  const location = useLocation()
  const approvals = useStore((s) => s.approvals)

  const pendingCount = useMemo(
    () => approvals.filter((a) => a.status === 'pending').length,
    [approvals]
  )

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(dayjs().format('YYYY年MM月DD日 HH:mm:ss'))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const userMenuItems = [
    { key: 'admin', icon: <UserOutlined />, label: '管理员' },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录' },
  ]

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={240}
        trigger={null}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 100,
          background: 'linear-gradient(180deg, #001529 0%, #002140 100%)',
        }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <RocketOutlined style={{ fontSize: 24, color: '#1890ff', marginRight: collapsed ? 0 : 10 }} />
          {!collapsed && (
            <Text strong style={{ color: '#fff', fontSize: 16, whiteSpace: 'nowrap' }}>
              配餐调度系统
            </Text>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{
            borderRight: 0,
            background: 'transparent',
          }}
        />
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 240, transition: 'margin-left 0.2s' }}>
        <Header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 99,
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fff',
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {collapsed ? (
              <MenuUnfoldOutlined
                style={{ fontSize: 18, cursor: 'pointer', marginRight: 16, color: '#333' }}
                onClick={() => setCollapsed(false)}
              />
            ) : (
              <MenuFoldOutlined
                style={{ fontSize: 18, cursor: 'pointer', marginRight: 16, color: '#333' }}
                onClick={() => setCollapsed(true)}
              />
            )}
            <Text strong style={{ fontSize: 18, color: '#001529' }}>
              航空食品配餐智慧调度系统
            </Text>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <Text style={{ color: '#666', fontSize: 14 }}>{currentTime}</Text>

            <Badge count={pendingCount} size="small">
              <BellOutlined style={{ fontSize: 18, color: '#555', cursor: 'pointer' }} />
            </Badge>

            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: 8 }}>
                <Avatar icon={<UserOutlined />} style={{ backgroundColor: '#1890ff' }} />
                <Text style={{ color: '#333' }}>管理员</Text>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content
          style={{
            margin: 16,
            padding: 24,
            background: '#fff',
            borderRadius: 8,
            minHeight: 'calc(100vh - 64px - 32px)',
            overflow: 'auto',
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}

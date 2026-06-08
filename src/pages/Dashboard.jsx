import React, { useMemo } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Alert, Typography, Badge } from 'antd';
import {
  RocketOutlined,
  AlertOutlined,
  AuditOutlined,
  ThunderboltOutlined,
  ToolOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import useStore from '../store/useStore';

const { Title } = Typography;

const Dashboard = () => {
  const {
    flights,
    inventory,
    equipment,
    staff,
    productionPlans,
    approvals,
    purchaseOrders,
    mealStatus,
    wasteRecords,
    maintenanceOrders,
    getLowStockItems,
    getExpiringBatches,
    getOverloadedEquipment,
    getOvertimeStaff,
  } = useStore();

  const todayFlightsCount = useMemo(() => {
    if (!flights) return 0;
    const today = new Date().toISOString().slice(0, 10);
    return flights.filter((f) => f.date === today || f.scheduledDate === today).length;
  }, [flights]);

  const lowStockItems = useMemo(() => getLowStockItems(), [getLowStockItems, inventory]);
  const expiringBatches = useMemo(() => getExpiringBatches(), [getExpiringBatches, inventory]);
  const pendingApprovals = useMemo(() => {
    if (!approvals) return 0;
    return approvals.filter((a) => a.status === 'pending').length;
  }, [approvals]);

  const cookingCount = useMemo(() => {
    if (!mealStatus) return 0;
    return mealStatus.filter((m) => m.status === 'cooking' || m.status === 'assembly').length;
  }, [mealStatus]);

  const runningEquipmentCount = useMemo(() => {
    if (!equipment) return 0;
    return equipment.filter((e) => e.status === 'running').length;
  }, [equipment]);

  const totalWasteCost = useMemo(() => {
    if (!wasteRecords) return 0;
    return wasteRecords.reduce((sum, w) => sum + (w.cost || w.amount || 0), 0);
  }, [wasteRecords]);

  const barChartOption = useMemo(() => {
    const days = [];
    const values = [];
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(weekDays[d.getDay()]);
      const dateStr = d.toISOString().slice(0, 10);
      if (mealStatus) {
        const count = mealStatus.filter(
          (m) => (m.date === dateStr || m.completionDate === dateStr) && (m.status === 'completed' || m.status === 'delivered')
        ).length;
        values.push(count);
      } else {
        values.push(0);
      }
    }
    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 20, top: 30, bottom: 30 },
      xAxis: { type: 'category', data: days },
      yAxis: { type: 'value' },
      series: [
        {
          name: '配餐完成量',
          type: 'bar',
          data: values,
          itemStyle: { color: '#1890ff', borderRadius: [4, 4, 0, 0] },
          barWidth: '50%',
        },
      ],
    };
  }, [mealStatus]);

  const pieChartOption = useMemo(() => {
    const categoryMap = {};
    if (inventory) {
      inventory.forEach((item) => {
        const cat = item.category || '其他';
        categoryMap[cat] = (categoryMap[cat] || 0) + (item.quantity || item.stock || 0);
      });
    }
    const data = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));
    return {
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { orient: 'vertical', right: 10, top: 'center' },
      series: [
        {
          name: '库存分布',
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['40%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { show: false },
          emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
          data,
        },
      ],
    };
  }, [inventory]);

  const recentApprovals = useMemo(() => {
    if (!approvals) return [];
    return [...approvals]
      .sort((a, b) => new Date(b.time || b.createdAt) - new Date(a.time || a.createdAt))
      .slice(0, 5);
  }, [approvals]);

  const lowStockColumns = [
    { title: '物料名称', dataIndex: 'materialName', key: 'materialName' },
    { title: '当前库存', dataIndex: 'quantity', key: 'quantity', render: (v) => <span style={{ color: '#ff4d4f' }}>{v}</span> },
    { title: '安全库存', dataIndex: 'safetyStock', key: 'safetyStock' },
    {
      title: '缺口',
      key: 'gap',
      render: (_, r) => <span style={{ color: '#ff4d4f', fontWeight: 600 }}>{(r.safetyStock || 0) - (r.quantity || 0)}</span>,
    },
  ];

  const approvalColumns = [
    { title: '类型', dataIndex: 'type', key: 'type', render: (t) => <Tag>{t}</Tag> },
    { title: '申请人', dataIndex: 'applicant', key: 'applicant' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (s) => {
        const map = { pending: ['待审批', 'orange'], approved: ['已通过', 'green'], rejected: ['已驳回', 'red'] };
        const [text, color] = map[s] || [s, 'default'];
        return <Tag color={color}>{text}</Tag>;
      },
    },
    { title: '时间', dataIndex: 'time', key: 'time', render: (t) => (t ? t.slice(0, 16) : '-') },
  ];

  const cardStyle = {
    borderRadius: 8,
    boxShadow: '0 2px 8px rgba(0,0,0,0.09)',
    transition: 'box-shadow 0.3s, transform 0.3s',
    cursor: 'default',
  };

  const cardHoverStyle = `
    .dash-card:hover {
      box-shadow: 0 4px 16px rgba(0,0,0,0.15);
      transform: translateY(-2px);
    }
  `;

  return (
    <div style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
      <style>{cardHoverStyle}</style>
      <Title level={3} style={{ marginBottom: 24 }}>航食管理仪表盘</Title>

      <Row gutter={[16, 16]}>
        <Col span={4}>
          <Card className="dash-card" style={cardStyle}>
            <Statistic
              title="今日航班"
              value={todayFlightsCount}
              prefix={<RocketOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="dash-card" style={cardStyle}>
            <Statistic
              title="库存预警"
              value={lowStockItems.length}
              prefix={<AlertOutlined style={{ color: '#ff4d4f' }} />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="dash-card" style={cardStyle}>
            <Statistic
              title="待审批"
              value={pendingApprovals}
              prefix={<AuditOutlined style={{ color: '#fa8c16' }} />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="dash-card" style={cardStyle}>
            <Statistic
              title="生产中"
              value={cookingCount}
              prefix={<ThunderboltOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="dash-card" style={cardStyle}>
            <Statistic
              title="设备运行"
              value={runningEquipmentCount}
              prefix={<ToolOutlined style={{ color: '#13c2c2' }} />}
              valueStyle={{ color: '#13c2c2' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card className="dash-card" style={cardStyle}>
            <Statistic
              title="损耗金额"
              value={totalWasteCost}
              prefix={<DeleteOutlined style={{ color: '#ff4d4f' }} />}
              valueStyle={{ color: '#ff4d4f' }}
              suffix="元"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card className="dash-card" style={cardStyle} title="本周配餐完成量">
            <ReactECharts option={barChartOption} style={{ height: 300 }} />
          </Card>
        </Col>
        <Col span={12}>
          <Card className="dash-card" style={cardStyle} title="原料库存分布">
            <ReactECharts option={pieChartOption} style={{ height: 300 }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={8}>
          <Card className="dash-card" style={cardStyle} title={<span><AlertOutlined style={{ color: '#fa8c16', marginRight: 6 }} />临期批次预警</span>}>
            {expiringBatches.length === 0 ? (
              <Alert message="暂无临期批次" type="success" showIcon />
            ) : (
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                {expiringBatches.map((b, i) => (
                  <Alert
                    key={i}
                    message={`${b.batchNo} - ${b.materialName}`}
                    description={`到期日：${b.expiryDate}`}
                    type="warning"
                    showIcon
                    style={{ marginBottom: 8 }}
                  />
                ))}
              </div>
            )}
          </Card>
        </Col>
        <Col span={8}>
          <Card className="dash-card" style={cardStyle} title={<span><AlertOutlined style={{ color: '#ff4d4f', marginRight: 6 }} />库存预警明细</span>}>
            <Table
              columns={lowStockColumns}
              dataSource={lowStockItems}
              rowKey={(r) => r.id || r.materialName}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card className="dash-card" style={cardStyle} title={<span><AuditOutlined style={{ color: '#fa8c16', marginRight: 6 }} />最近审批</span>}>
            <Table
              columns={approvalColumns}
              dataSource={recentApprovals}
              rowKey={(r) => r.id || r.time}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;

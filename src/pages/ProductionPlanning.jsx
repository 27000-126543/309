import React, { useState, useMemo } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Select,
  InputNumber,
  Tag,
  Space,
  message,
  Card,
  DatePicker,
  Descriptions,
  Timeline,
  Steps,
  Divider,
  Alert,
  Badge,
  Tooltip,
} from 'antd';
import dayjs from 'dayjs';
import { PlusOutlined, ThunderboltOutlined, EyeOutlined, EditOutlined, CheckOutlined } from '@ant-design/icons';
import useStore from '../store/useStore';

const { RangePicker } = DatePicker;

const statusMap = {
  draft: { text: '草稿', color: 'blue' },
  pending_approval: { text: '待审批', color: 'orange' },
  approved: { text: '已审批', color: 'green' },
  in_progress: { text: '执行中', color: 'cyan' },
  completed: { text: '已完成', color: 'green' },
};

const mealTypeMap = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '点心',
  special: '特殊餐',
};

export default function ProductionPlanning() {
  const {
    flights,
    productionPlans,
    addProductionPlan,
    updateProductionPlan,
    autoGeneratePlan,
  } = useStore();

  const [filterDate, setFilterDate] = useState(null);
  const [filterStatus, setFilterStatus] = useState(null);
  const [autoModalOpen, setAutoModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [autoForm] = Form.useForm();
  const [createForm] = Form.useForm();

  const filteredPlans = useMemo(() => {
    let list = [...productionPlans];
    if (filterDate) {
      list = list.filter((p) => dayjs(p.date).isSame(filterDate, 'day'));
    }
    if (filterStatus) {
      list = list.filter((p) => p.status === filterStatus);
    }
    return list;
  }, [productionPlans, filterDate, filterStatus]);

  const getFlightLabel = (flightId) => {
    const f = flights.find((x) => x.id === flightId);
    return f ? `${f.flightNumber || flightId}` : flightId;
  };

  const getEarliestDeparture = (flightIds) => {
    if (!flightIds || flightIds.length === 0) return null;
    const deps = flightIds
      .map((fid) => flights.find((f) => f.id === fid))
      .filter(Boolean)
      .map((f) => dayjs(f.departureTime || f.scheduledDeparture));
    return deps.length > 0 ? dayjs.min(deps) : null;
  };

  const isDeadlineValid = (batch) => {
    const earliest = getEarliestDeparture(batch.flightIds);
    if (!earliest || !batch.assemblyDeadline) return true;
    return dayjs(batch.assemblyDeadline).isBefore(earliest.subtract(2, 'hour'));
  };

  const handleAutoGenerate = async () => {
    try {
      const values = await autoForm.validateFields();
      const { date, flightIds } = values;
      autoGeneratePlan(date.format('YYYY-MM-DD'), flightIds);
      message.success('计划自动生成成功');
      setAutoModalOpen(false);
      autoForm.resetFields();
    } catch {
      message.error('请完善表单信息');
    }
  };

  const handleCreatePlan = async () => {
    try {
      const values = await createForm.validateFields();
      const plan = {
        id: `plan_${Date.now()}`,
        date: values.date.format('YYYY-MM-DD'),
        flights: values.flightIds || [],
        batches: [],
        status: 'draft',
        approvedBy: null,
        approvedAt: null,
      };
      addProductionPlan(plan);
      message.success('计划创建成功');
      setCreateModalOpen(false);
      createForm.resetFields();
      setEditingPlan(null);
    } catch {
      message.error('请完善表单信息');
    }
  };

  const handleSubmitApproval = (plan) => {
    if (plan.status !== 'draft') {
      message.warning('只有草稿状态的计划可以提交审批');
      return;
    }
    const invalidBatches = (plan.batches || []).filter((b) => !isDeadlineValid(b));
    if (invalidBatches.length > 0) {
      message.error('存在装配截止时间不符合要求的批次，请先修正');
      return;
    }
    updateProductionPlan({
      ...plan,
      status: 'pending_approval',
    });
    message.success('已提交审批');
  };

  const handleEditPlan = (plan) => {
    setEditingPlan(plan);
    createForm.setFieldsValue({
      date: dayjs(plan.date),
      flightIds: plan.flights || [],
    });
    setCreateModalOpen(true);
  };

  const handleUpdatePlan = async () => {
    try {
      const values = await createForm.validateFields();
      const updated = {
        ...editingPlan,
        date: values.date.format('YYYY-MM-DD'),
        flights: values.flightIds || [],
      };
      updateProductionPlan(updated);
      message.success('计划更新成功');
      setCreateModalOpen(false);
      createForm.resetFields();
      setEditingPlan(null);
    } catch {
      message.error('请完善表单信息');
    }
  };

  const columns = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      render: (val) => dayjs(val).format('YYYY-MM-DD'),
    },
    {
      title: '关联航班',
      dataIndex: 'flights',
      key: 'flights',
      render: (flightIds) => (
        <Space wrap>
          {flightIds?.map((fid) => (
            <Tag key={fid}>{getFlightLabel(fid)}</Tag>
          ))}
        </Space>
      ),
    },
    {
      title: '批次数',
      dataIndex: 'batches',
      key: 'batches',
      render: (batches) => batches?.length || 0,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const info = statusMap[status] || { text: status, color: 'default' };
        return <Tag color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: '审批人',
      dataIndex: 'approvedBy',
      key: 'approvedBy',
      render: (val) => val || '-',
    },
    {
      title: '审批时间',
      dataIndex: 'approvedAt',
      key: 'approvedAt',
      render: (val) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => {
              setCurrentPlan(record);
              setDetailModalOpen(true);
            }}
          >
            查看详情
          </Button>
          {record.status === 'draft' && (
            <>
              <Button
                type="link"
                icon={<EditOutlined />}
                onClick={() => handleEditPlan(record)}
              >
                编辑
              </Button>
              <Button
                type="link"
                icon={<CheckOutlined />}
                onClick={() => handleSubmitApproval(record)}
              >
                提交审批
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  const batchColumns = [
    {
      title: '餐食类型',
      dataIndex: 'mealType',
      key: 'mealType',
      render: (val) => mealTypeMap[val] || val,
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
    },
    {
      title: '班组',
      dataIndex: 'team',
      key: 'team',
      render: (val) => val || '-',
    },
    {
      title: '装配截止时间',
      dataIndex: 'assemblyDeadline',
      key: 'assemblyDeadline',
      render: (val, record) => {
        const valid = isDeadlineValid(record);
        return (
          <span style={{ color: valid ? undefined : '#ff4d4f', fontWeight: valid ? undefined : 600 }}>
            {val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-'}
            {!valid && (
              <Tooltip title="装配截止时间必须早于最早航班起飞时间2小时">
                <Alert style={{ display: 'inline-block', marginLeft: 4, padding: '0 4px' }} type="error" banner message="不合规" />
              </Tooltip>
            )}
          </span>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const info = statusMap[status] || { text: status, color: 'default' };
        return <Tag color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: '关联航班',
      dataIndex: 'flightIds',
      key: 'flightIds',
      render: (flightIds) => (
        <Space wrap>
          {flightIds?.map((fid) => (
            <Tag key={fid}>{getFlightLabel(fid)}</Tag>
          ))}
        </Space>
      ),
    },
  ];

  const renderBatchSteps = (batch) => {
    if (!batch.steps || batch.steps.length === 0) {
      return <div style={{ padding: '8px 0', color: '#999' }}>暂无生产步骤</div>;
    }
    const timelineItems = batch.steps.map((step, idx) => {
      let color = 'gray';
      if (step.status === 'completed') color = 'green';
      else if (step.status === 'in_progress') color = 'blue';
      else if (step.status === 'pending') color = 'gray';

      const statusText =
        step.status === 'completed'
          ? '已完成'
          : step.status === 'in_progress'
          ? '进行中'
          : '待开始';

      return {
        color,
        children: (
          <div>
            <div style={{ fontWeight: 500 }}>{step.name}</div>
            <div style={{ fontSize: 12, color: '#666' }}>
              状态：{statusText}
            </div>
            {step.startTime && (
              <div style={{ fontSize: 12, color: '#666' }}>
                开始：{dayjs(step.startTime).format('HH:mm')}
              </div>
            )}
            {step.endTime && (
              <div style={{ fontSize: 12, color: '#666' }}>
                结束：{dayjs(step.endTime).format('HH:mm')}
              </div>
            )}
            {step.operatorId && (
              <div style={{ fontSize: 12, color: '#666' }}>
                操作员：{step.operatorId}
              </div>
            )}
          </div>
        ),
      };
    });

    return <Timeline items={timelineItems} />;
  };

  const renderDetailModal = () => {
    if (!currentPlan) return null;

    const earliest = getEarliestDeparture(currentPlan.flights);
    const hasInvalidBatch = (currentPlan.batches || []).some((b) => !isDeadlineValid(b));

    return (
      <Modal
        title="计划详情"
        open={detailModalOpen}
        onCancel={() => {
          setDetailModalOpen(false);
          setCurrentPlan(null);
        }}
        width={900}
        footer={[
          <Button key="close" onClick={() => { setDetailModalOpen(false); setCurrentPlan(null); }}>
            关闭
          </Button>,
        ]}
      >
        {hasInvalidBatch && (
          <Alert
            message="存在装配截止时间不合规的批次"
            description="装配截止时间必须早于最早航班起飞时间2小时，请及时修正。"
            type="error"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        <Descriptions bordered column={3} size="small">
          <Descriptions.Item label="日期">
            {dayjs(currentPlan.date).format('YYYY-MM-DD')}
          </Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={statusMap[currentPlan.status]?.color}>
              {statusMap[currentPlan.status]?.text}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="审批人">
            {currentPlan.approvedBy || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="审批时间">
            {currentPlan.approvedAt
              ? dayjs(currentPlan.approvedAt).format('YYYY-MM-DD HH:mm')
              : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="关联航班" span={2}>
            <Space wrap>
              {currentPlan.flights?.map((fid) => (
                <Tag key={fid}>{getFlightLabel(fid)}</Tag>
              ))}
            </Space>
          </Descriptions.Item>
        </Descriptions>

        {earliest && (
          <div style={{ margin: '12px 0', color: '#666', fontSize: 13 }}>
            最早航班起飞时间：
            <Badge status="processing" />
            {earliest.format('YYYY-MM-DD HH:mm')}
            <Divider type="vertical" />
            装配截止时间应不晚于：
            <span style={{ color: '#ff4d4f', fontWeight: 600 }}>
              {earliest.subtract(2, 'hour').format('YYYY-MM-DD HH:mm')}
            </span>
          </div>
        )}

        <Divider orientation="left">生产批次</Divider>

        <Table
          dataSource={currentPlan.batches || []}
          columns={batchColumns}
          rowKey="id"
          size="small"
          pagination={false}
          expandable={{
            expandedRowRender: (batch) => renderBatchSteps(batch),
            rowExpandable: (batch) => batch.steps && batch.steps.length > 0,
          }}
        />
      </Modal>
    );
  };

  const flightOptions = flights.map((f) => ({
    label: `${f.flightNumber || f.id} - ${f.route || f.destination || ''}`,
    value: f.id,
  }));

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>生产计划管理</h2>
          <Space>
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              onClick={() => setAutoModalOpen(true)}
            >
              自动生成计划
            </Button>
            <Button
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingPlan(null);
                createForm.resetFields();
                setCreateModalOpen(true);
              }}
            >
              新建计划
            </Button>
          </Space>
        </div>

        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <DatePicker
            placeholder="选择日期筛选"
            value={filterDate}
            onChange={(val) => setFilterDate(val)}
            allowClear
          />
          <Select
            placeholder="状态筛选"
            value={filterStatus}
            onChange={(val) => setFilterStatus(val)}
            allowClear
            style={{ width: 160 }}
          >
            {Object.entries(statusMap).map(([key, info]) => (
              <Select.Option key={key} value={key}>
                {info.text}
              </Select.Option>
            ))}
          </Select>
        </div>

        <Table
          dataSource={filteredPlans}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title="自动生成计划"
        open={autoModalOpen}
        onOk={handleAutoGenerate}
        onCancel={() => {
          setAutoModalOpen(false);
          autoForm.resetFields();
        }}
        okText="生成"
        cancelText="取消"
      >
        <Form form={autoForm} layout="vertical">
          <Form.Item
            name="date"
            label="选择日期"
            rules={[{ required: true, message: '请选择日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="flightIds"
            label="选择航班"
            rules={[{ required: true, message: '请选择航班' }]}
          >
            <Select
              mode="multiple"
              placeholder="请选择关联航班"
              options={flightOptions}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingPlan ? '编辑计划' : '新建计划'}
        open={createModalOpen}
        onOk={editingPlan ? handleUpdatePlan : handleCreatePlan}
        onCancel={() => {
          setCreateModalOpen(false);
          createForm.resetFields();
          setEditingPlan(null);
        }}
        okText={editingPlan ? '保存' : '创建'}
        cancelText="取消"
      >
        <Form form={createForm} layout="vertical">
          <Form.Item
            name="date"
            label="日期"
            rules={[{ required: true, message: '请选择日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="flightIds"
            label="关联航班"
            rules={[{ required: true, message: '请选择航班' }]}
          >
            <Select
              mode="multiple"
              placeholder="请选择关联航班"
              options={flightOptions}
            />
          </Form.Item>
        </Form>
      </Modal>

      {renderDetailModal()}
    </div>
  );
}

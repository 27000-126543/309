import React, { useState, useMemo } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Select,
  Input,
  InputNumber,
  Tag,
  Space,
  message,
  Card,
  Statistic,
  Row,
  Col,
  DatePicker,
  Descriptions,
  Badge,
  Popconfirm,
} from 'antd';
import dayjs from 'dayjs';
import useStore from '../store/useStore';

const REASON_MAP = {
  expired: '过期',
  damaged: '损坏',
  quality_issue: '质量问题',
};

const REASON_COLOR = {
  expired: 'red',
  damaged: 'orange',
  quality_issue: 'purple',
};

const REASON_BADGE_STATUS = {
  expired: 'error',
  damaged: 'warning',
  quality_issue: 'default',
};

const BATCH_STATUS_MAP = {
  normal: '正常',
  expiring: '即将过期',
  expired: '已过期',
  frozen: '已冷冻',
};

export default function WasteManagement() {
  const {
    wasteRecords,
    addWasteRecord,
    removeWasteRecord,
    mealStatus,
    inventory,
    productionPlans,
  } = useStore();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState(null);
  const [filterReason, setFilterReason] = useState(undefined);
  const [filterDateRange, setFilterDateRange] = useState(null);

  const [addForm] = Form.useForm();

  const problematicBatches = useMemo(() => {
    const batches = [];
    inventory.forEach((item) => {
      item.batches.forEach((batch) => {
        if (batch.status === 'expired' || batch.status === 'expiring') {
          batches.push({
            batchId: batch.id,
            batchNo: batch.batchNo,
            materialName: item.name,
            unitCost: item.unitPrice,
            label: `${batch.batchNo} - ${item.name}（${BATCH_STATUS_MAP[batch.status] || batch.status}）`,
          });
        }
      });
    });
    mealStatus.forEach((ms) => {
      if (ms.isFrozen) {
        const plan = productionPlans.find((p) =>
          p.batches.some((b) => b.id === ms.batchId)
        );
        const batch = plan?.batches.find((b) => b.id === ms.batchId);
        batches.push({
          batchId: ms.batchId,
          batchNo: ms.batchId,
          materialName: batch?.mealType || ms.batchId,
          unitCost: 0,
          label: `${ms.batchId} - ${batch?.mealType || '配餐批次'}（已冷冻）`,
        });
      }
    });
    return batches;
  }, [inventory, mealStatus, productionPlans]);

  const filteredRecords = useMemo(() => {
    return wasteRecords.filter((record) => {
      if (filterReason && record.reason !== filterReason) return false;
      if (filterDateRange && filterDateRange[0] && filterDateRange[1]) {
        const t = dayjs(record.recordTime);
        if (t.isBefore(filterDateRange[0], 'day') || t.isAfter(filterDateRange[1], 'day'))
          return false;
      }
      return true;
    });
  }, [wasteRecords, filterReason, filterDateRange]);

  const totalLoss = filteredRecords.reduce(
    (sum, r) => sum + r.quantity * r.unitCost,
    0
  );
  const expiredCount = filteredRecords.filter((r) => r.reason === 'expired').length;
  const damagedCount = filteredRecords.filter((r) => r.reason === 'damaged').length;
  const qualityCount = filteredRecords.filter(
    (r) => r.reason === 'quality_issue'
  ).length;

  const summaryByReason = useMemo(() => {
    const map = {};
    filteredRecords.forEach((r) => {
      if (!map[r.reason]) {
        map[r.reason] = { reason: r.reason, totalQuantity: 0, totalCost: 0 };
      }
      map[r.reason].totalQuantity += r.quantity;
      map[r.reason].totalCost += r.quantity * r.unitCost;
    });
    return Object.values(map);
  }, [filteredRecords]);

  const handleBatchChange = (batchId) => {
    const batch = problematicBatches.find((b) => b.batchId === batchId);
    if (batch) {
      addForm.setFieldsValue({
        materialName: batch.materialName,
        unitCost: batch.unitCost,
      });
    }
  };

  const handleAdd = async () => {
    try {
      const values = await addForm.validateFields();
      addWasteRecord({
        id: `WR${Date.now()}`,
        batchId: values.batchId,
        materialName: values.materialName,
        quantity: values.quantity,
        unitCost: values.unitCost,
        reason: values.reason,
        recordTime: dayjs().format('YYYY-MM-DD HH:mm'),
        recorder: values.recorder,
      });
      message.success('损耗记录添加成功');
      setAddModalOpen(false);
      addForm.resetFields();
    } catch {}
  };

  const handleDelete = (id) => {
    removeWasteRecord(id);
    message.success('删除成功');
  };

  const handleViewDetail = (record) => {
    setCurrentRecord(record);
    setDetailModalOpen(true);
  };

  const columns = [
    {
      title: '批次号',
      dataIndex: 'batchId',
      key: 'batchId',
    },
    {
      title: '物料名称',
      dataIndex: 'materialName',
      key: 'materialName',
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
    },
    {
      title: '单位成本',
      dataIndex: 'unitCost',
      key: 'unitCost',
      render: (val) => `¥${(val || 0).toFixed(2)}`,
    },
    {
      title: '损耗金额',
      key: 'lossAmount',
      render: (_, record) =>
        `¥${(record.quantity * (record.unitCost || 0)).toFixed(2)}`,
    },
    {
      title: '原因',
      dataIndex: 'reason',
      key: 'reason',
      render: (reason) => (
        <Tag color={REASON_COLOR[reason]}>
          {REASON_MAP[reason] || reason}
        </Tag>
      ),
    },
    {
      title: '记录时间',
      dataIndex: 'recordTime',
      key: 'recordTime',
    },
    {
      title: '记录人',
      dataIndex: 'recorder',
      key: 'recorder',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            onClick={() => handleViewDetail(record)}
          >
            查看详情
          </Button>
          <Popconfirm
            title="确认删除此损耗记录？"
            onConfirm={() => handleDelete(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const summaryColumns = [
    {
      title: '损耗原因',
      dataIndex: 'reason',
      key: 'reason',
      render: (reason) => (
        <Tag color={REASON_COLOR[reason]}>
          {REASON_MAP[reason] || reason}
        </Tag>
      ),
    },
    {
      title: '总数量',
      dataIndex: 'totalQuantity',
      key: 'totalQuantity',
    },
    {
      title: '总损耗金额',
      dataIndex: 'totalCost',
      key: 'totalCost',
      render: (val) => `¥${val.toFixed(2)}`,
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0 }}>损耗管理</h2>
          <Button
            type="primary"
            onClick={() => {
              addForm.resetFields();
              setAddModalOpen(true);
            }}
          >
            新增损耗记录
          </Button>
        </div>

        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Card>
              <Statistic
                title="总损耗金额"
                value={totalLoss}
                prefix="¥"
                precision={2}
                valueStyle={{ color: '#cf1322' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="过期损耗"
                value={expiredCount}
                suffix="条"
                valueStyle={{ color: '#fa8c16' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="损坏损耗"
                value={damagedCount}
                suffix="条"
                valueStyle={{ color: '#1677ff' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="质量问题"
                value={qualityCount}
                suffix="条"
                valueStyle={{ color: '#722ed1' }}
              />
            </Card>
          </Col>
        </Row>

        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <DatePicker.RangePicker
            onChange={(dates) => setFilterDateRange(dates)}
            placeholder={['开始日期', '结束日期']}
          />
          <Select
            allowClear
            placeholder="筛选原因"
            style={{ width: 200 }}
            value={filterReason}
            onChange={(val) => setFilterReason(val)}
          >
            {Object.entries(REASON_MAP).map(([key, label]) => (
              <Select.Option key={key} value={key}>
                {label}
              </Select.Option>
            ))}
          </Select>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredRecords}
          pagination={false}
        />
      </Card>

      <Card title="损耗汇总（按原因分类）" style={{ marginTop: 16 }}>
        <Table
          rowKey="reason"
          columns={summaryColumns}
          dataSource={summaryByReason}
          pagination={false}
          size="small"
        />
      </Card>

      <Modal
        title="新增损耗记录"
        open={addModalOpen}
        onOk={handleAdd}
        onCancel={() => {
          setAddModalOpen(false);
          addForm.resetFields();
        }}
        okText="确认"
        cancelText="取消"
      >
        <Form form={addForm} layout="vertical">
          <Form.Item
            name="batchId"
            label="选择批次"
            rules={[{ required: true, message: '请选择批次' }]}
          >
            <Select placeholder="请选择批次" onChange={handleBatchChange}>
              {problematicBatches.map((b) => (
                <Select.Option key={b.batchId} value={b.batchId}>
                  {b.label}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="materialName"
            label="物料名称"
            rules={[{ required: true, message: '请输入物料名称' }]}
          >
            <Input placeholder="选择批次后自动填充" />
          </Form.Item>
          <Form.Item
            name="quantity"
            label="数量"
            rules={[{ required: true, message: '请输入数量' }]}
          >
            <InputNumber
              min={1}
              style={{ width: '100%' }}
              placeholder="请输入数量"
            />
          </Form.Item>
          <Form.Item
            name="unitCost"
            label="单位成本"
            rules={[{ required: true, message: '请输入单位成本' }]}
          >
            <InputNumber
              min={0}
              step={0.01}
              style={{ width: '100%' }}
              placeholder="请输入单位成本"
            />
          </Form.Item>
          <Form.Item
            name="reason"
            label="损耗原因"
            rules={[{ required: true, message: '请选择损耗原因' }]}
          >
            <Select placeholder="请选择损耗原因">
              {Object.entries(REASON_MAP).map(([key, label]) => (
                <Select.Option key={key} value={key}>
                  {label}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="损耗金额">
            <Form.Item
              shouldUpdate={(prev, cur) =>
                prev.quantity !== cur.quantity || prev.unitCost !== cur.unitCost
              }
              noStyle
            >
              {({ getFieldValue }) => {
                const q = getFieldValue('quantity') || 0;
                const c = getFieldValue('unitCost') || 0;
                return (
                  <span
                    style={{
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: '#cf1322',
                    }}
                  >
                    ¥{(q * c).toFixed(2)}
                  </span>
                );
              }}
            </Form.Item>
          </Form.Item>
          <Form.Item
            name="recorder"
            label="记录人"
            rules={[{ required: true, message: '请输入记录人' }]}
          >
            <Input placeholder="请输入记录人姓名" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="损耗详情"
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        footer={null}
        width={640}
      >
        {currentRecord && (
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="批次号">
              {currentRecord.batchId}
            </Descriptions.Item>
            <Descriptions.Item label="物料名称">
              {currentRecord.materialName}
            </Descriptions.Item>
            <Descriptions.Item label="数量">
              {currentRecord.quantity}
            </Descriptions.Item>
            <Descriptions.Item label="单位成本">
              ¥{(currentRecord.unitCost || 0).toFixed(2)}
            </Descriptions.Item>
            <Descriptions.Item label="损耗金额" span={2}>
              <span style={{ color: '#cf1322', fontWeight: 'bold' }}>
                ¥
                {(
                  currentRecord.quantity * (currentRecord.unitCost || 0)
                ).toFixed(2)}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="损耗原因">
              <Badge
                status={REASON_BADGE_STATUS[currentRecord.reason]}
                text={
                  <Tag color={REASON_COLOR[currentRecord.reason]}>
                    {REASON_MAP[currentRecord.reason] || currentRecord.reason}
                  </Tag>
                }
              />
            </Descriptions.Item>
            <Descriptions.Item label="记录时间">
              {currentRecord.recordTime}
            </Descriptions.Item>
            <Descriptions.Item label="记录人" span={2}>
              {currentRecord.recorder}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

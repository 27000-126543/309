import React, { useState } from 'react';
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
  Descriptions,
  Progress,
  Badge,
  Alert,
  Tabs,
  DatePicker,
} from 'antd';
import dayjs from 'dayjs';
import useStore from '../store/useStore';

const EQUIPMENT_TYPE_MAP = {
  oven: '烤箱',
  freezer: '冷柜',
  mixer: '和面机',
  cuttingBoard: '操作台',
  steamer: '蒸汽发生器',
};

const EQUIPMENT_STATUS_MAP = {
  running: '运行中',
  idle: '空闲',
  maintenance: '维保中',
};

const EQUIPMENT_STATUS_COLOR = {
  running: 'green',
  idle: 'blue',
  maintenance: 'orange',
};

const MAINTENANCE_TYPE_MAP = {
  preventive: '预防性',
  repair: '维修',
};

const MAINTENANCE_TYPE_COLOR = {
  preventive: 'blue',
  repair: 'red',
};

const ORDER_STATUS_MAP = {
  pending: '待执行',
  in_progress: '执行中',
  completed: '已完成',
};

const ORDER_STATUS_COLOR = {
  pending: 'orange',
  in_progress: 'cyan',
  completed: 'green',
};

const TEAM_OPTIONS = ['热厨', '冷厨', '装配组'];

export default function EquipmentMaintenance() {
  const {
    equipment,
    maintenanceOrders,
    addMaintenanceOrder,
    updateMaintenanceOrder,
    generateMaintenanceOrders,
    addEquipSparePart,
    updateEquipSparePart,
  } = useStore();

  const [activeTab, setActiveTab] = useState('equipment');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [currentEquipment, setCurrentEquipment] = useState(null);
  const [createOrderModalOpen, setCreateOrderModalOpen] = useState(false);
  const [createOrderEquipmentId, setCreateOrderEquipmentId] = useState(null);
  const [completeOrderModalOpen, setCompleteOrderModalOpen] = useState(false);
  const [completingOrder, setCompletingOrder] = useState(null);
  const [orderDetailModalOpen, setOrderDetailModalOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState(null);

  const [createForm] = Form.useForm();
  const [completeForm] = Form.useForm();

  const handleAutoGenerate = () => {
    const count = generateMaintenanceOrders();
    message.success(`已自动生成维保工单`);
  };

  const handleViewDetail = (record) => {
    setCurrentEquipment(record);
    setDetailModalOpen(true);
  };

  const handleCreateOrder = (record) => {
    setCreateOrderEquipmentId(record.id);
    createForm.resetFields();
    if (record.id) {
      createForm.setFieldsValue({ equipmentId: record.id });
    }
    setCreateOrderModalOpen(true);
  };

  const handleCreateOrderSubmit = async () => {
    try {
      const values = await createForm.validateFields();
      addMaintenanceOrder({
        equipmentId: values.equipmentId,
        type: values.type,
        description: values.description,
        assignedTeam: values.assignedTeam,
        status: 'pending',
        sparePartsUsed: [],
        createdDate: dayjs().format('YYYY-MM-DD'),
        completedDate: null,
      });
      message.success('维保工单创建成功');
      setCreateOrderModalOpen(false);
      createForm.resetFields();
    } catch {}
  };

  const handleStartOrder = (record) => {
    updateMaintenanceOrder(record.id, { status: 'in_progress' });
    message.success('工单已开始执行');
  };

  const handleCompleteOrder = (record) => {
    setCompletingOrder(record);
    completeForm.resetFields();
    completeForm.setFieldsValue({
      sparePartsUsed: [{ name: '', quantity: 1 }],
    });
    setCompleteOrderModalOpen(true);
  };

  const handleCompleteOrderSubmit = async () => {
    try {
      const values = await completeForm.validateFields();
      const sparePartsUsed = (values.sparePartsUsed || []).filter(
        (item) => item && item.name && item.quantity
      );

      const eq = equipment.find((e) => e.id === completingOrder.equipmentId);
      if (eq && sparePartsUsed.length > 0) {
        for (const used of sparePartsUsed) {
          const part = eq.spareParts.find((p) => p.name === used.name);
          if (part) {
            const newStock = Math.max(0, part.stock - used.quantity);
            updateEquipSparePart(eq.id, part.name, newStock);
          }
        }
      }

      updateMaintenanceOrder(completingOrder.id, {
        status: 'completed',
        sparePartsUsed,
        completedDate: dayjs().format('YYYY-MM-DD'),
      });
      message.success('工单已完成');
      setCompleteOrderModalOpen(false);
      completeForm.resetFields();
    } catch {}
  };

  const handleViewOrderDetail = (record) => {
    setViewingOrder(record);
    setOrderDetailModalOpen(true);
  };

  const getSparePartsStatus = (record) => {
    if (!record.spareParts || record.spareParts.length === 0) return 'normal';
    return record.spareParts.some((p) => p.stock < p.safetyStock)
      ? 'warning'
      : 'normal';
  };

  const equipmentColumns = [
    {
      title: '设备名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type) => (
        <Tag>{EQUIPMENT_TYPE_MAP[type] || type}</Tag>
      ),
    },
    {
      title: '运行状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={EQUIPMENT_STATUS_COLOR[status]}>
          {EQUIPMENT_STATUS_MAP[status] || status}
        </Tag>
      ),
    },
    {
      title: '当前负载',
      key: 'load',
      render: (_, record) => {
        const percent =
          record.maxLoad > 0
            ? Math.round((record.currentLoad / record.maxLoad) * 100)
            : 0;
        return (
          <Progress
            percent={percent}
            size="small"
            strokeColor={percent > 90 ? '#ff4d4f' : undefined}
            format={() => `${record.currentLoad}/${record.maxLoad}`}
          />
        );
      },
    },
    {
      title: '运行时长(h)',
      dataIndex: 'totalRunHours',
      key: 'totalRunHours',
    },
    {
      title: '距下次维保(h)',
      dataIndex: 'nextMaintenanceHours',
      key: 'nextMaintenanceHours',
      render: (val) => (
        <span style={{ color: val < 20 ? '#ff4d4f' : undefined }}>{val}</span>
      ),
    },
    {
      title: '备件状态',
      key: 'sparePartsStatus',
      render: (_, record) => {
        const status = getSparePartsStatus(record);
        if (status === 'warning') {
          const lowParts = record.spareParts.filter(
            (p) => p.stock < p.safetyStock
          );
          return (
            <Alert
              message={`${lowParts.map((p) => p.name).join('、')}库存不足`}
              type="error"
              showIcon
              style={{ padding: '2px 8px' }}
            />
          );
        }
        return <Tag color="green">正常</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" onClick={() => handleViewDetail(record)}>
            查看详情
          </Button>
          <Button type="link" size="small" onClick={() => handleCreateOrder(record)}>
            新建维保工单
          </Button>
        </Space>
      ),
    },
  ];

  const orderColumns = [
    {
      title: '工单号',
      dataIndex: 'id',
      key: 'id',
    },
    {
      title: '设备名称',
      dataIndex: 'equipmentId',
      key: 'equipmentName',
      render: (equipmentId) => {
        const eq = equipment.find((e) => e.id === equipmentId);
        return eq ? eq.name : equipmentId;
      },
    },
    {
      title: '维保类型',
      dataIndex: 'type',
      key: 'type',
      render: (type) => (
        <Tag color={MAINTENANCE_TYPE_COLOR[type]}>
          {MAINTENANCE_TYPE_MAP[type] || type}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '分配班组',
      dataIndex: 'assignedTeam',
      key: 'assignedTeam',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={ORDER_STATUS_COLOR[status]}>
          {ORDER_STATUS_MAP[status] || status}
        </Tag>
      ),
    },
    {
      title: '使用备件',
      dataIndex: 'sparePartsUsed',
      key: 'sparePartsUsed',
      render: (parts) =>
        parts && parts.length > 0
          ? parts.map((p, i) => (
              <Tag key={i}>
                {p.name}×{p.quantity}
              </Tag>
            ))
          : '-',
    },
    {
      title: '创建日期',
      dataIndex: 'createdDate',
      key: 'createdDate',
    },
    {
      title: '完成日期',
      dataIndex: 'completedDate',
      key: 'completedDate',
      render: (val) => val || '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          {record.status === 'pending' && (
            <Button
              type="link"
              size="small"
              onClick={() => handleStartOrder(record)}
            >
              开始执行
            </Button>
          )}
          {record.status === 'in_progress' && (
            <Button
              type="link"
              size="small"
              onClick={() => handleCompleteOrder(record)}
            >
              完成
            </Button>
          )}
          <Button
            type="link"
            size="small"
            onClick={() => handleViewOrderDetail(record)}
          >
            查看详情
          </Button>
        </Space>
      ),
    },
  ];

  const sparePartColumns = [
    {
      title: '备件名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '当前库存',
      dataIndex: 'stock',
      key: 'stock',
    },
    {
      title: '安全库存',
      dataIndex: 'safetyStock',
      key: 'safetyStock',
    },
    {
      title: '状态',
      key: 'status',
      render: (_, record) =>
        record.stock < record.safetyStock ? (
          <Tag color="red">库存不足</Tag>
        ) : (
          <Tag color="green">正常</Tag>
        ),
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
          <h2 style={{ margin: 0 }}>设备维保管理</h2>
          <Button type="primary" onClick={handleAutoGenerate}>
            自动生成维保工单
          </Button>
        </div>

        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'equipment',
              label: '设备列表',
              children: (
                <Table
                  rowKey="id"
                  columns={equipmentColumns}
                  dataSource={equipment}
                  pagination={false}
                />
              ),
            },
            {
              key: 'orders',
              label: '维保工单',
              children: (
                <Table
                  rowKey="id"
                  columns={orderColumns}
                  dataSource={maintenanceOrders}
                  pagination={false}
                />
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="设备详情"
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        footer={null}
        width={640}
      >
        {currentEquipment && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="设备名称">
                {currentEquipment.name}
              </Descriptions.Item>
              <Descriptions.Item label="设备类型">
                {EQUIPMENT_TYPE_MAP[currentEquipment.type]}
              </Descriptions.Item>
              <Descriptions.Item label="运行状态">
                <Tag color={EQUIPMENT_STATUS_COLOR[currentEquipment.status]}>
                  {EQUIPMENT_STATUS_MAP[currentEquipment.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="当前负载">
                {currentEquipment.currentLoad}/{currentEquipment.maxLoad}
              </Descriptions.Item>
              <Descriptions.Item label="运行时长">
                {currentEquipment.totalRunHours} 小时
              </Descriptions.Item>
              <Descriptions.Item label="距下次维保">
                {currentEquipment.nextMaintenanceHours} 小时
              </Descriptions.Item>
            </Descriptions>
            <h4 style={{ marginTop: 16 }}>备件清单</h4>
            <Table
              rowKey="name"
              columns={sparePartColumns}
              dataSource={currentEquipment.spareParts || []}
              pagination={false}
              size="small"
            />
          </>
        )}
      </Modal>

      <Modal
        title="新建维保工单"
        open={createOrderModalOpen}
        onOk={handleCreateOrderSubmit}
        onCancel={() => setCreateOrderModalOpen(false)}
        okText="创建"
        cancelText="取消"
      >
        <Form form={createForm} layout="vertical">
          <Form.Item
            name="equipmentId"
            label="选择设备"
            rules={[{ required: true, message: '请选择设备' }]}
          >
            <Select placeholder="请选择设备">
              {equipment.map((eq) => (
                <Select.Option key={eq.id} value={eq.id}>
                  {eq.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="type"
            label="维保类型"
            rules={[{ required: true, message: '请选择维保类型' }]}
          >
            <Select placeholder="请选择维保类型">
              <Select.Option value="preventive">预防性</Select.Option>
              <Select.Option value="repair">维修</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
            rules={[{ required: true, message: '请输入描述' }]}
          >
            <Input.TextArea rows={3} placeholder="请输入维保描述" />
          </Form.Item>
          <Form.Item
            name="assignedTeam"
            label="分配班组"
            rules={[{ required: true, message: '请选择班组' }]}
          >
            <Select placeholder="请选择班组">
              {TEAM_OPTIONS.map((t) => (
                <Select.Option key={t} value={t}>
                  {t}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="完成维保工单"
        open={completeOrderModalOpen}
        onOk={handleCompleteOrderSubmit}
        onCancel={() => setCompleteOrderModalOpen(false)}
        okText="确认完成"
        cancelText="取消"
        width={600}
      >
        {completingOrder && (
          <>
            <Descriptions bordered column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="工单号">
                {completingOrder.id}
              </Descriptions.Item>
              <Descriptions.Item label="设备">
                {equipment.find((e) => e.id === completingOrder.equipmentId)
                  ?.name || completingOrder.equipmentId}
              </Descriptions.Item>
            </Descriptions>
            <Form form={completeForm} layout="vertical">
              <Form.List name="sparePartsUsed">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...restField }) => (
                      <Space
                        key={key}
                        style={{ display: 'flex', marginBottom: 8 }}
                        align="baseline"
                      >
                        <Form.Item
                          {...restField}
                          name={[name, 'name']}
                          label="备件名称"
                          rules={[{ required: true, message: '请输入备件名称' }]}
                        >
                          <Input placeholder="备件名称" />
                        </Form.Item>
                        <Form.Item
                          {...restField}
                          name={[name, 'quantity']}
                          label="数量"
                          rules={[{ required: true, message: '请输入数量' }]}
                        >
                          <InputNumber min={1} placeholder="数量" />
                        </Form.Item>
                        <Button type="link" danger onClick={() => remove(name)}>
                          删除
                        </Button>
                      </Space>
                    ))}
                    <Form.Item>
                      <Button type="dashed" onClick={() => add()} block>
                        + 添加使用备件
                      </Button>
                    </Form.Item>
                  </>
                )}
              </Form.List>
            </Form>
          </>
        )}
      </Modal>

      <Modal
        title="工单详情"
        open={orderDetailModalOpen}
        onCancel={() => setOrderDetailModalOpen(false)}
        footer={null}
        width={600}
      >
        {viewingOrder && (
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="工单号">
              {viewingOrder.id}
            </Descriptions.Item>
            <Descriptions.Item label="设备名称">
              {equipment.find((e) => e.id === viewingOrder.equipmentId)?.name ||
                viewingOrder.equipmentId}
            </Descriptions.Item>
            <Descriptions.Item label="维保类型">
              <Tag color={MAINTENANCE_TYPE_COLOR[viewingOrder.type]}>
                {MAINTENANCE_TYPE_MAP[viewingOrder.type]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={ORDER_STATUS_COLOR[viewingOrder.status]}>
                {ORDER_STATUS_MAP[viewingOrder.status]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="描述" span={2}>
              {viewingOrder.description}
            </Descriptions.Item>
            <Descriptions.Item label="分配班组">
              {viewingOrder.assignedTeam}
            </Descriptions.Item>
            <Descriptions.Item label="创建日期">
              {viewingOrder.createdDate}
            </Descriptions.Item>
            <Descriptions.Item label="完成日期" span={2}>
              {viewingOrder.completedDate || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="使用备件" span={2}>
              {viewingOrder.sparePartsUsed &&
              viewingOrder.sparePartsUsed.length > 0
                ? viewingOrder.sparePartsUsed.map((p, i) => (
                    <Tag key={i}>
                      {p.name}×{p.quantity}
                    </Tag>
                  ))
                : '-'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

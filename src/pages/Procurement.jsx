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
  Descriptions,
  Divider,
  Alert,
  Steps,
  DatePicker,
  Input,
} from 'antd';
import dayjs from 'dayjs';
import { PlusOutlined, ThunderboltOutlined } from '@ant-design/icons';
import useStore from '../store/useStore';

const { Option } = Select;

const statusMap = {
  draft: { text: '草稿', color: 'blue' },
  pending_approval: { text: '待审批', color: 'orange' },
  approved: { text: '已审批', color: 'cyan' },
  ordered: { text: '已下单', color: 'blue' },
  delivered: { text: '已到货', color: 'green' },
  partial_return: { text: '部分退换', color: 'red' },
};

const Procurement = () => {
  const {
    purchaseOrders,
    suppliers,
    inventory,
    addPurchaseOrder,
    updatePurchaseOrder,
    autoGeneratePurchaseOrders,
  } = useStore();

  const [supplierCollapsed, setSupplierCollapsed] = useState(false);
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState(null);
  const [deliveryModalOpen, setDeliveryModalOpen] = useState(false);
  const [deliveryOrder, setDeliveryOrder] = useState(null);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnOrder, setReturnOrder] = useState(null);

  const [poForm] = Form.useForm();
  const [deliveryForm] = Form.useForm();
  const [returnForm] = Form.useForm();

  const [orderItems, setOrderItems] = useState([]);

  const inventoryMap = useMemo(() => {
    const map = {};
    inventory.forEach((item) => {
      map[item.id] = item;
    });
    return map;
  }, [inventory]);

  const supplierMap = useMemo(() => {
    const map = {};
    suppliers.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [suppliers]);

  const handleAutoGenerate = () => {
    const result = autoGeneratePurchaseOrders();
    if (result && result.length > 0) {
      message.success(`已自动生成 ${result.length} 张采购单`);
    } else {
      message.info('当前无需自动生成采购单');
    }
  };

  const handleNewOrder = () => {
    setEditingOrder(null);
    setOrderItems([{ materialId: null, quantity: 1, unitPrice: 0 }]);
    poForm.resetFields();
    setPoModalOpen(true);
  };

  const handleEditOrder = (record) => {
    setEditingOrder(record);
    const items = record.items.map((it) => ({ ...it }));
    setOrderItems(items.length > 0 ? items : [{ materialId: null, quantity: 1, unitPrice: 0 }]);
    poForm.setFieldsValue({
      supplierId: record.supplierId,
      orderDate: record.orderDate ? dayjs(record.orderDate) : dayjs(),
      expectedDelivery: record.expectedDelivery ? dayjs(record.expectedDelivery) : null,
    });
    setPoModalOpen(true);
  };

  const handleDeleteOrder = (record) => {
    updatePurchaseOrder({ ...record, status: 'deleted' });
    message.success('采购单已删除');
  };

  const handleSubmitApproval = (record) => {
    updatePurchaseOrder({ ...record, status: 'pending_approval' });
    message.success('采购单已提交审批');
  };

  const handleApproveToOrdered = (record) => {
    updatePurchaseOrder({ ...record, status: 'ordered' });
    message.success('采购单已下单');
  };

  const handleOpenDelivery = (record) => {
    setDeliveryOrder(record);
    deliveryForm.resetFields();
    setDeliveryModalOpen(true);
  };

  const handleDeliverySubmit = () => {
    deliveryForm.validateFields().then((values) => {
      const updated = {
        ...deliveryOrder,
        status: values.quality === 'qualified' ? 'delivered' : 'partial_return',
        actualDelivery: dayjs().format('YYYY-MM-DD'),
      };
      updatePurchaseOrder(updated);
      setDeliveryModalOpen(false);

      if (values.quality === 'qualified') {
        message.success('已确认到货，物料已入库');
      } else {
        message.warning('物料质检不合格，已自动进入退换流程');
      }
    });
  };

  const handleReturnProcess = (record) => {
    setReturnOrder(record);
    returnForm.resetFields();
    setReturnModalOpen(true);
  };

  const handleReturnSubmit = () => {
    returnForm.validateFields().then((values) => {
      const updated = {
        ...returnOrder,
        status: 'ordered',
        actualDelivery: null,
      };
      updatePurchaseOrder(updated);
      setReturnModalOpen(false);
      message.success('退换处理已提交，等待重新发货');
    });
  };

  const handleViewDetail = (record) => {
    setDetailOrder(record);
    setDetailModalOpen(true);
  };

  const handlePoSubmit = () => {
    poForm.validateFields().then((values) => {
      const validItems = orderItems.filter((it) => it.materialId);
      if (validItems.length === 0) {
        message.error('请至少添加一项物料');
        return;
      }
      const totalAmount = validItems.reduce(
        (sum, it) => sum + (it.quantity || 0) * (it.unitPrice || 0),
        0
      );

      const orderData = {
        supplierId: values.supplierId,
        items: validItems,
        totalAmount,
        status: 'draft',
        orderDate: values.orderDate ? values.orderDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        expectedDelivery: values.expectedDelivery
          ? values.expectedDelivery.format('YYYY-MM-DD')
          : null,
        actualDelivery: null,
        onTimeRate: null,
      };

      if (editingOrder) {
        updatePurchaseOrder({ ...editingOrder, ...orderData });
        message.success('采购单已更新');
      } else {
        addPurchaseOrder(orderData);
        message.success('采购单已创建');
      }
      setPoModalOpen(false);
    });
  };

  const handleAddItem = () => {
    setOrderItems([...orderItems, { materialId: null, quantity: 1, unitPrice: 0 }]);
  };

  const handleRemoveItem = (index) => {
    const newItems = orderItems.filter((_, i) => i !== index);
    setOrderItems(newItems.length > 0 ? newItems : [{ materialId: null, quantity: 1, unitPrice: 0 }]);
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...orderItems];
    newItems[index] = { ...newItems[index], [field]: value };
    if (field === 'materialId' && value && inventoryMap[value]) {
      newItems[index].unitPrice = inventoryMap[value].unitPrice || 0;
    }
    setOrderItems(newItems);
  };

  const computedTotal = useMemo(() => {
    return orderItems.reduce(
      (sum, it) => sum + (it.quantity || 0) * (it.unitPrice || 0),
      0
    );
  }, [orderItems]);

  const getAvailableMaterials = (supplierId) => {
    if (!supplierId || !supplierMap[supplierId]) return inventory;
    const supplier = supplierMap[supplierId];
    if (supplier.materials && supplier.materials.length > 0) {
      return inventory.filter((m) => supplier.materials.includes(m.id));
    }
    return inventory;
  };

  const getActions = (record) => {
    const actions = [];
    switch (record.status) {
      case 'draft':
        actions.push(
          <a key="edit" onClick={() => handleEditOrder(record)}>编辑</a>,
          <a key="submit" onClick={() => handleSubmitApproval(record)}>提交审批</a>,
          <a key="delete" onClick={() => handleDeleteOrder(record)}>删除</a>
        );
        break;
      case 'pending_approval':
        actions.push(
          <a key="detail" onClick={() => handleViewDetail(record)}>查看详情</a>
        );
        break;
      case 'approved':
        actions.push(
          <a key="order" onClick={() => handleApproveToOrdered(record)}>下单</a>
        );
        break;
      case 'ordered':
        actions.push(
          <a key="delivery" onClick={() => handleOpenDelivery(record)}>确认到货</a>
        );
        break;
      case 'delivered':
        actions.push(
          <a key="detail" onClick={() => handleViewDetail(record)}>查看详情</a>
        );
        break;
      case 'partial_return':
        actions.push(
          <a key="detail" onClick={() => handleViewDetail(record)}>查看详情</a>,
          <a key="return" onClick={() => handleReturnProcess(record)}>退换处理</a>
        );
        break;
      default:
        break;
    }
    return actions;
  };

  const supplierColumns = [
    { title: '供应商名称', dataIndex: 'name', key: 'name' },
    { title: '联系人', dataIndex: 'contactPerson', key: 'contactPerson' },
    { title: '电话', dataIndex: 'phone', key: 'phone' },
    {
      title: '准时率',
      dataIndex: 'onTimeRate',
      key: 'onTimeRate',
      render: (val) => (val != null ? `${(val * 100).toFixed(1)}%` : '-'),
    },
    {
      title: '质量合格率',
      dataIndex: 'qualityRate',
      key: 'qualityRate',
      render: (val) => (val != null ? `${(val * 100).toFixed(1)}%` : '-'),
    },
    {
      title: '供应物料',
      dataIndex: 'materials',
      key: 'materials',
      render: (materials) =>
        materials && materials.length > 0
          ? materials.map((mid) => (
              <Tag key={mid}>{inventoryMap[mid]?.name || mid}</Tag>
            ))
          : '-',
    },
  ];

  const poColumns = [
    { title: '采购单号', dataIndex: 'id', key: 'id' },
    {
      title: '供应商',
      dataIndex: 'supplierId',
      key: 'supplierId',
      render: (val) => supplierMap[val]?.name || val,
    },
    {
      title: '物料数量',
      dataIndex: 'items',
      key: 'itemCount',
      render: (items) => (items ? items.length : 0),
    },
    {
      title: '总金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (val) => (val != null ? `¥${val.toFixed(2)}` : '-'),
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
    { title: '下单日期', dataIndex: 'orderDate', key: 'orderDate' },
    { title: '预计到货', dataIndex: 'expectedDelivery', key: 'expectedDelivery' },
    { title: '实际到货', dataIndex: 'actualDelivery', key: 'actualDelivery' },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => <Space size="small">{getActions(record)}</Space>,
    },
  ];

  const renderDetailModal = () => {
    if (!detailOrder) return null;
    const supplier = supplierMap[detailOrder.supplierId];
    return (
      <Modal
        title="采购单详情"
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        footer={null}
        width={700}
      >
        <Descriptions bordered column={2} size="small">
          <Descriptions.Item label="采购单号">{detailOrder.id}</Descriptions.Item>
          <Descriptions.Item label="供应商">{supplier?.name || detailOrder.supplierId}</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={statusMap[detailOrder.status]?.color}>
              {statusMap[detailOrder.status]?.text || detailOrder.status}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="总金额">
            ¥{detailOrder.totalAmount?.toFixed(2) || '0.00'}
          </Descriptions.Item>
          <Descriptions.Item label="下单日期">{detailOrder.orderDate || '-'}</Descriptions.Item>
          <Descriptions.Item label="预计到货">{detailOrder.expectedDelivery || '-'}</Descriptions.Item>
          <Descriptions.Item label="实际到货">{detailOrder.actualDelivery || '-'}</Descriptions.Item>
          <Descriptions.Item label="准时率">
            {detailOrder.onTimeRate != null
              ? `${(detailOrder.onTimeRate * 100).toFixed(1)}%`
              : '-'}
          </Descriptions.Item>
        </Descriptions>
        <Divider orientation="left">物料明细</Divider>
        <Table
          size="small"
          pagination={false}
          dataSource={detailOrder.items || []}
          rowKey={(_, idx) => idx}
          columns={[
            { title: '物料', dataIndex: 'materialId', render: (id) => inventoryMap[id]?.name || id },
            { title: '数量', dataIndex: 'quantity' },
            { title: '单价', dataIndex: 'unitPrice', render: (v) => `¥${(v || 0).toFixed(2)}` },
            {
              title: '小计',
              render: (_, r) => `¥${((r.quantity || 0) * (r.unitPrice || 0)).toFixed(2)}`,
            },
          ]}
        />
      </Modal>
    );
  };

  const renderDeliveryModal = () => (
    <Modal
      title="确认到货"
      open={deliveryModalOpen}
      onOk={handleDeliverySubmit}
      onCancel={() => setDeliveryModalOpen(false)}
      okText="确认"
      cancelText="取消"
    >
      <Steps
        size="small"
        current={1}
        items={[
          { title: '发货' },
          { title: '到货确认' },
          { title: '质检' },
          { title: '入库' },
        ]}
        style={{ marginBottom: 24 }}
      />
      <Form form={deliveryForm} layout="vertical">
        <Form.Item
          label="扫描/输入批次号"
          name="batchNo"
          rules={[{ required: true, message: '请输入批次号' }]}
        >
          <Input placeholder="请扫描条码或输入批次号" />
        </Form.Item>
        <Form.Item
          label="质检结果"
          name="quality"
          rules={[{ required: true, message: '请选择质检结果' }]}
        >
          <Select placeholder="请选择质检结果">
            <Option value="qualified">合格</Option>
            <Option value="unqualified">不合格</Option>
          </Select>
        </Form.Item>
        <Form.Item noStyle shouldUpdate>
          {() => {
            const quality = deliveryForm.getFieldValue('quality');
            if (quality === 'unqualified') {
              return (
                <Alert
                  message="物料质检不合格，确认后将自动进入退换流程"
                  type="warning"
                  showIcon
                  style={{ marginBottom: 16 }}
                />
              );
            }
            return null;
          }}
        </Form.Item>
      </Form>
    </Modal>
  );

  const renderReturnModal = () => (
    <Modal
      title="退换处理"
      open={returnModalOpen}
      onOk={handleReturnSubmit}
      onCancel={() => setReturnModalOpen(false)}
      okText="提交退换"
      cancelText="取消"
    >
      <Alert
        message="此采购单存在不合格物料，请确认退换处理"
        type="error"
        showIcon
        style={{ marginBottom: 16 }}
      />
      <Form form={returnForm} layout="vertical">
        <Form.Item
          label="退换原因"
          name="reason"
          rules={[{ required: true, message: '请输入退换原因' }]}
        >
          <Input.TextArea rows={3} placeholder="请输入退换原因" />
        </Form.Item>
        <Form.Item label="备注" name="remark">
          <Input.TextArea rows={2} placeholder="备注信息（选填）" />
        </Form.Item>
      </Form>
    </Modal>
  );

  const renderPoModal = () => (
    <Modal
      title={editingOrder ? '编辑采购单' : '新建采购单'}
      open={poModalOpen}
      onOk={handlePoSubmit}
      onCancel={() => setPoModalOpen(false)}
      okText="保存"
      cancelText="取消"
      width={750}
    >
      <Form form={poForm} layout="vertical">
        <Form.Item
          label="供应商"
          name="supplierId"
          rules={[{ required: true, message: '请选择供应商' }]}
        >
          <Select placeholder="请选择供应商" onChange={() => setOrderItems([{ materialId: null, quantity: 1, unitPrice: 0 }])}>
            {suppliers.map((s) => (
              <Option key={s.id} value={s.id}>{s.name}</Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item label="下单日期" name="orderDate">
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="预计到货日期" name="expectedDelivery">
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
      </Form>
      <Divider orientation="left">物料明细</Divider>
      {orderItems.map((item, index) => (
        <div
          key={index}
          style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}
        >
          <Select
            placeholder="选择物料"
            value={item.materialId || undefined}
            onChange={(val) => handleItemChange(index, 'materialId', val)}
            style={{ flex: 2 }}
          >
            {getAvailableMaterials(poForm.getFieldValue('supplierId')).map((m) => (
              <Option key={m.id} value={m.id}>{m.name}</Option>
            ))}
          </Select>
          <InputNumber
            placeholder="数量"
            min={1}
            value={item.quantity}
            onChange={(val) => handleItemChange(index, 'quantity', val)}
            style={{ flex: 1 }}
          />
          <InputNumber
            placeholder="单价"
            min={0}
            step={0.01}
            value={item.unitPrice}
            onChange={(val) => handleItemChange(index, 'unitPrice', val)}
            style={{ flex: 1 }}
            addonAfter="元"
          />
          <span style={{ minWidth: 90, textAlign: 'right' }}>
            小计: ¥{((item.quantity || 0) * (item.unitPrice || 0)).toFixed(2)}
          </span>
          <Button
            danger
            size="small"
            onClick={() => handleRemoveItem(index)}
            disabled={orderItems.length <= 1}
          >
            删除
          </Button>
        </div>
      ))}
      <Button type="dashed" onClick={handleAddItem} block icon={<PlusOutlined />}>
        添加物料
      </Button>
      <Divider />
      <div style={{ textAlign: 'right', fontSize: 16, fontWeight: 'bold' }}>
        合计金额: ¥{computedTotal.toFixed(2)}
      </div>
    </Modal>
  );

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <h2 style={{ margin: 0 }}>采购管理</h2>
        <Space>
          <Button icon={<ThunderboltOutlined />} onClick={handleAutoGenerate}>
            自动生成采购单
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleNewOrder}>
            新建采购单
          </Button>
        </Space>
      </div>

      <Card
        title="供应商管理"
        collapsible
        activeTabKey={supplierCollapsed ? '0' : '1'}
        style={{ marginBottom: 16 }}
        extra={
          <a onClick={() => setSupplierCollapsed(!supplierCollapsed)}>
            {supplierCollapsed ? '展开' : '收起'}
          </a>
        }
      >
        {!supplierCollapsed && (
          <Table
            columns={supplierColumns}
            dataSource={suppliers}
            rowKey="id"
            size="small"
            pagination={false}
          />
        )}
      </Card>

      <Card title="采购单列表">
        <Table
          columns={poColumns}
          dataSource={purchaseOrders}
          rowKey="id"
          size="middle"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      {renderPoModal()}
      {renderDetailModal()}
      {renderDeliveryModal()}
      {renderReturnModal()}
    </div>
  );
};

export default Procurement;

import { useState, useEffect, useMemo } from 'react';
import {
  Table, Button, Modal, Form, Input, Select, InputNumber, Tag, Space,
  Popconfirm, message, Card, Descriptions, Tabs, Badge, Alert, DatePicker
} from 'antd';
import { PlusOutlined, ScanOutlined, EyeOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import useStore from '../store/useStore';

const { Search } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;

const CATEGORIES = ['面包', '肉类', '蔬菜', '乳制品', '调料', '包装'];
const UNITS = ['kg', '个', '包', '箱', '升'];
const CATEGORY_COLORS = {
  '面包': 'orange',
  '肉类': 'red',
  '蔬菜': 'green',
  '乳制品': 'blue',
  '调料': 'purple',
  '包装': 'cyan',
};
const BATCH_STATUS_MAP = {
  normal: { color: 'green', text: '正常' },
  expiring: { color: 'orange', text: '即将过期' },
  expired: { color: 'red', text: '已过期' },
  frozen: { color: 'default', text: '冻结' },
};

function getStockStatus(currentStock, safetyStock) {
  if (currentStock <= 0) return { key: 'zero', color: 'red', text: '缺货' };
  if (currentStock <= safetyStock) return { key: 'low', color: 'red', text: '库存不足' };
  return { key: 'normal', color: 'green', text: '正常' };
}

export default function InventoryManagement() {
  const {
    inventory,
    addInventory,
    updateInventory,
    removeInventory,
    addInventoryBatch,
    updateInventoryBatch,
    removeInventoryBatch,
    getLowStockItems,
    getExpiringBatches,
  } = useStore();

  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(undefined);
  const [inventoryModalOpen, setInventoryModalOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [scanTarget, setScanTarget] = useState(null);
  const [inventoryForm] = Form.useForm();
  const [batchForm] = Form.useForm();
  const [scanForm] = Form.useForm();

  const lowStockItems = getLowStockItems();
  const expiringBatches = getExpiringBatches();

  const filteredData = useMemo(() => {
    return inventory.filter((item) => {
      const matchName = !searchText || item.name.includes(searchText);
      const matchCategory = !categoryFilter || item.category === categoryFilter;
      return matchName && matchCategory;
    });
  }, [inventory, searchText, categoryFilter]);

  useEffect(() => {
    if (inventoryModalOpen) {
      if (editingItem) {
        inventoryForm.setFieldsValue({
          name: editingItem.name,
          category: editingItem.category,
          unit: editingItem.unit,
          safetyStock: editingItem.safetyStock,
          unitPrice: editingItem.unitPrice,
        });
      } else {
        inventoryForm.resetFields();
      }
    }
  }, [inventoryModalOpen, editingItem, inventoryForm]);

  useEffect(() => {
    if (batchModalOpen) {
      batchForm.resetFields();
    }
  }, [batchModalOpen, batchForm]);

  useEffect(() => {
    if (scanModalOpen) {
      scanForm.resetFields();
    }
  }, [scanModalOpen, scanForm]);

  function handleAddInventory() {
    setEditingItem(null);
    setInventoryModalOpen(true);
  }

  function handleEditInventory(record) {
    setEditingItem(record);
    setInventoryModalOpen(true);
  }

  function handleInventorySubmit() {
    inventoryForm.validateFields().then((values) => {
      if (editingItem) {
        updateInventory(editingItem.id, values);
        message.success('物料更新成功');
      } else {
        addInventory({ ...values, currentStock: 0, batches: [] });
        message.success('物料新增成功');
      }
      setInventoryModalOpen(false);
      inventoryForm.resetFields();
      setEditingItem(null);
    });
  }

  function handleDeleteInventory(id) {
    removeInventory(id);
    message.success('物料删除成功');
  }

  function handleViewBatches(record) {
    setSelectedItem(record);
    setBatchModalOpen(true);
  }

  function handleAddBatch() {
    batchForm.validateFields().then((values) => {
      addInventoryBatch(selectedItem.id, {
        ...values,
        productionDate: values.productionDate?.format('YYYY-MM-DD'),
        expiryDate: values.expiryDate?.format('YYYY-MM-DD'),
        status: 'normal',
      });
      message.success('批次添加成功');
      batchForm.resetFields();
      const updated = useStore.getState().inventory.find((i) => i.id === selectedItem.id);
      if (updated) setSelectedItem(updated);
    });
  }

  function handleDeleteBatch(itemId, batchId) {
    removeInventoryBatch(itemId, batchId);
    message.success('批次删除成功');
    const updated = useStore.getState().inventory.find((i) => i.id === itemId);
    if (updated) setSelectedItem(updated);
  }

  function handleScanSelect(record) {
    setScanTarget(record);
    setScanModalOpen(true);
  }

  function handleScanSubmit() {
    scanForm.validateFields().then((values) => {
      addInventoryBatch(scanTarget.id, {
        ...values,
        productionDate: values.productionDate?.format('YYYY-MM-DD'),
        expiryDate: values.expiryDate?.format('YYYY-MM-DD'),
        status: 'normal',
      });
      message.success('扫码入库成功');
      setScanModalOpen(false);
      scanForm.resetFields();
      setScanTarget(null);
    });
  }

  const mainColumns = [
    {
      title: '物料名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      render: (cat) => <Tag color={CATEGORY_COLORS[cat] || 'default'}>{cat}</Tag>,
    },
    {
      title: '单位',
      dataIndex: 'unit',
      key: 'unit',
    },
    {
      title: '当前库存',
      dataIndex: 'currentStock',
      key: 'currentStock',
      render: (val, record) => {
        const status = getStockStatus(val, record.safetyStock);
        return <span style={{ color: status.color, fontWeight: 500 }}>{val}</span>;
      },
    },
    {
      title: '安全库存',
      dataIndex: 'safetyStock',
      key: 'safetyStock',
    },
    {
      title: '单价',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      render: (val) => `¥${val?.toFixed(2)}`,
    },
    {
      title: '批次数量',
      key: 'batchCount',
      render: (_, record) => record.batches?.length || 0,
    },
    {
      title: '库存状态',
      key: 'stockStatus',
      render: (_, record) => {
        const status = getStockStatus(record.currentStock, record.safetyStock);
        return <Tag color={status.color}>{status.text}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewBatches(record)}>
            查看批次
          </Button>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEditInventory(record)}>
            编辑
          </Button>
          <Popconfirm title="确定删除该物料？" onConfirm={() => handleDeleteInventory(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const batchColumns = [
    {
      title: '批次号',
      dataIndex: 'batchNo',
      key: 'batchNo',
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
    },
    {
      title: '生产日期',
      dataIndex: 'productionDate',
      key: 'productionDate',
    },
    {
      title: '有效期',
      dataIndex: 'expiryDate',
      key: 'expiryDate',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const info = BATCH_STATUS_MAP[status] || { color: 'default', text: status };
        return <Tag color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Popconfirm title="确定删除该批次？" onConfirm={() => handleDeleteBatch(selectedItem.id, record.id)}>
          <Button type="link" danger icon={<DeleteOutlined />}>删除批次</Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>原材料库存管理</h2>
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddInventory}>
              新增物料
            </Button>
          </Space>
        </div>

        {lowStockItems.length > 0 && (
          <Alert
            message={`当前有 ${lowStockItems.length} 种物料库存不足，请及时补货`}
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <Search
            placeholder="搜索物料名称"
            allowClear
            onSearch={setSearchText}
            onChange={(e) => !e.target.value && setSearchText('')}
            style={{ width: 260 }}
          />
          <Select
            placeholder="按分类筛选"
            allowClear
            value={categoryFilter}
            onChange={(val) => setCategoryFilter(val)}
            style={{ width: 160 }}
          >
            {CATEGORIES.map((cat) => (
              <Option key={cat} value={cat}>{cat}</Option>
            ))}
          </Select>
        </div>

        <Table
          rowKey="id"
          columns={mainColumns}
          dataSource={filteredData}
          pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 条` }}
        />
      </Card>

      <Modal
        title={editingItem ? '编辑物料' : '新增物料'}
        open={inventoryModalOpen}
        onOk={handleInventorySubmit}
        onCancel={() => { setInventoryModalOpen(false); setEditingItem(null); }}
        destroyOnClose
      >
        <Form form={inventoryForm} layout="vertical">
          <Form.Item name="name" label="物料名称" rules={[{ required: true, message: '请输入物料名称' }]}>
            <Input placeholder="请输入物料名称" />
          </Form.Item>
          <Form.Item name="category" label="分类" rules={[{ required: true, message: '请选择分类' }]}>
            <Select placeholder="请选择分类">
              {CATEGORIES.map((cat) => (
                <Option key={cat} value={cat}>{cat}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="unit" label="单位" rules={[{ required: true, message: '请选择单位' }]}>
            <Select placeholder="请选择单位">
              {UNITS.map((u) => (
                <Option key={u} value={u}>{u}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="safetyStock" label="安全库存" rules={[{ required: true, message: '请输入安全库存' }]}>
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入安全库存" />
          </Form.Item>
          <Form.Item name="unitPrice" label="单价" rules={[{ required: true, message: '请输入单价' }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} placeholder="请输入单价" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={selectedItem ? `批次管理 - ${selectedItem.name}` : '批次管理'}
        open={batchModalOpen}
        onCancel={() => { setBatchModalOpen(false); setSelectedItem(null); }}
        footer={null}
        width={800}
        destroyOnClose
      >
        {selectedItem && (
          <>
            <Descriptions bordered size="small" column={3} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="当前库存">{selectedItem.currentStock}</Descriptions.Item>
              <Descriptions.Item label="安全库存">{selectedItem.safetyStock}</Descriptions.Item>
              <Descriptions.Item label="批次总数">{selectedItem.batches?.length || 0}</Descriptions.Item>
            </Descriptions>

            <Tabs
              items={[
                {
                  key: 'batches',
                  label: <Badge count={selectedItem.batches?.length || 0} offset={[6, -2]}>批次列表</Badge>,
                  children: (
                    <Table
                      rowKey="id"
                      columns={batchColumns}
                      dataSource={selectedItem.batches || []}
                      pagination={false}
                      size="small"
                    />
                  ),
                },
                {
                  key: 'addBatch',
                  label: '添加批次',
                  children: (
                    <Form form={batchForm} layout="vertical">
                      <Form.Item name="batchNo" label="批次号" rules={[{ required: true, message: '请输入批次号' }]}>
                        <Input placeholder="请输入批次号" />
                      </Form.Item>
                      <Form.Item name="quantity" label="数量" rules={[{ required: true, message: '请输入数量' }]}>
                        <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入数量" />
                      </Form.Item>
                      <Form.Item name="productionDate" label="生产日期" rules={[{ required: true, message: '请选择生产日期' }]}>
                        <DatePicker style={{ width: '100%' }} />
                      </Form.Item>
                      <Form.Item name="expiryDate" label="有效期" rules={[{ required: true, message: '请选择有效期' }]}>
                        <DatePicker style={{ width: '100%' }} />
                      </Form.Item>
                      <Form.Item>
                        <Button type="primary" onClick={handleAddBatch}>添加批次</Button>
                      </Form.Item>
                    </Form>
                  ),
                },
              ]}
            />
          </>
        )}
      </Modal>

      <Modal
        title="扫码入库"
        open={scanModalOpen}
        onOk={handleScanSubmit}
        onCancel={() => { setScanModalOpen(false); setScanTarget(null); }}
        destroyOnClose
      >
        {scanTarget && (
          <Alert
            message={`入库物料：${scanTarget.name}（当前库存：${scanTarget.currentStock}${scanTarget.unit}）`}
            type="info"
            style={{ marginBottom: 16 }}
          />
        )}
        <Form form={scanForm} layout="vertical">
          <Form.Item name="batchNo" label="批次号" rules={[{ required: true, message: '请输入或扫描批次号' }]}>
            <Input prefix={<ScanOutlined />} placeholder="请输入或扫描批次号" />
          </Form.Item>
          <Form.Item name="quantity" label="入库数量" rules={[{ required: true, message: '请输入入库数量' }]}>
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入入库数量" />
          </Form.Item>
          <Form.Item name="productionDate" label="生产日期" rules={[{ required: true, message: '请选择生产日期' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="expiryDate" label="有效期" rules={[{ required: true, message: '请选择有效期' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

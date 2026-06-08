import React, { useState, useMemo } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  InputNumber,
  Tag,
  Space,
  Popconfirm,
  message,
  Tooltip,
  Card,
  Descriptions,
} from 'antd';
import dayjs from 'dayjs';
import useStore from '../store/useStore';

const mealStandardOptions = [
  { value: '经济舱', label: '经济舱' },
  { value: '商务舱', label: '商务舱' },
  { value: '头等舱', label: '头等舱' },
  { value: '机组餐', label: '机组餐' },
];

const mealStandardColorMap = {
  经济舱: 'blue',
  商务舱: 'orange',
  头等舱: 'gold',
  机组餐: 'green',
};

const statusOptions = [
  { value: '待配餐', label: '待配餐' },
  { value: '配餐中', label: '配餐中' },
  { value: '已完成', label: '已完成' },
];

const statusColorMap = {
  待配餐: 'default',
  配餐中: 'processing',
  已完成: 'success',
};

const aircraftTypeOptions = [
  { value: 'B737', label: 'B737' },
  { value: 'A320', label: 'A320' },
  { value: 'B777', label: 'B777' },
  { value: 'A350', label: 'A350' },
  { value: 'B787', label: 'B787' },
];

const FlightManagement = () => {
  const { flights, addFlight, updateFlight, removeFlight } = useStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFlight, setEditingFlight] = useState(null);
  const [form] = Form.useForm();

  const [searchFlightNo, setSearchFlightNo] = useState('');
  const [filterMealStandard, setFilterMealStandard] = useState(undefined);
  const [filterStatus, setFilterStatus] = useState(undefined);

  const filteredFlights = useMemo(() => {
    return flights.filter((f) => {
      if (searchFlightNo && !f.flightNo.toLowerCase().includes(searchFlightNo.toLowerCase())) {
        return false;
      }
      if (filterMealStandard && f.mealStandard !== filterMealStandard) {
        return false;
      }
      if (filterStatus && f.status !== filterStatus) {
        return false;
      }
      return true;
    });
  }, [flights, searchFlightNo, filterMealStandard, filterStatus]);

  const openAddModal = () => {
    setEditingFlight(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingFlight(record);
    form.setFieldsValue({
      ...record,
      departureTime: record.departureTime ? dayjs(record.departureTime) : undefined,
    });
    setModalOpen(true);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const flightData = {
        ...values,
        departureTime: values.departureTime ? values.departureTime.toISOString() : undefined,
      };

      if (editingFlight) {
        updateFlight({ ...flightData, id: editingFlight.id });
        message.success('航班信息更新成功');
      } else {
        addFlight(flightData);
        message.success('航班添加成功');
      }

      setModalOpen(false);
      form.resetFields();
      setEditingFlight(null);
    } catch {
      // validation failed
    }
  };

  const handleModalCancel = () => {
    setModalOpen(false);
    form.resetFields();
    setEditingFlight(null);
  };

  const handleDelete = (id) => {
    removeFlight(id);
    message.success('航班删除成功');
  };

  const columns = [
    {
      title: '航班号',
      dataIndex: 'flightNo',
      key: 'flightNo',
    },
    {
      title: '机型',
      dataIndex: 'aircraftType',
      key: 'aircraftType',
    },
    {
      title: '航线',
      dataIndex: 'route',
      key: 'route',
    },
    {
      title: '餐食标准',
      dataIndex: 'mealStandard',
      key: 'mealStandard',
      render: (val) => <Tag color={mealStandardColorMap[val]}>{val}</Tag>,
    },
    {
      title: '起飞时间',
      dataIndex: 'departureTime',
      key: 'departureTime',
      render: (val) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-'),
    },
    {
      title: '预估配餐份数',
      dataIndex: 'estimatedMeals',
      key: 'estimatedMeals',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (val) => <Tag color={statusColorMap[val]}>{val}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Tooltip title="编辑航班信息">
            <Button type="link" onClick={() => openEditModal(record)}>
              编辑
            </Button>
          </Tooltip>
          <Popconfirm
            title="确认删除"
            description="确定要删除该航班信息吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>航班信息管理</h2>
          <Button type="primary" onClick={openAddModal}>
            新增航班
          </Button>
        </div>

        <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
          <Input
            placeholder="搜索航班号"
            value={searchFlightNo}
            onChange={(e) => setSearchFlightNo(e.target.value)}
            allowClear
            style={{ width: 200 }}
          />
          <Select
            placeholder="餐食标准"
            value={filterMealStandard}
            onChange={setFilterMealStandard}
            allowClear
            options={mealStandardOptions}
            style={{ width: 150 }}
          />
          <Select
            placeholder="状态"
            value={filterStatus}
            onChange={setFilterStatus}
            allowClear
            options={statusOptions}
            style={{ width: 150 }}
          />
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredFlights}
          pagination={{ pageSize: 10, showTotal: (total) => `共 ${total} 条` }}
        />
      </Card>

      <Modal
        title={editingFlight ? '编辑航班' : '新增航班'}
        open={modalOpen}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        okText="确定"
        cancelText="取消"
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item label="航班号" name="flightNo" rules={[{ required: true, message: '请输入航班号' }]}>
            <Input placeholder="请输入航班号" />
          </Form.Item>
          <Form.Item label="机型" name="aircraftType" rules={[{ required: true, message: '请选择机型' }]}>
            <Select placeholder="请选择机型" options={aircraftTypeOptions} />
          </Form.Item>
          <Form.Item label="航线" name="route" rules={[{ required: true, message: '请输入航线' }]}>
            <Input placeholder="请输入航线，如：北京-上海" />
          </Form.Item>
          <Form.Item label="餐食标准" name="mealStandard" rules={[{ required: true, message: '请选择餐食标准' }]}>
            <Select placeholder="请选择餐食标准" options={mealStandardOptions} />
          </Form.Item>
          <Form.Item label="起飞时间" name="departureTime" rules={[{ required: true, message: '请选择起飞时间' }]}>
            <DatePicker showTime style={{ width: '100%' }} placeholder="请选择起飞时间" />
          </Form.Item>
          <Form.Item label="预估配餐份数" name="estimatedMeals" rules={[{ required: true, message: '请输入预估配餐份数' }]}>
            <InputNumber min={1} style={{ width: '100%' }} placeholder="请输入预估配餐份数" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default FlightManagement;

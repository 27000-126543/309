import React, { useState, useMemo } from 'react';
import {
  Table, Button, Modal, Form, Select, Input, Tag, Space,
  message, Card, Descriptions, Badge, DatePicker, TimePicker,
  Alert, Tooltip, Avatar, Progress,
} from 'antd';
import dayjs from 'dayjs';
import useStore from '../store/useStore';

const { RangePicker } = DatePicker;

const SKILL_LEVEL_MAP = {
  junior: { label: '初级', color: 'blue' },
  intermediate: { label: '中级', color: 'orange' },
  senior: { label: '高级', color: 'gold' },
};

const TEAM_MAP = {
  hotKitchen: { label: '热厨', color: 'red' },
  coldKitchen: { label: '冷厨', color: 'blue' },
  assembly: { label: '装配组', color: 'green' },
};

const SHIFT_MAP = {
  morning: { label: '早班', color: 'blue', time: '06:00-14:00' },
  afternoon: { label: '中班', color: 'orange', time: '14:00-22:00' },
  night: { label: '夜班', color: 'purple', time: '22:00-06:00' },
};

const PersonnelScheduling = () => {
  const {
    staff,
    shiftSwapRequests,
    addShiftSwapRequest,
    updateShiftSwapRequest,
    autoGenerateShifts,
    addStaffShift,
    removeStaffShift,
  } = useStore();

  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [filterTeam, setFilterTeam] = useState(undefined);
  const [filterSkill, setFilterSkill] = useState(undefined);

  const [autoGenVisible, setAutoGenVisible] = useState(false);
  const [autoGenForm] = Form.useForm();

  const [shiftModalVisible, setShiftModalVisible] = useState(false);
  const [shiftTarget, setShiftTarget] = useState(null);
  const [shiftForm] = Form.useForm();

  const [swapModalVisible, setSwapModalVisible] = useState(false);
  const [swapTarget, setSwapTarget] = useState(null);
  const [swapForm] = Form.useForm();

  const [detailVisible, setDetailVisible] = useState(false);
  const [detailStaff, setDetailStaff] = useState(null);

  const dateStr = selectedDate.format('YYYY-MM-DD');
  const weekStart = selectedDate.startOf('week');

  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      if (filterTeam && s.team !== filterTeam) return false;
      if (filterSkill && s.skillLevel !== filterSkill) return false;
      return true;
    });
  }, [staff, filterTeam, filterSkill]);

  const getShiftForDate = (s, date) => {
    if (!s || !s.shifts) return null;
    const found = s.shifts.find((sh) => sh.date === date);
    return found ? found.shift : null;
  };

  const handleAutoGenerate = async () => {
    try {
      const values = await autoGenForm.validateFields();
      const { dateRange } = values;
      let current = dateRange[0];
      const end = dateRange[1];
      while (current.isBefore(end) || current.isSame(end, 'day')) {
        autoGenerateShifts(current.format('YYYY-MM-DD'));
        current = current.add(1, 'day');
      }
      message.success('排班自动生成完成');
      setAutoGenVisible(false);
      autoGenForm.resetFields();
    } catch {}
  };

  const handleShiftSubmit = async () => {
    try {
      const values = await shiftForm.validateFields();
      const { shift } = values;
      if (shift === 'rest') {
        removeStaffShift(shiftTarget.id, dateStr);
        message.success('已设置为休息');
      } else {
        addStaffShift(shiftTarget.id, { date: dateStr, shift });
        message.success('排班成功');
      }
      setShiftModalVisible(false);
      shiftForm.resetFields();
      setShiftTarget(null);
    } catch {}
  };

  const handleSwapSubmit = async () => {
    try {
      const values = await swapForm.validateFields();
      const { targetStaffId, requestDate } = values;
      const targetStaff = staff.find((s) => s.id === targetStaffId);
      const dateFormatted = requestDate.format('YYYY-MM-DD');
      addShiftSwapRequest({
        requesterId: swapTarget.id,
        targetId: targetStaffId,
        requestDate: dateFormatted,
        originalShift: getShiftForDate(swapTarget, dateFormatted) || '休息',
        targetShift: getShiftForDate(targetStaff, dateFormatted) || '休息',
        status: 'pending',
      });
      message.success('换班申请已提交');
      setSwapModalVisible(false);
      swapForm.resetFields();
      setSwapTarget(null);
    } catch {}
  };

  const columns = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      render: (name) => (
        <Space>
          <Avatar size="small">{name?.[0]}</Avatar>
          {name}
        </Space>
      ),
    },
    {
      title: '技能等级',
      dataIndex: 'skillLevel',
      key: 'skillLevel',
      render: (level) => {
        const info = SKILL_LEVEL_MAP[level] || { label: level, color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: '班组',
      dataIndex: 'team',
      key: 'team',
      render: (team) => {
        const info = TEAM_MAP[team] || { label: team, color: 'default' };
        return <Tag color={info.color}>{info.label}</Tag>;
      },
    },
    {
      title: '技能标签',
      dataIndex: 'skillTags',
      key: 'skillTags',
      render: (tags) => tags?.map((t) => <Tag key={t}>{t}</Tag>),
    },
    {
      title: '本周工时',
      key: 'workHours',
      render: (_, record) => {
        const pct = record.maxWeeklyHours
          ? Math.round((record.workHoursThisWeek / record.maxWeeklyHours) * 100)
          : 0;
        let strokeColor = '#1890ff';
        if (pct >= 100) strokeColor = '#f5222d';
        else if (pct >= 90) strokeColor = '#fa8c16';
        return (
          <Tooltip title={`${record.workHoursThisWeek}h / ${record.maxWeeklyHours}h`}>
            <Progress
              percent={Math.min(pct, 100)}
              size="small"
              strokeColor={strokeColor}
            />
          </Tooltip>
        );
      },
    },
    {
      title: '工时上限',
      dataIndex: 'maxWeeklyHours',
      key: 'maxWeeklyHours',
      render: (v) => `${v}h`,
    },
    {
      title: '当日班次',
      key: 'currentShift',
      render: (_, record) => {
        const shift = getShiftForDate(record, dateStr);
        if (shift && SHIFT_MAP[shift]) {
          const info = SHIFT_MAP[shift];
          return <Tag color={info.color}>{info.label} {info.time}</Tag>;
        }
        return <Tag color="default">休息</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            type="primary"
            onClick={() => {
              setShiftTarget(record);
              const current = getShiftForDate(record, dateStr);
              shiftForm.setFieldsValue({ shift: current || 'rest' });
              setShiftModalVisible(true);
            }}
          >
            排班
          </Button>
          <Button
            size="small"
            onClick={() => {
              setSwapTarget(record);
              setSwapModalVisible(true);
            }}
          >
            换班申请
          </Button>
          <Button
            size="small"
            type="link"
            onClick={() => {
              setDetailStaff(record);
              setDetailVisible(true);
            }}
          >
            查看详情
          </Button>
        </Space>
      ),
    },
  ];

  const weekShiftsColumns = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
    },
    {
      title: '班次',
      dataIndex: 'shift',
      key: 'shift',
      render: (shift) => {
        if (shift && SHIFT_MAP[shift]) {
          const info = SHIFT_MAP[shift];
          return <Tag color={info.color}>{info.label}</Tag>;
        }
        return <Tag color="default">休息</Tag>;
      },
    },
  ];

  const detailWeekShifts = useMemo(() => {
    if (!detailStaff) return [];
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = weekStart.add(i, 'day').format('YYYY-MM-DD');
      const shift = getShiftForDate(detailStaff, d);
      days.push({ key: d, date: d, shift: shift || null });
    }
    return days;
  }, [detailStaff, weekStart]);

  const sameTeamStaff = useMemo(() => {
    if (!swapTarget) return [];
    return staff.filter((s) => s.team === swapTarget.team && s.id !== swapTarget.id);
  }, [staff, swapTarget]);

  return (
    <div>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>人员排班管理</h2>
          <Button type="primary" onClick={() => setAutoGenVisible(true)}>
            自动生成排班
          </Button>
        </div>

        <Space style={{ marginBottom: 16 }}>
          <DatePicker
            value={selectedDate}
            onChange={(d) => setSelectedDate(d || dayjs())}
            placeholder="选择日期"
          />
          <Select
            value={filterTeam}
            onChange={setFilterTeam}
            placeholder="筛选班组"
            allowClear
            style={{ width: 140 }}
          >
            {Object.entries(TEAM_MAP).map(([k, v]) => (
              <Select.Option key={k} value={k}>{v.label}</Select.Option>
            ))}
          </Select>
          <Select
            value={filterSkill}
            onChange={setFilterSkill}
            placeholder="筛选技能等级"
            allowClear
            style={{ width: 140 }}
          >
            {Object.entries(SKILL_LEVEL_MAP).map(([k, v]) => (
              <Select.Option key={k} value={k}>{v.label}</Select.Option>
            ))}
          </Select>
        </Space>

        <Table
          columns={columns}
          dataSource={filteredStaff}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title="自动生成排班"
        open={autoGenVisible}
        onOk={handleAutoGenerate}
        onCancel={() => { setAutoGenVisible(false); autoGenForm.resetFields(); }}
      >
        <Form form={autoGenForm} layout="vertical">
          <Form.Item
            name="dateRange"
            label="选择日期范围"
            rules={[{ required: true, message: '请选择日期范围' }]}
          >
            <RangePicker style={{ width: '100%' }} />
          </Form.Item>
          <Alert
            message="系统将根据人员技能、工时限制及班组需求自动生成排班"
            type="info"
            showIcon
          />
        </Form>
      </Modal>

      <Modal
        title={`排班 - ${shiftTarget?.name || ''} (${dateStr})`}
        open={shiftModalVisible}
        onOk={handleShiftSubmit}
        onCancel={() => { setShiftModalVisible(false); shiftForm.resetFields(); setShiftTarget(null); }}
      >
        <Form form={shiftForm} layout="vertical">
          <Form.Item
            name="shift"
            label="选择班次"
            rules={[{ required: true, message: '请选择班次' }]}
          >
            <Select placeholder="请选择班次">
              <Select.Option value="morning">早班 (06:00-14:00)</Select.Option>
              <Select.Option value="afternoon">中班 (14:00-22:00)</Select.Option>
              <Select.Option value="night">夜班 (22:00-06:00)</Select.Option>
              <Select.Option value="rest">休息</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`换班申请 - ${swapTarget?.name || ''}`}
        open={swapModalVisible}
        onOk={handleSwapSubmit}
        onCancel={() => { setSwapModalVisible(false); swapForm.resetFields(); setSwapTarget(null); }}
      >
        <Form form={swapForm} layout="vertical">
          <Form.Item
            name="targetStaffId"
            label="选择换班对象"
            rules={[{ required: true, message: '请选择换班对象' }]}
          >
            <Select placeholder="请选择同班组人员">
              {sameTeamStaff.map((s) => (
                <Select.Option key={s.id} value={s.id}>{s.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="requestDate"
            label="换班日期"
            rules={[{ required: true, message: '请选择换班日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item noStyle shouldUpdate>
            {() => {
              const targetId = swapForm.getFieldValue('targetStaffId');
              const reqDate = swapForm.getFieldValue('requestDate');
              if (targetId && reqDate && reqDate.format) {
                const targetStaff = staff.find((s) => s.id === targetId);
                const dateFormatted = reqDate.format('YYYY-MM-DD');
                return (
                  <Descriptions column={1} bordered size="small">
                    <Descriptions.Item label="您的班次">
                      {(() => {
                        const sh = getShiftForDate(swapTarget, dateFormatted);
                        if (sh && SHIFT_MAP[sh]) return <Tag color={SHIFT_MAP[sh].color}>{SHIFT_MAP[sh].label}</Tag>;
                        return <Tag color="default">休息</Tag>;
                      })()}
                    </Descriptions.Item>
                    <Descriptions.Item label="对方班次">
                      {(() => {
                        const sh = getShiftForDate(targetStaff, dateFormatted);
                        if (sh && SHIFT_MAP[sh]) return <Tag color={SHIFT_MAP[sh].color}>{SHIFT_MAP[sh].label}</Tag>;
                        return <Tag color="default">休息</Tag>;
                      })()}
                    </Descriptions.Item>
                  </Descriptions>
                );
              }
              return null;
            }}
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="员工详情"
        open={detailVisible}
        onCancel={() => { setDetailVisible(false); setDetailStaff(null); }}
        footer={null}
        width={640}
      >
        {detailStaff && (
          <>
            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="姓名">{detailStaff.name}</Descriptions.Item>
              <Descriptions.Item label="技能等级">
                <Tag color={SKILL_LEVEL_MAP[detailStaff.skillLevel]?.color}>
                  {SKILL_LEVEL_MAP[detailStaff.skillLevel]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="班组">
                <Tag color={TEAM_MAP[detailStaff.team]?.color}>
                  {TEAM_MAP[detailStaff.team]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="本周工时">
                <Badge
                  status={
                    detailStaff.workHoursThisWeek >= detailStaff.maxWeeklyHours
                      ? 'error'
                      : detailStaff.workHoursThisWeek >= detailStaff.maxWeeklyHours * 0.9
                        ? 'warning'
                        : 'success'
                  }
                  text={`${detailStaff.workHoursThisWeek}h / ${detailStaff.maxWeeklyHours}h`}
                />
              </Descriptions.Item>
              <Descriptions.Item label="技能标签" span={2}>
                {detailStaff.skillTags?.map((t) => <Tag key={t}>{t}</Tag>)}
              </Descriptions.Item>
            </Descriptions>
            <h4>本周排班</h4>
            <Table
              columns={weekShiftsColumns}
              dataSource={detailWeekShifts}
              rowKey="key"
              pagination={false}
              size="small"
            />
          </>
        )}
      </Modal>
    </div>
  );
};

export default PersonnelScheduling;

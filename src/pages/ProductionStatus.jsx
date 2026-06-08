import React, { useState, useMemo, useEffect, useCallback } from 'react'
import {
  Table,
  Tag,
  Card,
  Steps,
  Timeline,
  Badge,
  Space,
  Button,
  message,
  Modal,
  Descriptions,
  Alert,
  Progress,
  Tooltip,
  Select,
} from 'antd'
import {
  SyncOutlined,
  ExclamationCircleOutlined,
  EyeOutlined,
  RightOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import useStore from '../store/useStore'

const STATUS_FLOW = [
  'raw_requisitioned',
  'cooking',
  'rapid_cooling',
  'assembly',
  'awaiting_dispatch',
  'dispatched',
]

const STATUS_LABEL = {
  raw_requisitioned: '原料领用',
  cooking: '烹制中',
  rapid_cooling: '速冷',
  assembly: '装配',
  awaiting_dispatch: '待出库',
  dispatched: '已配送',
}

const STATUS_COLOR = {
  raw_requisitioned: 'blue',
  cooking: 'orange',
  rapid_cooling: 'cyan',
  assembly: 'geekblue',
  awaiting_dispatch: 'purple',
  dispatched: 'green',
}

const STATUS_BADGE_STATUS = {
  raw_requisitioned: 'processing',
  cooking: 'warning',
  rapid_cooling: 'processing',
  assembly: 'processing',
  awaiting_dispatch: 'default',
  dispatched: 'success',
}

export default function ProductionStatus() {
  const { mealStatus, flights, updateMealStatus, addMealStatusHistory, checkExpiryAlerts } =
    useStore()

  const [filterStatus, setFilterStatus] = useState(null)
  const [filterFlightId, setFilterFlightId] = useState(null)
  const [detailRecord, setDetailRecord] = useState(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [lastCheckTime, setLastCheckTime] = useState(dayjs().format('HH:mm:ss'))

  useEffect(() => {
    const timer = setInterval(() => {
      setLastCheckTime(dayjs().format('HH:mm:ss'))
    }, 30000)
    return () => clearInterval(timer)
  }, [])

  const statusCountMap = useMemo(() => {
    const map = {}
    STATUS_FLOW.forEach((s) => {
      map[s] = 0
    })
    mealStatus.forEach((ms) => {
      if (map[ms.status] !== undefined) {
        map[ms.status]++
      }
    })
    return map
  }, [mealStatus])

  const filteredData = useMemo(() => {
    let list = [...mealStatus]
    if (filterStatus) {
      list = list.filter((ms) => ms.status === filterStatus)
    }
    if (filterFlightId) {
      list = list.filter((ms) => ms.flightId === filterFlightId)
    }
    return list
  }, [mealStatus, filterStatus, filterFlightId])

  const getFlightInfo = useCallback(
    (flightId) => {
      return flights.find((f) => f.id === flightId)
    },
    [flights]
  )

  const getFlightLabel = useCallback(
    (flightId) => {
      const f = getFlightInfo(flightId)
      return f ? `${f.flightNo} ${f.route}` : flightId
    },
    [getFlightInfo]
  )

  const isExpired = (record) => {
    if (!record.expiryAlertTime) return false
    return dayjs(record.expiryAlertTime).isBefore(dayjs()) && !record.isFrozen
  }

  const handleCheckExpiry = () => {
    const alerts = checkExpiryAlerts()
    if (alerts.length > 0) {
      message.warning(`发现 ${alerts.length} 条保质期预警`)
    } else {
      message.success('暂无保质期预警')
    }
    setLastCheckTime(dayjs().format('HH:mm:ss'))
  }

  const handleAdvanceStatus = (record) => {
    if (record.isFrozen) {
      message.warning('该批次已冻结，无法操作')
      return
    }
    const currentIndex = STATUS_FLOW.indexOf(record.status)
    if (currentIndex === -1 || currentIndex >= STATUS_FLOW.length - 1) {
      message.info('该批次已是最终状态')
      return
    }
    const nextStatus = STATUS_FLOW[currentIndex + 1]
    addMealStatusHistory(record.id, {
      status: nextStatus,
      time: dayjs().format('YYYY-MM-DD HH:mm'),
      operatorId: '当前操作员',
    })
    message.success(`状态已推进至：${STATUS_LABEL[nextStatus]}`)
  }

  const handleOpenDetail = (record) => {
    setDetailRecord(record)
    setDetailOpen(true)
  }

  const handleCloseDetail = () => {
    setDetailRecord(null)
    setDetailOpen(false)
  }

  const flightOptions = useMemo(() => {
    const ids = [...new Set(mealStatus.map((ms) => ms.flightId))]
    return ids.map((fid) => {
      const f = getFlightInfo(fid)
      return {
        label: f ? `${f.flightNo} - ${f.route}` : fid,
        value: fid,
      }
    })
  }, [mealStatus, getFlightInfo])

  const currentStepIndex = detailRecord
    ? STATUS_FLOW.indexOf(detailRecord.status)
    : -1

  const timelineItems = detailRecord?.statusHistory
    ? detailRecord.statusHistory.map((entry, idx) => {
        const isLast = idx === detailRecord.statusHistory.length - 1
        return {
          color: isLast ? 'green' : 'blue',
          children: (
            <div>
              <div style={{ fontWeight: 500 }}>
                {STATUS_LABEL[entry.status] || entry.status}
              </div>
              <div style={{ fontSize: 12, color: '#666' }}>
                时间：{dayjs(entry.time).format('YYYY-MM-DD HH:mm')}
              </div>
              {entry.operatorId && (
                <div style={{ fontSize: 12, color: '#666' }}>
                  操作员：{entry.operatorId}
                </div>
              )}
            </div>
          ),
        }
      })
    : []

  const columns = [
    {
      title: '批次号',
      dataIndex: 'batchId',
      key: 'batchId',
    },
    {
      title: '关联航班',
      dataIndex: 'flightId',
      key: 'flightId',
      render: (val) => <Tag>{getFlightLabel(val)}</Tag>,
    },
    {
      title: '当前状态',
      dataIndex: 'status',
      key: 'status',
      render: (val, record) => (
        <Space>
          <Tag color={STATUS_COLOR[val]}>{STATUS_LABEL[val]}</Tag>
          {isExpired(record) && (
            <Tooltip title="已过预警时间">
              <ExclamationCircleOutlined style={{ color: '#fa8c16', fontSize: 16 }} />
            </Tooltip>
          )}
        </Space>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-'),
    },
    {
      title: '预警时间',
      dataIndex: 'expiryAlertTime',
      key: 'expiryAlertTime',
      render: (val, record) => {
        if (!val) return '-'
        const past = dayjs(val).isBefore(dayjs())
        return (
          <span style={{ color: past && !record.isFrozen ? '#fa8c16' : undefined }}>
            {dayjs(val).format('YYYY-MM-DD HH:mm')}
          </span>
        )
      },
    },
    {
      title: '是否冻结',
      dataIndex: 'isFrozen',
      key: 'isFrozen',
      render: (val) =>
        val ? (
          <Tag color="red">已冻结</Tag>
        ) : (
          <Tag color="green">正常</Tag>
        ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<RightOutlined />}
            onClick={() => handleAdvanceStatus(record)}
          >
            推进状态
          </Button>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleOpenDetail(record)}
          >
            详情
          </Button>
        </Space>
      ),
    },
  ]

  const progressPercent = detailRecord
    ? Math.round(((currentStepIndex + 1) / STATUS_FLOW.length) * 100)
    : 0

  const detailFlight = detailRecord ? getFlightInfo(detailRecord.flightId) : null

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
          <h2 style={{ margin: 0 }}>生产状态跟踪</h2>
          <Space>
            <span style={{ color: '#999', fontSize: 12 }}>
              <ClockCircleOutlined style={{ marginRight: 4 }} />
              上次检查：{lastCheckTime}
            </span>
            <Button
              icon={<SyncOutlined />}
              onClick={handleCheckExpiry}
            >
              检查保质期预警
            </Button>
          </Space>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 12,
            marginBottom: 16,
            flexWrap: 'wrap',
          }}
        >
          {STATUS_FLOW.map((s) => (
            <Card
              key={s}
              size="small"
              style={{
                flex: '1 1 120px',
                minWidth: 120,
                textAlign: 'center',
                borderTop: `3px solid ${
                  STATUS_COLOR[s] === 'blue'
                    ? '#1890ff'
                    : STATUS_COLOR[s] === 'orange'
                    ? '#fa8c16'
                    : STATUS_COLOR[s] === 'cyan'
                    ? '#13c2c2'
                    : STATUS_COLOR[s] === 'geekblue'
                    ? '#2f54eb'
                    : STATUS_COLOR[s] === 'purple'
                    ? '#722ed1'
                    : '#52c41a'
                }`,
              }}
            >
              <Badge status={STATUS_BADGE_STATUS[s]} />
              <div style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
                {STATUS_LABEL[s]}
              </div>
              <div style={{ fontSize: 24, fontWeight: 600 }}>{statusCountMap[s]}</div>
            </Card>
          ))}
        </div>

        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <Select
            placeholder="状态筛选"
            value={filterStatus}
            onChange={(val) => setFilterStatus(val)}
            allowClear
            style={{ width: 160 }}
          >
            {STATUS_FLOW.map((s) => (
              <Select.Option key={s} value={s}>
                <Tag color={STATUS_COLOR[s]} style={{ marginRight: 4 }}>
                  {STATUS_LABEL[s]}
                </Tag>
              </Select.Option>
            ))}
          </Select>
          <Select
            placeholder="航班筛选"
            value={filterFlightId}
            onChange={(val) => setFilterFlightId(val)}
            allowClear
            style={{ width: 220 }}
            options={flightOptions}
          />
        </div>

        <Table
          dataSource={filteredData}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title="生产状态详情"
        open={detailOpen}
        onCancel={handleCloseDetail}
        width={800}
        footer={[
          <Button key="close" onClick={handleCloseDetail}>
            关闭
          </Button>,
        ]}
      >
        {detailRecord && (
          <>
            {detailRecord.isFrozen && (
              <Alert
                message="该批次已超过4小时保质期，已被冻结"
                type="error"
                showIcon
                style={{ marginBottom: 16 }}
              />
            )}

            <Card size="small" style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>生产进度</div>
              <Steps
                current={currentStepIndex}
                size="small"
                items={STATUS_FLOW.map((s) => ({
                  title: STATUS_LABEL[s],
                }))}
              />
              <Progress
                percent={progressPercent}
                size="small"
                style={{ marginTop: 8 }}
                strokeColor={
                  currentStepIndex === STATUS_FLOW.length - 1 ? '#52c41a' : '#1890ff'
                }
              />
            </Card>

            <Card size="small" style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8, fontWeight: 500 }}>状态变更记录</div>
              <Timeline items={timelineItems} />
            </Card>

            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="批次号">
                {detailRecord.batchId}
              </Descriptions.Item>
              <Descriptions.Item label="当前状态">
                <Tag color={STATUS_COLOR[detailRecord.status]}>
                  {STATUS_LABEL[detailRecord.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(detailRecord.createdAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="预警时间">
                {detailRecord.expiryAlertTime
                  ? dayjs(detailRecord.expiryAlertTime).format('YYYY-MM-DD HH:mm')
                  : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="是否冻结">
                {detailRecord.isFrozen ? (
                  <Tag color="red">已冻结</Tag>
                ) : (
                  <Tag color="green">正常</Tag>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="冻结状态">
                {detailRecord.isFrozen ? '不可操作' : '可正常操作'}
              </Descriptions.Item>
            </Descriptions>

            {detailFlight && (
              <>
                <div
                  style={{
                    margin: '16px 0 8px',
                    fontWeight: 500,
                  }}
                >
                  航班信息
                </div>
                <Descriptions bordered column={2} size="small">
                  <Descriptions.Item label="航班号">
                    {detailFlight.flightNo}
                  </Descriptions.Item>
                  <Descriptions.Item label="航线">
                    {detailFlight.route}
                  </Descriptions.Item>
                  <Descriptions.Item label="机型">
                    {detailFlight.aircraftType}
                  </Descriptions.Item>
                  <Descriptions.Item label="餐食标准">
                    {detailFlight.mealStandard}
                  </Descriptions.Item>
                  <Descriptions.Item label="起飞时间">
                    {dayjs(detailFlight.departureTime).format('YYYY-MM-DD HH:mm')}
                  </Descriptions.Item>
                  <Descriptions.Item label="预计配餐数">
                    {detailFlight.estimatedMeals}
                  </Descriptions.Item>
                </Descriptions>
              </>
            )}
          </>
        )}
      </Modal>
    </div>
  )
}

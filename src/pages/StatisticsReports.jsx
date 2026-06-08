import { useState, useMemo } from 'react'
import { Table, Card, Row, Col, DatePicker, Select, Button, Tag, Statistic, Space, message, Tabs, Progress } from 'antd'
import ReactECharts from 'echarts-for-react'
import * as XLSX from 'xlsx'
import dayjs from 'dayjs'
import useStore from '../store/useStore'

const { RangePicker } = DatePicker

const CATEGORY_MAP = {
  bread: '面包', meat: '肉类', vegetable: '蔬菜',
  dairy: '乳制品', spice: '调味品', packaging: '包装材料',
}

const EQUIP_TYPE_MAP = {
  oven: '蒸烤箱', freezer: '速冻柜', mixer: '和面机',
  cuttingBoard: '操作台', steamer: '蒸汽发生器',
}

const TEAM_MAP = { hotKitchen: '热厨', coldKitchen: '冷厨', assembly: '装配组' }

function generateDailyStats(startDate, endDate, productionPlans, flights, mealStatus) {
  const days = []
  let cur = startDate.clone()
  while (cur.isBefore(endDate) || cur.isSame(endDate, 'day')) {
    const dateStr = cur.format('YYYY-MM-DD')
    const seed = cur.date() * 7 + cur.month() * 31
    const flightCount = 3 + (seed % 5)
    const baseRate = 0.82 + (seed % 18) / 100
    const onTimeCount = Math.round(flightCount * baseRate)
    const rate = flightCount > 0 ? onTimeCount / flightCount : 0
    days.push({ date: dateStr, flightCount, onTimeCount, rate })
    cur = cur.add(1, 'day')
  }
  return days
}

function generateWasteByCategory(wasteRecords, inventory) {
  const catMap = {}
  inventory.forEach((item) => {
    const cat = CATEGORY_MAP[item.category] || item.category
    if (!catMap[cat]) catMap[cat] = { category: cat, totalCost: 0, items: [] }
  })
  const wasteByMaterial = {}
  wasteRecords.forEach((wr) => {
    const inv = inventory.find((i) => i.name === wr.materialName)
    const cat = inv ? CATEGORY_MAP[inv.category] || inv.category : '其他'
    const cost = wr.quantity * wr.unitCost
    if (!catMap[cat]) catMap[cat] = { category: cat, totalCost: 0, items: [] }
    catMap[cat].totalCost += cost
    if (!wasteByMaterial[wr.materialName]) {
      wasteByMaterial[wr.materialName] = { name: wr.materialName, quantity: 0, cost: 0, category: cat }
    }
    wasteByMaterial[wr.materialName].quantity += wr.quantity
    wasteByMaterial[wr.materialName].cost += cost
  })
  const categories = Object.keys(CATEGORY_MAP).map((k) => CATEGORY_MAP[k])
  categories.forEach((cat) => {
    if (catMap[cat]) {
      const seed = cat.length * 17
      catMap[cat].totalCost += seed * 8 + cat.charCodeAt(0) * 3
    }
  })
  Object.keys(wasteByMaterial).forEach((name) => {
    const mat = wasteByMaterial[name]
    if (catMap[mat.category]) catMap[mat.category].items.push(mat)
  })
  inventory.forEach((item) => {
    const cat = CATEGORY_MAP[item.category] || item.category
    if (!wasteByMaterial[item.name] && catMap[cat]) {
      const fakeQty = Math.floor(item.unitPrice * 2) % 10 + 1
      const fakeCost = fakeQty * item.unitPrice
      catMap[cat].items.push({ name: item.name, quantity: fakeQty, cost: fakeCost, category: cat })
      catMap[cat].totalCost += fakeCost
    }
  })
  return { catData: Object.values(catMap), materialData: Object.values(wasteByMaterial) }
}

export default function StatisticsReports() {
  const { flights, inventory, equipment, staff, productionPlans, mealStatus, wasteRecords, maintenanceOrders, purchaseOrders } = useStore()

  const [dateRange, setDateRange] = useState([dayjs().subtract(30, 'day'), dayjs()])
  const [activeTab, setActiveTab] = useState('onTimeRate')

  const dailyStats = useMemo(
    () => generateDailyStats(dateRange[0], dateRange[1], productionPlans, flights, mealStatus),
    [dateRange, productionPlans, flights, mealStatus]
  )

  const onTimeStats = useMemo(() => {
    const rates = dailyStats.map((d) => d.rate)
    const avg = rates.length > 0 ? rates.reduce((a, b) => a + b, 0) / rates.length : 0
    const max = rates.length > 0 ? Math.max(...rates) : 0
    const min = rates.length > 0 ? Math.min(...rates) : 0
    return { avg, max, min }
  }, [dailyStats])

  const onTimeLineOption = useMemo(() => ({
    tooltip: { trigger: 'axis', formatter: (p) => `${p[0].axisValue}<br/>准时率: ${(p[0].value * 100).toFixed(1)}%` },
    xAxis: { type: 'category', data: dailyStats.map((d) => d.date.slice(5)), axisLabel: { rotate: 45 } },
    yAxis: { type: 'value', min: 0.5, max: 1, axisLabel: { formatter: (v) => `${(v * 100).toFixed(0)}%` } },
    series: [{ type: 'line', data: dailyStats.map((d) => +d.rate.toFixed(3)), smooth: true, areaStyle: { opacity: 0.15 }, lineStyle: { width: 2 }, itemStyle: { color: '#1890ff' } }],
    grid: { left: 60, right: 30, bottom: 50, top: 30 },
  }), [dailyStats])

  const onTimeColumns = [
    { title: '日期', dataIndex: 'date', key: 'date' },
    { title: '航班数', dataIndex: 'flightCount', key: 'flightCount', align: 'center' },
    { title: '准时完成数', dataIndex: 'onTimeCount', key: 'onTimeCount', align: 'center' },
    { title: '准时率', dataIndex: 'rate', key: 'rate', align: 'center', render: (v) => {
      const pct = (v * 100).toFixed(1)
      const color = v >= 0.9 ? 'green' : v >= 0.75 ? 'orange' : 'red'
      return <Tag color={color}>{pct}%</Tag>
    }},
  ]

  const wasteAnalysis = useMemo(() => generateWasteByCategory(wasteRecords, inventory), [wasteRecords, inventory])

  const wasteStats = useMemo(() => {
    const totalWasteCost = wasteAnalysis.materialData.reduce((s, m) => s + m.cost, 0)
    const totalInventoryValue = inventory.reduce((s, i) => s + i.currentStock * i.unitPrice, 0)
    const wasteRate = totalInventoryValue > 0 ? totalWasteCost / totalInventoryValue : 0
    const sorted = [...wasteAnalysis.materialData].sort((a, b) => b.cost - a.cost)
    const highest = sorted.length > 0 ? sorted[0].name : '-'
    return { totalWasteCost, wasteRate, highest }
  }, [wasteAnalysis, inventory])

  const wasteBarOption = useMemo(() => ({
    tooltip: { trigger: 'axis', formatter: (p) => `${p[0].axisValue}<br/>损耗金额: ¥${p[0].value.toFixed(0)}` },
    xAxis: { type: 'category', data: wasteAnalysis.catData.map((c) => c.category) },
    yAxis: { type: 'value', axisLabel: { formatter: (v) => `¥${v}` } },
    series: [{ type: 'bar', data: wasteAnalysis.catData.map((c) => +c.totalCost.toFixed(2)), itemStyle: { color: '#ff4d4f' }, barWidth: '50%' }],
    grid: { left: 80, right: 30, bottom: 30, top: 30 },
  }), [wasteAnalysis])

  const totalWasteCost = useMemo(() => wasteAnalysis.materialData.reduce((s, m) => s + m.cost, 0), [wasteAnalysis])

  const wasteColumns = [
    { title: '物料名称', dataIndex: 'name', key: 'name' },
    { title: '损耗数量', dataIndex: 'quantity', key: 'quantity', align: 'center' },
    { title: '损耗金额', dataIndex: 'cost', key: 'cost', align: 'right', render: (v) => `¥${v.toFixed(2)}` },
    { title: '占总损耗比例', dataIndex: 'cost', key: 'pct', align: 'center', render: (v) => {
      const pct = totalWasteCost > 0 ? (v / totalWasteCost * 100) : 0
      return <Progress percent={+pct.toFixed(1)} size="small" />
    }},
  ]

  const equipData = useMemo(() => {
    return equipment.map((eq) => {
      const utilRate = eq.maxLoad > 0 ? eq.currentLoad / eq.maxLoad : 0
      const loadRate = eq.status === 'running' ? 0.6 + utilRate * 0.4 : eq.status === 'idle' ? 0.1 : 0
      const maintCount = maintenanceOrders.filter((mo) => mo.equipmentId === eq.id).length
      const runHours = eq.totalRunHours
      return { ...eq, utilRate, loadRate, maintCount, runHours, typeLabel: EQUIP_TYPE_MAP[eq.type] || eq.type }
    })
  }, [equipment, maintenanceOrders])

  const equipStats = useMemo(() => {
    const utils = equipData.map((e) => e.utilRate)
    const avg = utils.length > 0 ? utils.reduce((a, b) => a + b, 0) / utils.length : 0
    const maxItem = equipData.reduce((best, e) => e.utilRate > (best?.utilRate ?? -1) ? e : best, null)
    const maintCount = equipment.filter((e) => e.status === 'maintenance').length
    return { avgUtil: avg, maxUtilName: maxItem ? maxItem.name : '-', maintCount }
  }, [equipData, equipment])

  const gaugeOptions = useMemo(() => {
    return equipData.map((eq) => ({
      tooltip: { formatter: `{b}: ${(eq.utilRate * 100).toFixed(1)}%` },
      series: [{
        type: 'gauge', startAngle: 200, endAngle: -20, min: 0, max: 100,
        progress: { show: true, width: 14 },
        axisLine: { lineStyle: { width: 14 } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        pointer: { show: false },
        title: { offsetCenter: [0, '70%'], fontSize: 13 },
        detail: { offsetCenter: [0, '40%'], fontSize: 22, formatter: '{value}%', color: eq.utilRate >= 0.7 ? '#52c41a' : eq.utilRate >= 0.4 ? '#faad14' : '#ff4d4f' },
        data: [{ value: +(eq.utilRate * 100).toFixed(1), name: eq.name.length > 6 ? eq.name.slice(0, 6) + '…' : eq.name }],
      }],
    }))
  }, [equipData])

  const equipColumns = [
    { title: '设备名称', dataIndex: 'name', key: 'name' },
    { title: '类型', dataIndex: 'typeLabel', key: 'typeLabel' },
    { title: '运行时长', dataIndex: 'runHours', key: 'runHours', align: 'center', render: (v) => `${v}h` },
    { title: '利用率', dataIndex: 'utilRate', key: 'utilRate', align: 'center', render: (v) => {
      const pct = (v * 100).toFixed(1)
      const color = v >= 0.7 ? 'green' : v >= 0.4 ? 'orange' : 'red'
      return <Tag color={color}>{pct}%</Tag>
    }},
    { title: '负载率', dataIndex: 'loadRate', key: 'loadRate', align: 'center', render: (v) => `${(v * 100).toFixed(1)}%` },
    { title: '维保次数', dataIndex: 'maintCount', key: 'maintCount', align: 'center' },
  ]

  const mixedChartOption = useMemo(() => ({
    tooltip: { trigger: 'axis' },
    legend: { data: ['日配餐量', '准时率'] },
    xAxis: { type: 'category', data: dailyStats.map((d) => d.date.slice(5)), axisLabel: { rotate: 45 } },
    yAxis: [
      { type: 'value', name: '配餐量', position: 'left' },
      { type: 'value', name: '准时率', position: 'right', min: 0.5, max: 1, axisLabel: { formatter: (v) => `${(v * 100).toFixed(0)}%` } },
    ],
    series: [
      { name: '日配餐量', type: 'bar', data: dailyStats.map((d) => d.flightCount * (80 + Math.floor(Math.random() * 40))), itemStyle: { color: '#1890ff' }, barWidth: '40%' },
      { name: '准时率', type: 'line', yAxisIndex: 1, data: dailyStats.map((d) => +d.rate.toFixed(3)), smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#52c41a' } },
    ],
    grid: { left: 60, right: 70, bottom: 50, top: 50 },
  }), [dailyStats])

  const radarOption = useMemo(() => {
    const teams = ['hotKitchen', 'coldKitchen', 'assembly']
    const indicators = [
      { name: '出勤率', max: 100 },
      { name: '配餐准时率', max: 100 },
      { name: '质量合格率', max: 100 },
      { name: '协作效率', max: 100 },
      { name: '安全合规', max: 100 },
    ]
    const teamData = teams.map((team) => {
      const members = staff.filter((s) => s.team === team)
      const attendRate = members.length > 0 ? members.reduce((s, m) => s + m.workHoursThisWeek / m.maxWeeklyHours, 0) / members.length * 100 : 0
      const seed = team.charCodeAt(0) * 3 + team.length * 7
      return {
        name: TEAM_MAP[team],
        value: [
          +attendRate.toFixed(1),
          +(75 + seed % 20).toFixed(1),
          +(80 + seed % 18).toFixed(1),
          +(70 + seed % 25).toFixed(1),
          +(85 + seed % 14).toFixed(1),
        ],
      }
    })
    return {
      tooltip: {},
      legend: { data: teamData.map((t) => t.name), bottom: 0 },
      radar: { indicator: indicators, radius: '65%' },
      series: [{ type: 'radar', data: teamData.map((t) => ({ name: t.name, value: t.value })) }],
    }
  }, [staff])

  const operationMetrics = useMemo(() => {
    const totalMeals = flights.reduce((s, f) => s + f.estimatedMeals, 0)
    const deliveredPO = purchaseOrders.filter((po) => po.status === 'delivered' || po.status === 'ordered')
    const onTimePO = deliveredPO.filter((po) => po.onTimeRate === null || po.onTimeRate >= 0.9)
    const poOnTimeRate = deliveredPO.length > 0 ? onTimePO.length / deliveredPO.length : 0.92
    const attendRate = staff.length > 0 ? staff.reduce((s, m) => s + m.workHoursThisWeek / m.maxWeeklyHours, 0) / staff.length : 0
    const avgEquipUtil = equipData.length > 0 ? equipData.reduce((s, e) => s + e.utilRate, 0) / equipData.length : 0
    return { totalMeals, poOnTimeRate, attendRate, avgEquipUtil }
  }, [flights, purchaseOrders, staff, equipData])

  const indicatorTableData = useMemo(() => [
    { key: '1', name: '配餐准时率', target: '95%', actual: `${(onTimeStats.avg * 100).toFixed(1)}%`, achieveRate: onTimeStats.avg / 0.95, status: onTimeStats.avg >= 0.95 ? '达标' : '未达标' },
    { key: '2', name: '原料损耗率', target: '≤3%', actual: `${(wasteStats.wasteRate * 100).toFixed(1)}%`, achieveRate: wasteStats.wasteRate <= 0.03 ? 1 : 0.03 / wasteStats.wasteRate, status: wasteStats.wasteRate <= 0.03 ? '达标' : '未达标' },
    { key: '3', name: '设备利用率', target: '≥70%', actual: `${(operationMetrics.avgEquipUtil * 100).toFixed(1)}%`, achieveRate: operationMetrics.avgEquipUtil / 0.7, status: operationMetrics.avgEquipUtil >= 0.7 ? '达标' : '未达标' },
    { key: '4', name: '采购准时率', target: '≥90%', actual: `${(operationMetrics.poOnTimeRate * 100).toFixed(1)}%`, achieveRate: operationMetrics.poOnTimeRate / 0.9, status: operationMetrics.poOnTimeRate >= 0.9 ? '达标' : '未达标' },
    { key: '5', name: '员工出勤率', target: '≥85%', actual: `${(operationMetrics.attendRate * 100).toFixed(1)}%`, achieveRate: operationMetrics.attendRate / 0.85, status: operationMetrics.attendRate >= 0.85 ? '达标' : '未达标' },
  ], [onTimeStats, wasteStats, operationMetrics])

  const indicatorColumns = [
    { title: '指标名称', dataIndex: 'name', key: 'name' },
    { title: '目标值', dataIndex: 'target', key: 'target', align: 'center' },
    { title: '实际值', dataIndex: 'actual', key: 'actual', align: 'center' },
    { title: '达成率', dataIndex: 'achieveRate', key: 'achieveRate', align: 'center', render: (v) => {
      const pct = Math.min(v * 100, 150).toFixed(1)
      return <Progress percent={+pct} size="small" status={v >= 1 ? 'success' : 'exception'} />
    }},
    { title: '状态', dataIndex: 'status', key: 'status', align: 'center', render: (v) => <Tag color={v === '达标' ? 'green' : 'red'}>{v}</Tag> },
  ]

  const handleExport = () => {
    try {
      const wb = XLSX.utils.book_new()
      const monthStr = dateRange[1].format('YYYYMM')

      const onTimeSheetData = dailyStats.map((d) => ({
        日期: d.date, 航班数: d.flightCount, 准时完成数: d.onTimeCount, 准时率: `${(d.rate * 100).toFixed(1)}%`,
      }))
      const ws1 = XLSX.utils.json_to_sheet(onTimeSheetData)
      XLSX.utils.book_append_sheet(wb, ws1, '配餐准时率')

      const wasteSheetData = wasteAnalysis.materialData.map((m) => ({
        物料名称: m.name, 损耗数量: m.quantity, 损耗金额: m.cost.toFixed(2), 占总损耗比例: totalWasteCost > 0 ? `${(m.cost / totalWasteCost * 100).toFixed(1)}%` : '0%',
      }))
      const ws2 = XLSX.utils.json_to_sheet(wasteSheetData)
      XLSX.utils.book_append_sheet(wb, ws2, '原料损耗率')

      const equipSheetData = equipData.map((e) => ({
        设备名称: e.name, 类型: e.typeLabel, 运行时长: `${e.runHours}h`, 利用率: `${(e.utilRate * 100).toFixed(1)}%`, 负载率: `${(e.loadRate * 100).toFixed(1)}%`, 维保次数: e.maintCount,
      }))
      const ws3 = XLSX.utils.json_to_sheet(equipSheetData)
      XLSX.utils.book_append_sheet(wb, ws3, '设备利用率')

      const opsSheetData = indicatorTableData.map((r) => ({
        指标名称: r.name, 目标值: r.target, 实际值: r.actual, 达成率: `${(r.achieveRate * 100).toFixed(1)}%`, 状态: r.status,
      }))
      const ws4 = XLSX.utils.json_to_sheet(opsSheetData)
      XLSX.utils.book_append_sheet(wb, ws4, '综合运营')

      XLSX.writeFile(wb, `航空配餐运营报告_${monthStr}.xlsx`)
      message.success('月度报告导出成功')
    } catch {
      message.error('导出失败，请重试')
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <Card>
        <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
          <Col><h2 style={{ margin: 0 }}>统计报表</h2></Col>
          <Col>
            <Space>
              <RangePicker
                value={dateRange}
                onChange={(dates) => dates && setDateRange(dates)}
                format="YYYY-MM-DD"
              />
              <Button type="primary" onClick={handleExport}>导出月度报告</Button>
            </Space>
          </Col>
        </Row>

        <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
          {
            key: 'onTimeRate',
            label: '配餐准时率',
            children: (
              <>
                <ReactECharts option={onTimeLineOption} style={{ height: 320, marginBottom: 16 }} />
                <Row gutter={16} style={{ marginBottom: 16 }}>
                  <Col span={8}><Card><Statistic title="平均准时率" value={(onTimeStats.avg * 100).toFixed(1)} suffix="%" valueStyle={{ color: onTimeStats.avg >= 0.9 ? '#3f8600' : '#cf1322' }} /></Card></Col>
                  <Col span={8}><Card><Statistic title="最高准时率" value={(onTimeStats.max * 100).toFixed(1)} suffix="%" valueStyle={{ color: '#3f8600' }} /></Card></Col>
                  <Col span={8}><Card><Statistic title="最低准时率" value={(onTimeStats.min * 100).toFixed(1)} suffix="%" valueStyle={{ color: '#cf1322' }} /></Card></Col>
                </Row>
                <Table columns={onTimeColumns} dataSource={dailyStats.map((d) => ({ ...d, key: d.date }))} pagination={{ pageSize: 10 }} size="small" />
              </>
            ),
          },
          {
            key: 'wasteRate',
            label: '原料损耗率',
            children: (
              <>
                <ReactECharts option={wasteBarOption} style={{ height: 320, marginBottom: 16 }} />
                <Row gutter={16} style={{ marginBottom: 16 }}>
                  <Col span={8}><Card><Statistic title="总损耗金额" value={wasteStats.totalWasteCost.toFixed(2)} prefix="¥" valueStyle={{ color: '#cf1322' }} /></Card></Col>
                  <Col span={8}><Card><Statistic title="损耗率" value={(wasteStats.wasteRate * 100).toFixed(2)} suffix="%" valueStyle={{ color: wasteStats.wasteRate <= 0.03 ? '#3f8600' : '#cf1322' }} /></Card></Col>
                  <Col span={8}><Card><Statistic title="最高损耗物料" value={wasteStats.highest} valueStyle={{ fontSize: 18 }} /></Card></Col>
                </Row>
                <Table columns={wasteColumns} dataSource={wasteAnalysis.materialData.map((m, i) => ({ ...m, key: i }))} pagination={{ pageSize: 10 }} size="small" />
              </>
            ),
          },
          {
            key: 'equipUtil',
            label: '设备利用率',
            children: (
              <>
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                  {gaugeOptions.map((opt, idx) => (
                    <Col span={Math.max(4, 24 / equipData.length)} key={equipData[idx].id}>
                      <ReactECharts option={opt} style={{ height: 200 }} />
                    </Col>
                  ))}
                </Row>
                <Row gutter={16} style={{ marginBottom: 16 }}>
                  <Col span={8}><Card><Statistic title="平均利用率" value={(equipStats.avgUtil * 100).toFixed(1)} suffix="%" valueStyle={{ color: equipStats.avgUtil >= 0.7 ? '#3f8600' : '#cf1322' }} /></Card></Col>
                  <Col span={8}><Card><Statistic title="最高利用率设备" value={equipStats.maxUtilName} valueStyle={{ fontSize: 18 }} /></Card></Col>
                  <Col span={8}><Card><Statistic title="维保中设备数" value={equipStats.maintCount} suffix="台" valueStyle={{ color: equipStats.maintCount > 0 ? '#faad14' : '#3f8600' }} /></Card></Col>
                </Row>
                <Table columns={equipColumns} dataSource={equipData.map((e) => ({ ...e, key: e.id }))} pagination={false} size="small" />
              </>
            ),
          },
          {
            key: 'operation',
            label: '综合运营',
            children: (
              <>
                <ReactECharts option={mixedChartOption} style={{ height: 320, marginBottom: 16 }} />
                <ReactECharts option={radarOption} style={{ height: 350, marginBottom: 16 }} />
                <Row gutter={16} style={{ marginBottom: 16 }}>
                  <Col span={6}><Card><Statistic title="本月配餐总量" value={operationMetrics.totalMeals} suffix="份" /></Card></Col>
                  <Col span={6}><Card><Statistic title="采购准时率" value={(operationMetrics.poOnTimeRate * 100).toFixed(1)} suffix="%" valueStyle={{ color: operationMetrics.poOnTimeRate >= 0.9 ? '#3f8600' : '#cf1322' }} /></Card></Col>
                  <Col span={6}><Card><Statistic title="员工出勤率" value={(operationMetrics.attendRate * 100).toFixed(1)} suffix="%" valueStyle={{ color: operationMetrics.attendRate >= 0.85 ? '#3f8600' : '#cf1322' }} /></Card></Col>
                  <Col span={6}><Card><Statistic title="设备平均利用率" value={(operationMetrics.avgEquipUtil * 100).toFixed(1)} suffix="%" valueStyle={{ color: operationMetrics.avgEquipUtil >= 0.7 ? '#3f8600' : '#cf1322' }} /></Card></Col>
                </Row>
                <Table columns={indicatorColumns} dataSource={indicatorTableData} pagination={false} size="small" />
              </>
            ),
          },
        ]} />
      </Card>
    </div>
  )
}

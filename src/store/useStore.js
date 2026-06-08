import { create } from 'zustand'
import dayjs from 'dayjs'

let _idCounter = 1000
const genId = (prefix = '') => `${prefix}${++_idCounter}`
const fmtDate = (d) => dayjs(d).format('YYYY-MM-DD HH:mm')
const fmtDateShort = (d) => dayjs(d).format('YYYY-MM-DD')

const FLIGHT_STATUS = { scheduled: '已排班', boarding: '登机中', departed: '已起飞', cancelled: '已取消' }
const BATCH_STATUS = { normal: '正常', expiring: '即将过期', expired: '已过期', frozen: '已冷冻' }
const EQUIP_STATUS = { running: '运行中', idle: '空闲', maintenance: '维护中' }
const SKILL_LEVEL = { junior: '初级', intermediate: '中级', senior: '高级' }
const TEAM = { hotKitchen: '热厨', coldKitchen: '冷厨', assembly: '装配' }
const SHIFT = { morning: '早班', afternoon: '中班', night: '晚班' }
const APPROVAL_STATUS = { pending: '待审批', approved: '已通过', rejected: '已驳回' }
const PLAN_BATCH_STATUS = { draft: '草稿', pending_approval: '待审批', approved: '已批准', in_progress: '进行中', completed: '已完成' }
const PO_STATUS = { draft: '草稿', pending_approval: '待审批', approved: '已批准', ordered: '已下单', delivered: '已到货', partial_return: '部分退货' }
const MEAL_STATUS_MAP = {
  raw_requisitioned: '已领料', cooking: '烹饪中', rapid_cooling: '快速冷却',
  assembly: '装配中', awaiting_dispatch: '待出库', dispatched: '已出库'
}
const WASTE_REASON = { expired: '过期', damaged: '损坏', quality_issue: '质量问题' }
const MAINT_TYPE = { preventive: '预防性', repair: '维修' }
const MAINT_STATUS = { pending: '待处理', in_progress: '进行中', completed: '已完成' }

const now = dayjs()
const today = now.format('YYYY-MM-DD')

const INIT_FLIGHTS = [
  { id: 'F001', flightNo: 'CA1234', aircraftType: 'B737-800', mealStandard: '商务舱', departureTime: now.add(8, 'hour').format('YYYY-MM-DD HH:mm'), estimatedMeals: 120, route: '北京-上海', status: 'scheduled' },
  { id: 'F002', flightNo: 'MU5678', aircraftType: 'A320', mealStandard: '经济舱', departureTime: now.add(10, 'hour').format('YYYY-MM-DD HH:mm'), estimatedMeals: 200, route: '广州-成都', status: 'scheduled' },
  { id: 'F003', flightNo: 'CZ9012', aircraftType: 'B787', mealStandard: '头等舱', departureTime: now.add(6, 'hour').format('YYYY-MM-DD HH:mm'), estimatedMeals: 60, route: '上海-洛杉矶', status: 'boarding' },
  { id: 'F004', flightNo: 'HU3456', aircraftType: 'A350', mealStandard: '商务舱', departureTime: now.add(14, 'hour').format('YYYY-MM-DD HH:mm'), estimatedMeals: 150, route: '深圳-北京', status: 'scheduled' },
  { id: 'F005', flightNo: 'SC7890', aircraftType: 'B777', mealStandard: '经济舱', departureTime: now.add(20, 'hour').format('YYYY-MM-DD HH:mm'), estimatedMeals: 280, route: '成都-三亚', status: 'scheduled' },
  { id: 'F006', flightNo: 'CA2468', aircraftType: 'A330', mealStandard: '头等舱', departureTime: now.add(3, 'hour').format('YYYY-MM-DD HH:mm'), estimatedMeals: 45, route: '北京-东京', status: 'departed' },
]

const INIT_SUPPLIERS = [
  { id: 'S001', name: '华鲜食材供应链', contactPerson: '张经理', phone: '13800001111', onTimeRate: 0.95, qualityRate: 0.98, materials: ['I001', 'I002', 'I003', 'I004'] },
  { id: 'S002', name: '绿源农副产品公司', contactPerson: '李经理', phone: '13800002222', onTimeRate: 0.88, qualityRate: 0.92, materials: ['I005', 'I006', 'I007', 'I008'] },
  { id: 'S003', name: '鑫达包装材料厂', contactPerson: '王经理', phone: '13800003333', onTimeRate: 0.92, qualityRate: 0.96, materials: ['I013', 'I014', 'I015'] },
]

const INIT_INVENTORY = [
  { id: 'I001', name: '法式面包', category: 'bread', unit: '个', currentStock: 500, safetyStock: 100, unitPrice: 3.5, supplierId: 'S001', batches: [{ id: 'B001', batchNo: 'BR-20260601-01', quantity: 300, productionDate: '2026-06-06', expiryDate: '2026-06-08', status: 'expiring' }, { id: 'B002', batchNo: 'BR-20260603-01', quantity: 200, productionDate: '2026-06-04', expiryDate: '2026-06-06', status: 'expired' }] },
  { id: 'I002', name: '全麦吐司', category: 'bread', unit: '袋', currentStock: 200, safetyStock: 50, unitPrice: 8.0, supplierId: 'S001', batches: [{ id: 'B003', batchNo: 'BR-20260605-01', quantity: 200, productionDate: '2026-06-05', expiryDate: '2026-06-09', status: 'normal' }] },
  { id: 'I003', name: '鸡胸肉', category: 'meat', unit: 'kg', currentStock: 80, safetyStock: 30, unitPrice: 28.0, supplierId: 'S001', batches: [{ id: 'B004', batchNo: 'MT-20260606-01', quantity: 50, productionDate: '2026-06-06', expiryDate: '2026-06-09', status: 'normal' }, { id: 'B005', batchNo: 'MT-20260604-01', quantity: 30, productionDate: '2026-06-04', expiryDate: '2026-06-07', status: 'expiring' }] },
  { id: 'I004', name: '牛里脊', category: 'meat', unit: 'kg', currentStock: 40, safetyStock: 20, unitPrice: 65.0, supplierId: 'S001', batches: [{ id: 'B006', batchNo: 'MT-20260607-01', quantity: 40, productionDate: '2026-06-07', expiryDate: '2026-06-11', status: 'normal' }] },
  { id: 'I005', name: '三文鱼', category: 'meat', unit: 'kg', currentStock: 15, safetyStock: 25, unitPrice: 120.0, supplierId: 'S002', batches: [{ id: 'B007', batchNo: 'SF-20260607-01', quantity: 15, productionDate: '2026-06-07', expiryDate: '2026-06-09', status: 'normal' }] },
  { id: 'I006', name: '西兰花', category: 'vegetable', unit: 'kg', currentStock: 60, safetyStock: 20, unitPrice: 12.0, supplierId: 'S002', batches: [{ id: 'B008', batchNo: 'VG-20260607-01', quantity: 60, productionDate: '2026-06-07', expiryDate: '2026-06-10', status: 'normal' }] },
  { id: 'I007', name: '胡萝卜', category: 'vegetable', unit: 'kg', currentStock: 100, safetyStock: 30, unitPrice: 5.0, supplierId: 'S002', batches: [{ id: 'B009', batchNo: 'VG-20260605-01', quantity: 100, productionDate: '2026-06-05', expiryDate: '2026-06-12', status: 'normal' }] },
  { id: 'I008', name: '番茄', category: 'vegetable', unit: 'kg', currentStock: 45, safetyStock: 15, unitPrice: 8.5, supplierId: 'S002', batches: [{ id: 'B010', batchNo: 'VG-20260606-01', quantity: 45, productionDate: '2026-06-06', expiryDate: '2026-06-10', status: 'normal' }] },
  { id: 'I009', name: '黄油', category: 'dairy', unit: 'kg', currentStock: 25, safetyStock: 10, unitPrice: 45.0, supplierId: 'S001', batches: [{ id: 'B011', batchNo: 'DY-20260601-01', quantity: 25, productionDate: '2026-06-01', expiryDate: '2026-07-01', status: 'normal' }] },
  { id: 'I010', name: '芝士', category: 'dairy', unit: 'kg', currentStock: 18, safetyStock: 8, unitPrice: 55.0, supplierId: 'S001', batches: [{ id: 'B012', batchNo: 'DY-20260602-01', quantity: 18, productionDate: '2026-06-02', expiryDate: '2026-06-30', status: 'normal' }] },
  { id: 'I011', name: '黑胡椒', category: 'spice', unit: 'kg', currentStock: 5, safetyStock: 3, unitPrice: 80.0, supplierId: 'S001', batches: [{ id: 'B013', batchNo: 'SP-20260520-01', quantity: 5, productionDate: '2026-05-20', expiryDate: '2027-05-20', status: 'normal' }] },
  { id: 'I012', name: '海盐', category: 'spice', unit: 'kg', currentStock: 8, safetyStock: 3, unitPrice: 15.0, supplierId: 'S001', batches: [{ id: 'B014', batchNo: 'SP-20260525-01', quantity: 8, productionDate: '2026-05-25', expiryDate: '2027-05-25', status: 'normal' }] },
  { id: 'I013', name: '铝箔餐盒', category: 'packaging', unit: '个', currentStock: 2000, safetyStock: 500, unitPrice: 1.2, supplierId: 'S003', batches: [{ id: 'B015', batchNo: 'PK-20260601-01', quantity: 2000, productionDate: '2026-06-01', expiryDate: '2027-06-01', status: 'normal' }] },
  { id: 'I014', name: '保鲜膜', category: 'packaging', unit: '卷', currentStock: 50, safetyStock: 15, unitPrice: 25.0, supplierId: 'S003', batches: [{ id: 'B016', batchNo: 'PK-20260603-01', quantity: 50, productionDate: '2026-06-03', expiryDate: '2027-06-03', status: 'normal' }] },
  { id: 'I015', name: '一次性餐具套装', category: 'packaging', unit: '套', currentStock: 3000, safetyStock: 800, unitPrice: 0.8, supplierId: 'S003', batches: [{ id: 'B017', batchNo: 'PK-20260605-01', quantity: 3000, productionDate: '2026-06-05', expiryDate: '2027-06-05', status: 'normal' }] },
]

const INIT_EQUIPMENT = [
  { id: 'E001', name: '1号万能蒸烤箱', type: 'oven', status: 'running', maxLoad: 200, currentLoad: 120, totalRunHours: 3250, nextMaintenanceHours: 3500, spareParts: [{ name: '加热管', stock: 4, safetyStock: 2 }, { name: '温控器', stock: 1, safetyStock: 2 }] },
  { id: 'E002', name: '2号速冻柜', type: 'freezer', status: 'running', maxLoad: 500, currentLoad: 350, totalRunHours: 4100, nextMaintenanceHours: 4000, spareParts: [{ name: '压缩机', stock: 1, safetyStock: 1 }, { name: '密封条', stock: 3, safetyStock: 2 }] },
  { id: 'E003', name: '大容量和面机', type: 'mixer', status: 'idle', maxLoad: 100, currentLoad: 0, totalRunHours: 1800, nextMaintenanceHours: 2000, spareParts: [{ name: '搅拌桨', stock: 2, safetyStock: 1 }, { name: '皮带', stock: 1, safetyStock: 2 }] },
  { id: 'E004', name: '不锈钢操作台A', type: 'cuttingBoard', status: 'running', maxLoad: 50, currentLoad: 30, totalRunHours: 5000, nextMaintenanceHours: 5500, spareParts: [{ name: '刀具组', stock: 5, safetyStock: 3 }] },
  { id: 'E005', name: '蒸汽发生器', type: 'steamer', status: 'maintenance', maxLoad: 300, currentLoad: 0, totalRunHours: 3900, nextMaintenanceHours: 3800, spareParts: [{ name: '安全阀', stock: 1, safetyStock: 2 }, { name: '压力表', stock: 0, safetyStock: 1 }] },
]

const INIT_STAFF = [
  { id: 'ST001', name: '王建国', skillTags: ['西餐烹饪', '烘焙', '食品安全'], skillLevel: 'senior', team: 'hotKitchen', workHoursThisWeek: 42, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'morning' }, { date: dayjs(today).add(1, 'day').format('YYYY-MM-DD'), shift: 'morning' }] },
  { id: 'ST002', name: '李秀芳', skillTags: ['冷盘制作', '摆盘', '食品安全'], skillLevel: 'senior', team: 'coldKitchen', workHoursThisWeek: 38, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'afternoon' }] },
  { id: 'ST003', name: '张伟', skillTags: ['中餐烹饪', '蒸制', '食材管理'], skillLevel: 'intermediate', team: 'hotKitchen', workHoursThisWeek: 45, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'morning' }, { date: dayjs(today).add(1, 'day').format('YYYY-MM-DD'), shift: 'night' }] },
  { id: 'ST004', name: '陈小红', skillTags: ['餐食装配', '包装', '标签管理'], skillLevel: 'intermediate', team: 'assembly', workHoursThisWeek: 40, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'afternoon' }] },
  { id: 'ST005', name: '赵明', skillTags: ['烘焙', '面包制作', '食品安全'], skillLevel: 'junior', team: 'hotKitchen', workHoursThisWeek: 36, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'morning' }] },
  { id: 'ST006', name: '刘洋', skillTags: ['冷盘制作', '沙拉制作', '卫生管理'], skillLevel: 'junior', team: 'coldKitchen', workHoursThisWeek: 35, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'afternoon' }] },
  { id: 'ST007', name: '孙丽', skillTags: ['餐食装配', '质检', '出库管理'], skillLevel: 'intermediate', team: 'assembly', workHoursThisWeek: 44, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'morning' }] },
  { id: 'ST008', name: '周强', skillTags: ['西餐烹饪', '烧烤', '设备维护'], skillLevel: 'senior', team: 'hotKitchen', workHoursThisWeek: 46, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'night' }] },
  { id: 'ST009', name: '吴静', skillTags: ['甜点制作', '摆盘', '食品安全'], skillLevel: 'intermediate', team: 'coldKitchen', workHoursThisWeek: 32, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'morning' }] },
  { id: 'ST010', name: '郑涛', skillTags: ['餐食装配', '搬运', '库存管理'], skillLevel: 'junior', team: 'assembly', workHoursThisWeek: 30, maxWeeklyHours: 48, shifts: [{ date: today, shift: 'afternoon' }] },
]

const INIT_PRODUCTION_PLANS = [
  {
    id: 'PP001', date: today, flights: ['F001', 'F002'], status: 'approved', approvedBy: '调度主管-马主任', approvedAt: now.subtract(2, 'hour').format('YYYY-MM-DD HH:mm'),
    batches: [
      { id: 'PB001', flightIds: ['F001'], mealType: '商务正餐', quantity: 120, team: 'hotKitchen', status: 'in_progress', assemblyDeadline: now.add(4, 'hour').format('YYYY-MM-DD HH:mm'), steps: [{ name: '领料', status: 'completed', startTime: now.subtract(3, 'hour').format('YYYY-MM-DD HH:mm'), endTime: now.subtract(2.5, 'hour').format('YYYY-MM-DD HH:mm'), operatorId: 'ST003' }, { name: '烹饪', status: 'in_progress', startTime: now.subtract(2.5, 'hour').format('YYYY-MM-DD HH:mm'), endTime: null, operatorId: 'ST001' }] },
      { id: 'PB002', flightIds: ['F002'], mealType: '经济正餐', quantity: 200, team: 'hotKitchen', status: 'in_progress', assemblyDeadline: now.add(6, 'hour').format('YYYY-MM-DD HH:mm'), steps: [{ name: '领料', status: 'completed', startTime: now.subtract(2, 'hour').format('YYYY-MM-DD HH:mm'), endTime: now.subtract(1.5, 'hour').format('YYYY-MM-DD HH:mm'), operatorId: 'ST005' }, { name: '烹饪', status: 'in_progress', startTime: now.subtract(1.5, 'hour').format('YYYY-MM-DD HH:mm'), endTime: null, operatorId: 'ST003' }] },
    ],
  },
]

const INIT_APPROVALS = [
  { id: 'AP001', type: 'plan_adjustment', referenceId: 'PP001', requester: '调度员-小陈', requestTime: now.subtract(3, 'hour').format('YYYY-MM-DD HH:mm'), status: 'approved', approver: '调度主管-马主任', approveTime: now.subtract(2, 'hour').format('YYYY-MM-DD HH:mm'), reason: '航班时间调整，需提前完成配餐' },
  { id: 'AP002', type: 'procurement', referenceId: 'PO001', requester: '采购员-小林', requestTime: now.subtract(1, 'day').format('YYYY-MM-DD HH:mm'), status: 'pending', approver: null, approveTime: null, reason: '三文鱼库存低于安全库存' },
]

const INIT_PURCHASE_ORDERS = [
  { id: 'PO001', supplierId: 'S002', items: [{ materialId: 'I005', quantity: 30, unitPrice: 120.0 }], totalAmount: 3600, status: 'pending_approval', orderDate: now.subtract(1, 'day').format('YYYY-MM-DD'), expectedDelivery: now.add(2, 'day').format('YYYY-MM-DD'), actualDelivery: null, onTimeRate: null },
]

const INIT_MEAL_STATUS = [
  { id: 'MS001', batchId: 'PB001', flightId: 'F001', status: 'cooking', statusHistory: [{ status: 'raw_requisitioned', time: now.subtract(3, 'hour').format('YYYY-MM-DD HH:mm'), operatorId: 'ST003' }, { status: 'cooking', time: now.subtract(2.5, 'hour').format('YYYY-MM-DD HH:mm'), operatorId: 'ST001' }], createdAt: now.subtract(3, 'hour').format('YYYY-MM-DD HH:mm'), expiryAlertTime: now.add(1, 'hour').format('YYYY-MM-DD HH:mm'), isFrozen: false },
  { id: 'MS002', batchId: 'PB002', flightId: 'F002', status: 'cooking', statusHistory: [{ status: 'raw_requisitioned', time: now.subtract(2, 'hour').format('YYYY-MM-DD HH:mm'), operatorId: 'ST005' }, { status: 'cooking', time: now.subtract(1.5, 'hour').format('YYYY-MM-DD HH:mm'), operatorId: 'ST003' }], createdAt: now.subtract(2, 'hour').format('YYYY-MM-DD HH:mm'), expiryAlertTime: now.add(2, 'hour').format('YYYY-MM-DD HH:mm'), isFrozen: false },
]

const INIT_WASTE_RECORDS = [
  { id: 'WR001', batchId: 'B002', materialName: '法式面包', quantity: 200, unitCost: 3.5, reason: 'expired', recordTime: now.subtract(1, 'hour').format('YYYY-MM-DD HH:mm'), recorder: 'ST010' },
]

const INIT_MAINTENANCE_ORDERS = [
  { id: 'MO001', equipmentId: 'E005', type: 'preventive', description: '蒸汽发生器定期保养，更换安全阀和压力表', assignedTeam: '设备维修组', status: 'in_progress', sparePartsUsed: [{ name: '安全阀', quantity: 1 }], createdDate: now.subtract(2, 'day').format('YYYY-MM-DD'), completedDate: null },
]

const INIT_SHIFT_SWAP_REQUESTS = []

function makeCRUD(sliceName) {
  return {
    [`add${capitalize(sliceName)}`]: (item) =>
      set((s) => ({ [sliceName]: [...s[sliceName], { ...item, id: item.id || genId(sliceName[0].toUpperCase()) }] })),
    [`update${capitalize(sliceName)}`]: (id, updates) =>
      set((s) => ({ [sliceName]: s[sliceName].map((i) => (i.id === id ? { ...i, ...updates } : i)) })),
    [`remove${capitalize(sliceName)}`]: (id) =>
      set((s) => ({ [sliceName]: s[sliceName].filter((i) => i.id !== id) })),
  }
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const useStore = create((set, get) => ({
  flights: INIT_FLIGHTS,
  inventory: INIT_INVENTORY,
  equipment: INIT_EQUIPMENT,
  staff: INIT_STAFF,
  productionPlans: INIT_PRODUCTION_PLANS,
  approvals: INIT_APPROVALS,
  purchaseOrders: INIT_PURCHASE_ORDERS,
  suppliers: INIT_SUPPLIERS,
  mealStatus: INIT_MEAL_STATUS,
  wasteRecords: INIT_WASTE_RECORDS,
  maintenanceOrders: INIT_MAINTENANCE_ORDERS,
  shiftSwapRequests: INIT_SHIFT_SWAP_REQUESTS,

  ...makeCRUD('flights'),
  ...makeCRUD('inventory'),
  ...makeCRUD('equipment'),
  ...makeCRUD('staff'),
  ...makeCRUD('productionPlans'),
  ...makeCRUD('approvals'),
  ...makeCRUD('purchaseOrders'),
  ...makeCRUD('suppliers'),
  ...makeCRUD('mealStatus'),
  ...makeCRUD('wasteRecords'),
  ...makeCRUD('maintenanceOrders'),
  ...makeCRUD('shiftSwapRequests'),

  addInventoryBatch: (materialId, batch) =>
    set((s) => ({
      inventory: s.inventory.map((item) =>
        item.id === materialId ? { ...item, batches: [...item.batches, { ...batch, id: batch.id || genId('B') }] } : item
      ),
    })),
  updateInventoryBatch: (materialId, batchId, updates) =>
    set((s) => ({
      inventory: s.inventory.map((item) =>
        item.id === materialId
          ? { ...item, batches: item.batches.map((b) => (b.id === batchId ? { ...b, ...updates } : b)) }
          : item
      ),
    })),
  removeInventoryBatch: (materialId, batchId) =>
    set((s) => ({
      inventory: s.inventory.map((item) =>
        item.id === materialId ? { ...item, batches: item.batches.filter((b) => b.id !== batchId) } : item
      ),
    })),

  addProductionBatch: (planId, batch) =>
    set((s) => ({
      productionPlans: s.productionPlans.map((p) =>
        p.id === planId ? { ...p, batches: [...p.batches, { ...batch, id: batch.id || genId('PB') }] } : p
      ),
    })),
  updateProductionBatch: (planId, batchId, updates) =>
    set((s) => ({
      productionPlans: s.productionPlans.map((p) =>
        p.id === planId
          ? { ...p, batches: p.batches.map((b) => (b.id === batchId ? { ...b, ...updates } : b)) }
          : p
      ),
    })),
  removeProductionBatch: (planId, batchId) =>
    set((s) => ({
      productionPlans: s.productionPlans.map((p) =>
        p.id === planId ? { ...p, batches: p.batches.filter((b) => b.id !== batchId) } : p
      ),
    })),

  addProductionStep: (planId, batchId, step) =>
    set((s) => ({
      productionPlans: s.productionPlans.map((p) =>
        p.id === planId
          ? {
              ...p,
              batches: p.batches.map((b) =>
                b.id === batchId ? { ...b, steps: [...b.steps, { ...step }] } : b
              ),
            }
          : p
      ),
    })),
  updateProductionStep: (planId, batchId, stepIndex, updates) =>
    set((s) => ({
      productionPlans: s.productionPlans.map((p) =>
        p.id === planId
          ? {
              ...p,
              batches: p.batches.map((b) =>
                b.id === batchId
                  ? { ...b, steps: b.steps.map((st, i) => (i === stepIndex ? { ...st, ...updates } : st)) }
                  : b
              ),
            }
          : p
      ),
    })),

  addStaffShift: (staffId, shift) =>
    set((s) => ({
      staff: s.staff.map((st) =>
        st.id === staffId ? { ...st, shifts: [...st.shifts, shift] } : st
      ),
    })),
  removeStaffShift: (staffId, date) =>
    set((s) => ({
      staff: s.staff.map((st) =>
        st.id === staffId ? { ...st, shifts: st.shifts.filter((sh) => sh.date !== date) } : st
      ),
    })),

  addMealStatusHistory: (mealStatusId, statusEntry) =>
    set((s) => ({
      mealStatus: s.mealStatus.map((ms) =>
        ms.id === mealStatusId
          ? { ...ms, statusHistory: [...ms.statusHistory, statusEntry], status: statusEntry.status }
          : ms
      ),
    })),

  addEquipSparePart: (equipmentId, part) =>
    set((s) => ({
      equipment: s.equipment.map((e) =>
        e.id === equipmentId ? { ...e, spareParts: [...e.spareParts, part] } : e
      ),
    })),
  updateEquipSparePart: (equipmentId, partName, updates) =>
    set((s) => ({
      equipment: s.equipment.map((e) =>
        e.id === equipmentId
          ? { ...e, spareParts: e.spareParts.map((p) => (p.name === partName ? { ...p, ...updates } : p)) }
          : e
      ),
    })),

  getLowStockItems: () => {
    const { inventory } = get()
    return inventory.filter((item) => item.currentStock <= item.safetyStock)
  },

  getExpiringBatches: () => {
    const { inventory } = get()
    const alertTime = dayjs().add(4, 'hour')
    const result = []
    inventory.forEach((item) => {
      item.batches.forEach((batch) => {
        if (batch.status !== 'frozen' && batch.status !== 'expired') {
          const exp = dayjs(batch.expiryDate)
          if (exp.isBefore(alertTime) || exp.isSame(alertTime, 'hour')) {
            result.push({ ...batch, materialName: item.name, materialId: item.id, category: item.category })
          }
        }
      })
    })
    return result
  },

  getOverloadedEquipment: () => {
    const { equipment } = get()
    return equipment.filter((e) => e.currentLoad > e.maxLoad * 0.9)
  },

  getOvertimeStaff: () => {
    const { staff } = get()
    return staff.filter((s) => s.workHoursThisWeek >= s.maxWeeklyHours * 0.9)
  },

  autoGeneratePlan: (date, flightIds) => {
    const { inventory, equipment, staff, flights } = get()
    const selectedFlights = flights.filter((f) => flightIds.includes(f.id))
    const totalMeals = selectedFlights.reduce((sum, f) => sum + f.estimatedMeals, 0)

    const availableOvens = equipment.filter((e) => e.type === 'oven' && e.status !== 'maintenance')
    const availableFreezers = equipment.filter((e) => e.type === 'freezer' && e.status !== 'maintenance')
    if (availableOvens.length === 0) return null

    const hotKitchenStaff = staff.filter(
      (s) => s.team === 'hotKitchen' && s.workHoursThisWeek < s.maxWeeklyHours
    )
    const coldKitchenStaff = staff.filter(
      (s) => s.team === 'coldKitchen' && s.workHoursThisWeek < s.maxWeeklyHours
    )
    const assemblyStaff = staff.filter(
      (s) => s.team === 'assembly' && s.workHoursThisWeek < s.maxWeeklyHours
    )

    const hasSeniorCook = hotKitchenStaff.some((s) => s.skillLevel === 'senior')
    const hasFoodSafety = [...hotKitchenStaff, ...coldKitchenStaff].some((s) =>
      s.skillTags.includes('食品安全')
    )

    const lowStockItems = inventory.filter((i) => i.currentStock <= i.safetyStock)
    const warnings = []
    if (lowStockItems.length > 0) {
      warnings.push(`以下物料库存不足：${lowStockItems.map((i) => i.name).join('、')}`)
    }
    if (!hasSeniorCook) warnings.push('缺少高级厨师，建议调整排班')
    if (!hasFoodSafety) warnings.push('缺少食品安全专员，建议调整排班')

    const ovenCapacity = availableOvens.reduce((sum, e) => sum + (e.maxLoad - e.currentLoad), 0)
    const freezerCapacity = availableFreezers.reduce((sum, e) => sum + (e.maxLoad - e.currentLoad), 0)

    const batches = selectedFlights.map((f, idx) => {
      const mealType = f.mealStandard === '头等舱' ? '头等正餐' : f.mealStandard === '商务舱' ? '商务正餐' : '经济正餐'
      const team = idx % 2 === 0 ? 'hotKitchen' : 'coldKitchen'
      const departure = dayjs(f.departureTime)
      return {
        id: genId('PB'),
        flightIds: [f.id],
        mealType,
        quantity: f.estimatedMeals,
        team,
        status: 'draft',
        assemblyDeadline: departure.subtract(2, 'hour').format('YYYY-MM-DD HH:mm'),
        steps: [
          { name: '领料', status: 'draft', startTime: null, endTime: null, operatorId: null },
          { name: '烹饪', status: 'draft', startTime: null, endTime: null, operatorId: null },
          { name: '快速冷却', status: 'draft', startTime: null, endTime: null, operatorId: null },
          { name: '装配', status: 'draft', startTime: null, endTime: null, operatorId: null },
          { name: '待出库', status: 'draft', startTime: null, endTime: null, operatorId: null },
        ],
      }
    })

    const plan = {
      id: genId('PP'),
      date,
      flights: flightIds,
      batches,
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      _meta: { totalMeals, ovenCapacity, freezerCapacity, warnings, hotKitchenAvailable: hotKitchenStaff.length, coldKitchenAvailable: coldKitchenStaff.length, assemblyAvailable: assemblyStaff.length },
    }

    set((s) => ({ productionPlans: [...s.productionPlans, plan] }))
    return plan
  },

  autoGeneratePurchaseOrders: () => {
    const { inventory, suppliers, purchaseOrders } = get()
    const newOrders = []

    inventory.forEach((item) => {
      if (item.currentStock <= item.safetyStock) {
        const supplier = suppliers.find((s) => s.id === item.supplierId)
        if (!supplier) return

        const existingPending = purchaseOrders.some(
          (po) =>
            po.supplierId === item.supplierId &&
            po.items.some((it) => it.materialId === item.id) &&
            ['draft', 'pending_approval', 'approved', 'ordered'].includes(po.status)
        )
        if (existingPending) return

        const orderQty = Math.max(item.safetyStock * 3 - item.currentStock, item.safetyStock)
        const totalAmount = orderQty * item.unitPrice

        newOrders.push({
          id: genId('PO'),
          supplierId: item.supplierId,
          items: [{ materialId: item.id, quantity: orderQty, unitPrice: item.unitPrice }],
          totalAmount: Math.round(totalAmount * 100) / 100,
          status: 'draft',
          orderDate: fmtDateShort(new Date()),
          expectedDelivery: dayjs().add(supplier.onTimeRate >= 0.9 ? 1 : 2, 'day').format('YYYY-MM-DD'),
          actualDelivery: null,
          onTimeRate: null,
        })
      }
    })

    if (newOrders.length > 0) {
      set((s) => ({ purchaseOrders: [...s.purchaseOrders, ...newOrders] }))
    }
    return newOrders
  },

  autoGenerateShifts: (date) => {
    const { staff } = get()
    const shifts = SHIFT
    const shiftKeys = Object.keys(shifts)
    const updated = staff.map((s) => {
      if (s.workHoursThisWeek >= s.maxWeeklyHours) return s
      const existingShift = s.shifts.find((sh) => sh.date === date)
      if (existingShift) return s

      const assignedShift = shiftKeys[s.id.charCodeAt(s.id.length - 1) % shiftKeys.length]
      return {
        ...s,
        shifts: [...s.shifts, { date, shift: assignedShift }],
        workHoursThisWeek: s.workHoursThisWeek + 8,
      }
    })
    set({ staff: updated })
    return updated
  },

  checkExpiryAlerts: () => {
    const { inventory } = get()
    const alertTime = dayjs().add(4, 'hour')
    const alerts = []
    const updatedInventory = inventory.map((item) => {
      const updatedBatches = item.batches.map((batch) => {
        if (batch.status === 'frozen' || batch.status === 'expired') return batch
        const exp = dayjs(batch.expiryDate)
        if (exp.isBefore(dayjs())) {
          alerts.push({ materialId: item.id, materialName: item.name, batchId: batch.id, batchNo: batch.batchNo, type: 'expired' })
          return { ...batch, status: 'expired' }
        }
        if (exp.isBefore(alertTime)) {
          alerts.push({ materialId: item.id, materialName: item.name, batchId: batch.id, batchNo: batch.batchNo, type: 'expiring' })
          return { ...batch, status: 'frozen' }
        }
        return batch
      })
      return { ...item, batches: updatedBatches }
    })
    set({ inventory: updatedInventory })
    return alerts
  },

  generateMaintenanceOrders: () => {
    const { equipment, maintenanceOrders } = get()
    const newOrders = []

    equipment.forEach((eq) => {
      if (eq.totalRunHours >= eq.nextMaintenanceHours) {
        const existing = maintenanceOrders.some(
          (mo) => mo.equipmentId === eq.id && mo.status !== 'completed'
        )
        if (existing) return

        const lowParts = eq.spareParts.filter((p) => p.stock < p.safetyStock)
        newOrders.push({
          id: genId('MO'),
          equipmentId: eq.id,
          type: 'preventive',
          description: `${eq.name}已运行${eq.totalRunHours}小时，超过保养周期${eq.nextMaintenanceHours}小时，需进行预防性维护。${lowParts.length > 0 ? `缺少备件：${lowParts.map((p) => p.name).join('、')}` : ''}`,
          assignedTeam: '设备维修组',
          status: 'pending',
          sparePartsUsed: [],
          createdDate: fmtDateShort(new Date()),
          completedDate: null,
        })
      }

      eq.spareParts.forEach((part) => {
        if (part.stock < part.safetyStock) {
          const existingPartOrder = maintenanceOrders.some(
            (mo) => mo.equipmentId === eq.id && mo.description.includes(part.name) && mo.status !== 'completed'
          )
          if (!existingPartOrder) {
            newOrders.push({
              id: genId('MO'),
              equipmentId: eq.id,
              type: 'repair',
              description: `${eq.name}备件"${part.name}"库存不足（当前${part.stock}，安全库存${part.safetyStock}），需补充`,
              assignedTeam: '设备维修组',
              status: 'pending',
              sparePartsUsed: [],
              createdDate: fmtDateShort(new Date()),
              completedDate: null,
            })
          }
        }
      })
    })

    if (newOrders.length > 0) {
      set((s) => ({ maintenanceOrders: [...s.maintenanceOrders, ...newOrders] }))
    }
    return newOrders
  },
}))

export default useStore
export { genId, fmtDate, fmtDateShort, FLIGHT_STATUS, BATCH_STATUS, EQUIP_STATUS, SKILL_LEVEL, TEAM, SHIFT, APPROVAL_STATUS, PLAN_BATCH_STATUS, PO_STATUS, MEAL_STATUS_MAP, WASTE_REASON, MAINT_TYPE, MAINT_STATUS }

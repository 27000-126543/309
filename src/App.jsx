import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import FlightManagement from './pages/FlightManagement'
import InventoryManagement from './pages/InventoryManagement'
import ProductionPlanning from './pages/ProductionPlanning'
import ApprovalWorkflow from './pages/ApprovalWorkflow'
import Procurement from './pages/Procurement'
import ProductionStatus from './pages/ProductionStatus'
import EquipmentMaintenance from './pages/EquipmentMaintenance'
import PersonnelScheduling from './pages/PersonnelScheduling'
import WasteManagement from './pages/WasteManagement'
import StatisticsReports from './pages/StatisticsReports'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="flights" element={<FlightManagement />} />
          <Route path="inventory" element={<InventoryManagement />} />
          <Route path="production" element={<ProductionPlanning />} />
          <Route path="approval" element={<ApprovalWorkflow />} />
          <Route path="procurement" element={<Procurement />} />
          <Route path="tracking" element={<ProductionStatus />} />
          <Route path="equipment" element={<EquipmentMaintenance />} />
          <Route path="personnel" element={<PersonnelScheduling />} />
          <Route path="waste" element={<WasteManagement />} />
          <Route path="statistics" element={<StatisticsReports />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'

const reportTypes = ['Sales', 'Inventory', 'Purchase Orders', 'Production', 'Disposal', 'Best Sellers', 'VAT', 'Discounts']

export default function Reports() {
  const [activeReport, setActiveReport] = useState('Sales')
  const [dateRange, setDateRange] = useState({ from: '', to: '' })

  const { data: reportData } = useQuery({
    queryKey: ['reports', activeReport, dateRange],
    queryFn: () => api.get('/reports', { params: { type: activeReport, ...dateRange } }).then(r => r.data),
    enabled: false, // Manual trigger
  })

  const handleExport = (format) => {
    window.open(`/api/reports/export?type=${activeReport}&format=${format}&from=${dateRange.from}&to=${dateRange.to}`)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports</h1>

      <div className="flex gap-2 flex-wrap">
        {reportTypes.map(type => (
          <button key={type} onClick={() => setActiveReport(type)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${activeReport === type ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
            {type}
          </button>
        ))}
      </div>

      <div className="glass-card">
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1">
            <label className="text-sm font-medium">From</label>
            <input type="date" value={dateRange.from} onChange={e => setDateRange(d => ({ ...d, from: e.target.value }))} className="input-field mt-1" />
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium">To</label>
            <input type="date" value={dateRange.to} onChange={e => setDateRange(d => ({ ...d, to: e.target.value }))} className="input-field mt-1" />
          </div>
          <div className="flex gap-2">
            <button onClick={() => handleExport('pdf')} className="btn-primary">📄 PDF</button>
            <button onClick={() => handleExport('excel')} className="btn-secondary">📊 Excel</button>
            <button onClick={() => window.print()} className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">🖨️ Print</button>
          </div>
        </div>
      </div>

      {/* Report Preview */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
        <h3 className="font-bold text-lg mb-4">{activeReport} Report</h3>
        {activeReport === 'Sales' && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Orders</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Revenue</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">VAT</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Net</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { date: 'Jul 26', orders: 45, revenue: 15200, vat: 1824, net: 13376 },
                  { date: 'Jul 25', orders: 52, revenue: 17800, vat: 2136, net: 15664 },
                  { date: 'Jul 24', orders: 38, revenue: 12600, vat: 1512, net: 11088 },
                ].map((row, i) => (
                  <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                    <td className="px-4 py-3">{row.date}</td>
                    <td className="px-4 py-3">{row.orders}</td>
                    <td className="px-4 py-3 font-medium">{formatCurrency(row.revenue)}</td>
                    <td className="px-4 py-3 text-gray-500">{formatCurrency(row.vat)}</td>
                    <td className="px-4 py-3 font-bold text-green-600">{formatCurrency(row.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {activeReport === 'Best Sellers' && (
          <div className="space-y-3">
            {[
              { name: 'Caramel Latte', sold: 156, revenue: 25740 },
              { name: 'Iced Americano', sold: 132, revenue: 17820 },
              { name: 'Matcha Frappe', sold: 98, revenue: 18130 },
              { name: 'Milk Tea', sold: 87, revenue: 10440 },
              { name: 'Croissant', sold: 75, revenue: 7125 },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-primary">#{i + 1}</span>
                  <span className="font-medium">{item.name}</span>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatCurrency(item.revenue)}</p>
                  <p className="text-xs text-gray-500">{item.sold} sold</p>
                </div>
              </div>
            ))}
          </div>
        )}
        {!['Sales', 'Best Sellers'].includes(activeReport) && (
          <p className="text-gray-500 text-center py-8">Select a date range and generate the {activeReport} report.</p>
        )}
      </motion.div>
    </div>
  )
}

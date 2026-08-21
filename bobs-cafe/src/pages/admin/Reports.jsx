import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import api from '../../utils/api'
import { formatCurrency, formatDate } from '../../utils/helpers'

const reportTypes = ['Sales', 'Inventory', 'Purchase Orders', 'Production', 'Disposal', 'Best Sellers', 'VAT', 'Discounts']
const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#8b5cf6']

export default function Reports() {
  const [activeReport, setActiveReport] = useState('Sales')
  const getLocalDate = (date) => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const [dateRange, setDateRange] = useState({
    from: getLocalDate(new Date(new Date().setDate(new Date().getDate() - 1))),
    to: getLocalDate(new Date())
  })

  const { data: reportData, isLoading } = useQuery({
    queryKey: ['reports', activeReport, dateRange],
    queryFn: () => api.get('/reports', { params: { type: activeReport, ...dateRange } }).then(r => r.data),
  })

  const summary = reportData?.summary || {}
  const data = reportData?.data || []

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports</h1>

      {/* Report Type Tabs */}
      <div className="flex gap-2 flex-wrap">
        {reportTypes.map(type => (
          <button key={type} onClick={() => setActiveReport(type)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${activeReport === type ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
            {type}
          </button>
        ))}
      </div>

      {/* Date Range */}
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
          <button onClick={() => window.print()} className="px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-sm font-medium">🖨️ Print</button>
        </div>
      </div>

      {isLoading ? (
        <div className="glass-card text-center py-12">
          <p className="text-gray-400">Loading report...</p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {/* SALES REPORT */}
          {activeReport === 'Sales' && (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <SummaryCard label="Total Revenue" value={formatCurrency(summary.total_revenue || 0)} color="text-blue-600" />
                <SummaryCard label="Total Orders" value={summary.total_orders || 0} color="text-purple-600" />
                <SummaryCard label="VAT (12%)" value={formatCurrency(summary.total_vat || 0)} color="text-orange-600" />
                <SummaryCard label="Ingredient Cost" value={formatCurrency(summary.total_cost || 0)} color="text-red-600" />
                <SummaryCard label="Net Profit" value={formatCurrency(summary.total_profit || 0)} color="text-green-600" />
              </div>

              {/* Revenue & Profit Chart */}
              <div className="glass-card">
                <h3 className="font-bold mb-4">Revenue & Profit Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={[...data].reverse()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" tickFormatter={v => new Date(v).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} fontSize={12} />
                    <YAxis fontSize={12} tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v) => formatCurrency(v)} labelFormatter={v => formatDate(v)} />
                    <Legend />
                    <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} strokeWidth={2} />
                    <Area type="monotone" dataKey="profit" name="Profit" stroke="#22c55e" fill="#22c55e" fillOpacity={0.1} strokeWidth={2} />
                    <Area type="monotone" dataKey="cost" name="Cost" stroke="#ef4444" fill="#ef4444" fillOpacity={0.05} strokeWidth={1.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Sales Table */}
              <div className="glass-card !p-0 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Orders</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Revenue</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">VAT</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Cost</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="px-4 py-3 text-sm">{formatDate(row.date)}</td>
                        <td className="px-4 py-3 text-sm">{row.orders}</td>
                        <td className="px-4 py-3 text-sm font-medium">{formatCurrency(row.revenue)}</td>
                        <td className="px-4 py-3 text-sm text-orange-500">{formatCurrency(row.vat)}</td>
                        <td className="px-4 py-3 text-sm text-red-500">{formatCurrency(row.cost)}</td>
                        <td className={`px-4 py-3 text-sm font-bold ${row.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(row.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* INVENTORY REPORT */}
          {activeReport === 'Inventory' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SummaryCard label="Total Items" value={summary.total_items || 0} color="text-blue-600" />
                <SummaryCard label="Total Inventory Value" value={formatCurrency(summary.total_value || 0)} color="text-green-600" />
                <SummaryCard label="Low Stock Items" value={summary.low_stock || 0} color="text-red-600" />
              </div>
              <div className="glass-card !p-0 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Name</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Quantity</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Unit</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Min Stock</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Cost/Unit</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Total Value</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="px-4 py-3 text-sm font-medium">{row.name}</td>
                        <td className="px-4 py-3 text-sm">{row.quantity}</td>
                        <td className="px-4 py-3 text-sm text-gray-500">{row.unit}</td>
                        <td className="px-4 py-3 text-sm">{row.min_stock}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(row.cost)}</td>
                        <td className="px-4 py-3 text-sm font-medium">{formatCurrency(row.total_value)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${parseFloat(row.quantity) < parseFloat(row.min_stock) ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                            {parseFloat(row.quantity) < parseFloat(row.min_stock) ? 'Low' : 'OK'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* PURCHASE ORDERS REPORT */}
          {activeReport === 'Purchase Orders' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SummaryCard label="Total Spent" value={formatCurrency(summary.total_spent || 0)} color="text-red-600" />
                <SummaryCard label="Total Orders" value={summary.total_orders || 0} color="text-blue-600" />
              </div>
              <div className="glass-card !p-0 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Supplier</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Total</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="px-4 py-3 text-sm">{formatDate(row.created_at)}</td>
                        <td className="px-4 py-3 text-sm font-medium">{row.supplier}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(row.total)}</td>
                        <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${row.status === 'delivered' ? 'bg-green-100 text-green-600' : row.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'}`}>{row.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* PRODUCTION REPORT */}
          {activeReport === 'Production' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SummaryCard label="Total Produced" value={summary.total_produced || 0} color="text-green-600" />
                <SummaryCard label="Total Batches" value={summary.total_batches || 0} color="text-blue-600" />
              </div>
              {data.length > 0 && (
                <div className="glass-card">
                  <h3 className="font-bold mb-4">Production by Product</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={data.reduce((acc, r) => {
                      const existing = acc.find(a => a.product === r.product)
                      if (existing) { existing.total_produced += parseInt(r.total_produced) }
                      else { acc.push({ product: r.product, total_produced: parseInt(r.total_produced) }) }
                      return acc
                    }, [])}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="product" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="total_produced" name="Produced" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="glass-card !p-0 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Product</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Qty Produced</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Batches</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="px-4 py-3 text-sm">{formatDate(row.date)}</td>
                        <td className="px-4 py-3 text-sm font-medium">{row.product}</td>
                        <td className="px-4 py-3 text-sm">{row.total_produced}</td>
                        <td className="px-4 py-3 text-sm">{row.batches}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* DISPOSAL REPORT */}
          {activeReport === 'Disposal' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SummaryCard label="Total Loss" value={formatCurrency(summary.total_loss || 0)} color="text-red-600" />
                <SummaryCard label="Total Disposals" value={summary.total_disposals || 0} color="text-orange-600" />
              </div>
              <div className="glass-card !p-0 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Ingredient</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Qty</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Reason</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Loss</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="px-4 py-3 text-sm">{formatDate(row.date)}</td>
                        <td className="px-4 py-3 text-sm font-medium">{row.ingredient}</td>
                        <td className="px-4 py-3 text-sm">{row.quantity} {row.unit}</td>
                        <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600">{row.reason}</span></td>
                        <td className="px-4 py-3 text-sm font-medium text-red-600">{formatCurrency(row.loss)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* BEST SELLERS REPORT */}
          {activeReport === 'Best Sellers' && (
            <>
              {data.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="glass-card">
                    <h3 className="font-bold mb-4">Top Products by Sales</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={data.slice(0, 10)} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis type="number" fontSize={12} />
                        <YAxis type="category" dataKey="name" fontSize={11} width={100} />
                        <Tooltip formatter={(v) => v + ' sold'} />
                        <Bar dataKey="sold" name="Qty Sold" fill="#6366f1" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="glass-card">
                    <h3 className="font-bold mb-4">Revenue Share</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie data={data.slice(0, 6)} dataKey="revenue" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                          {data.slice(0, 6).map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v) => formatCurrency(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
              <div className="glass-card space-y-2">
                {data.map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">#{i + 1}</span>
                      <div>
                        <span className="font-medium text-sm">{item.name}</span>
                        <p className="text-xs text-gray-400">{item.sold} sold</p>
                      </div>
                    </div>
                    <span className="font-bold text-sm text-primary">{formatCurrency(item.revenue)}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* VAT REPORT */}
          {activeReport === 'VAT' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SummaryCard label="Gross Sales" value={formatCurrency(summary.total_gross || 0)} color="text-blue-600" />
                <SummaryCard label="Total VAT (12%)" value={formatCurrency(summary.total_vat || 0)} color="text-orange-600" />
                <SummaryCard label="Net Sales" value={formatCurrency(summary.total_net || 0)} color="text-green-600" />
              </div>
              {data.length > 0 && (
                <div className="glass-card">
                  <h3 className="font-bold mb-4">VAT Collection Trend</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={[...data].reverse()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" tickFormatter={v => new Date(v).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} fontSize={12} />
                      <YAxis fontSize={12} tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v) => formatCurrency(v)} labelFormatter={v => formatDate(v)} />
                      <Legend />
                      <Bar dataKey="net_sales" name="Net Sales" fill="#22c55e" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="vat_amount" name="VAT" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="glass-card !p-0 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Transactions</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Gross Sales</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">VAT (12%)</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Net Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="px-4 py-3 text-sm">{formatDate(row.date)}</td>
                        <td className="px-4 py-3 text-sm">{row.transactions}</td>
                        <td className="px-4 py-3 text-sm font-medium">{formatCurrency(row.gross_sales)}</td>
                        <td className="px-4 py-3 text-sm text-orange-500">{formatCurrency(row.vat_amount)}</td>
                        <td className="px-4 py-3 text-sm font-bold text-green-600">{formatCurrency(row.net_sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* DISCOUNTS REPORT */}
          {activeReport === 'Discounts' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SummaryCard label="Total Discounts Given" value={formatCurrency(summary.total_discount || 0)} color="text-orange-600" />
                <SummaryCard label="Discounted Orders" value={summary.total_discounted_orders || 0} color="text-blue-600" />
              </div>
              <div className="glass-card !p-0 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Date</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Orders</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Avg Discount %</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">Total Discount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row, i) => (
                      <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="px-4 py-3 text-sm">{formatDate(row.date)}</td>
                        <td className="px-4 py-3 text-sm">{row.orders_with_discount}</td>
                        <td className="px-4 py-3 text-sm">{parseFloat(row.avg_discount_pct).toFixed(1)}%</td>
                        <td className="px-4 py-3 text-sm font-medium text-orange-600">{formatCurrency(row.total_discount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Empty state */}
          {data.length === 0 && !isLoading && (
            <div className="glass-card text-center py-12">
              <p className="text-4xl mb-3">📭</p>
              <p className="text-gray-500 font-medium">No data for this period</p>
              <p className="text-xs text-gray-400 mt-1">Try adjusting the date range</p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}

function SummaryCard({ label, value, color }) {
  return (
    <div className="glass-card text-center">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'
import { SkeletonStats } from '../../components/ui/Skeleton'

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6']

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/dashboard/stats').then(r => r.data),
  })

  const { data: salesChart } = useQuery({
    queryKey: ['sales-chart'],
    queryFn: () => api.get('/dashboard/sales-chart').then(r => r.data),
  })

  const { data: topProducts } = useQuery({
    queryKey: ['top-products'],
    queryFn: () => api.get('/dashboard/top-products').then(r => r.data),
  })

  if (isLoading) return <SkeletonStats />

  const statsData = stats || {}

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's Sales" value={formatCurrency(statsData.daily_sales || 0)} icon="💰" color="bg-blue-500" />
        <StatCard label="Today's Orders" value={statsData.total_orders || 0} icon="🛒" color="bg-purple-500" />
        <StatCard label="Today's Profit" value={formatCurrency(statsData.daily_profit || 0)} icon="📈" color="bg-green-500" />
        <StatCard label="Pending Payments" value={statsData.pending_payments || 0} icon="⏳" color="bg-orange-500" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Weekly Sales" value={formatCurrency(statsData.weekly_sales || 0)} icon="📊" color="bg-indigo-500" />
        <StatCard label="Monthly Sales" value={formatCurrency(statsData.monthly_sales || 0)} icon="📅" color="bg-teal-500" />
        <StatCard label="Today's Cost" value={formatCurrency(statsData.daily_cost || 0)} icon="📦" color="bg-red-500" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
          <h3 className="font-bold mb-4">Sales (Last 7 Days)</h3>
          {(salesChart && salesChart.length > 0) ? (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={salesChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Area type="monotone" dataKey="sales" name="Sales" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-gray-400">No sales data yet</div>
          )}
        </motion.div>

        {/* Top Products Pie */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card">
          <h3 className="font-bold mb-4">Top Products (30 Days)</h3>
          {(topProducts && topProducts.length > 0) ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={topProducts} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} innerRadius={40} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                  {topProducts.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, name) => [`${v} sold`, name]} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-gray-400">No product data yet</div>
          )}
        </motion.div>

        {/* Revenue Bar Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card lg:col-span-2">
          <h3 className="font-bold mb-4">Daily Orders & Revenue</h3>
          {(salesChart && salesChart.length > 0) ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={salesChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
                <YAxis yAxisId="left" stroke="#9ca3af" fontSize={12} tickFormatter={v => `₱${(v/1000).toFixed(0)}k`} />
                <YAxis yAxisId="right" orientation="right" stroke="#9ca3af" fontSize={12} />
                <Tooltip formatter={(v, name) => name === 'Orders' ? v : formatCurrency(v)} />
                <Legend />
                <Bar yAxisId="left" dataKey="sales" name="Revenue" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="orders" name="Orders" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-gray-400">No data yet</div>
          )}
        </motion.div>
      </div>

      {/* Low Stock Warning */}
      {statsData.low_stock && statsData.low_stock.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card">
          <h3 className="font-bold mb-4 text-red-500">⚠️ Low Stock Warning</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {statsData.low_stock.map(item => (
              <div key={item.name} className="flex items-center justify-between p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900">
                <div>
                  <span className="text-sm font-medium">{item.name}</span>
                  <p className="text-xs text-gray-500">Min: {item.min_stock} {item.unit}</p>
                </div>
                <span className="text-sm text-red-500 font-bold">{item.quantity} {item.unit}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Top Products List */}
      {topProducts && topProducts.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card">
          <h3 className="font-bold mb-4">🏆 Best Sellers (30 Days)</h3>
          <div className="space-y-2">
            {topProducts.map((item, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">#{i + 1}</span>
                  <span className="font-medium text-sm">{item.name}</span>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm text-primary">{formatCurrency(item.revenue)}</p>
                  <p className="text-xs text-gray-400">{item.value} sold</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}

function StatCard({ label, value, icon, color }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center text-white text-xl shadow-lg`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-lg font-bold">{value}</p>
      </div>
    </motion.div>
  )
}

import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'
import StatsCard from '../../components/ui/StatsCard'
import { SkeletonStats } from '../../components/ui/Skeleton'

const COLORS = ['#D46D25', '#FF9D4D', '#FFBF00', '#ECB65F', '#E68457']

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

  const statsData = stats || {
    daily_sales: 12500,
    weekly_sales: 87500,
    monthly_sales: 350000,
    total_orders: 156,
    revenue: 450000,
    products_sold: 523,
  }

  const defaultSalesChart = [
    { name: 'Mon', sales: 4500 },
    { name: 'Tue', sales: 5200 },
    { name: 'Wed', sales: 4800 },
    { name: 'Thu', sales: 6100 },
    { name: 'Fri', sales: 7200 },
    { name: 'Sat', sales: 8500 },
    { name: 'Sun', sales: 6800 },
  ]

  const defaultTopProducts = [
    { name: 'Caramel Latte', value: 45 },
    { name: 'Iced Americano', value: 38 },
    { name: 'Matcha Frappe', value: 32 },
    { name: 'Milk Tea', value: 28 },
    { name: 'Croissant', value: 25 },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatsCard title="Daily Sales" value={formatCurrency(statsData.daily_sales)} icon={<span>💰</span>} trend={12} color="primary" />
        <StatsCard title="Weekly Sales" value={formatCurrency(statsData.weekly_sales)} icon={<span>📊</span>} trend={8} color="accent" />
        <StatsCard title="Monthly Sales" value={formatCurrency(statsData.monthly_sales)} icon={<span>📈</span>} trend={15} color="green" />
        <StatsCard title="Total Orders" value={statsData.total_orders} icon={<span>🛒</span>} trend={5} color="blue" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
          <h3 className="font-bold mb-4">Weekly Sales</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={salesChart || defaultSalesChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip />
              <Line type="monotone" dataKey="sales" stroke="#D46D25" strokeWidth={3} dot={{ fill: '#D46D25' }} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card">
          <h3 className="font-bold mb-4">Top Products</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={topProducts || defaultTopProducts} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {(topProducts || defaultTopProducts).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card lg:col-span-2">
          <h3 className="font-bold mb-4">Revenue Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={salesChart || defaultSalesChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip />
              <Bar dataKey="sales" fill="#D46D25" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Low Stock Warning */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card">
        <h3 className="font-bold mb-4 text-red-500">⚠️ Low Stock Warning</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { name: 'Coffee Beans', qty: 2, unit: 'kg' },
            { name: 'Milk', qty: 5, unit: 'liters' },
            { name: 'Sugar', qty: 3, unit: 'kg' },
          ].map(item => (
            <div key={item.name} className="flex items-center justify-between p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900">
              <span className="text-sm font-medium">{item.name}</span>
              <span className="text-sm text-red-500 font-bold">{item.qty} {item.unit}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}

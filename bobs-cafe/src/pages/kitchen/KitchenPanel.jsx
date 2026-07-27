import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import api from '../../utils/api'
import { useTheme } from '../../context/ThemeContext'
import logo from '../../assets/global/logo.jpg'

const statusFlow = ['preparing', 'ready', 'completed']
const statusColors = {
  preparing: 'border-blue-400 bg-blue-50 dark:bg-blue-950/10',
  ready: 'border-green-400 bg-green-50 dark:bg-green-950/10',
  completed: 'border-gray-300 bg-gray-50 dark:bg-gray-800/50',
}

export default function KitchenPanel() {
  const { dark, toggle } = useTheme()
  const queryClient = useQueryClient()

  const { data: orders } = useQuery({
    queryKey: ['kitchen-orders'],
    queryFn: () => api.get('/orders', { params: { status: 'preparing,ready' } }).then(r => r.data),
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => api.put(`/orders/${id}/status`, { status }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] }); toast.success('Order updated') },
    onError: (err) => toast.error(err.response?.data?.message || 'Cannot update order'),
  })

  const getNextStatus = (current) => {
    const idx = statusFlow.indexOf(current)
    return idx < statusFlow.length - 1 ? statusFlow[idx + 1] : null
  }

  const defaultOrders = [
    { id: 1, order_number: '123456', table_number: 5, order_type: 'dine_in', status: 'preparing', items: [{ name: 'Caramel Latte', qty: 2 }, { name: 'Croissant', qty: 1 }], created_at: '2026-07-26T10:30:00' },
    { id: 2, order_number: '123457', table_number: null, order_type: 'take_out', status: 'preparing', items: [{ name: 'Matcha Frappe', qty: 1 }, { name: 'Milk Tea', qty: 1 }], created_at: '2026-07-26T10:35:00' },
    { id: 3, order_number: '123458', table_number: 2, order_type: 'dine_in', status: 'ready', items: [{ name: 'Mocha', qty: 2 }, { name: 'Cheesecake', qty: 2 }], created_at: '2026-07-26T10:20:00' },
    { id: 4, order_number: '123459', table_number: 8, order_type: 'dine_in', status: 'preparing', items: [{ name: 'Espresso', qty: 1 }], created_at: '2026-07-26T10:40:00' },
  ]

  const displayOrders = orders || defaultOrders

  const getElapsedTime = (created) => {
    const diff = Math.floor((Date.now() - new Date(created).getTime()) / 60000)
    return diff < 60 ? `${diff}m ago` : `${Math.floor(diff / 60)}h ${diff % 60}m ago`
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-950">
      <header className="flex items-center justify-between px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Cafe BOBS" className="w-9 h-9 rounded-xl object-cover" />
          <h1 className="text-xl font-bold">Kitchen Display</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{displayOrders.length} active orders</span>
          <button onClick={toggle} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">{dark ? '☀️' : '🌙'}</button>
          <Link to="/staff" className="text-sm text-primary hover:underline">← Back to POS</Link>
        </div>
      </header>

      <main className="flex-1 p-4 overflow-y-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {displayOrders.map((order, i) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className={`rounded-2xl border-2 p-4 ${statusColors[order.status]}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl font-bold">#{order.order_number}</span>
                <span className="text-xs text-gray-500">{getElapsedTime(order.created_at)}</span>
              </div>

              <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                <p>{order.order_type === 'dine_in' ? `🍽️ Table ${order.table_number}` : '🛍️ Take Out'}</p>
                <p className={`text-xs mt-1 font-medium ${order.payment_status === 'paid' ? 'text-green-500' : 'text-yellow-500'}`}>
                  {order.payment_status === 'paid' ? '✓ Paid' : '⏳ Payment Pending'}
                </p>
              </div>

              <div className="space-y-2 mb-4">
                {(order.items || []).map((item, j) => (
                  <div key={j} className="flex items-center gap-2 text-sm">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">{item.qty}</span>
                    <span className="font-medium">{item.name}</span>
                  </div>
                ))}
              </div>

              {getNextStatus(order.status) && (
                <button
                  onClick={() => updateStatus.mutate({ id: order.id, status: getNextStatus(order.status) })}
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all active:scale-95 ${
                    order.status === 'preparing' ? 'bg-green-500 text-white hover:bg-green-600' :
                    'bg-gray-500 text-white hover:bg-gray-600'
                  }`}
                >
                  {order.status === 'preparing' ? '✅ Mark Ready' : '📦 Complete'}
                </button>
              )}
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  )
}

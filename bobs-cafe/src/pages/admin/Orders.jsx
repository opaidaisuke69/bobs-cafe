import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { formatCurrency, formatDateTime } from '../../utils/helpers'

const statuses = ['preparing', 'ready', 'completed', 'cancelled']
const statusColors = {
  preparing: 'bg-blue-100 text-blue-700 dark:bg-blue-950/30',
  ready: 'bg-green-100 text-green-700 dark:bg-green-950/30',
  completed: 'bg-gray-100 text-gray-700 dark:bg-gray-800',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-950/30',
}

export default function Orders() {
  const [filter, setFilter] = useState('all')
  const queryClient = useQueryClient()

  const { data: orders } = useQuery({
    queryKey: ['orders', filter],
    queryFn: () => api.get('/orders', { params: { status: filter !== 'all' ? filter : undefined } }).then(r => r.data),
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => api.put(`/orders/${id}/status`, { status }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['orders'] }); toast.success('Order updated') },
  })

  const defaultOrders = [
    { id: 1, order_number: '123456', table_number: 5, order_type: 'dine_in', total: 495, status: 'preparing', items: 3, created_at: '2026-07-26T10:30:00' },
    { id: 2, order_number: '123457', table_number: null, order_type: 'take_out', total: 285, status: 'preparing', items: 2, created_at: '2026-07-26T10:35:00' },
    { id: 3, order_number: '123458', table_number: 2, order_type: 'dine_in', total: 620, status: 'ready', items: 4, created_at: '2026-07-26T10:20:00' },
    { id: 4, order_number: '123459', table_number: null, order_type: 'take_out', total: 165, status: 'completed', items: 1, created_at: '2026-07-26T09:45:00' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Orders</h1>

      <div className="flex gap-2 flex-wrap">
        {['all', ...statuses].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${filter === s ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {(orders || defaultOrders).map((order, i) => (
          <motion.div key={order.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h3 className="font-bold">#{order.order_number}</h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[order.status]}`}>{order.status}</span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {order.order_type === 'dine_in' ? `Table ${order.table_number}` : 'Take Out'} • {order.items} items • {formatDateTime(order.created_at)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold">{formatCurrency(order.total)}</span>
              {order.status !== 'completed' && order.status !== 'cancelled' && (
                <select
                  value={order.status}
                  onChange={(e) => updateStatus.mutate({ id: order.id, status: e.target.value })}
                  className="input-field !py-2 !px-3 text-sm w-auto"
                >
                  {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

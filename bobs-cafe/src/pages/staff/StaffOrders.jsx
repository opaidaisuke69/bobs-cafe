import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import api from '../../utils/api'

export default function StaffOrders() {
  const { data: orders } = useQuery({
    queryKey: ['staff-orders-queue'],
    queryFn: () => api.get('/orders', { params: { status: 'preparing,ready' } }).then(r => r.data),
  })

  const defaultOrders = [
    { id: 1, order_number: '123456', status: 'preparing' },
    { id: 2, order_number: '123457', status: 'preparing' },
    { id: 3, order_number: '123458', status: 'ready' },
  ]

  const displayOrders = orders || defaultOrders
  const preparingOrders = displayOrders.filter(o => o.status === 'preparing')
  const readyOrders = displayOrders.filter(o => o.status === 'ready')

  return (
    <div className="h-full flex flex-col bg-gray-950 text-white">
      {/* Header */}
      <div className="text-center py-4 border-b border-gray-800">
        <h1 className="text-2xl font-bold">Order Queue</h1>
      </div>

      {/* Queue Display */}
      <div className="flex-1 flex">
        {/* Preparing Column */}
        <div className="flex-1 border-r border-gray-800 p-6">
          <div className="text-center mb-6">
            <h2 className="text-lg font-bold text-blue-400">PREPARING</h2>
            <p className="text-xs text-gray-500 mt-1">Please wait for your number</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {preparingOrders.map((order, i) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 text-center"
              >
                <span className="text-2xl font-bold text-blue-400">{order.order_number}</span>
                <p className={`text-xs mt-1 ${order.payment_status === 'paid' ? 'text-green-400' : 'text-yellow-400'}`}>{order.payment_status === 'paid' ? '✓ Paid' : '⏳ Unpaid'}</p>
              </motion.div>
            ))}
            {preparingOrders.length === 0 && (
              <p className="text-gray-600 col-span-full text-center py-8">No orders preparing</p>
            )}
          </div>
        </div>

        {/* Ready Column */}
        <div className="flex-1 p-6">
          <div className="text-center mb-6">
            <h2 className="text-lg font-bold text-green-400">READY</h2>
            <p className="text-xs text-gray-500 mt-1">Please pick up your order</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {readyOrders.map((order, i) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center animate-pulse"
              >
                <span className="text-2xl font-bold text-green-400">{order.order_number}</span>
                <p className={`text-xs mt-1 ${order.payment_status === 'paid' ? 'text-green-400' : 'text-yellow-400'}`}>{order.payment_status === 'paid' ? '✓ Paid' : '⏳ Unpaid'}</p>
              </motion.div>
            ))}
            {readyOrders.length === 0 && (
              <p className="text-gray-600 col-span-full text-center py-8">No orders ready</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

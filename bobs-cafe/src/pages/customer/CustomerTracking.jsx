import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'
import logo from '../../assets/global/logo.jpg'

const statusSteps = ['pending', 'preparing', 'ready', 'completed']
const statusLabels = {
  pending: '💰 Pay at Counter',
  preparing: '🔥 Preparing',
  ready: '✅ Ready for Pickup',
  completed: '🎉 Completed',
}

export default function CustomerTracking() {
  const { orderNumber } = useParams()

  const { data: order } = useQuery({
    queryKey: ['track-order', orderNumber],
    queryFn: () => api.get(`/customer/orders/${orderNumber}`).then(r => r.data),
  })

  const displayOrder = order || {
    order_number: orderNumber,
    status: 'pending',
    order_type: 'dine_in',
    table_number: 5,
    items: [{ name: 'Caramel Latte', qty: 2 }, { name: 'Croissant', qty: 1 }],
    total: 425,
  }

  const currentStep = statusSteps.indexOf(displayOrder.status)
  const isPending = displayOrder.status === 'pending'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-6">
          <img src={logo} alt="Cafe BOBS" className="w-14 h-14 rounded-2xl object-cover mx-auto" />
        </div>

        {/* Order Number - Big and prominent */}
        <div className={`p-6 rounded-2xl text-center mb-6 ${isPending ? 'bg-accent-light/40 border border-accent/40' : 'bg-green-50 dark:bg-green-950/20 border border-green-300 dark:border-green-800'}`}>
          {isPending ? (
            <>
              <p className="text-lg font-bold">Pay at the Counter</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Show this number to the cashier</p>
              <p className="text-5xl font-bold text-primary mt-3">#{displayOrder.order_number}</p>
              <p className="text-sm text-gray-500 mt-3">Your order will be prepared after payment</p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold text-green-700 dark:text-green-400">Order Confirmed! ✓</p>
              <p className="text-3xl font-bold text-primary mt-2">#{displayOrder.order_number}</p>
            </>
          )}
        </div>

        {/* Status Steps - only show after payment */}
        {!isPending && (
          <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 mb-6">
            <h3 className="font-bold mb-4">Order Status</h3>
            <div className="space-y-4">
              {statusSteps.filter(s => s !== 'pending').map((step, i) => {
                const stepIdx = statusSteps.indexOf(step)
                return (
                  <div key={step} className="flex items-center gap-4">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                      stepIdx <= currentStep ? 'bg-primary text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'
                    }`}>
                      {stepIdx <= currentStep ? '✓' : i + 1}
                    </div>
                    <div className="flex-1">
                      <p className={`font-medium text-sm ${stepIdx <= currentStep ? 'text-gray-900 dark:text-white' : 'text-gray-400'}`}>
                        {statusLabels[step]}
                      </p>
                    </div>
                    {stepIdx === currentStep && (
                      <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Order Details */}
        <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
          <h3 className="font-bold mb-3">Order Details</h3>
          <div className="space-y-2 text-sm">
            <p className="text-gray-500">{displayOrder.order_type === 'dine_in' ? `🍽️ Dine - Table ${displayOrder.table_number}` : '🛍️ Take Out'}</p>
            <hr className="border-gray-200 dark:border-gray-700" />
            {(displayOrder.items || []).map((item, i) => (
              <div key={i} className="flex justify-between">
                <span>{item.qty}x {item.name}</span>
                {item.price && <span>{formatCurrency(item.price * item.qty)}</span>}
              </div>
            ))}
            {displayOrder.total && (
              <>
                <hr className="border-gray-200 dark:border-gray-700" />
                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(displayOrder.total)}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="text-center mt-6">
          <Link to="/menu" className="text-primary hover:underline text-sm">← Order More</Link>
        </div>
      </motion.div>
    </div>
  )
}

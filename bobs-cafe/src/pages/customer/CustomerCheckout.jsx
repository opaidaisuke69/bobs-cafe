import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { useCart } from '../../context/CartContext'
import { formatCurrency, generateOrderNumber } from '../../utils/helpers'

export default function CustomerCheckout() {
  const { items, total, orderType, setOrderType, tableNumber, setTableNumber, clearCart } = useCart()
  const navigate = useNavigate()

  const orderMutation = useMutation({
    mutationFn: (data) => api.post('/customer/orders', data),
    onSuccess: (res) => {
      const orderNum = res.data?.order_number || generateOrderNumber()
      clearCart()
      toast.success('Go to the counter to pay!')
      navigate(`/track/${orderNum}`)
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Error placing order'),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (orderType === 'dine_in' && !tableNumber) {
      toast.error('Please enter your table number')
      return
    }

    const orderData = {
      order_number: generateOrderNumber(),
      order_type: orderType,
      table_number: orderType === 'dine_in' ? tableNumber : null,
      items: items.map(i => ({ product_id: i.id, quantity: i.quantity, price: i.price })),
      total,
      payment_type: 'counter',
      payment_method: 'Counter',
      reference_number: null,
    }
    orderMutation.mutate(orderData)
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="text-center">
          <p className="text-4xl mb-4">🛒</p>
          <p className="text-gray-500 mb-4">Your cart is empty</p>
          <Link to="/menu" className="btn-primary">Browse Menu</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Link to="/cart" className="text-primary hover:underline text-sm">← Back to Cart</Link>
          <h1 className="font-bold">Checkout</h1>
          <div />
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <motion.form onSubmit={handleSubmit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {/* Order Type */}
          <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
            <h3 className="font-bold mb-3">Order Type</h3>
            <div className="flex gap-3">
              <button type="button" onClick={() => setOrderType('dine_in')} className={`flex-1 py-3 rounded-xl font-medium transition-colors ${orderType === 'dine_in' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>
                🍽️ Dine
              </button>
              <button type="button" onClick={() => setOrderType('take_out')} className={`flex-1 py-3 rounded-xl font-medium transition-colors ${orderType === 'take_out' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>
                🛍️ Take Out
              </button>
            </div>
            {orderType === 'dine_in' && (
              <input value={tableNumber} onChange={e => setTableNumber(e.target.value)} className="input-field mt-3" placeholder="Enter your table number" required />
            )}
          </div>

          {/* Payment info */}
          <div className="p-4 rounded-2xl bg-accent-light/30 border border-accent/30">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              💰 <span className="font-medium">Payment:</span> You'll get an order number. Pay at the counter first, then your order will be prepared.
            </p>
          </div>

          {/* Summary */}
          <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
            <h3 className="font-bold mb-3">Order Summary</h3>
            <div className="space-y-2">
              {items.map(item => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.name} x{item.quantity}</span>
                  <span>{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <hr className="my-3 border-gray-200 dark:border-gray-700" />
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(total)}</span>
            </div>
          </div>

          <button type="submit" disabled={orderMutation.isPending} className="btn-primary w-full text-lg disabled:opacity-50">
            {orderMutation.isPending ? 'Processing...' : 'Proceed to Counter'}
          </button>
        </motion.form>
      </main>
    </div>
  )
}

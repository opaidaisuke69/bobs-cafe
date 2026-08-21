import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { formatCurrency, formatDateTime } from '../../utils/helpers'
import Modal from '../../components/ui/Modal'

const paymentMethods = ['Cash', 'GCash', 'Maya', 'GoTyme', 'GrabPay', 'Other E-wallet']

export default function Payments() {
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [cashReceived, setCashReceived] = useState('')
  const [referenceNumber, setReferenceNumber] = useState('')
  const [discount, setDiscount] = useState(0)
  const queryClient = useQueryClient()

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings').then(r => r.data),
  })

  const vatEnabled = settings?.vat_enabled === '1'
  const vatRate = vatEnabled ? (parseFloat(settings?.vat_percentage) || 12) / 100 : 0
  const discountTypes = [
    { label: 'None', value: 0 },
    { label: `Senior (${settings?.discount_senior || 20}%)`, value: parseFloat(settings?.discount_senior) || 20 },
    { label: `PWD (${settings?.discount_pwd || 20}%)`, value: parseFloat(settings?.discount_pwd) || 20 },
  ]

  const { data: unpaidOrders } = useQuery({
    queryKey: ['unpaid-orders'],
    queryFn: () => api.get('/orders', { params: { status: 'preparing,ready,completed' } }).then(r => r.data),
  })

  const payMutation = useMutation({
    mutationFn: (data) => api.post('/orders/pay-order', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unpaid-orders'] })
      toast.success('Payment received!')
      closePayModal()
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Payment failed'),
  })

  // Filter only unpaid orders
  const pendingPayments = (unpaidOrders || []).filter(o => o.payment_status === 'pending')

  const openPayModal = (order) => {
    setSelectedOrder(order)
    setPaymentMethod('Cash')
    setCashReceived('')
    setReferenceNumber('')
    setDiscount(0)
  }

  const closePayModal = () => {
    setSelectedOrder(null)
    setPaymentMethod('Cash')
    setCashReceived('')
    setReferenceNumber('')
    setDiscount(0)
  }

  const handlePay = () => {
    if (!selectedOrder) return
    const orderTotal = parseFloat(selectedOrder.total || 0)
    const discAmount = orderTotal * (discount / 100)
    const finalTotal = orderTotal - discAmount

    if (paymentMethod === 'Cash' && parseFloat(cashReceived || 0) < finalTotal) {
      toast.error('Insufficient cash received')
      return
    }

    payMutation.mutate({
      order_id: selectedOrder.id,
      payment_method: paymentMethod,
      discount_percentage: discount,
      cash_received: paymentMethod === 'Cash' ? parseFloat(cashReceived) : null,
      reference_number: paymentMethod !== 'Cash' ? referenceNumber : null,
      total: finalTotal,
    })
  }

  const getTotal = () => {
    if (!selectedOrder) return 0
    const orderTotal = parseFloat(selectedOrder.total || 0)
    const discAmount = orderTotal * (discount / 100)
    return orderTotal - discAmount
  }

  const getVat = () => {
    const total = getTotal()
    return total * vatRate
  }

  const getNetSales = () => {
    return getTotal() - getVat()
  }

  const getChange = () => {
    if (paymentMethod !== 'Cash') return 0
    return Math.max(0, parseFloat(cashReceived || 0) - getTotal())
  }

  return (
    <div className="h-full flex flex-col p-4 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Pending Payments</h1>
        <span className="text-sm text-gray-500">{pendingPayments.length} unpaid order(s)</span>
      </div>

      {pendingPayments.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-5xl mb-3">✅</p>
            <p className="text-gray-500 font-medium">All orders are paid!</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingPayments.map((order, i) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-xl border-2 border-yellow-300 dark:border-yellow-600 bg-white dark:bg-gray-900 p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-lg">#{order.order_number}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    order.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-950/30' :
                    order.status === 'ready' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/30' :
                    'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/30'
                  }`}>
                    {order.status === 'completed' ? 'Order: Completed' : order.status}
                  </span>
                </div>

                <div className="text-sm text-gray-500 mb-2">
                  <p>{order.order_type === 'dine_in' ? `🍽️ Table ${order.table_number}` : '🛍️ Take Out'}</p>
                  <p className="text-xs mt-0.5">{formatDateTime(order.created_at)}</p>
                </div>

                <div className="space-y-1 mb-3 max-h-24 overflow-y-auto">
                  {(order.items || []).map((item, j) => (
                    <div key={j} className="flex justify-between text-sm">
                      <span>{item.qty}x {item.name}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-700 pt-2">
                  <span className="font-bold text-primary">{formatCurrency(order.total)}</span>
                  {order.status !== 'completed' && (
                    <span className="text-xs text-yellow-600 font-medium">⏳ Awaiting completion</span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Payment Modal */}
      <Modal isOpen={!!selectedOrder} onClose={closePayModal} title={`Pay Order #${selectedOrder?.order_number || ''}`} size="md">
        {selectedOrder && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">{selectedOrder.order_type === 'dine_in' ? `Table ${selectedOrder.table_number}` : 'Take Out'}</span>
                <span className="text-xs text-gray-500">{formatDateTime(selectedOrder.created_at)}</span>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {(selectedOrder.items || []).map((item, j) => (
                  <div key={j} className="flex justify-between text-sm">
                    <span>{item.qty}x {item.name}</span>
                    <span className="text-gray-500">{formatCurrency(parseFloat(item.price || 0) * item.qty)}</span>
                  </div>
                ))}
              </div>
              <hr className="my-2 border-dashed border-gray-300 dark:border-gray-600" />
              <div className="flex justify-between text-sm"><span>Vatable Sales</span><span>{formatCurrency(getNetSales())}</span></div>
              <div className="flex justify-between text-sm text-gray-500"><span>VAT (12%)</span><span>{formatCurrency(getVat())}</span></div>
              {discount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount ({discount}%)</span><span>-{formatCurrency(parseFloat(selectedOrder.total) * discount / 100)}</span></div>}
              <div className="flex justify-between font-bold text-lg mt-1"><span>Total</span><span className="text-primary">{formatCurrency(getTotal())}</span></div>
            </div>

            <div>
              <label className="text-sm font-medium">Discount</label>
              <select value={discount} onChange={e => setDiscount(Number(e.target.value))} className="input-field mt-1">
                {discountTypes.map(d => <option key={d.label} value={d.value}>{d.label}</option>)}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium">Payment Method</label>
              <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="input-field mt-1">
                {paymentMethods.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>

            {paymentMethod === 'Cash' ? (
              <div>
                <label className="text-sm font-medium">Cash Received</label>
                <input type="number" value={cashReceived} onChange={e => setCashReceived(e.target.value)} className="input-field mt-1" placeholder="0.00" autoFocus />
                {getChange() > 0 && <p className="text-sm text-green-600 mt-1">Change: {formatCurrency(getChange())}</p>}
              </div>
            ) : (
              <div>
                <label className="text-sm font-medium">Reference Number</label>
                <input value={referenceNumber} onChange={e => setReferenceNumber(e.target.value)} className="input-field mt-1" placeholder="Transaction reference" />
              </div>
            )}

            <button
              onClick={handlePay}
              disabled={payMutation.isPending || (paymentMethod === 'Cash' && parseFloat(cashReceived || 0) < getTotal())}
              className="btn-primary w-full disabled:opacity-50"
            >
              {payMutation.isPending ? 'Processing...' : `Confirm Payment - ${formatCurrency(getTotal())}`}
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}

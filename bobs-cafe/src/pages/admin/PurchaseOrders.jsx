import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { formatCurrency, formatDate } from '../../utils/helpers'
import Modal from '../../components/ui/Modal'

export default function PurchaseOrders() {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ supplier_id: '', items: [{ ingredient_id: '', quantity: '', cost: '' }], delivery_date: '' })
  const queryClient = useQueryClient()

  const { data: orders } = useQuery({
    queryKey: ['purchase-orders'],
    queryFn: () => api.get('/purchase-orders').then(r => r.data),
  })

  const { data: suppliers } = useQuery({ queryKey: ['suppliers'], queryFn: () => api.get('/suppliers').then(r => r.data) })
  const { data: ingredients } = useQuery({ queryKey: ['ingredients'], queryFn: () => api.get('/ingredients').then(r => r.data) })

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/purchase-orders', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }); toast.success('Purchase order created'); setShowForm(false) },
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => api.put(`/purchase-orders/${id}/status`, { status }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['purchase-orders'] }); toast.success('Status updated') },
  })

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { ingredient_id: '', quantity: '', cost: '' }] }))
  const removeItem = (idx) => setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))
  const updateItem = (idx, field, value) => setForm(f => ({ ...f, items: f.items.map((item, i) => i === idx ? { ...item, [field]: value } : item) }))

  const defaultOrders = [
    { id: 1, supplier: 'Bean Masters PH', total: 8500, delivery_date: '2026-07-28', status: 'pending', items_count: 3 },
    { id: 2, supplier: 'Fresh Dairy Co.', total: 4750, delivery_date: '2026-07-27', status: 'delivered', items_count: 2 },
    { id: 3, supplier: 'Sweet Supplies Inc.', total: 3200, delivery_date: '2026-07-30', status: 'ordered', items_count: 4 },
  ]

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/30',
    ordered: 'bg-blue-100 text-blue-700 dark:bg-blue-950/30',
    delivered: 'bg-green-100 text-green-700 dark:bg-green-950/30',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-950/30',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Purchase Orders</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ New Order</button>
      </div>

      <div className="space-y-4">
        {(orders || defaultOrders).map((order, i) => (
          <motion.div key={order.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold">PO-{String(order.id).padStart(4, '0')}</h3>
              <p className="text-sm text-gray-500">{order.supplier} • {order.items_count} items</p>
              <p className="text-sm text-gray-400">Delivery: {formatDate(order.delivery_date)}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-primary">{formatCurrency(order.total)}</span>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}>{order.status}</span>
              {order.status === 'pending' && (
                <button onClick={() => updateStatus.mutate({ id: order.id, status: 'delivered' })} className="text-sm text-green-600 hover:underline">Mark Delivered</button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="New Purchase Order" size="lg">
        <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form) }} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Supplier</label>
              <select value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))} className="input-field mt-1" required>
                <option value="">Select supplier</option>
                {(suppliers || []).map(s => <option key={s.id} value={s.id}>{s.company_name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Delivery Date</label>
              <input type="date" value={form.delivery_date} onChange={e => setForm(f => ({ ...f, delivery_date: e.target.value }))} className="input-field mt-1" required />
            </div>
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium">Items</label>
              <button type="button" onClick={addItem} className="text-sm text-primary hover:underline">+ Add Item</button>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <select value={item.ingredient_id} onChange={e => updateItem(idx, 'ingredient_id', e.target.value)} className="input-field flex-1">
                  <option value="">Ingredient</option>
                  {(ingredients || []).map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
                <input type="number" value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)} className="input-field w-24" placeholder="Qty" />
                <input type="number" value={item.cost} onChange={e => updateItem(idx, 'cost', e.target.value)} className="input-field w-28" placeholder="Cost" />
                <button type="button" onClick={() => removeItem(idx)} className="p-2 text-red-500">✕</button>
              </div>
            ))}
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600">Cancel</button>
            <button type="submit" className="btn-primary">Create Order</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

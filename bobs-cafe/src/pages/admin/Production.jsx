import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { formatDateTime } from '../../utils/helpers'
import Modal from '../../components/ui/Modal'

export default function Production() {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ product_id: '', quantity: '' })
  const queryClient = useQueryClient()

  const { data: productions } = useQuery({
    queryKey: ['productions'],
    queryFn: () => api.get('/productions').then(r => r.data),
  })

  const { data: products } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.get('/products').then(r => r.data),
  })

  const produceMutation = useMutation({
    mutationFn: (data) => api.post('/productions', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['productions'] })
      queryClient.invalidateQueries({ queryKey: ['ingredients'] })
      toast.success('Production completed! Ingredients deducted.')
      setShowForm(false)
      setForm({ product_id: '', quantity: '' })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Insufficient ingredients'),
  })

  const defaultProductions = [
    { id: 1, product: 'Caramel Latte', quantity: 20, produced_at: '2026-07-26T08:00:00', status: 'completed' },
    { id: 2, product: 'Butter Croissant', quantity: 30, produced_at: '2026-07-26T07:30:00', status: 'completed' },
    { id: 3, product: 'Matcha Frappe', quantity: 15, produced_at: '2026-07-25T14:00:00', status: 'completed' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Production</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Produce Items</button>
      </div>

      <div className="glass-card !p-0 overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Product</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Quantity</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Date</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Status</th>
            </tr>
          </thead>
          <tbody>
            {(productions || defaultProductions).map((p, i) => (
              <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="border-b border-gray-100 dark:border-gray-800">
                <td className="px-6 py-3 font-medium">{p.product}</td>
                <td className="px-6 py-3">{p.quantity}</td>
                <td className="px-6 py-3 text-gray-500">{formatDateTime(p.produced_at)}</td>
                <td className="px-6 py-3"><span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-600 dark:bg-green-950/30">{p.status}</span></td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Produce Menu Items" size="sm">
        <form onSubmit={(e) => { e.preventDefault(); produceMutation.mutate(form) }} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Product</label>
            <select value={form.product_id} onChange={e => setForm(f => ({ ...f, product_id: e.target.value }))} className="input-field mt-1" required>
              <option value="">Select product</option>
              {(products || []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Quantity to Produce</label>
            <input type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} className="input-field mt-1" min="1" required />
          </div>
          <p className="text-xs text-gray-500">Ingredients will be automatically deducted based on recipe.</p>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600">Cancel</button>
            <button type="submit" disabled={produceMutation.isPending} className="btn-primary">
              {produceMutation.isPending ? 'Producing...' : 'Produce'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

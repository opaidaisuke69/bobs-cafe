import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { formatDateTime } from '../../utils/helpers'
import Modal from '../../components/ui/Modal'

const reasons = ['Rotten', 'Expired', 'Damaged', 'Wasted']

export default function Disposal() {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ ingredient_id: '', quantity: '', reason: '' })
  const queryClient = useQueryClient()

  const { data: disposals } = useQuery({
    queryKey: ['disposals'],
    queryFn: () => api.get('/disposals').then(r => r.data),
  })

  const { data: ingredients } = useQuery({
    queryKey: ['ingredients'],
    queryFn: () => api.get('/ingredients').then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/disposals', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disposals'] })
      queryClient.invalidateQueries({ queryKey: ['ingredients'] })
      toast.success('Disposal recorded. Inventory updated.')
      setShowForm(false)
      setForm({ ingredient_id: '', quantity: '', reason: '' })
    },
  })

  const defaultDisposals = [
    { id: 1, ingredient: 'Milk', quantity: 2, unit: 'liters', reason: 'Expired', created_at: '2026-07-25T10:00:00' },
    { id: 2, ingredient: 'Butter', quantity: 0.5, unit: 'kg', reason: 'Rotten', created_at: '2026-07-24T14:00:00' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Disposal Management</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Record Disposal</button>
      </div>

      <div className="glass-card !p-0 overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Ingredient</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Quantity</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Reason</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Date</th>
            </tr>
          </thead>
          <tbody>
            {(disposals || defaultDisposals).map((d, i) => (
              <motion.tr key={d.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="border-b border-gray-100 dark:border-gray-800">
                <td className="px-6 py-3 font-medium">{d.ingredient}</td>
                <td className="px-6 py-3">{d.quantity} {d.unit}</td>
                <td className="px-6 py-3"><span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-600 dark:bg-red-950/30">{d.reason}</span></td>
                <td className="px-6 py-3 text-gray-500">{formatDateTime(d.created_at)}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Record Disposal" size="sm">
        <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(form) }} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Ingredient</label>
            <select value={form.ingredient_id} onChange={e => setForm(f => ({ ...f, ingredient_id: e.target.value }))} className="input-field mt-1" required>
              <option value="">Select ingredient</option>
              {(ingredients || []).map(i => <option key={i.id} value={i.id}>{i.name} ({i.quantity} {i.unit})</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Quantity</label>
            <input type="number" step="0.01" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} className="input-field mt-1" required />
          </div>
          <div>
            <label className="text-sm font-medium">Reason</label>
            <select value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} className="input-field mt-1" required>
              <option value="">Select reason</option>
              {reasons.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600">Cancel</button>
            <button type="submit" className="btn-primary">Record</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

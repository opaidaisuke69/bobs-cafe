import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import Modal from '../../components/ui/Modal'
import SearchInput from '../../components/ui/SearchInput'

export default function Inventory() {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', unit: '', quantity: '', min_stock: '', cost: '', expiration_date: '' })
  const queryClient = useQueryClient()

  const { data: ingredients } = useQuery({
    queryKey: ['ingredients', search],
    queryFn: () => api.get('/ingredients', { params: { search } }).then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data) => editing ? api.put(`/ingredients/${editing.id}`, data) : api.post('/ingredients', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] })
      toast.success(editing ? 'Ingredient updated' : 'Ingredient added')
      resetForm()
    },
  })

  const resetForm = () => { setForm({ name: '', unit: '', quantity: '', min_stock: '', cost: '', expiration_date: '' }); setEditing(null); setShowForm(false) }

  const defaultIngredients = [
    { id: 1, name: 'Coffee Beans', unit: 'kg', quantity: 15, min_stock: 5, cost: 850, expiration_date: '2026-12-01' },
    { id: 2, name: 'Milk', unit: 'liters', quantity: 20, min_stock: 10, cost: 95, expiration_date: '2026-08-15' },
    { id: 3, name: 'Sugar', unit: 'kg', quantity: 8, min_stock: 3, cost: 65, expiration_date: '2027-01-01' },
    { id: 4, name: 'Chocolate Syrup', unit: 'liters', quantity: 5, min_stock: 2, cost: 320, expiration_date: '2026-10-01' },
    { id: 5, name: 'Flour', unit: 'kg', quantity: 12, min_stock: 5, cost: 55, expiration_date: '2026-11-15' },
    { id: 6, name: 'Butter', unit: 'kg', quantity: 4, min_stock: 2, cost: 420, expiration_date: '2026-09-01' },
    { id: 7, name: 'Cups (16oz)', unit: 'pcs', quantity: 500, min_stock: 100, cost: 5, expiration_date: null },
    { id: 8, name: 'Ice', unit: 'kg', quantity: 30, min_stock: 10, cost: 20, expiration_date: null },
  ]

  const displayData = ingredients || defaultIngredients

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Raw Ingredients</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Add Ingredient</button>
      </div>

      <SearchInput onSearch={setSearch} placeholder="Search ingredients..." />

      <div className="overflow-x-auto glass-card !p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Name</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Quantity</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Unit</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Min Stock</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Cost</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Status</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayData.map((item, i) => (
              <motion.tr
                key={item.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
                className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50"
              >
                <td className="px-6 py-3 font-medium">{item.name}</td>
                <td className="px-6 py-3">{item.quantity}</td>
                <td className="px-6 py-3 text-gray-500">{item.unit}</td>
                <td className="px-6 py-3">{item.min_stock}</td>
                <td className="px-6 py-3">₱{item.cost}</td>
                <td className="px-6 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.quantity <= item.min_stock ? 'bg-red-100 text-red-600 dark:bg-red-950/30' : 'bg-green-100 text-green-600 dark:bg-green-950/30'}`}>
                    {item.quantity <= item.min_stock ? 'Low Stock' : 'In Stock'}
                  </span>
                </td>
                <td className="px-6 py-3">
                  <button onClick={() => { setEditing(item); setForm(item); setShowForm(true) }} className="text-sm text-primary hover:underline">Edit</button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={showForm} onClose={resetForm} title={editing ? 'Edit Ingredient' : 'Add Ingredient'}>
        <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form) }} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-sm font-medium">Name</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input-field mt-1" required /></div>
            <div><label className="text-sm font-medium">Unit</label><input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} className="input-field mt-1" placeholder="kg, liters, pcs" required /></div>
            <div><label className="text-sm font-medium">Quantity</label><input type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} className="input-field mt-1" required /></div>
            <div><label className="text-sm font-medium">Min Stock</label><input type="number" value={form.min_stock} onChange={e => setForm(f => ({ ...f, min_stock: e.target.value }))} className="input-field mt-1" required /></div>
            <div><label className="text-sm font-medium">Cost (₱)</label><input type="number" step="0.01" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} className="input-field mt-1" required /></div>
            <div><label className="text-sm font-medium">Expiration Date</label><input type="date" value={form.expiration_date || ''} onChange={e => setForm(f => ({ ...f, expiration_date: e.target.value }))} className="input-field mt-1" /></div>
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600">Cancel</button>
            <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

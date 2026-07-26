import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

export default function Categories() {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [form, setForm] = useState({ name: '', description: '' })
  const queryClient = useQueryClient()

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data) => editing ? api.put(`/categories/${editing.id}`, data) : api.post('/categories', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      toast.success(editing ? 'Category updated' : 'Category created')
      resetForm()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      toast.success('Category deleted')
    },
  })

  const resetForm = () => { setForm({ name: '', description: '' }); setEditing(null); setShowForm(false) }

  const defaultCategories = [
    { id: 1, name: 'Coffee', description: 'Hot and iced coffee drinks', product_count: 12 },
    { id: 2, name: 'Non Coffee', description: 'Non-coffee beverages', product_count: 8 },
    { id: 3, name: 'Milk Tea', description: 'Classic and flavored milk teas', product_count: 6 },
    { id: 4, name: 'Pastries', description: 'Freshly baked goods', product_count: 10 },
    { id: 5, name: 'Desserts', description: 'Sweet treats and cakes', product_count: 7 },
    { id: 6, name: 'Snacks', description: 'Light bites and sandwiches', product_count: 5 },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Categories</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Add Category</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(categories || defaultCategories).map((cat, i) => (
          <motion.div
            key={cat.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card"
          >
            <h3 className="font-bold text-lg">{cat.name}</h3>
            <p className="text-sm text-gray-500 mt-1">{cat.description}</p>
            <p className="text-xs text-primary mt-2">{cat.product_count || 0} products</p>
            <div className="flex gap-2 mt-4">
              <button onClick={() => { setEditing(cat); setForm({ name: cat.name, description: cat.description || '' }); setShowForm(true) }} className="text-sm text-primary hover:underline">Edit</button>
              <button onClick={() => setDeleteId(cat.id)} className="text-sm text-red-500 hover:underline">Delete</button>
            </div>
          </motion.div>
        ))}
      </div>

      <Modal isOpen={showForm} onClose={resetForm} title={editing ? 'Edit Category' : 'Add Category'} size="sm">
        <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form) }} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input-field mt-1" required />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input-field mt-1" rows={2} />
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600">Cancel</button>
            <button type="submit" className="btn-primary">{editing ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteMutation.mutate(deleteId)} title="Delete Category" message="Delete this category?" />
    </div>
  )
}

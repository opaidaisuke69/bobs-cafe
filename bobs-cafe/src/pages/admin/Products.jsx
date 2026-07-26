import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import SearchInput from '../../components/ui/SearchInput'
import { SkeletonCard } from '../../components/ui/Skeleton'

export default function Products() {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [form, setForm] = useState({ name: '', price: '', category_id: '', description: '', image: '', recipe: [] })
  const queryClient = useQueryClient()

  const { data: products, isLoading } = useQuery({
    queryKey: ['products', search],
    queryFn: () => api.get('/products', { params: { search } }).then(r => r.data),
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  })

  const { data: ingredients } = useQuery({
    queryKey: ['ingredients'],
    queryFn: () => api.get('/ingredients').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data) => editing ? api.put(`/products/${editing.id}`, data) : api.post('/products', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success(editing ? 'Product updated' : 'Product created')
      resetForm()
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Error saving product'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      toast.success('Product deleted')
    },
  })

  const resetForm = () => {
    setForm({ name: '', price: '', category_id: '', description: '', image: '', recipe: [] })
    setEditing(null)
    setShowForm(false)
  }

  const handleEdit = (product) => {
    setForm({
      name: product.name,
      price: product.price,
      category_id: product.category_id,
      description: product.description || '',
      image: product.image || '',
      recipe: product.recipe || [],
    })
    setEditing(product)
    setShowForm(true)
  }

  const addRecipeItem = () => {
    setForm(f => ({ ...f, recipe: [...f.recipe, { ingredient_id: '', quantity: '' }] }))
  }

  const updateRecipeItem = (index, field, value) => {
    setForm(f => ({
      ...f,
      recipe: f.recipe.map((item, i) => i === index ? { ...item, [field]: value } : item)
    }))
  }

  const removeRecipeItem = (index) => {
    setForm(f => ({ ...f, recipe: f.recipe.filter((_, i) => i !== index) }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    saveMutation.mutate(form)
  }

  // Default demo data
  const displayProducts = products || [
    { id: 1, name: 'Caramel Latte', price: 165, category: 'Coffee', image: '☕' },
    { id: 2, name: 'Iced Americano', price: 135, category: 'Coffee', image: '🧊' },
    { id: 3, name: 'Matcha Frappe', price: 185, category: 'Non Coffee', image: '🍵' },
    { id: 4, name: 'Classic Milk Tea', price: 120, category: 'Milk Tea', image: '🧋' },
    { id: 5, name: 'Butter Croissant', price: 95, category: 'Pastries', image: '🥐' },
    { id: 6, name: 'Cheesecake Slice', price: 155, category: 'Desserts', image: '🍰' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Products</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Add Product</button>
      </div>

      <SearchInput onSearch={setSearch} placeholder="Search products..." />

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayProducts.map((product, i) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card hover:shadow-xl transition-shadow"
            >
              <div className="text-5xl mb-3">{product.image || '📦'}</div>
              <h3 className="font-bold">{product.name}</h3>
              <p className="text-sm text-gray-500">{product.category}</p>
              <p className="text-primary font-bold mt-1">{formatCurrency(product.price)}</p>
              <div className="flex gap-2 mt-4">
                <button onClick={() => handleEdit(product)} className="flex-1 px-3 py-2 text-sm rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                  Edit
                </button>
                <button onClick={() => setDeleteId(product.id)} className="flex-1 px-3 py-2 text-sm rounded-lg bg-red-50 dark:bg-red-950/20 text-red-500 hover:bg-red-100 dark:hover:bg-red-950/40 transition-colors">
                  Delete
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Product Form Modal */}
      <Modal isOpen={showForm} onClose={resetForm} title={editing ? 'Edit Product' : 'Add Product'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Name</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input-field mt-1" required />
            </div>
            <div>
              <label className="text-sm font-medium">Price (₱)</label>
              <input type="number" step="0.01" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} className="input-field mt-1" required />
            </div>
            <div>
              <label className="text-sm font-medium">Category</label>
              <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} className="input-field mt-1">
                <option value="">Select category</option>
                {(categories || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Image URL</label>
              <input value={form.image} onChange={e => setForm(f => ({ ...f, image: e.target.value }))} className="input-field mt-1" placeholder="URL or emoji" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input-field mt-1" rows={2} />
          </div>

          {/* Recipe */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Recipe (Ingredients)</label>
              <button type="button" onClick={addRecipeItem} className="text-sm text-primary hover:underline">+ Add Ingredient</button>
            </div>
            {form.recipe.map((item, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <select value={item.ingredient_id} onChange={e => updateRecipeItem(idx, 'ingredient_id', e.target.value)} className="input-field flex-1">
                  <option value="">Select ingredient</option>
                  {(ingredients || []).map(ing => <option key={ing.id} value={ing.id}>{ing.name}</option>)}
                </select>
                <input type="number" step="0.01" value={item.quantity} onChange={e => updateRecipeItem(idx, 'quantity', e.target.value)} className="input-field w-24" placeholder="Qty" />
                <button type="button" onClick={() => removeRecipeItem(idx)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">✕</button>
              </div>
            ))}
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600">Cancel</button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary">
              {saveMutation.isPending ? 'Saving...' : editing ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteMutation.mutate(deleteId)}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
      />
    </div>
  )
}

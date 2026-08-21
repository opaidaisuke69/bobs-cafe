import { useState, useMemo, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import SearchInput from '../../components/ui/SearchInput'
import { SkeletonCard } from '../../components/ui/Skeleton'

const VAT_RATE = 0.12

export default function Products() {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [form, setForm] = useState({ name: '', price: '', category_id: '', description: '', image: '', recipe: [] })
  const [uploading, setUploading] = useState(false)
  const [imagePreview, setImagePreview] = useState('')
  const fileInputRef = useRef(null)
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

  // Cost & profit calculations
  const costBreakdown = useMemo(() => {
    if (!ingredients || !form.recipe.length) {
      return { items: [], totalCost: 0, vatAmount: 0, netPrice: 0, profit: 0, margin: 0 }
    }

    const items = form.recipe.map(item => {
      const ing = ingredients.find(i => String(i.id) === String(item.ingredient_id))
      if (!ing || !item.quantity) return { name: '—', unit: '', qty: 0, unitCost: 0, lineCost: 0 }
      const lineCost = parseFloat(ing.cost) * parseFloat(item.quantity)
      return {
        name: ing.name,
        unit: ing.unit,
        qty: parseFloat(item.quantity),
        unitCost: parseFloat(ing.cost),
        lineCost,
      }
    })

    const totalCost = items.reduce((sum, i) => sum + i.lineCost, 0)
    const sellingPrice = parseFloat(form.price) || 0
    const vatAmount = sellingPrice * VAT_RATE
    const netPrice = sellingPrice - vatAmount
    const profit = netPrice - totalCost
    const margin = netPrice > 0 ? (profit / netPrice) * 100 : 0

    return { items, totalCost, vatAmount, netPrice, profit, margin }
  }, [form.recipe, form.price, ingredients])

  const resetForm = () => {
    setForm({ name: '', price: '', category_id: '', description: '', image: '', recipe: [] })
    setEditing(null)
    setShowForm(false)
    setImagePreview('')
    if (fileInputRef.current) fileInputRef.current.value = ''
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
    setImagePreview(product.image || '')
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

  const handleImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Preview
    const reader = new FileReader()
    reader.onload = (ev) => setImagePreview(ev.target.result)
    reader.readAsDataURL(file)

    // Upload
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('image', file)
      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setForm(f => ({ ...f, image: res.data.url }))
      toast.success('Image uploaded')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed')
      setImagePreview('')
    } finally {
      setUploading(false)
    }
  }

  const removeImage = () => {
    setForm(f => ({ ...f, image: '' }))
    setImagePreview('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.recipe.length) {
      toast.error('Please add at least one ingredient to the recipe')
      return
    }
    const hasIncomplete = form.recipe.some(item => !item.ingredient_id || !item.quantity)
    if (hasIncomplete) {
      toast.error('Please complete all ingredient fields (select ingredient and enter quantity)')
      return
    }
    saveMutation.mutate(form)
  }

  const displayProducts = products || []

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
              <div className="text-5xl mb-3">
                {product.image && product.image.length > 4 ? (
                  <img src={product.image} alt={product.name} className="w-16 h-16 object-cover rounded-lg" />
                ) : (
                  product.image || '📦'
                )}
              </div>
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
      <Modal isOpen={showForm} onClose={resetForm} title={editing ? 'Edit Product' : 'Add Product'} size="xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Product Name</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input-field mt-1" required placeholder="e.g. Caramel Latte" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Selling Price (₱) <span className="text-xs text-gray-400">VAT-inclusive</span></label>
              <input type="number" step="0.01" min="0" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} className="input-field mt-1" required placeholder="0.00" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Category</label>
              <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} className="input-field mt-1">
                <option value="">Select category</option>
                {(categories || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Product Image</label>
              <div className="mt-1">
                {(imagePreview || form.image) ? (
                  <div className="relative inline-block">
                    <img src={imagePreview || form.image} alt="Preview" className="w-32 h-32 object-cover rounded-xl border-2 border-gray-200 dark:border-gray-700" />
                    <button type="button" onClick={removeImage} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white text-xs flex items-center justify-center hover:bg-red-600 shadow-md">✕</button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-32 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
                  >
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-sm text-gray-500">{uploading ? 'Uploading...' : 'Click to upload image'}</p>
                    <p className="text-xs text-gray-400">JPG, PNG, WebP (Max 5MB)</p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input-field mt-1" rows={2} placeholder="Short product description..." />
          </div>

          {/* Recipe / Ingredients */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-600 dark:text-gray-400">Recipe / Ingredients</h3>
              <button type="button" onClick={addRecipeItem} className="text-sm font-medium text-primary hover:underline">+ Add Ingredient</button>
            </div>

            {form.recipe.length === 0 && (
              <p className="text-sm text-gray-400 italic text-center py-4">No ingredients added yet. Click "+ Add Ingredient" to start.</p>
            )}

            {form.recipe.length > 0 && (
              <div className="space-y-2">
                {/* Header */}
                <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 uppercase px-1">
                  <div className="col-span-5">Ingredient</div>
                  <div className="col-span-2">Qty</div>
                  <div className="col-span-2">Unit Cost</div>
                  <div className="col-span-2">Line Cost</div>
                  <div className="col-span-1"></div>
                </div>

                {form.recipe.map((item, idx) => {
                  const ing = ingredients?.find(i => String(i.id) === String(item.ingredient_id))
                  const unitCost = ing ? parseFloat(ing.cost) : 0
                  const lineCost = unitCost * (parseFloat(item.quantity) || 0)

                  return (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-5">
                        <select value={item.ingredient_id} onChange={e => updateRecipeItem(idx, 'ingredient_id', e.target.value)} className="input-field text-sm">
                          <option value="">Select ingredient</option>
                          {(ingredients || []).map(i => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
                        </select>
                      </div>
                      <div className="col-span-2">
                        <input type="number" step="1" min="1" value={item.quantity} onChange={e => updateRecipeItem(idx, 'quantity', e.target.value)} className="input-field text-sm" placeholder="0" />
                      </div>
                      <div className="col-span-2 text-sm text-gray-500 px-1">
                        {ing ? formatCurrency(unitCost) : '—'}
                      </div>
                      <div className="col-span-2 text-sm font-medium px-1">
                        {ing && item.quantity ? formatCurrency(lineCost) : '—'}
                      </div>
                      <div className="col-span-1 text-center">
                        <button type="button" onClick={() => removeRecipeItem(idx)} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Cost & Profit Summary */}
          {form.recipe.length > 0 && form.price && (
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 space-y-2">
              <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-600 dark:text-gray-400 mb-3">Cost & Profit Analysis</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-xs text-gray-500">Total Ingredient Cost</p>
                  <p className="text-lg font-bold text-red-500">{formatCurrency(costBreakdown.totalCost)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">VAT (12%)</p>
                  <p className="text-lg font-bold text-orange-500">{formatCurrency(costBreakdown.vatAmount)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Net Selling Price</p>
                  <p className="text-lg font-bold text-blue-500">{formatCurrency(costBreakdown.netPrice)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Profit</p>
                  <p className={`text-lg font-bold ${costBreakdown.profit >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {formatCurrency(costBreakdown.profit)}
                  </p>
                </div>
              </div>
              {/* Margin bar */}
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-gray-500">Profit Margin</span>
                  <span className={`text-sm font-bold ${costBreakdown.margin >= 50 ? 'text-green-500' : costBreakdown.margin >= 25 ? 'text-yellow-500' : 'text-red-500'}`}>
                    {costBreakdown.margin.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${costBreakdown.margin >= 50 ? 'bg-green-500' : costBreakdown.margin >= 25 ? 'bg-yellow-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.max(0, Math.min(100, costBreakdown.margin))}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Formula: Selling Price ({formatCurrency(parseFloat(form.price) || 0)}) − VAT 12% ({formatCurrency(costBreakdown.vatAmount)}) = Net ({formatCurrency(costBreakdown.netPrice)}) − Ingredient Cost ({formatCurrency(costBreakdown.totalCost)}) = Profit ({formatCurrency(costBreakdown.profit)})
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
            <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary">
              {saveMutation.isPending ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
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

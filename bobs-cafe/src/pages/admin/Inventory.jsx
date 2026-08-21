import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import SearchInput from '../../components/ui/SearchInput'

const UNIT_OPTIONS = ['kg', 'g', 'liters', 'ml', 'pcs', 'packs', 'bottles', 'cups', 'tbsp', 'tsp', 'others']

export default function Inventory() {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [customUnit, setCustomUnit] = useState('')
  const [form, setForm] = useState({ name: '', unit: '', quantity: '', min_stock: '', cost: '', expiration_date: '' })
  const [statusFilter, setStatusFilter] = useState('all') // 'all', 'in_stock', 'low_stock'
  const [sortBy, setSortBy] = useState('name') // 'name', 'quantity', 'unit', 'min_stock', 'cost'
  const [sortDir, setSortDir] = useState('asc')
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

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/ingredients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] })
      toast.success('Ingredient deleted')
    },
    onError: () => toast.error('Failed to delete ingredient'),
  })

  const resetForm = () => { setForm({ name: '', unit: '', quantity: '', min_stock: '', cost: '', expiration_date: '' }); setEditing(null); setShowForm(false); setCustomUnit('') }

  const handleUnitChange = (value) => {
    if (value === 'others') {
      setForm(f => ({ ...f, unit: '' }))
      setCustomUnit('')
    } else {
      setForm(f => ({ ...f, unit: value }))
      setCustomUnit('')
    }
  }

  const isCustomUnit = form.unit && !UNIT_OPTIONS.includes(form.unit)
  const selectedUnit = isCustomUnit ? 'others' : form.unit

  const displayData = useMemo(() => {
    let data = ingredients || []

    // Filter by status
    if (statusFilter === 'in_stock') {
      data = data.filter(item => parseFloat(item.quantity) >= parseFloat(item.min_stock))
    } else if (statusFilter === 'low_stock') {
      data = data.filter(item => parseFloat(item.quantity) < parseFloat(item.min_stock))
    }

    // Sort
    data = [...data].sort((a, b) => {
      let valA, valB
      switch (sortBy) {
        case 'name': valA = a.name.toLowerCase(); valB = b.name.toLowerCase(); break
        case 'quantity': valA = parseFloat(a.quantity); valB = parseFloat(b.quantity); break
        case 'unit': valA = a.unit.toLowerCase(); valB = b.unit.toLowerCase(); break
        case 'min_stock': valA = parseFloat(a.min_stock); valB = parseFloat(b.min_stock); break
        case 'cost': valA = parseFloat(a.cost); valB = parseFloat(b.cost); break
        default: valA = a.name.toLowerCase(); valB = b.name.toLowerCase()
      }
      if (valA < valB) return sortDir === 'asc' ? -1 : 1
      if (valA > valB) return sortDir === 'asc' ? 1 : -1
      return 0
    })

    return data
  }, [ingredients, statusFilter, sortBy, sortDir])

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortDir('asc')
    }
  }

  const SortIcon = ({ column }) => (
    <span className="ml-1 inline-block">
      {sortBy === column ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
    </span>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Raw Ingredients</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Add Ingredient</button>
      </div>

      <SearchInput onSearch={setSearch} placeholder="Search ingredients..." />

      {/* Status Filter */}
      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setStatusFilter('all')} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${statusFilter === 'all' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
          All
        </button>
        <button onClick={() => setStatusFilter('in_stock')} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${statusFilter === 'in_stock' ? 'bg-green-500 text-white' : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
          In Stock
        </button>
        <button onClick={() => setStatusFilter('low_stock')} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${statusFilter === 'low_stock' ? 'bg-red-500 text-white' : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
          Low Stock
        </button>
      </div>

      <div className="overflow-x-auto glass-card !p-0">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th onClick={() => handleSort('name')} className="text-left px-6 py-4 text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 select-none">Name<SortIcon column="name" /></th>
              <th onClick={() => handleSort('quantity')} className="text-left px-6 py-4 text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 select-none">Quantity<SortIcon column="quantity" /></th>
              <th onClick={() => handleSort('unit')} className="text-left px-6 py-4 text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 select-none">Unit<SortIcon column="unit" /></th>
              <th onClick={() => handleSort('min_stock')} className="text-left px-6 py-4 text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 select-none">Min Stock<SortIcon column="min_stock" /></th>
              <th onClick={() => handleSort('cost')} className="text-left px-6 py-4 text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 select-none">Cost<SortIcon column="cost" /></th>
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
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${parseFloat(item.quantity) < parseFloat(item.min_stock) ? 'bg-red-100 text-red-600 dark:bg-red-950/30' : 'bg-green-100 text-green-600 dark:bg-green-950/30'}`}>
                    {parseFloat(item.quantity) < parseFloat(item.min_stock) ? 'Low Stock' : 'In Stock'}
                  </span>
                </td>
                <td className="px-6 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => { setEditing(item); setForm(item); setShowForm(true) }} className="text-sm text-primary hover:underline">Edit</button>
                    <button onClick={() => setDeleteId(item.id)} className="text-sm text-red-500 hover:underline">Delete</button>
                  </div>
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
            <div>
              <label className="text-sm font-medium">Unit</label>
              <select value={selectedUnit} onChange={e => handleUnitChange(e.target.value)} className="input-field mt-1" required={!isCustomUnit && !form.unit}>
                <option value="">Select unit</option>
                {UNIT_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
              {(selectedUnit === 'others' || isCustomUnit) && (
                <input value={isCustomUnit ? form.unit : customUnit} onChange={e => { setCustomUnit(e.target.value); setForm(f => ({ ...f, unit: e.target.value })) }} className="input-field mt-2" placeholder="Enter custom unit" required />
              )}
            </div>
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

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => { deleteMutation.mutate(deleteId); setDeleteId(null) }}
        title="Delete Ingredient"
        message="Are you sure you want to delete this ingredient? This will remove it from all product recipes."
      />
    </div>
  )
}

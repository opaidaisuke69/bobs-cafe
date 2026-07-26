import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

export default function Suppliers() {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [form, setForm] = useState({ company_name: '', contact_person: '', phone: '', email: '', address: '' })
  const queryClient = useQueryClient()

  const { data: suppliers } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.get('/suppliers').then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data) => editing ? api.put(`/suppliers/${editing.id}`, data) : api.post('/suppliers', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      toast.success(editing ? 'Supplier updated' : 'Supplier added')
      resetForm()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/suppliers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['suppliers'] }); toast.success('Supplier deleted') },
  })

  const resetForm = () => { setForm({ company_name: '', contact_person: '', phone: '', email: '', address: '' }); setEditing(null); setShowForm(false) }

  const defaultSuppliers = [
    { id: 1, company_name: 'Bean Masters PH', contact_person: 'Juan dela Cruz', phone: '09171234567', email: 'juan@beanmasters.ph', address: 'Makati City' },
    { id: 2, company_name: 'Fresh Dairy Co.', contact_person: 'Maria Santos', phone: '09189876543', email: 'maria@freshdairy.ph', address: 'Quezon City' },
    { id: 3, company_name: 'Sweet Supplies Inc.', contact_person: 'Pedro Reyes', phone: '09201112233', email: 'pedro@sweetsupplies.ph', address: 'Pasig City' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Suppliers</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">+ Add Supplier</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {(suppliers || defaultSuppliers).map((s, i) => (
          <motion.div key={s.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card">
            <h3 className="font-bold text-lg">{s.company_name}</h3>
            <div className="mt-2 space-y-1 text-sm text-gray-500">
              <p>👤 {s.contact_person}</p>
              <p>📞 {s.phone}</p>
              <p>✉️ {s.email}</p>
              <p>📍 {s.address}</p>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => { setEditing(s); setForm(s); setShowForm(true) }} className="text-sm text-primary hover:underline">Edit</button>
              <button onClick={() => setDeleteId(s.id)} className="text-sm text-red-500 hover:underline">Delete</button>
            </div>
          </motion.div>
        ))}
      </div>

      <Modal isOpen={showForm} onClose={resetForm} title={editing ? 'Edit Supplier' : 'Add Supplier'}>
        <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form) }} className="space-y-4">
          <div><label className="text-sm font-medium">Company Name</label><input value={form.company_name} onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))} className="input-field mt-1" required /></div>
          <div><label className="text-sm font-medium">Contact Person</label><input value={form.contact_person} onChange={e => setForm(f => ({ ...f, contact_person: e.target.value }))} className="input-field mt-1" required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-sm font-medium">Phone</label><input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="input-field mt-1" /></div>
            <div><label className="text-sm font-medium">Email</label><input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="input-field mt-1" /></div>
          </div>
          <div><label className="text-sm font-medium">Address</label><input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className="input-field mt-1" /></div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600">Cancel</button>
            <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteMutation.mutate(deleteId)} title="Delete Supplier" message="Delete this supplier?" />
    </div>
  )
}

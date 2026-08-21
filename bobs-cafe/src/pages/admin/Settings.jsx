import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'

export default function Settings() {
  const [vat, setVat] = useState({ enabled: true, percentage: 12 })
  const [discounts, setDiscounts] = useState({ senior: 20, pwd: 20 })
  const [passwords, setPasswords] = useState({ new_password: '', confirm_password: '' })
  const [showUserForm, setShowUserForm] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [deleteUserId, setDeleteUserId] = useState(null)
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'staff' })
  const queryClient = useQueryClient()

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get('/settings').then(r => r.data),
  })

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/settings/users').then(r => r.data),
  })

  useEffect(() => {
    if (settings) {
      setVat({
        enabled: settings.vat_enabled === '1',
        percentage: parseFloat(settings.vat_percentage) || 12,
      })
      setDiscounts({
        senior: parseFloat(settings.discount_senior) || 20,
        pwd: parseFloat(settings.discount_pwd) || 20,
      })
    }
  }, [settings])

  const saveVat = useMutation({
    mutationFn: (data) => api.put('/settings/vat', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['settings'] }); toast.success('VAT settings saved') },
  })

  const saveDiscounts = useMutation({
    mutationFn: (data) => api.put('/settings/discounts', data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['settings'] }); toast.success('Discount settings saved') },
  })

  const changePassword = useMutation({
    mutationFn: (data) => api.put('/settings/password', data),
    onSuccess: () => { toast.success('Password changed successfully'); setPasswords({ new_password: '', confirm_password: '' }) },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to change password'),
  })

  const saveUser = useMutation({
    mutationFn: (data) => editingUser ? api.put(`/settings/users/${editingUser.id}`, data) : api.post('/settings/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success(editingUser ? 'User updated' : 'User created')
      resetUserForm()
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to save user'),
  })

  const deleteUser = useMutation({
    mutationFn: (id) => api.delete(`/settings/users/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['users'] }); toast.success('User deleted') },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete user'),
  })

  const handleChangePassword = (e) => {
    e.preventDefault()
    if (passwords.new_password !== passwords.confirm_password) {
      toast.error('New passwords do not match')
      return
    }
    if (passwords.new_password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    changePassword.mutate({ new_password: passwords.new_password })
  }

  const resetUserForm = () => {
    setUserForm({ name: '', email: '', password: '', role: 'staff' })
    setEditingUser(null)
    setShowUserForm(false)
  }

  const handleEditUser = (user) => {
    setEditingUser(user)
    setUserForm({ name: user.name, email: user.email, password: '', role: user.role })
    setShowUserForm(true)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">Settings</h1>

      {/* VAT Settings */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
        <h3 className="font-bold text-lg mb-4">💰 VAT Settings</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-medium">Enable VAT</span>
            <button
              onClick={() => setVat(v => ({ ...v, enabled: !v.enabled }))}
              className={`w-12 h-6 rounded-full transition-colors ${vat.enabled ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${vat.enabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
            </button>
          </div>
          {vat.enabled && (
            <div>
              <label className="text-sm font-medium">VAT Percentage (%)</label>
              <input type="number" value={vat.percentage} onChange={e => setVat(v => ({ ...v, percentage: e.target.value }))} className="input-field mt-1" min="0" max="100" />
            </div>
          )}
          <button onClick={() => saveVat.mutate(vat)} disabled={saveVat.isPending} className="btn-primary">
            {saveVat.isPending ? 'Saving...' : 'Save VAT Settings'}
          </button>
        </div>
      </motion.div>

      {/* Discount Settings */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card">
        <h3 className="font-bold text-lg mb-4">🏷️ Discount Settings</h3>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Senior Citizen Discount (%)</label>
            <input type="number" value={discounts.senior} onChange={e => setDiscounts(d => ({ ...d, senior: e.target.value }))} className="input-field mt-1" min="0" max="100" />
          </div>
          <div>
            <label className="text-sm font-medium">PWD Discount (%)</label>
            <input type="number" value={discounts.pwd} onChange={e => setDiscounts(d => ({ ...d, pwd: e.target.value }))} className="input-field mt-1" min="0" max="100" />
          </div>
          <button onClick={() => saveDiscounts.mutate(discounts)} disabled={saveDiscounts.isPending} className="btn-primary">
            {saveDiscounts.isPending ? 'Saving...' : 'Save Discount Settings'}
          </button>
        </div>
      </motion.div>

      {/* Change Password */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card">
        <h3 className="font-bold text-lg mb-4">🔒 Change Password</h3>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="text-sm font-medium">New Password</label>
            <input type="password" value={passwords.new_password} onChange={e => setPasswords(p => ({ ...p, new_password: e.target.value }))} className="input-field mt-1" required minLength={6} />
          </div>
          <div>
            <label className="text-sm font-medium">Confirm New Password</label>
            <input type="password" value={passwords.confirm_password} onChange={e => setPasswords(p => ({ ...p, confirm_password: e.target.value }))} className="input-field mt-1" required minLength={6} />
          </div>
          <button type="submit" disabled={changePassword.isPending} className="btn-primary">
            {changePassword.isPending ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </motion.div>

      {/* Staff Accounts */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">👥 Staff Accounts</h3>
          <button onClick={() => { resetUserForm(); setShowUserForm(true) }} className="btn-primary text-sm">+ Add Staff</button>
        </div>

        <div className="space-y-2">
          {(users || []).filter(user => user.role === 'staff').map(user => (
            <div key={user.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm text-white ${user.role === 'admin' ? 'bg-purple-500' : 'bg-blue-500'}`}>
                  {user.name[0]}
                </div>
                <div>
                  <p className="font-medium text-sm">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${user.role === 'admin' ? 'bg-purple-100 text-purple-600 dark:bg-purple-950/30' : 'bg-blue-100 text-blue-600 dark:bg-blue-950/30'}`}>
                  {user.role}
                </span>
                <button onClick={() => handleEditUser(user)} className="text-sm text-primary hover:underline">Edit</button>
                <button onClick={() => setDeleteUserId(user.id)} className="text-sm text-red-500 hover:underline">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* User Form Modal */}
      <Modal isOpen={showUserForm} onClose={resetUserForm} title={editingUser ? 'Edit User' : 'Add Staff Account'}>
        <form onSubmit={(e) => { e.preventDefault(); saveUser.mutate(userForm) }} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Name</label>
            <input value={userForm.name} onChange={e => setUserForm(f => ({ ...f, name: e.target.value }))} className="input-field mt-1" required />
          </div>
          <div>
            <label className="text-sm font-medium">Email</label>
            <input type="email" value={userForm.email} onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))} className="input-field mt-1" required />
          </div>
          <div>
            <label className="text-sm font-medium">Password {editingUser && <span className="text-xs text-gray-400">(leave blank to keep current)</span>}</label>
            <input type="password" value={userForm.password} onChange={e => setUserForm(f => ({ ...f, password: e.target.value }))} className="input-field mt-1" {...(!editingUser && { required: true })} minLength={6} placeholder={editingUser ? '••••••••' : ''} />
          </div>
          <div>
            <label className="text-sm font-medium">Role</label>
            <select value={userForm.role} onChange={e => setUserForm(f => ({ ...f, role: e.target.value }))} className="input-field mt-1">
              <option value="staff">Staff</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={resetUserForm} className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600">Cancel</button>
            <button type="submit" disabled={saveUser.isPending} className="btn-primary">
              {saveUser.isPending ? 'Saving...' : editingUser ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteUserId}
        onClose={() => setDeleteUserId(null)}
        onConfirm={() => { deleteUser.mutate(deleteUserId); setDeleteUserId(null) }}
        title="Delete User"
        message="Are you sure you want to delete this user? They will no longer be able to log in."
      />

      {/* Info */}
      <div className="text-xs text-gray-400 space-y-1">
        <p>• VAT and discount settings apply globally to POS, customer menu, and all reports.</p>
        <p>• Password changes take effect immediately on next login.</p>
        <p>• Staff accounts can access the POS and Kitchen panel.</p>
      </div>
    </div>
  )
}

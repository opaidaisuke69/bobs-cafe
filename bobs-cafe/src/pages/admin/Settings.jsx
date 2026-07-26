import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'

export default function Settings() {
  const [vat, setVat] = useState({ enabled: true, percentage: 12 })
  const [discounts, setDiscounts] = useState({ senior: 20, pwd: 20 })

  const saveVat = useMutation({
    mutationFn: (data) => api.put('/settings/vat', data),
    onSuccess: () => toast.success('VAT settings saved'),
  })

  const saveDiscounts = useMutation({
    mutationFn: (data) => api.put('/settings/discounts', data),
    onSuccess: () => toast.success('Discount settings saved'),
  })

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Settings</h1>

      {/* VAT Settings */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
        <h3 className="font-bold text-lg mb-4">VAT Settings</h3>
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
          <button onClick={() => saveVat.mutate(vat)} className="btn-primary">Save VAT Settings</button>
        </div>
      </motion.div>

      {/* Discount Settings */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card">
        <h3 className="font-bold text-lg mb-4">Discount Settings</h3>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Senior Citizen Discount (%)</label>
            <input type="number" value={discounts.senior} onChange={e => setDiscounts(d => ({ ...d, senior: e.target.value }))} className="input-field mt-1" min="0" max="100" />
          </div>
          <div>
            <label className="text-sm font-medium">PWD Discount (%)</label>
            <input type="number" value={discounts.pwd} onChange={e => setDiscounts(d => ({ ...d, pwd: e.target.value }))} className="input-field mt-1" min="0" max="100" />
          </div>
          <button onClick={() => saveDiscounts.mutate(discounts)} className="btn-primary">Save Discount Settings</button>
        </div>
      </motion.div>
    </div>
  )
}

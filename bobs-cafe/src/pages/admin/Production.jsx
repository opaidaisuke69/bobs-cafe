import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import api from '../../utils/api'
import { formatDateTime } from '../../utils/helpers'

export default function Production() {
  const { data: productions } = useQuery({
    queryKey: ['productions'],
    queryFn: () => api.get('/productions').then(r => r.data),
  })

  const displayData = productions || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Production</h1>
        <p className="text-sm text-gray-500">Auto-recorded from paid orders</p>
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
            {displayData.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-gray-400">No production records yet. Productions are automatically recorded when orders are paid.</td>
              </tr>
            ) : (
              displayData.map((p, i) => (
                <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="px-6 py-3 font-medium">{p.product}</td>
                  <td className="px-6 py-3">{p.quantity}</td>
                  <td className="px-6 py-3 text-gray-500">{formatDateTime(p.produced_at)}</td>
                  <td className="px-6 py-3"><span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-600 dark:bg-green-950/30">{p.status}</span></td>
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

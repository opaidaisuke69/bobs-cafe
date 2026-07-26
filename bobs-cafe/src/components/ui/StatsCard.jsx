import { motion } from 'framer-motion'

export default function StatsCard({ title, value, icon, trend, color = 'primary' }) {
  const colors = {
    primary: 'from-primary to-primary-light',
    accent: 'from-accent to-accent-light',
    green: 'from-green-500 to-green-400',
    red: 'from-red-500 to-red-400',
    blue: 'from-blue-500 to-blue-400',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card relative overflow-hidden"
    >
      <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${colors[color]} opacity-10 rounded-bl-full`} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {trend && (
            <p className={`text-xs mt-1 ${trend > 0 ? 'text-green-500' : 'text-red-500'}`}>
              {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from yesterday
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-br ${colors[color]} text-white`}>
          {icon}
        </div>
      </div>
    </motion.div>
  )
}

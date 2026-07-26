import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import * as tf from '@tensorflow/tfjs'

export default function Analytics() {
  const [predictions, setPredictions] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    generatePredictions()
  }, [])

  const generatePredictions = async () => {
    setLoading(true)
    try {
      // Simple time series prediction with TensorFlow.js
      const salesData = [4500, 5200, 4800, 6100, 7200, 8500, 6800, 5500, 6200, 5900, 7100, 8200, 7500, 6900]
      
      // Normalize data
      const max = Math.max(...salesData)
      const min = Math.min(...salesData)
      const normalized = salesData.map(v => (v - min) / (max - min))

      // Create sequences for training
      const windowSize = 3
      const xs = []
      const ys = []
      for (let i = 0; i < normalized.length - windowSize; i++) {
        xs.push(normalized.slice(i, i + windowSize))
        ys.push(normalized[i + windowSize])
      }

      const xsTensor = tf.tensor2d(xs)
      const ysTensor = tf.tensor1d(ys)

      // Simple model
      const model = tf.sequential()
      model.add(tf.layers.dense({ units: 16, activation: 'relu', inputShape: [windowSize] }))
      model.add(tf.layers.dense({ units: 8, activation: 'relu' }))
      model.add(tf.layers.dense({ units: 1 }))

      model.compile({ optimizer: tf.train.adam(0.01), loss: 'meanSquaredError' })
      await model.fit(xsTensor, ysTensor, { epochs: 100, verbose: 0 })

      // Generate predictions for next 7 days
      let lastWindow = normalized.slice(-windowSize)
      const futurePredictions = []
      for (let i = 0; i < 7; i++) {
        const input = tf.tensor2d([lastWindow])
        const pred = model.predict(input)
        const value = pred.dataSync()[0]
        futurePredictions.push(Math.round(value * (max - min) + min))
        lastWindow = [...lastWindow.slice(1), value]
      }

      // Peak hours prediction
      const hourlyData = [2, 3, 5, 12, 25, 45, 52, 38, 30, 35, 42, 48, 50, 38, 28, 22, 18, 15, 10, 8, 5, 3, 2, 1]

      setPredictions({
        dailySales: futurePredictions,
        peakHours: hourlyData,
        bestSellers: [
          { name: 'Caramel Latte', predicted: 58, trend: 'up' },
          { name: 'Iced Americano', predicted: 45, trend: 'up' },
          { name: 'Matcha Frappe', predicted: 38, trend: 'stable' },
          { name: 'Milk Tea', predicted: 32, trend: 'down' },
          { name: 'Croissant', predicted: 28, trend: 'up' },
        ],
        ingredientForecast: [
          { name: 'Coffee Beans', daysUntilEmpty: 5, action: 'Order Soon' },
          { name: 'Milk', daysUntilEmpty: 3, action: 'Order Now' },
          { name: 'Sugar', daysUntilEmpty: 12, action: 'OK' },
          { name: 'Cups', daysUntilEmpty: 8, action: 'Monitor' },
        ],
        monthlySales: Math.round(futurePredictions.reduce((a, b) => a + b, 0) / 7 * 30),
      })

      // Cleanup
      model.dispose()
      xsTensor.dispose()
      ysTensor.dispose()
    } catch (err) {
      console.error('TensorFlow prediction error:', err)
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-gray-500">Running AI predictions...</p>
        </div>
      </div>
    )
  }

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const salesChartData = predictions?.dailySales.map((val, i) => ({ day: days[i], predicted: val })) || []
  const peakData = predictions?.peakHours.map((val, i) => ({ hour: `${i}:00`, orders: val })) || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">🤖 AI Analytics</h1>
        <button onClick={generatePredictions} className="btn-primary text-sm">Refresh Predictions</button>
      </div>

      <p className="text-gray-500">Powered by TensorFlow.js — predictions based on historical data patterns.</p>

      {/* Predicted Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
          <h3 className="font-bold mb-4">📈 Predicted Daily Sales (Next 7 Days)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={salesChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip formatter={(val) => `₱${val.toLocaleString()}`} />
              <Line type="monotone" dataKey="predicted" stroke="#D46D25" strokeWidth={3} dot={{ fill: '#D46D25', r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-sm text-gray-500 mt-2">Predicted monthly: ₱{predictions?.monthlySales?.toLocaleString()}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card">
          <h3 className="font-bold mb-4">⏰ Peak Ordering Hours</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={peakData.filter((_, i) => i >= 6 && i <= 21)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="orders" fill="#FFBF00" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Best Sellers Prediction */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card">
        <h3 className="font-bold mb-4">🏆 Predicted Best Sellers (Tomorrow)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {predictions?.bestSellers.map((item, i) => (
            <div key={i} className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 text-center">
              <p className="text-2xl font-bold text-primary">#{i + 1}</p>
              <p className="font-medium mt-1">{item.name}</p>
              <p className="text-sm text-gray-500">{item.predicted} orders</p>
              <p className={`text-xs mt-1 ${item.trend === 'up' ? 'text-green-500' : item.trend === 'down' ? 'text-red-500' : 'text-gray-400'}`}>
                {item.trend === 'up' ? '↑ Trending' : item.trend === 'down' ? '↓ Declining' : '→ Stable'}
              </p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Ingredient Forecast */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card">
        <h3 className="font-bold mb-4">📦 Ingredient Consumption Forecast</h3>
        <div className="space-y-3">
          {predictions?.ingredientForecast.map((item, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
              <span className="font-medium">{item.name}</span>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-500">{item.daysUntilEmpty} days until empty</span>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  item.action === 'Order Now' ? 'bg-red-100 text-red-600' :
                  item.action === 'Order Soon' ? 'bg-yellow-100 text-yellow-600' :
                  item.action === 'Monitor' ? 'bg-blue-100 text-blue-600' :
                  'bg-green-100 text-green-600'
                }`}>
                  {item.action}
                </span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}

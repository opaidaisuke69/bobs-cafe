import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import bgImage from '../assets/global/background.jpg'
import logo from '../assets/global/logo.jpg'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password)
      toast.success(`Welcome back, ${user.name}!`)
      navigate(user.role === 'admin' ? '/admin' : '/staff')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex w-full max-w-4xl rounded-2xl overflow-hidden shadow-xl border border-gray-200 dark:border-gray-800"
      >
        {/* Left - Image (wider) */}
        <div className="hidden md:block w-3/5">
          <img src={bgImage} alt="Cafe BOBS" className="w-full h-full object-cover" />
        </div>

        {/* Right - Login */}
        <div className="w-full md:w-2/5 bg-white dark:bg-gray-900 p-8 flex flex-col justify-center">
          <div className="text-center mb-6">
            <img src={logo} alt="Cafe BOBS" className="w-12 h-12 rounded-lg object-cover mx-auto" />
            <h2 className="text-lg font-bold mt-3">Welcome Back</h2>
            <p className="text-gray-500 text-xs mt-1">Sign in to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field mt-1 !py-2 text-sm"
                placeholder="admin@cafebobs.com"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field mt-1 !py-2 text-sm"
                placeholder="••••••••"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full !py-2 text-sm disabled:opacity-50">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-6">© 2026 Cafe BOBS</p>
        </div>
      </motion.div>
    </div>
  )
}

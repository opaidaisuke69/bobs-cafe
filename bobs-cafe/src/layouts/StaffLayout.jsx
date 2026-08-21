import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import logo from '../assets/global/logo.jpg'

export default function StaffLayout() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <header className="flex items-center justify-between px-6 py-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="flex items-center gap-4">
          <img src={logo} alt="Cafe BOBS" className="w-9 h-9 rounded-xl object-cover" />
          <span className="font-bold text-lg">Cafe BOBS POS</span>
        </div>
        <nav className="flex items-center gap-2">
          <NavLink to="/staff" end className={({ isActive }) => `px-4 py-2 rounded-xl text-sm font-medium transition-colors ${isActive ? 'bg-primary text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
            POS
          </NavLink>
          <NavLink to="/staff/orders" className={({ isActive }) => `px-4 py-2 rounded-xl text-sm font-medium transition-colors ${isActive ? 'bg-primary text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
            Orders
          </NavLink>
          <NavLink to="/staff/payments" className={({ isActive }) => `px-4 py-2 rounded-xl text-sm font-medium transition-colors ${isActive ? 'bg-primary text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
            Payments
          </NavLink>
          <NavLink to="/kitchen" className="px-4 py-2 rounded-xl text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            Kitchen
          </NavLink>
        </nav>
        <div className="flex items-center gap-3">
          <button onClick={toggle} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            {dark ? '☀️' : '🌙'}
          </button>
          <span className="text-sm">{user?.name || 'Staff'}</span>
          <button onClick={handleLogout} className="text-sm text-red-500 hover:text-red-600 font-medium">
            Logout
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-hidden bg-gray-50 dark:bg-gray-950">
        <Outlet />
      </main>
    </div>
  )
}

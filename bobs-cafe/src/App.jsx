import { Routes, Route } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { CartProvider } from './context/CartContext'
import LoadingScreen from './components/ui/LoadingScreen'
import ProtectedRoute from './components/auth/ProtectedRoute'

const Login = lazy(() => import('./pages/Login'))
const AdminLayout = lazy(() => import('./layouts/AdminLayout'))
const StaffLayout = lazy(() => import('./layouts/StaffLayout'))
const KitchenPanel = lazy(() => import('./pages/kitchen/KitchenPanel'))
const CustomerMenu = lazy(() => import('./pages/customer/CustomerMenu'))
const CustomerCart = lazy(() => import('./pages/customer/CustomerCart'))
const CustomerCheckout = lazy(() => import('./pages/customer/CustomerCheckout'))
const CustomerTracking = lazy(() => import('./pages/customer/CustomerTracking'))

// Admin pages
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Products = lazy(() => import('./pages/admin/Products'))
const Categories = lazy(() => import('./pages/admin/Categories'))
const Inventory = lazy(() => import('./pages/admin/Inventory'))
const Suppliers = lazy(() => import('./pages/admin/Suppliers'))
const PurchaseOrders = lazy(() => import('./pages/admin/PurchaseOrders'))
const Production = lazy(() => import('./pages/admin/Production'))
const Disposal = lazy(() => import('./pages/admin/Disposal'))
const Orders = lazy(() => import('./pages/admin/Orders'))
const Reports = lazy(() => import('./pages/admin/Reports'))
const Settings = lazy(() => import('./pages/admin/Settings'))
const Analytics = lazy(() => import('./pages/admin/Analytics'))
const QRGenerator = lazy(() => import('./pages/admin/QRGenerator'))

// Staff pages
const POS = lazy(() => import('./pages/staff/POS'))
const StaffOrders = lazy(() => import('./pages/staff/StaffOrders'))
const Payments = lazy(() => import('./pages/staff/Payments'))

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <Suspense fallback={<LoadingScreen />}>
            <Routes>
              <Route path="/" element={<Login />} />
              <Route path="/login" element={<Login />} />

              {/* Admin Routes */}
              <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<Products />} />
                <Route path="categories" element={<Categories />} />
                <Route path="inventory" element={<Inventory />} />
                <Route path="suppliers" element={<Suppliers />} />
                <Route path="purchase-orders" element={<PurchaseOrders />} />
                <Route path="production" element={<Production />} />
                <Route path="disposal" element={<Disposal />} />
                <Route path="orders" element={<Orders />} />
                <Route path="reports" element={<Reports />} />
                <Route path="settings" element={<Settings />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="qr-generator" element={<QRGenerator />} />
              </Route>

              {/* Staff Routes */}
              <Route path="/staff" element={<ProtectedRoute role="staff"><StaffLayout /></ProtectedRoute>}>
                <Route index element={<POS />} />
                <Route path="orders" element={<StaffOrders />} />
                <Route path="payments" element={<Payments />} />
              </Route>

              {/* Kitchen */}
              <Route path="/kitchen" element={<ProtectedRoute role="staff"><KitchenPanel /></ProtectedRoute>} />

              {/* Customer Routes */}
              <Route path="/menu" element={<CustomerMenu />} />
              <Route path="/cart" element={<CustomerCart />} />
              <Route path="/checkout" element={<CustomerCheckout />} />
              <Route path="/track/:orderNumber" element={<CustomerTracking />} />
            </Routes>
          </Suspense>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

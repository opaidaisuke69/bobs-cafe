import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'
import { useCart } from '../../context/CartContext'
import { useTheme } from '../../context/ThemeContext'
import toast from 'react-hot-toast'
import logo from '../../assets/global/logo.jpg'

export default function CustomerMenu() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const { addItem, itemCount, items: cartItems } = useCart()
  const { dark, toggle } = useTheme()

  const { data: products } = useQuery({
    queryKey: ['menu-products', search, category],
    queryFn: () => api.get('/menu/products', { params: { search, category: category !== 'all' ? category : undefined } }).then(r => r.data),
  })

  const { data: categories } = useQuery({
    queryKey: ['menu-categories'],
    queryFn: () => api.get('/menu/categories').then(r => r.data),
  })

  // Calculate real-time remaining qty per product considering shared ingredients in cart
  const productMaxQty = useMemo(() => {
    if (!products) return {}

    const ingredientStock = {}
    const allProducts = products || []

    allProducts.forEach(product => {
      if (!product.recipe || product.recipe.length === 0) return
      product.recipe.forEach(r => {
        const ingId = r.ingredient_id
        const needed = parseFloat(r.quantity)
        if (needed > 0 && product.max_qty > 0) {
          const estimatedStock = product.max_qty * needed
          if (!ingredientStock[ingId] || estimatedStock > ingredientStock[ingId]) {
            ingredientStock[ingId] = estimatedStock
          }
        }
      })
    })

    cartItems.forEach(cartItem => {
      const product = allProducts.find(p => p.id === cartItem.id)
      if (!product || !product.recipe) return
      product.recipe.forEach(r => {
        const consumed = parseFloat(r.quantity) * cartItem.quantity
        if (ingredientStock[r.ingredient_id] !== undefined) {
          ingredientStock[r.ingredient_id] -= consumed
        }
      })
    })

    const maxMap = {}
    allProducts.forEach(product => {
      if (!product.recipe || product.recipe.length === 0) {
        maxMap[product.id] = 0
        return
      }
      let maxAdditional = Infinity
      product.recipe.forEach(r => {
        const available = ingredientStock[r.ingredient_id] || 0
        const needed = parseFloat(r.quantity)
        if (needed > 0) {
          maxAdditional = Math.min(maxAdditional, Math.floor(available / needed))
        }
      })
      maxMap[product.id] = maxAdditional === Infinity ? 0 : Math.max(0, maxAdditional)
    })

    return maxMap
  }, [products, cartItems])

  const handleAdd = (product) => {
    if (product.available === false) {
      toast.error(`${product.name} is currently unavailable`)
      return
    }
    const remaining = productMaxQty[product.id] || 0
    if (remaining <= 0) {
      toast.error(`${product.name} - No stock available`)
      return
    }
    addItem(product)
    toast.success(`${product.name} added to cart`, { icon: '🛒', duration: 1500 })
  }

  const displayProducts = (products || [])
    .filter(p => category === 'all' || p.category === category)
    .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50 dark:from-gray-950 dark:to-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl shadow-sm">
        <div className="max-w-lg mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="Cafe BOBS" className="w-9 h-9 rounded-full object-cover ring-2 ring-primary/20" />
            <div>
              <span className="font-bold text-sm">Cafe BOBS</span>
              <p className="text-[10px] text-gray-400 -mt-0.5">Fresh brewed daily</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggle} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              {dark ? '☀️' : '🌙'}
            </button>
            <Link to="/cart" className="relative w-9 h-9 rounded-full flex items-center justify-center bg-primary/10 hover:bg-primary/20 transition-colors">
              <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
              </svg>
              {itemCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center"
                >
                  {itemCount}
                </motion.span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pb-24">
        {/* Hero */}
        <div className="pt-6 pb-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">What would you like<br />to order today? ☕</h1>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search coffee, pastries..."
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-sm"
          />
        </div>

        {/* Categories */}
        <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide -mx-4 px-4">
          <button
            onClick={() => setCategory('all')}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              category === 'all'
                ? 'bg-primary text-white shadow-md shadow-primary/25'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
            }`}
          >
            🍽️ All
          </button>
          {(categories || []).map(c => (
            <button
              key={c.id}
              onClick={() => setCategory(c.name)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                category === c.name
                  ? 'bg-primary text-white shadow-md shadow-primary/25'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <AnimatePresence mode="popLayout">
            {displayProducts.map((product, i) => {
              const remaining = productMaxQty[product.id] || 0
              const isUnavailable = product.available === false || remaining <= 0
              const cartItem = cartItems.find(ci => ci.id === product.id)
              const cartQty = cartItem ? cartItem.quantity : 0

              return (
                <motion.div
                  key={product.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: i * 0.03 }}
                  className={`relative rounded-2xl overflow-hidden bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 ${isUnavailable ? 'opacity-50' : ''}`}
                >
                  {/* Cart badge */}
                  {cartQty > 0 && (
                    <span className="absolute top-2 left-2 z-10 w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shadow-md">
                      {cartQty}
                    </span>
                  )}

                  {/* Image */}
                  <div className="relative w-full aspect-square bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
                    {product.image && product.image.length > 4 ? (
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-5xl">{product.image || '📦'}</span>
                    )}

                    {/* Unavailable overlay */}
                    {isUnavailable && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">Unavailable</span>
                      </div>
                    )}

                    {/* Stock indicator */}
                    {!isUnavailable && remaining <= 5 && (
                      <span className="absolute top-2 right-2 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
                        {remaining} left
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-3">
                    <h3 className="font-semibold text-sm truncate text-gray-900 dark:text-white">{product.name}</h3>
                    {product.description && (
                      <p className="text-[11px] text-gray-400 truncate mt-0.5">{product.description}</p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-primary font-bold text-sm">{formatCurrency(product.price)}</span>
                      <button
                        onClick={() => handleAdd(product)}
                        disabled={isUnavailable}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all active:scale-90 ${
                          isUnavailable
                            ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                            : 'bg-primary text-white shadow-md shadow-primary/30 hover:shadow-lg hover:shadow-primary/40'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        {displayProducts.length === 0 && (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-gray-500 font-medium">No items found</p>
            <p className="text-xs text-gray-400 mt-1">Try a different search or category</p>
          </div>
        )}
      </main>

      {/* Floating Cart Button */}
      {itemCount > 0 && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="fixed bottom-6 left-4 right-4 z-50 max-w-lg mx-auto"
        >
          <Link
            to="/cart"
            className="flex items-center justify-between w-full px-5 py-4 rounded-2xl bg-primary text-white shadow-xl shadow-primary/30 hover:shadow-2xl hover:shadow-primary/40 transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm font-bold">{itemCount}</span>
              <span className="font-semibold">View Cart</span>
            </div>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </motion.div>
      )}
    </div>
  )
}

import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { useCart } from '../../context/CartContext'
import { formatCurrency } from '../../utils/helpers'
import toast from 'react-hot-toast'
import api from '../../utils/api'

export default function CustomerCart() {
  const { items, updateQuantity, removeItem, total, itemCount } = useCart()

  const { data: products } = useQuery({
    queryKey: ['menu-products'],
    queryFn: () => api.get('/menu/products').then(r => r.data),
  })

  // Calculate remaining stock per product considering shared ingredients
  const productMaxQty = useMemo(() => {
    if (!products) return {}

    const ingredientStock = {}
    products.forEach(product => {
      if (!product.recipe || product.recipe.length === 0) return
      product.recipe.forEach(r => {
        const needed = parseFloat(r.quantity)
        if (needed > 0 && product.max_qty > 0) {
          const estimatedStock = product.max_qty * needed
          if (!ingredientStock[r.ingredient_id] || estimatedStock > ingredientStock[r.ingredient_id]) {
            ingredientStock[r.ingredient_id] = estimatedStock
          }
        }
      })
    })

    items.forEach(cartItem => {
      const product = products.find(p => p.id === cartItem.id)
      if (!product || !product.recipe) return
      product.recipe.forEach(r => {
        const consumed = parseFloat(r.quantity) * cartItem.quantity
        if (ingredientStock[r.ingredient_id] !== undefined) {
          ingredientStock[r.ingredient_id] -= consumed
        }
      })
    })

    const maxMap = {}
    products.forEach(product => {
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
  }, [products, items])

  const handleIncrease = (item) => {
    const remaining = productMaxQty[item.id] || 0
    if (remaining <= 0) {
      toast.error(`${item.name} - No more stock available`)
      return
    }
    updateQuantity(item.id, item.quantity + 1)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Link to="/menu" className="text-primary hover:underline text-sm">← Back to Menu</Link>
          <h1 className="font-bold">Cart ({itemCount})</h1>
          <div />
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {items.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-4">🛒</p>
            <p className="text-gray-500">Your cart is empty</p>
            <Link to="/menu" className="btn-primary mt-4 inline-block">Browse Menu</Link>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {items.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800"
                >
                  <div className="w-12 h-12 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                    {item.image && item.image.length > 4 ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl">{item.image || '📦'}</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium">{item.name}</h3>
                    <p className="text-sm text-primary font-bold">{formatCurrency(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center">-</button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <button onClick={() => handleIncrease(item)} disabled={(productMaxQty[item.id] || 0) <= 0} className={`w-8 h-8 rounded-lg flex items-center justify-center ${(productMaxQty[item.id] || 0) <= 0 ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed' : 'bg-gray-100 dark:bg-gray-800'}`}>+</button>
                  </div>
                  <button onClick={() => removeItem(item.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg">✕</button>
                </motion.div>
              ))}
            </div>

            <div className="mt-6 p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(total)}</span>
              </div>
              <Link to="/checkout" className="btn-primary w-full mt-4 text-center block">
                Proceed to Checkout
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

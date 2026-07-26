import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../../utils/api'
import { formatCurrency } from '../../utils/helpers'
import { useCart } from '../../context/CartContext'
import { useTheme } from '../../context/ThemeContext'
import SearchInput from '../../components/ui/SearchInput'
import toast from 'react-hot-toast'
import logo from '../../assets/global/logo.jpg'

export default function CustomerMenu() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const { addItem, itemCount } = useCart()
  const { dark, toggle } = useTheme()

  const { data: products } = useQuery({
    queryKey: ['menu-products', search, category],
    queryFn: () => api.get('/menu/products', { params: { search, category: category !== 'all' ? category : undefined } }).then(r => r.data),
  })

  const { data: categories } = useQuery({
    queryKey: ['menu-categories'],
    queryFn: () => api.get('/menu/categories').then(r => r.data),
  })

  const handleAdd = (product) => {
    addItem(product)
    toast.success(`${product.name} added to cart`)
  }

  const defaultProducts = [
    { id: 1, name: 'Caramel Latte', price: 165, category: 'Coffee', image: '☕', description: 'Smooth espresso with caramel' },
    { id: 2, name: 'Iced Americano', price: 135, category: 'Coffee', image: '🧊', description: 'Bold espresso over ice' },
    { id: 3, name: 'Matcha Frappe', price: 185, category: 'Non Coffee', image: '🍵', description: 'Creamy matcha blend' },
    { id: 4, name: 'Classic Milk Tea', price: 120, category: 'Milk Tea', image: '🧋', description: 'Pearl milk tea classic' },
    { id: 5, name: 'Butter Croissant', price: 95, category: 'Pastries', image: '🥐', description: 'Freshly baked French pastry' },
    { id: 6, name: 'Cheesecake Slice', price: 155, category: 'Desserts', image: '🍰', description: 'Rich NY cheesecake' },
    { id: 7, name: 'Espresso', price: 110, category: 'Coffee', image: '☕', description: 'Pure bold espresso' },
    { id: 8, name: 'Mocha Frappe', price: 175, category: 'Coffee', image: '☕', description: 'Chocolate coffee blend' },
  ]

  const defaultCategories = [
    { id: 1, name: 'Coffee' }, { id: 2, name: 'Non Coffee' }, { id: 3, name: 'Milk Tea' },
    { id: 4, name: 'Pastries' }, { id: 5, name: 'Desserts' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={logo} alt="Cafe BOBS" className="w-8 h-8 rounded-lg object-cover" />
            <span className="font-bold">Cafe BOBS</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={toggle} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">{dark ? '☀️' : '🌙'}</button>
            <Link to="/cart" className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
              🛒
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs rounded-full flex items-center justify-center">{itemCount}</span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-4">Our Menu</h1>

        <SearchInput onSearch={setSearch} placeholder="Search menu..." />

        <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
          <button onClick={() => setCategory('all')} className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${category === 'all' ? 'bg-primary text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'}`}>All</button>
          {(categories || defaultCategories).map(c => (
            <button key={c.id} onClick={() => setCategory(c.name)} className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${category === c.name ? 'bg-primary text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'}`}>{c.name}</button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          {(products || defaultProducts)
            .filter(p => category === 'all' || p.category === category)
            .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()))
            .map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm"
              >
                <div className="text-4xl">{product.image || '📦'}</div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold truncate">{product.name}</h3>
                  <p className="text-xs text-gray-500 truncate">{product.description}</p>
                  <p className="text-primary font-bold mt-1">{formatCurrency(product.price)}</p>
                </div>
                <button onClick={() => handleAdd(product)} className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-primary-dark transition-colors active:scale-90">
                  +
                </button>
              </motion.div>
            ))}
        </div>
      </main>
    </div>
  )
}

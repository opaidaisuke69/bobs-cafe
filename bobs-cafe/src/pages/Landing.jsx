import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.6 }
}

const featuredProducts = [
  { name: 'Caramel Latte', price: 165, image: '☕', desc: 'Smooth espresso with caramel drizzle' },
  { name: 'Matcha Frappe', price: 185, image: '🍵', desc: 'Creamy matcha blended with ice' },
  { name: 'Croissant', price: 95, image: '🥐', desc: 'Buttery flaky French pastry' },
  { name: 'Iced Americano', price: 135, image: '🧊', desc: 'Bold espresso over ice' },
  { name: 'Cheesecake', price: 155, image: '🍰', desc: 'Rich New York style cheesecake' },
  { name: 'Milk Tea', price: 120, image: '🧋', desc: 'Classic pearl milk tea' },
]

const reviews = [
  { name: 'Maria S.', text: 'Best coffee in town! The ambiance is perfect for working.', rating: 5 },
  { name: 'John D.', text: 'Love the pastries here. Fresh every morning!', rating: 5 },
  { name: 'Ana R.', text: 'Quick service and amazing lattes. My daily go-to.', rating: 4 },
]

export default function Landing() {
  const { dark, toggle } = useTheme()

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-white font-bold text-lg">B</div>
            <span className="text-xl font-bold">Cafe BOBS</span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={toggle} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
              {dark ? '☀️' : '🌙'}
            </button>
            <Link to="/menu" className="text-sm font-medium hover:text-primary transition-colors">Menu</Link>
            <Link to="/login" className="btn-primary text-sm !px-4 !py-2">Login</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 bg-gradient-to-br from-primary/5 via-accent-light/20 to-white dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12">
          <motion.div className="flex-1 text-center lg:text-left" {...fadeUp}>
            <h1 className="text-5xl lg:text-7xl font-bold leading-tight">
              Your Perfect
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent"> Coffee </span>
              Awaits
            </h1>
            <p className="mt-6 text-lg text-gray-600 dark:text-gray-400 max-w-lg">
              Experience premium handcrafted beverages and freshly baked pastries at Cafe BOBS. Order ahead with our QR menu.
            </p>
            <div className="mt-8 flex flex-wrap gap-4 justify-center lg:justify-start">
              <Link to="/menu" className="btn-primary text-lg">View Menu</Link>
              <a href="#about" className="btn-secondary text-lg">Learn More</a>
            </div>
          </motion.div>
          <motion.div
            className="flex-1 text-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <div className="text-[12rem] leading-none">☕</div>
          </motion.div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div className="text-center mb-12" {...fadeUp}>
            <h2 className="text-3xl font-bold">Featured Products</h2>
            <p className="text-gray-500 mt-2">Our most loved items</p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product, i) => (
              <motion.div
                key={product.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="glass-card hover:shadow-xl transition-shadow cursor-pointer group"
              >
                <div className="text-6xl mb-4 group-hover:scale-110 transition-transform">{product.image}</div>
                <h3 className="text-lg font-bold">{product.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{product.desc}</p>
                <p className="text-primary font-bold mt-2">₱{product.price}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-20 px-6 bg-gradient-to-br from-primary/5 to-accent-light/10 dark:from-gray-900 dark:to-gray-950">
        <div className="max-w-7xl mx-auto">
          <motion.div className="max-w-3xl mx-auto text-center" {...fadeUp}>
            <h2 className="text-3xl font-bold">About Cafe BOBS</h2>
            <p className="text-gray-600 dark:text-gray-400 mt-4 text-lg leading-relaxed">
              Founded with a passion for great coffee and warm hospitality, Cafe BOBS brings you premium beverages crafted with care. 
              Every cup tells a story of quality beans, skilled baristas, and a commitment to your perfect coffee moment.
            </p>
            <div className="grid grid-cols-3 gap-6 mt-10">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">5+</div>
                <div className="text-sm text-gray-500 mt-1">Years Serving</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">50+</div>
                <div className="text-sm text-gray-500 mt-1">Menu Items</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">10K+</div>
                <div className="text-sm text-gray-500 mt-1">Happy Customers</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Reviews */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div className="text-center mb-12" {...fadeUp}>
            <h2 className="text-3xl font-bold">Customer Reviews</h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((review, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="glass-card"
              >
                <div className="flex gap-1 mb-3">
                  {Array.from({ length: review.rating }).map((_, j) => (
                    <span key={j} className="text-accent">★</span>
                  ))}
                </div>
                <p className="text-gray-600 dark:text-gray-400 italic">"{review.text}"</p>
                <p className="mt-3 font-semibold text-sm">{review.name}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* QR Promo */}
      <section className="py-20 px-6 bg-gradient-to-r from-primary to-primary-light text-white">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div {...fadeUp}>
            <h2 className="text-3xl font-bold">Order from Your Phone</h2>
            <p className="mt-4 text-white/80 text-lg">Scan our QR code to browse the menu, customize your order, and skip the line. No app download needed.</p>
            <Link to="/menu" className="inline-block mt-8 bg-white text-primary font-bold px-8 py-4 rounded-xl hover:bg-gray-100 transition-colors">
              View Digital Menu
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div className="text-center mb-12" {...fadeUp}>
            <h2 className="text-3xl font-bold">Visit Us</h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="glass-card">
              <div className="text-3xl mb-3">📍</div>
              <h3 className="font-bold">Location</h3>
              <p className="text-gray-500 text-sm mt-1">123 Coffee Street, Manila, Philippines</p>
            </div>
            <div className="glass-card">
              <div className="text-3xl mb-3">🕐</div>
              <h3 className="font-bold">Hours</h3>
              <p className="text-gray-500 text-sm mt-1">Mon-Sun: 7:00 AM - 10:00 PM</p>
            </div>
            <div className="glass-card">
              <div className="text-3xl mb-3">📞</div>
              <h3 className="font-bold">Contact</h3>
              <p className="text-gray-500 text-sm mt-1">+63 912 345 6789</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-white font-bold text-sm">B</div>
            <span className="font-bold">Cafe BOBS</span>
          </div>
          <p className="text-sm text-gray-500">© 2026 Cafe BOBS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

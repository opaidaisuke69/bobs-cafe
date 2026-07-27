import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import api from '../../utils/api'
import { formatCurrency, generateOrderNumber } from '../../utils/helpers'
import Modal from '../../components/ui/Modal'
import SearchInput from '../../components/ui/SearchInput'

const paymentMethods = ['Cash', 'GCash', 'Maya', 'GoTyme', 'GrabPay', 'Other E-wallet']
const discountTypes = [{ label: 'None', value: 0 }, { label: 'Senior (20%)', value: 20 }, { label: 'PWD (20%)', value: 20 }]

const defaultProducts = [
  { id: 1, name: 'Caramel Latte', price: 165, category: 'Coffee', image: '☕' },
  { id: 2, name: 'Iced Americano', price: 135, category: 'Coffee', image: '🧊' },
  { id: 3, name: 'Matcha Frappe', price: 185, category: 'Non Coffee', image: '🍵' },
  { id: 4, name: 'Classic Milk Tea', price: 120, category: 'Milk Tea', image: '🧋' },
  { id: 5, name: 'Butter Croissant', price: 95, category: 'Pastries', image: '🥐' },
  { id: 6, name: 'Cheesecake', price: 155, category: 'Desserts', image: '🍰' },
  { id: 7, name: 'Espresso', price: 110, category: 'Coffee', image: '☕' },
  { id: 8, name: 'Mocha', price: 175, category: 'Coffee', image: '☕' },
]

const defaultCategories = [
  { id: 1, name: 'Coffee' }, { id: 2, name: 'Non Coffee' }, { id: 3, name: 'Milk Tea' },
  { id: 4, name: 'Pastries' }, { id: 5, name: 'Desserts' }, { id: 6, name: 'Snacks' },
]

export default function POS() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [cart, setCart] = useState([])
  const [orderType, setOrderType] = useState('dine_in')
  const [tableNumber, setTableNumber] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [cashReceived, setCashReceived] = useState('')
  const [referenceNumber, setReferenceNumber] = useState('')
  const [discount, setDiscount] = useState(0)
  const [showCheckout, setShowCheckout] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [receiptItems, setReceiptItems] = useState([])
  const [receiptTotals, setReceiptTotals] = useState({ subtotal: 0, vat: 0, total: 0, payment: '', orderType: '', tableNumber: '' })

  // Table number modal for dine
  const [showTableModal, setShowTableModal] = useState(false)
  const [tempTableNumber, setTempTableNumber] = useState('')
  const [tableModalSource, setTableModalSource] = useState('checkout') // 'checkout' or 'dine'

  // Pay Table state
  const [showPayTable, setShowPayTable] = useState(false)
  const [searchTable, setSearchTable] = useState('')
  const [tableOrders, setTableOrders] = useState(null)
  const [tablePaymentMethod, setTablePaymentMethod] = useState('Cash')
  const [tableCashReceived, setTableCashReceived] = useState('')
  const [tableRefNumber, setTableRefNumber] = useState('')
  const [tableDiscount, setTableDiscount] = useState(0)

  // Search Order state
  const [showSearchOrder, setShowSearchOrder] = useState(false)
  const [searchOrderNumber, setSearchOrderNumber] = useState('')
  const [foundOrder, setFoundOrder] = useState(null)
  const [orderPaymentMethod, setOrderPaymentMethod] = useState('Cash')
  const [orderCashReceived, setOrderCashReceived] = useState('')
  const [orderRefNumber, setOrderRefNumber] = useState('')
  const [orderDiscount, setOrderDiscount] = useState(0)

  const queryClient = useQueryClient()
  const searchInputRef = useRef(null)
  const cashInputRef = useRef(null)
  const tableCashInputRef = useRef(null)
  const orderCashInputRef = useRef(null)
  const [selectedProductIndex, setSelectedProductIndex] = useState(-1)
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState(0) // 0 = 'All'

  const { data: products } = useQuery({
    queryKey: ['products', search, category],
    queryFn: () => api.get('/products', { params: { search, category: category !== 'all' ? category : undefined } }).then(r => r.data),
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then(r => r.data),
  })

  const orderMutation = useMutation({
    mutationFn: (data) => api.post('/orders', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      setReceipt(res.data)
      setReceiptItems([...cart])
      setReceiptTotals({ subtotal, vat: vatAmount, total, payment: paymentMethod === '__dine__' ? 'Pending' : paymentMethod, orderType, tableNumber, cashReceived: paymentMethod === 'Cash' ? parseFloat(cashReceived) : 0 })
      setShowCheckout(false)
      setShowReceipt(true)
      setCart([])
      toast.success('Order placed successfully!')
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Error placing order'),
  })

  const payTableMutation = useMutation({
    mutationFn: (data) => api.post('/orders/pay-table', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      // Build receipt data from table orders
      setReceipt({ receipt_number: res.data?.receipt_number || `RC-TBL-${searchTable}`, order_number: tableOrders.map(o => o.order_number).join(', ') })
      const items = tableOrders.flatMap(o => (o.items || []).map((i, idx) => ({ id: `${o.id}-${idx}`, name: i.name, quantity: i.qty, price: parseFloat(i.price || 0) })))
      setReceiptItems(items)
      setReceiptTotals({ subtotal: tableSubtotal, vat: tableVat, total: tableTotal, payment: tablePaymentMethod, orderType: 'dine_in', tableNumber: searchTable, cashReceived: tablePaymentMethod === 'Cash' ? parseFloat(tableCashReceived) : 0 })
      setShowPayTable(false)
      setShowReceipt(true)
      setTableOrders(null)
      setSearchTable('')
      toast.success('Table payment processed!')
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Error processing payment'),
  })

  const handleSearchOrder = async (orderNum) => {
    const num = orderNum || searchOrderNumber
    if (!num) { toast.error('Enter an order number'); return }
    // Only search if it looks like an order number (digits only)
    const cleanNum = String(num).replace(/\D/g, '')
    if (!cleanNum || cleanNum.length < 4) { toast.error('Invalid order number'); setShowSearchOrder(false); return }
    try {
      const res = await api.get(`/orders/by-number`, { params: { order_number: cleanNum } })
      if (res.data) {
        setFoundOrder(res.data)
        setSearchOrderNumber(cleanNum)
      } else {
        toast.error('Order not found')
        setFoundOrder(null)
        setShowSearchOrder(false)
      }
    } catch {
      toast.error('Order not found')
      setFoundOrder(null)
      setShowSearchOrder(false)
    }
  }

  const payOrderMutation = useMutation({
    mutationFn: (data) => api.post('/orders/pay-order', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      const orderItems = (foundOrder?.items || []).map((i, idx) => ({ id: `ord-${idx}`, name: i.name, quantity: i.qty, price: parseFloat(i.price || 0) }))
      const orderTotal = parseFloat(foundOrder?.total || 0)
      const disc = orderTotal * (orderDiscount / 100)
      const vat = (orderTotal - disc) * 0.12
      const finalTotal = orderTotal - disc + vat
      setReceipt({ receipt_number: res.data?.receipt_number || `RC-${searchOrderNumber}`, order_number: searchOrderNumber })
      setReceiptItems(orderItems)
      setReceiptTotals({ subtotal: orderTotal, vat, total: finalTotal, payment: orderPaymentMethod, orderType: foundOrder?.order_type || 'take_out', tableNumber: foundOrder?.table_number || '', cashReceived: orderPaymentMethod === 'Cash' ? parseFloat(orderCashReceived) : 0 })
      setShowSearchOrder(false)
      setShowReceipt(true)
      setFoundOrder(null)
      setSearchOrderNumber('')
      toast.success('Payment processed!')
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Error processing payment'),
  })

  const handlePayOrder = () => {
    const orderTotal = parseFloat(foundOrder?.total || 0)
    const disc = orderTotal * (orderDiscount / 100)
    const vat = (orderTotal - disc) * 0.12
    const finalTotal = orderTotal - disc + vat
    payOrderMutation.mutate({
      order_id: foundOrder.source !== 'pending' ? foundOrder.id : null,
      pending_id: foundOrder.source === 'pending' ? foundOrder.id : null,
      payment_method: orderPaymentMethod,
      discount_percentage: orderDiscount,
      cash_received: orderPaymentMethod === 'Cash' ? parseFloat(orderCashReceived) : null,
      reference_number: orderPaymentMethod !== 'Cash' ? orderRefNumber : null,
      total: finalTotal,
    })
  }

  const addToCart = (product) => {
    const item = { ...product, price: parseFloat(product.price) || 0 }
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id)
      if (existing) return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i)
      return [...prev, { ...item, quantity: 1 }]
    })
  }

  const updateQty = (id, qty) => {
    if (qty <= 0) { setCart(prev => prev.filter(i => i.id !== id)); return }
    setCart(prev => prev.map(i => i.id === id ? { ...i, quantity: qty } : i))
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const discountAmount = subtotal * (discount / 100)
  const vatRate = 0.12
  const vatAmount = (subtotal - discountAmount) * vatRate
  const total = subtotal - discountAmount + vatAmount
  const change = paymentMethod === 'Cash' ? Math.max(0, parseFloat(cashReceived || 0) - total) : 0

  // Table payment calculations
  const tableSubtotal = tableOrders ? tableOrders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0) : 0
  const tableDiscountAmount = tableSubtotal * (tableDiscount / 100)
  const tableVat = (tableSubtotal - tableDiscountAmount) * vatRate
  const tableTotal = tableSubtotal - tableDiscountAmount + tableVat
  const tableChange = tablePaymentMethod === 'Cash' ? Math.max(0, parseFloat(tableCashReceived || 0) - tableTotal) : 0

  const handlePlaceOrder = (overrideTableNumber, forceDine) => {
    if (cart.length === 0) { toast.error('Cart is empty'); return }
    const finalTableNumber = overrideTableNumber || tableNumber
    if (orderType === 'dine_in' && !finalTableNumber) {
      toast.error('Please enter a table number')
      setShowCheckout(false)
      setTempTableNumber('')
      setShowTableModal(true)
      return
    }
    const isDine = forceDine || paymentMethod === '__dine__'
    const orderData = {
      order_number: generateOrderNumber(),
      order_type: orderType,
      table_number: orderType === 'dine_in' ? finalTableNumber : null,
      items: cart.map(i => ({ product_id: i.id, quantity: i.quantity, price: i.price })),
      subtotal,
      discount_percentage: isDine ? 0 : discount,
      discount_amount: isDine ? 0 : discountAmount,
      vat_amount: vatAmount,
      total,
      payment_method: isDine ? 'Pending' : paymentMethod,
      cash_received: (!isDine && paymentMethod === 'Cash') ? (parseFloat(cashReceived) || 0) : null,
      change_amount: isDine ? 0 : (change || 0),
      reference_number: (!isDine && paymentMethod !== 'Cash') ? referenceNumber : null,
    }
    orderMutation.mutate(orderData)
  }

  const generateOrderSlip = (title, items, subtotal) => {
    const vat = subtotal * 0.12
    const total = subtotal + vat
    const slipWindow = window.open('', '_blank', 'width=300,height=500')
    slipWindow.document.write(`
      <html><head><title>Order Slip</title><style>
        body { font-family: monospace; font-size: 12px; padding: 10px; width: 280px; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
        .line { border-top: 1px dashed #000; margin: 8px 0; }
        .row { display: flex; justify-content: space-between; padding-left: 10px; }
        .red { color: red; font-weight: bold; }
      </style></head><body>
        <div class="center bold">Cafe BOBS</div>
        <div class="center">Order Slip</div>
        <div class="line"></div>
        <div class="center bold">${title}</div>
        <div class="center">${new Date().toLocaleString()}</div>
        <div class="line"></div>
        ${items.map(i => `<div><b>${i.name}</b></div><div class="row"><span>x${i.qty}</span><span>₱${parseFloat(i.price).toFixed(2)}</span><span>₱${(parseFloat(i.price) * parseInt(i.qty)).toFixed(2)}</span></div>`).join('')}
        <div class="line"></div>
        <div class="row"><span>Subtotal</span><span>₱${subtotal.toFixed(2)}</span></div>
        <div class="row"><span>VAT (12%)</span><span>₱${vat.toFixed(2)}</span></div>
        <div class="row bold"><span>Total</span><span>₱${total.toFixed(2)}</span></div>
        <div class="line"></div>
        <div class="center red">*** NOT PAID ***</div>
        <div class="center">This is not an official receipt</div>
        <div class="center">Please pay at the counter</div>
        <div class="line"></div>
        <script>window.print();window.onafterprint=()=>window.close();</script>
      </body></html>
    `)
    slipWindow.document.close()
  }

  const handleSearchTable = async (tableNum) => {
    const num = tableNum || searchTable
    if (!num) { toast.error('Enter a table number'); return }
    try {
      const res = await api.get('/orders/by-table', { params: { table_number: num } })
      if (res.data && res.data.length > 0) {
        setTableOrders(res.data)
      } else {
        toast.error(`No unpaid orders for Table ${num}`)
        setTableOrders(null)
      }
    } catch {
      toast.error('Error fetching table orders')
    }
  }

  const handlePayTable = () => {
    payTableMutation.mutate({
      table_number: searchTable,
      order_ids: tableOrders.map(o => o.id),
      payment_method: tablePaymentMethod,
      discount_percentage: tableDiscount,
      cash_received: tablePaymentMethod === 'Cash' ? parseFloat(tableCashReceived) : null,
      reference_number: tablePaymentMethod !== 'Cash' ? tableRefNumber : null,
      total: tableTotal,
    })
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)

      if (e.key === 'Escape') {
        // If focused on an input, just blur it (exit input focus)
        if (isInput) {
          e.target.blur()
          return
        }
        // Otherwise close modals
        setShowCheckout(false)
        setShowTableModal(false)
        setShowPayTable(false)
        setShowSearchOrder(false)
        setShowReceipt(false)
        setSelectedProductIndex(-1)
        return
      }

      if (e.key === 'F1') {
        e.preventDefault()
        if (showPayTable && tableCashInputRef.current) tableCashInputRef.current.focus()
        else if (showSearchOrder && orderCashInputRef.current) orderCashInputRef.current.focus()
        else if (cashInputRef.current) cashInputRef.current.focus()
        return
      }

      if (e.key === 'Enter' && showCheckout && !isInput) {
        e.preventDefault()
        handlePlaceOrder()
        return
      }

      // Shift + key combos (works regardless of which shift key)
      if (e.shiftKey) {
        switch (e.code) {
          case 'KeyS': e.preventDefault(); if (searchInputRef.current) { searchInputRef.current.focus(); searchInputRef.current.select() }; return
          case 'KeyQ': e.preventDefault(); if (document.activeElement === searchInputRef.current) searchInputRef.current.blur(); setOrderType('dine_in'); return
          case 'KeyW': e.preventDefault(); if (document.activeElement === searchInputRef.current) searchInputRef.current.blur(); setOrderType('take_out'); setTableNumber(''); return
          case 'KeyC':
            e.preventDefault()
            if (document.activeElement === searchInputRef.current) searchInputRef.current.blur()
            if (cart.length > 0) {
              if (orderType === 'dine_in') { setTempTableNumber(''); setTableModalSource('checkout'); setShowTableModal(true) }
              else { setPaymentMethod('Cash'); setShowCheckout(true) }
            }
            return
          case 'KeyD':
            e.preventDefault()
            if (document.activeElement === searchInputRef.current) searchInputRef.current.blur()
            if (cart.length > 0 && orderType === 'dine_in') { setTempTableNumber(''); setTableModalSource('dine'); setShowTableModal(true) }
            return
        }
      }

      // WASD for product selection, Arrow keys for categories (only when not in input and no modal open)
      if (!isInput && !showCheckout && !showTableModal && !showPayTable && !showSearchOrder && !e.shiftKey) {
        const cols = 4
        const productList = products || defaultProducts
        const len = productList.length
        const catList = ['all', ...(categories || defaultCategories).map(c => c.name)]
        const catLen = catList.length

        switch (e.code) {
          // WASD - products
          case 'KeyA': e.preventDefault(); setSelectedProductIndex(p => p <= 0 ? len - 1 : p - 1); break
          case 'KeyD': e.preventDefault(); setSelectedProductIndex(p => p >= len - 1 ? 0 : p + 1); break
          case 'KeyW': e.preventDefault(); setSelectedProductIndex(p => p - cols < 0 ? p : p - cols); break
          case 'KeyS': e.preventDefault(); setSelectedProductIndex(p => p + cols >= len ? p : p + cols); break
          case 'Enter': e.preventDefault(); if (selectedProductIndex >= 0 && selectedProductIndex < len) addToCart(productList[selectedProductIndex]); break
          // Arrow keys - categories
          case 'ArrowLeft': e.preventDefault(); setSelectedCategoryIndex(p => { const next = p <= 0 ? catLen - 1 : p - 1; setCategory(catList[next]); return next }); break
          case 'ArrowRight': e.preventDefault(); setSelectedCategoryIndex(p => { const next = p >= catLen - 1 ? 0 : p + 1; setCategory(catList[next]); return next }); break
          case 'ArrowUp': e.preventDefault(); setSelectedCategoryIndex(p => { const next = p <= 0 ? catLen - 1 : p - 1; setCategory(catList[next]); return next }); break
          case 'ArrowDown': e.preventDefault(); setSelectedCategoryIndex(p => { const next = p >= catLen - 1 ? 0 : p + 1; setCategory(catList[next]); return next }); break
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showCheckout, showTableModal, showPayTable, showSearchOrder, cart, orderType, products, categories, selectedProductIndex, selectedCategoryIndex])

  return (
    <div className="flex h-full">
      {/* Products Panel */}
      <div className="flex-1 p-4 overflow-y-auto">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={e => {
              const val = e.target.value
              setSearch(val)
            }}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                const val = search.trim().toUpperCase()
                if (val.startsWith('PT')) {
                  const tableNum = val.slice(2).trim()
                  if (tableNum) { setSearchTable(tableNum); handleSearchTable(tableNum); setShowPayTable(true) }
                  setSearch('')
                } else if (val.startsWith('SO')) {
                  const orderNum = val.slice(2).trim().replace(/\D/g, '')
                  if (orderNum) { setSearchOrderNumber(orderNum); handleSearchOrder(orderNum); setShowSearchOrder(true) }
                  setSearch('')
                }
                // For regular text, just let the product search handle it via onChange
              }
            }}
            placeholder="Search products, PT(table#), SO(order#)"
            className="input-field pl-10"
          />
        </div>

        <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
          <button onClick={() => setCategory('all')} className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${category === 'all' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>All</button>
          {(categories || defaultCategories).map(c => (
            <button key={c.id} onClick={() => setCategory(c.name)} className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${category === c.name ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>{c.name}</button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
          {(products || defaultProducts).map((product, idx) => (
            <motion.button
              key={product.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => addToCart(product)}
              className={`p-4 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-primary hover:shadow-md transition-all text-left ${selectedProductIndex === idx ? 'ring-2 ring-primary border-primary' : ''}`}
            >
              <div className="text-3xl mb-2">{product.image || '📦'}</div>
              <p className="font-medium text-sm truncate">{product.name}</p>
              <p className="text-primary font-bold text-sm">{formatCurrency(product.price)}</p>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Cart Panel */}
      <div className="w-80 lg:w-96 border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-bold text-lg">Current Order</h2>
          <div className="flex gap-2 mt-2">
            <button onClick={() => setOrderType('dine_in')} className={`flex-1 py-2 rounded-lg text-sm font-medium ${orderType === 'dine_in' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>Dine</button>
            <button onClick={() => { setOrderType('take_out'); setTableNumber('') }} className={`flex-1 py-2 rounded-lg text-sm font-medium ${orderType === 'take_out' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>Take Out</button>
          </div>
          {orderType === 'dine_in' && tableNumber && (
            <div className="mt-2 px-3 py-2 rounded-lg bg-primary/10">
              <span className="text-sm font-medium text-primary">Table {tableNumber}</span>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {cart.length === 0 ? (
            <p className="text-center text-gray-400 py-8">No items in cart</p>
          ) : (
            cart.map(item => (
              <div key={item.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-gray-500">{formatCurrency(item.price)}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => updateQty(item.id, item.quantity - 1)} className="w-7 h-7 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-sm">-</button>
                  <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                  <button onClick={() => updateQty(item.id, item.quantity + 1)} className="w-7 h-7 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-sm">+</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">VAT (12%)</span>
            <span>{formatCurrency(vatAmount)}</span>
          </div>
          <div className="flex justify-between font-bold text-lg border-t border-gray-200 dark:border-gray-700 pt-2">
            <span>Total</span>
            <span className="text-primary">{formatCurrency(total)}</span>
          </div>
          <button
            onClick={() => {
              if (orderType === 'dine_in') {
                setTempTableNumber('')
                setTableModalSource('checkout')
                setShowTableModal(true)
                return
              }
              setPaymentMethod('Cash')
              setShowCheckout(true)
            }}
            disabled={cart.length === 0}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Checkout
          </button>
          {orderType === 'dine_in' && (
            <button
              onClick={() => {
                setTempTableNumber('')
                setTableModalSource('dine')
                setShowTableModal(true)
              }}
              disabled={cart.length === 0}
              className="w-full mt-2 py-3 rounded-xl font-semibold text-sm border-2 border-primary text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🍽️ Dine (Pay Later)
            </button>
          )}
        </div>
      </div>

      {/* Table Number Modal */}
      <Modal isOpen={showTableModal} onClose={() => setShowTableModal(false)} title="Table / Buzzer / Customer Number" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Enter the Table / Buzzer / Customer number to proceed.</p>
          <input
            value={tempTableNumber}
            onChange={e => setTempTableNumber(e.target.value)}
            className="input-field text-center text-2xl font-bold"
            placeholder="e.g. 5"
            autoFocus
            onKeyDown={e => {
              if (e.key === 'Enter' && tempTableNumber.trim()) {
                const num = tempTableNumber.trim()
                setTableNumber(num)
                setOrderType('dine_in')
                setShowTableModal(false)
                if (tableModalSource === 'checkout') {
                  setPaymentMethod('Cash')
                  setShowCheckout(true)
                } else {
                  setPaymentMethod('__dine__')
                  setTimeout(() => handlePlaceOrder(num, true), 0)
                }
              }
            }}
          />
          <button
            onClick={() => {
              if (!tempTableNumber.trim()) { toast.error('Please enter a number'); return }
              const num = tempTableNumber.trim()
              setTableNumber(num)
              setOrderType('dine_in')
              setShowTableModal(false)
              if (tableModalSource === 'checkout') {
                setPaymentMethod('Cash')
                setShowCheckout(true)
              } else {
                setPaymentMethod('__dine__')
                setTimeout(() => handlePlaceOrder(num, true), 0)
              }
            }}
            className="btn-primary w-full"
          >
            {tableModalSource === 'checkout' ? '💰 Proceed to Checkout' : '🍽️ Send to Kitchen'}
          </button>
        </div>
      </Modal>

      {/* Checkout Modal */}
      <Modal isOpen={showCheckout} onClose={() => setShowCheckout(false)} title="Checkout" size="md">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Discount</label>
            <select value={discount} onChange={e => setDiscount(Number(e.target.value))} className="input-field mt-1">
              {discountTypes.map(d => <option key={d.label} value={d.value}>{d.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Payment Method</label>
            <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="input-field mt-1">
              {paymentMethods.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          {paymentMethod === 'Cash' ? (
            <div>
              <label className="text-sm font-medium">Cash Received</label>
              <input ref={cashInputRef} type="number" value={cashReceived} onChange={e => setCashReceived(e.target.value)} className="input-field mt-1" placeholder="0.00" />
              {change > 0 && <p className="text-sm text-green-600 mt-1">Change: {formatCurrency(change)}</p>}
            </div>
          ) : (
            <div>
              <label className="text-sm font-medium">Reference Number</label>
              <input value={referenceNumber} onChange={e => setReferenceNumber(e.target.value)} className="input-field mt-1" placeholder="Transaction reference" />
            </div>
          )}

          <div className="border-t border-gray-200 dark:border-gray-700 pt-3 space-y-1">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount ({discount}%)</span><span>-{formatCurrency(discountAmount)}</span></div>}
            <div className="flex justify-between text-sm"><span>VAT (12%)</span><span>{formatCurrency(vatAmount)}</span></div>
            <div className="flex justify-between font-bold text-lg"><span>Total</span><span className="text-primary">{formatCurrency(total)}</span></div>
          </div>
          <button onClick={() => handlePlaceOrder()} disabled={orderMutation.isPending} className="btn-primary w-full disabled:opacity-50">
            {orderMutation.isPending ? 'Processing...' : 'Place Order'}
          </button>
        </div>
      </Modal>

      {/* Pay Table Modal */}
      <Modal isOpen={showPayTable} onClose={() => { setShowPayTable(false); setTableOrders(null) }} title="💳 Pay Table" size="md">
        <div className="space-y-4">
          {tableOrders && (
            <>
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                <div className="text-center mb-3">
                  <h4 className="font-bold">Table {searchTable}</h4>
                  <p className="text-xs text-gray-500">{tableOrders.length} order(s)</p>
                </div>
                <div className="space-y-1 max-h-52 overflow-y-auto">
                  {tableOrders.flatMap(order => (order.items || []).map((item, idx) => (
                    <div key={`${order.id}-${idx}`} className="flex justify-between text-sm py-1">
                      <span>{item.qty}x {item.name}</span>
                      <span>{formatCurrency(item.price * item.qty)}</span>
                    </div>
                  )))}
                </div>
                <hr className="my-2 border-dashed border-gray-300 dark:border-gray-600" />
                <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatCurrency(tableSubtotal)}</span></div>
                <div className="flex justify-between text-sm text-gray-500"><span>VAT (12%)</span><span>{formatCurrency(tableVat)}</span></div>
                {tableDiscount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount ({tableDiscount}%)</span><span>-{formatCurrency(tableDiscountAmount)}</span></div>}
                <hr className="my-2 border-dashed border-gray-300 dark:border-gray-600" />
                <div className="flex justify-between font-bold text-lg"><span>Total</span><span className="text-primary">{formatCurrency(tableTotal)}</span></div>
              </div>
              <div><label className="text-sm font-medium">Discount</label><select value={tableDiscount} onChange={e => setTableDiscount(Number(e.target.value))} className="input-field mt-1">{discountTypes.map(d => <option key={d.label} value={d.value}>{d.label}</option>)}</select></div>
              <div><label className="text-sm font-medium">Payment Method</label><select value={tablePaymentMethod} onChange={e => setTablePaymentMethod(e.target.value)} className="input-field mt-1">{paymentMethods.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
              {tablePaymentMethod === 'Cash' ? (
                <div><label className="text-sm font-medium">Cash Received</label><input ref={tableCashInputRef} type="number" value={tableCashReceived} onChange={e => setTableCashReceived(e.target.value)} className="input-field mt-1" placeholder="0.00" />{tableChange > 0 && <p className="text-sm text-green-600 mt-1">Change: {formatCurrency(tableChange)}</p>}</div>
              ) : (
                <div><label className="text-sm font-medium">Reference Number</label><input value={tableRefNumber} onChange={e => setTableRefNumber(e.target.value)} className="input-field mt-1" placeholder="Transaction reference" /></div>
              )}
              <button onClick={handlePayTable} disabled={payTableMutation.isPending || (tablePaymentMethod === 'Cash' && parseFloat(tableCashReceived || 0) < tableTotal)} className="btn-primary w-full disabled:opacity-50">{payTableMutation.isPending ? 'Processing...' : `Pay Table ${searchTable}`}</button>
              <button onClick={() => { generateOrderSlip(`Table ${searchTable}`, tableOrders.flatMap(o => (o.items || []).map(i => ({ name: i.name, qty: i.qty, price: i.price }))), tableTotal) }} className="w-full mt-2 py-3 rounded-xl font-semibold text-sm border-2 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">🧾 Generate Order Slip (Not Paid)</button>
            </>
          )}
          {!tableOrders && <p className="text-center text-gray-400 py-4">Searching...</p>}
        </div>
      </Modal>

      {/* Search Order Modal */}
      <Modal isOpen={showSearchOrder} onClose={() => { setShowSearchOrder(false); setFoundOrder(null) }} title="🔍 Search Order" size="md">
        <div className="space-y-4">
          {foundOrder && (
            <>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold">Order #{foundOrder.order_number}</h4>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700">{foundOrder.order_type === 'dine_in' ? `Table ${foundOrder.table_number}` : 'Take Out'}</span>
                </div>
                <div className="space-y-1">
                  {(foundOrder.items || []).map((item, i) => (
                    <div key={i} className="flex justify-between text-sm"><span>{item.qty}x {item.name}</span><span>{formatCurrency(item.price * item.qty)}</span></div>
                  ))}
                </div>
                <hr className="my-2 border-dashed border-gray-300 dark:border-gray-600" />
                <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatCurrency(foundOrder.total)}</span></div>
                <div className="flex justify-between text-sm text-gray-500"><span>VAT (12%)</span><span>{formatCurrency(parseFloat(foundOrder.total) * (1 - orderDiscount / 100) * 0.12)}</span></div>
                {orderDiscount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount ({orderDiscount}%)</span><span>-{formatCurrency(parseFloat(foundOrder.total) * orderDiscount / 100)}</span></div>}
                <hr className="my-2 border-dashed border-gray-300 dark:border-gray-600" />
                <div className="flex justify-between font-bold text-lg"><span>Total</span><span className="text-primary">{formatCurrency(parseFloat(foundOrder.total) * (1 - orderDiscount / 100) * 1.12)}</span></div>
              </div>
              <div><label className="text-sm font-medium">Discount</label><select value={orderDiscount} onChange={e => setOrderDiscount(Number(e.target.value))} className="input-field mt-1">{discountTypes.map(d => <option key={d.label} value={d.value}>{d.label}</option>)}</select></div>
              <div><label className="text-sm font-medium">Payment Method</label><select value={orderPaymentMethod} onChange={e => setOrderPaymentMethod(e.target.value)} className="input-field mt-1">{paymentMethods.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
              {orderPaymentMethod === 'Cash' ? (
                <div><label className="text-sm font-medium">Cash Received</label><input ref={orderCashInputRef} type="number" value={orderCashReceived} onChange={e => setOrderCashReceived(e.target.value)} className="input-field mt-1" placeholder="0.00" />{parseFloat(orderCashReceived || 0) > (parseFloat(foundOrder.total) * (1 - orderDiscount / 100) * 1.12) && <p className="text-sm text-green-600 mt-1">Change: {formatCurrency(parseFloat(orderCashReceived) - parseFloat(foundOrder.total) * (1 - orderDiscount / 100) * 1.12)}</p>}</div>
              ) : (
                <div><label className="text-sm font-medium">Reference Number</label><input value={orderRefNumber} onChange={e => setOrderRefNumber(e.target.value)} className="input-field mt-1" placeholder="Transaction reference" /></div>
              )}
              <button onClick={handlePayOrder} disabled={payOrderMutation.isPending || (orderPaymentMethod === 'Cash' && parseFloat(orderCashReceived || 0) < parseFloat(foundOrder.total) * (1 - orderDiscount / 100) * 1.12)} className="btn-primary w-full disabled:opacity-50">{payOrderMutation.isPending ? 'Processing...' : 'Process Payment'}</button>
              <button onClick={() => { generateOrderSlip(`Order #${foundOrder.order_number}`, (foundOrder.items || []).map(i => ({ name: i.name, qty: i.qty, price: i.price })), parseFloat(foundOrder.total)) }} className="w-full mt-2 py-3 rounded-xl font-semibold text-sm border-2 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">🧾 Generate Order Slip (Not Paid)</button>
            </>
          )}
          {!foundOrder && <p className="text-center text-gray-400 py-4">Searching...</p>}
        </div>
      </Modal>

      {/* Receipt Modal */}
      <Modal isOpen={showReceipt} onClose={() => setShowReceipt(false)} title="Receipt" size="sm">
        <div className="text-center space-y-4 print:p-4" id="receipt">
          <div>
            <h2 className="font-bold text-xl">Cafe BOBS</h2>
            <p className="text-xs text-gray-500">123 Coffee Street, Manila</p>
            <p className="text-xs text-gray-500">{receiptTotals.payment === 'Pending' ? 'Order Slip' : 'Official Receipt'}</p>
          </div>
          <hr className="border-dashed" />
          <div className="text-left text-sm space-y-1">
            <p>Receipt #: {receipt?.receipt_number || 'RC-000001'}</p>
            <p>Order #: {receipt?.order_number || '123456'}</p>
            <p>Date: {new Date().toLocaleString()}</p>
            <p>Type: {receiptTotals.orderType === 'dine_in' ? `Dine In - Table ${receiptTotals.tableNumber}` : 'Take Out'}</p>
          </div>
          <hr className="border-dashed" />
          <div className="text-left text-sm">
            {receiptItems.map(item => (
              <div key={item.id} className="mb-1">
                <p className="font-medium">{item.name}</p>
                <div className="flex justify-between text-gray-500">
                  <span>x{item.quantity}</span>
                  <span>{formatCurrency(parseFloat(item.price))}</span>
                  <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(parseFloat(item.price) * parseInt(item.quantity))}</span>
                </div>
              </div>
            ))}
          </div>
          <hr className="border-dashed" />
          <div className="text-left text-sm space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(receiptTotals.subtotal)}</span></div>
            <div className="flex justify-between"><span>VAT (12%)</span><span>{formatCurrency(receiptTotals.vat)}</span></div>
            <div className="flex justify-between font-bold"><span>Total</span><span>{formatCurrency(receiptTotals.total)}</span></div>
            <div className="flex justify-between"><span>Payment</span><span>{receiptTotals.payment}</span></div>
            {receiptTotals.cashReceived > 0 && (
              <>
                <div className="flex justify-between"><span>Cash</span><span>{formatCurrency(receiptTotals.cashReceived)}</span></div>
                <div className="flex justify-between"><span>Change</span><span>{formatCurrency(receiptTotals.cashReceived - receiptTotals.total)}</span></div>
              </>
            )}
          </div>
          <hr className="border-dashed" />
          {receiptTotals.payment === 'Pending' ? (
            <div>
              <p className="text-xs text-red-500 font-medium">This is not an Official Receipt</p>
              <p className="text-xs text-gray-500">Ask the cashier for official receipt</p>
            </div>
          ) : (
            <p className="text-xs text-gray-500">Thank you for visiting Cafe BOBS!</p>
          )}
          <button onClick={() => window.print()} className="btn-primary w-full mt-4 print:hidden">🖨️ Print</button>
        </div>
      </Modal>
    </div>
  )
}

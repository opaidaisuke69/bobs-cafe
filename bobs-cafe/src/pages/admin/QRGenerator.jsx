import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { motion } from 'framer-motion'

export default function QRGenerator() {
  const [menuUrl] = useState(`${window.location.origin}/menu`)

  const handleDownload = () => {
    const svg = document.getElementById('qr-code')
    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()
    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
      const link = document.createElement('a')
      link.download = 'cafe-bobs-qr.png'
      link.href = canvas.toDataURL('image/png')
      link.click()
    }
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  const handlePrint = () => window.print()

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-center">QR Menu Generator</h1>

      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card text-center">
        <p className="text-gray-500 mb-6">Customers can scan this QR code to open the menu and place orders</p>

        <div className="inline-block p-6 bg-white rounded-2xl shadow-lg">
          <QRCodeSVG
            id="qr-code"
            value={menuUrl}
            size={256}
            level="H"
            includeMargin
            fgColor="#D46D25"
          />
        </div>

        <p className="mt-4 text-sm text-gray-400 break-all">{menuUrl}</p>

        <div className="flex gap-3 justify-center mt-6">
          <button onClick={handleDownload} className="btn-primary">⬇️ Download QR</button>
          <button onClick={handlePrint} className="btn-secondary">🖨️ Print QR</button>
        </div>
      </motion.div>

      <div className="glass-card">
        <h3 className="font-bold mb-2">How to use</h3>
        <ul className="text-sm text-gray-500 space-y-1">
          <li>• Print and display at each table or counter</li>
          <li>• Customers scan with their phone camera</li>
          <li>• They can browse menu, add to cart, and place orders</li>
          <li>• No app download or registration required</li>
        </ul>
      </div>
    </div>
  )
}

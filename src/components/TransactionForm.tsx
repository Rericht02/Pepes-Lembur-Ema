import React, { useState, useMemo } from 'react';
import { MENU_PRODUCTS } from '../products';
import { Transaction, OrderItem } from '../types';
import { Search, ShoppingCart, Plus, Trash, User, Phone, MapPin, Truck, HelpCircle, Save, CheckCircle, AlertCircle, Calendar, ClipboardList } from 'lucide-react';

interface TransactionFormProps {
  onSave: (tx: Omit<Transaction, 'id' | 'date'> & { date?: string }) => Promise<void>;
  isSaving: boolean;
  initialData?: Transaction | null;
  onCancel?: () => void;
  transactions?: Transaction[];
}

export default function TransactionForm({
  onSave,
  isSaving,
  initialData,
  onCancel,
  transactions = []
}: TransactionFormProps) {
  // Form States
  const [transactionDate, setTransactionDate] = useState(
    initialData?.date || new Date().toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-')
  );
  const [customerName, setCustomerName] = useState(initialData?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState(initialData?.customerPhone || '');
  const [customerAddress, setCustomerAddress] = useState(initialData?.customerAddress || '');
  const [shippingFee, setShippingFee] = useState<number>(initialData?.shippingFee ?? 22000);
  const [status, setStatus] = useState<'Sudah Transfer' | 'Belum Transfer'>(initialData?.status || 'Belum Transfer');
  const [notes, setNotes] = useState(initialData?.notes || '');

  // Cart State
  const [cartItems, setCartItems] = useState<OrderItem[]>(initialData?.items || []);

  // Product Selection State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(MENU_PRODUCTS[0]?.id || '');
  const [selectedQty, setSelectedQty] = useState<number>(1);
  const [customPrice, setCustomPrice] = useState<string>('');

  // Search filtered products
  const filteredProducts = useMemo(() => {
    if (!searchTerm.trim()) return MENU_PRODUCTS;
    const term = searchTerm.toLowerCase();
    return MENU_PRODUCTS.filter(p => p.name.toLowerCase().includes(term));
  }, [searchTerm]);

  // Handle product select change
  const handleProductSelect = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = MENU_PRODUCTS.find(p => p.id === prodId);
    if (prod) {
      setCustomPrice(prod.price.toString());
    }
  };

  // Set default price for initial product load
  React.useEffect(() => {
    const prod = MENU_PRODUCTS.find(p => p.id === selectedProductId);
    if (prod && !customPrice) {
      setCustomPrice(prod.price.toString());
    }
  }, [selectedProductId]);

  // Add to Cart
  const handleAddToCart = () => {
    const product = MENU_PRODUCTS.find(p => p.id === selectedProductId);
    if (!product) return;

    const finalPrice = customPrice ? parseFloat(customPrice) : product.price;
    if (isNaN(finalPrice) || finalPrice <= 0) {
      alert('Masukkan harga produk yang valid!');
      return;
    }

    if (selectedQty <= 0) {
      alert('Jumlah barang harus minimal 1!');
      return;
    }

    // Check if product already exists in cart
    const existingIndex = cartItems.findIndex(item => item.productId === product.id && item.price === finalPrice);
    if (existingIndex > -1) {
      const updated = [...cartItems];
      updated[existingIndex].qty += selectedQty;
      setCartItems(updated);
    } else {
      setCartItems([
        ...cartItems,
        {
          productId: product.id,
          name: product.name,
          qty: selectedQty,
          price: finalPrice
        }
      ]);
    }

    // Reset selection defaults
    setSelectedQty(1);
    const currentProd = MENU_PRODUCTS.find(p => p.id === selectedProductId);
    if (currentProd) {
      setCustomPrice(currentProd.price.toString());
    }
  };

  // Remove from cart
  const handleRemoveFromCart = (index: number) => {
    const updated = [...cartItems];
    updated.splice(index, 1);
    setCartItems(updated);
  };

  // Modify cart item qty
  const handleUpdateCartQty = (index: number, newQty: number) => {
    if (newQty <= 0) return;
    const updated = [...cartItems];
    updated[index].qty = newQty;
    setCartItems(updated);
  };

  // Modify cart item price
  const handleUpdateCartPrice = (index: number, newPrice: number) => {
    if (isNaN(newPrice) || newPrice < 0) return;
    const updated = [...cartItems];
    updated[index].price = newPrice;
    setCartItems(updated);
  };

  // Calculations
  const subtotal = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + item.qty * item.price, 0);
  }, [cartItems]);

  const total = useMemo(() => {
    return subtotal + shippingFee;
  }, [subtotal, shippingFee]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      alert('Silakan masukkan nama customer!');
      return;
    }
    if (cartItems.length === 0) {
      alert('Keranjang belanja masih kosong! Tambahkan minimal 1 jenis pepes.');
      return;
    }

    const payload = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      items: cartItems,
      shippingFee,
      totalPrice: total,
      status,
      notes: notes.trim(),
      date: transactionDate
    };

    try {
      await onSave(payload);
      // Reset form if success
      if (!initialData) {
        setCustomerName('');
        setCustomerPhone('');
        setCustomerAddress('');
        setCartItems([]);
        setStatus('Belum Transfer');
        setNotes('');
        setTransactionDate(new Date().toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
  };

  const recentTransactions = useMemo(() => {
    return transactions.slice(0, 5);
  }, [transactions]);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" id="transaction-form-element">
      <div className="bg-slate-900 px-6 py-4 text-white">
        <h2 className="text-lg font-bold flex items-center">
          <ShoppingCart className="h-5 w-5 mr-2 text-orange-500" />
          {initialData ? 'Ubah Transaksi Penjualan' : 'Input Transaksi Penjualan Baru'}
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          {initialData ? 'Ubah detail pesanan customer Anda di bawah' : 'Masukkan pesanan customer Pepes online Anda langsung ke Google Sheets'}
        </p>
      </div>

      <div className="p-6 space-y-6">
        {/* 1. PRODUCT SELECTION */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center">
            <Plus className="h-4 w-4 mr-1 text-orange-500" />
            Pilih Menu Pepes / Buntil
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search menu */}
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-500 mb-1">Cari Menu</label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Ketik nama pepes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {/* Select dropdown */}
            <div className="md:col-span-5">
              <label className="block text-xs font-medium text-slate-500 mb-1">Nama Menu</label>
              <select
                value={selectedProductId}
                onChange={(e) => handleProductSelect(e.target.value)}
                className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {filteredProducts.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatRupiah(p.price)})
                  </option>
                ))}
              </select>
            </div>

            {/* Price Override */}
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-500 mb-1">Harga Satuan (IDR)</label>
              <input
                type="number"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            {/* Quantity */}
            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-slate-500 mb-1">Qty</label>
              <input
                type="number"
                min="1"
                value={selectedQty}
                onChange={(e) => setSelectedQty(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full text-sm bg-white border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500 text-center"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAddToCart}
              className="bg-orange-500 hover:bg-orange-600 text-white font-medium text-xs px-4 py-2 rounded-lg flex items-center transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Tambah ke Keranjang
            </button>
          </div>
        </div>

        {/* 2. BASKET */}
        <div>
          <h3 className="text-sm font-semibold text-slate-800 mb-2 flex items-center">
            <ShoppingCart className="h-4 w-4 mr-1.5 text-slate-500" />
            Keranjang Belanja ({cartItems.length} jenis)
          </h3>

          {cartItems.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center text-slate-400 text-xs">
              Belum ada menu yang ditambahkan ke keranjang belanja.
            </div>
          ) : (
            <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Nama Menu</th>
                    <th className="px-4 py-2 text-center text-xs font-medium text-slate-500 w-24">Jumlah</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 w-36">Harga Satuan</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 w-36">Subtotal</th>
                    <th className="px-4 py-2 text-center text-xs font-medium text-slate-500 w-16">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-50">
                  {cartItems.map((item, index) => (
                    <tr key={`${item.productId}-${index}`}>
                      <td className="px-4 py-2.5 text-sm font-medium text-slate-700">{item.name}</td>
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="number"
                          min="1"
                          value={item.qty}
                          onChange={(e) => handleUpdateCartQty(index, Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-16 text-center text-xs border border-slate-200 rounded py-0.5"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          value={item.price}
                          onChange={(e) => handleUpdateCartPrice(index, parseFloat(e.target.value) || 0)}
                          className="w-28 text-right text-xs border border-slate-200 rounded py-0.5 pr-1 font-mono"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-slate-800">
                        {formatRupiah(item.qty * item.price)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(index)}
                          className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 cursor-pointer"
                        >
                          <Trash className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/50">
                    <td colSpan={3} className="px-4 py-2 text-right text-xs font-bold text-slate-600">Subtotal Menu:</td>
                    <td className="px-4 py-2 text-right font-mono text-sm font-bold text-slate-800">{formatRupiah(subtotal)}</td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 3. CUSTOMER DETAILS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center">
              <User className="h-4 w-4 mr-1.5 text-slate-500" />
              Detail Customer
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Tanggal Pesanan <span className="text-red-500">*</span></label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="date"
                    required
                    value={transactionDate}
                    onChange={(e) => setTransactionDate(e.target.value)}
                    className="pl-9 w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Nama Customer <span className="text-red-500">*</span></label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="Nama lengkap customer"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="pl-9 w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Nomor Telepon</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Contoh: 081234567890"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="pl-9 w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Alamat Customer / Alamat Pengiriman</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <textarea
                    rows={2}
                    placeholder="Alamat lengkap tujuan pengiriman"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    className="pl-9 w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-800 flex items-center">
              <Truck className="h-4 w-4 mr-1.5 text-slate-500" />
              Pengiriman & Status Bayar
            </h3>

            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Biaya Ongkir (Flat)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-sm text-slate-400">Rp</span>
                  <input
                    type="number"
                    value={shippingFee}
                    onChange={(e) => setShippingFee(parseFloat(e.target.value) || 0)}
                    className="pl-9 w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Default flat ongkir seluruh wilayah adalah Rp 22.000.</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-2">Status Pembayaran</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus('Sudah Transfer')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                      status === 'Sudah Transfer'
                        ? 'bg-orange-50 text-orange-950 border-orange-200 shadow-sm font-bold'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle className="h-4 w-4 mr-1 text-orange-500" />
                    Sudah Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('Belum Transfer')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                      status === 'Belum Transfer'
                        ? 'bg-amber-100 text-amber-800 border-amber-300 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <AlertCircle className="h-4 w-4 mr-1" />
                    Belum Transfer
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Catatan Tambahan</label>
                <input
                  type="text"
                  placeholder="e.g., Level pedas, kuah pisah"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER TOTALS & SAVE */}
      <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="text-center sm:text-left">
          <p className="text-xs text-slate-500">Ringkasan Total:</p>
          <div className="flex items-baseline space-x-1">
            <span className="text-2xl font-black text-slate-800 font-mono">{formatRupiah(total)}</span>
            <span className="text-[10px] text-slate-400">({formatRupiah(subtotal)} + {formatRupiah(shippingFee)} Ongkir)</span>
          </div>
        </div>

        <div className="flex space-x-2 w-full sm:w-auto">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 sm:flex-none border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
            >
              Batal
            </button>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="flex-1 sm:flex-none bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold px-6 py-2.5 rounded-xl shadow-md shadow-orange-100 flex items-center justify-center transition-all disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <>
                <svg className="animate-spin h-4 w-4 mr-1 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-1" />
                Simpan Transaksi
              </>
            )}
          </button>
        </div>
      </div>
    </form>

    {/* RECENT INPUTS */}
    {recentTransactions.length > 0 && (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4" id="recent-inputs-section">
        <div>
          <h3 className="text-md font-bold text-slate-800 flex items-center">
            <ClipboardList className="h-5 w-5 mr-1.5 text-orange-500" />
            Baru Saja Dimasukkan (5 Transaksi Terakhir)
          </h3>
          <p className="text-xs text-slate-500">Daftar pesanan yang baru saja Anda catat. Data disimpan dengan aman di penyimpanan lokal perangkat.</p>
        </div>

        <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm hidden md:block">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase">Tanggal</th>
                <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase">Nama Customer</th>
                <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase">Pesanan</th>
                <th className="px-4 py-2 text-right text-xs font-bold text-slate-500 uppercase w-32">Total Harga</th>
                <th className="px-4 py-2 text-center text-xs font-bold text-slate-500 uppercase w-32">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {recentTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3 text-xs font-mono text-slate-500">{tx.date}</td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-bold text-slate-800">{tx.customerName}</div>
                    {tx.customerPhone && <div className="text-[10px] text-slate-400 font-mono">{tx.customerPhone}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-0.5">
                      {tx.items.map((it, idx) => (
                        <div key={idx} className="text-xs text-slate-600">
                          {it.qty}x {it.name} <span className="text-slate-400 font-mono">({formatRupiah(it.price * it.qty)})</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-bold font-mono text-slate-800">{formatRupiah(tx.totalPrice)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      tx.status === 'Sudah Transfer'
                        ? 'bg-orange-50 text-orange-950 border-orange-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {tx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile View */}
        <div className="md:hidden space-y-2">
          {recentTransactions.map((tx) => (
            <div key={tx.id} className="border border-slate-150 p-3 rounded-xl bg-slate-50/50 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono text-slate-400">{tx.date}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold border ${
                  tx.status === 'Sudah Transfer'
                    ? 'bg-orange-50 text-orange-950 border-orange-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {tx.status}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-800">{tx.customerName}</div>
              <div className="border-t border-slate-100 pt-1 space-y-0.5">
                {tx.items.map((it, idx) => (
                  <div key={idx} className="text-[11px] text-slate-600">
                    {it.qty}x {it.name}
                  </div>
                ))}
              </div>
              <div className="text-right text-xs font-bold font-mono text-slate-800">
                Total: {formatRupiah(tx.totalPrice)}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
);
}

import React, { useMemo, useState, useEffect } from 'react';
import { Transaction, CashFlow } from '../types';
import { Wallet, ArrowUpRight, ArrowDownRight, Users, Clock, CheckCircle2, MessageSquare, AlertTriangle, Plus, Landmark, Megaphone, ReceiptText, Sparkles, TrendingUp, Pencil, Trash2, X, Search } from 'lucide-react';
import DailySalesDashboard from './DailySalesDashboard';

interface DashboardProps {
  transactions: Transaction[];
  cashFlows: CashFlow[];
  onMarkAsPaid: (tx: Transaction) => Promise<void>;
  onAddQuickExpense: (amount: number, category: string, notes: string) => Promise<void>;
  onUpdateCashFlow: (cf: CashFlow) => Promise<void>;
  onDeleteCashFlow: (cf: CashFlow) => Promise<void>;
  isProcessing: boolean;
}

export default function Dashboard({
  transactions,
  cashFlows,
  onMarkAsPaid,
  onAddQuickExpense,
  onUpdateCashFlow,
  onDeleteCashFlow,
  isProcessing
}: DashboardProps) {
  const [quickAmount, setQuickAmount] = useState('');
  const [quickCategory, setQuickCategory] = useState('Meta Ads');
  const [quickNotes, setQuickNotes] = useState('');
  const [dashboardSubTab, setDashboardSubTab] = useState<'summary' | 'sales-report'>('sales-report');

  // Expenditure Management States
  const [isAllExpensesModalOpen, setIsAllExpensesModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<CashFlow | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editDate, setEditDate] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');

  // Sync edit form with editingExpense
  useEffect(() => {
    if (editingExpense) {
      setEditAmount(editingExpense.amount.toString());
      setEditCategory(editingExpense.category);
      setEditNotes(editingExpense.notes);
      setEditDate(editingExpense.date || new Date().toISOString().split('T')[0]);
    }
  }, [editingExpense]);

  // Retrieve and sort all expenses
  const sortedExpenses = useMemo(() => {
    return [...cashFlows]
      .filter(cf => cf.type === 'KELUAR')
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [cashFlows]);

  // Get 5 most recent expenses
  const recentExpenses = useMemo(() => {
    return sortedExpenses.slice(0, 5);
  }, [sortedExpenses]);

  // Filter expenses for the "All Expenditures" list modal
  const filteredAllExpenses = useMemo(() => {
    return sortedExpenses.filter(cf => {
      const query = expenseSearch.toLowerCase();
      return (
        cf.category.toLowerCase().includes(query) ||
        cf.notes.toLowerCase().includes(query) ||
        cf.amount.toString().includes(query) ||
        cf.date.includes(query)
      );
    });
  }, [sortedExpenses, expenseSearch]);

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense) return;
    const amountVal = parseFloat(editAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert('Masukkan nominal pengeluaran yang valid!');
      return;
    }
    try {
      await onUpdateCashFlow({
        ...editingExpense,
        amount: amountVal,
        category: editCategory,
        notes: editNotes.trim(),
        date: editDate
      });
      setEditingExpense(null);
      alert('Pengeluaran berhasil diperbarui!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDetailDelete = async (cf: CashFlow) => {
    try {
      await onDeleteCashFlow(cf);
    } catch (err) {
      console.error(err);
    }
  };

  // 1. CALCULATE FINANCIALS
  const financials = useMemo(() => {
    // Pendapatan Terjual & Sudah Transfer
    const paidSales = transactions
      .filter(t => t.status === 'Sudah Transfer')
      .reduce((sum, t) => sum + t.totalPrice, 0);

    // Belum Transfer (Outstanding)
    const unpaidSales = transactions
      .filter(t => t.status === 'Belum Transfer')
      .reduce((sum, t) => sum + t.totalPrice, 0);

    // Manual Kas Masuk
    const manualCashIn = cashFlows
      .filter(cf => cf.type === 'MASUK')
      .reduce((sum, cf) => sum + cf.amount, 0);

    // Manual Kas Keluar (Bahan baku, Meta Ads, dll.)
    const manualCashOut = cashFlows
      .filter(cf => cf.type === 'KELUAR')
      .reduce((sum, cf) => sum + cf.amount, 0);

    const totalCashIn = paidSales + manualCashIn;
    const totalCashOut = manualCashOut;
    const netBalance = totalCashIn - totalCashOut;

    return {
      paidSales,
      unpaidSales,
      totalCashIn,
      totalCashOut,
      netBalance
    };
  }, [transactions, cashFlows]);

  // 2. UNPAID CUSTOMERS LIST
  const unpaidTransactions = useMemo(() => {
    return transactions.filter(t => t.status === 'Belum Transfer');
  }, [transactions]);

  // 3. TOP SELLING PRODUCT
  const topProduct = useMemo(() => {
    const counts: Record<string, number> = {};
    transactions.forEach(t => {
      t.items.forEach(it => {
        counts[it.name] = (counts[it.name] || 0) + it.qty;
      });
    });

    let topName = 'Belum Ada';
    let topQty = 0;
    Object.entries(counts).forEach(([name, qty]) => {
      if (qty > topQty) {
        topName = name;
        topQty = qty;
      }
    });

    return { name: topName, qty: topQty };
  }, [transactions]);

  // Handle Quick Expense Submission
  const handleQuickExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parseFloat(quickAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert('Masukkan nominal pengeluaran yang valid!');
      return;
    }
    try {
      await onAddQuickExpense(amountVal, quickCategory, quickNotes.trim() || `Pengeluaran ${quickCategory}`);
      setQuickAmount('');
      setQuickNotes('');
      alert('Pengeluaran berhasil disimpan secara lokal!');
    } catch (err) {
      console.error(err);
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
  };

  // Generate WhatsApp text
  const getWhatsAppLink = (tx: Transaction) => {
    const listMenu = tx.items.map(it => `- ${it.qty}x ${it.name} (${formatRupiah(it.price * it.qty)})`).join('\n');
    const text = `Halo Kak ${tx.customerName},\n\nTerima kasih sudah memesan Pepes di toko kami! 😊\nBerikut adalah rincian pesanan Kakak:\n\n${listMenu}\n\nSubtotal: ${formatRupiah(tx.totalPrice - tx.shippingFee)}\nOngkir: ${formatRupiah(tx.shippingFee)}\n*Total Tagihan: ${formatRupiah(tx.totalPrice)}*\n\nAlamat Pengiriman:\n${tx.customerAddress || '-'}\n\nPembayaran dapat ditransfer ke rekening kami. Apabila sudah transfer, silakan kirimkan bukti transfernya ya Kak. Terima kasih banyak! 🙏`;
    return `https://wa.me/${tx.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-6" id="dashboard-element">
      {/* SUB-TAB NAV TOGGLE */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setDashboardSubTab('sales-report')}
          className={`pb-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
            dashboardSubTab === 'sales-report'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-850'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          <span>Grafik & Laporan Omset Pertanggal</span>
        </button>
        <button
          onClick={() => setDashboardSubTab('summary')}
          className={`pb-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
            dashboardSubTab === 'summary'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-850'
          }`}
        >
          <Wallet className="h-4 w-4" />
          <span>Ringkasan Kas & Follow-up Piutang</span>
        </button>
      </div>

      {dashboardSubTab === 'sales-report' ? (
        <DailySalesDashboard
          transactions={transactions}
          onMarkAsPaid={onMarkAsPaid}
          isProcessing={isProcessing}
        />
      ) : (
        <>
          {/* SECTION 1: FINANCE SUMMARIES (BENCHMARK STATS) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* CARD 1: SALDO UTAMA */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saldo Bersih (Kas)</p>
                <h3 className="text-xl font-bold font-mono text-slate-800">
                  {formatRupiah(financials.netBalance)}
                </h3>
                <p className="text-[10px] text-slate-400">Total Kas Masuk - Pengeluaran</p>
              </div>
              <div className="p-3 bg-orange-50 rounded-xl text-orange-500">
                <Wallet className="h-6 w-6" />
              </div>
            </div>

            {/* CARD 2: TOTAL BELUM TF */}
            <div className="bg-amber-50/60 p-5 rounded-2xl border border-amber-100 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Belum Transfer (Piutang)</p>
                <h3 className="text-xl font-bold font-mono text-amber-600">
                  {formatRupiah(financials.unpaidSales)}
                </h3>
                <p className="text-[10px] text-amber-500">{unpaidTransactions.length} transaksi tertunda</p>
              </div>
              <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
                <Clock className="h-6 w-6 animate-pulse" />
              </div>
            </div>

            {/* CARD 3: TOTAL SUDAH TF */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sudah Transfer (Masuk)</p>
                <h3 className="text-xl font-bold font-mono text-slate-800">
                  {formatRupiah(financials.paidSales)}
                </h3>
                <p className="text-[10px] text-slate-400">Dari pesanan lunas</p>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <ArrowUpRight className="h-6 w-6" />
              </div>
            </div>

            {/* CARD 4: TOTAL UANG KELUAR */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between hover:border-red-200 transition-all">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Pengeluaran</p>
                <div className="flex items-baseline space-x-2">
                  <h3 className="text-xl font-bold font-mono text-red-500">
                    {formatRupiah(financials.totalCashOut)}
                  </h3>
                  <button
                    onClick={() => setIsAllExpensesModalOpen(true)}
                    className="text-[10px] text-red-500 hover:text-red-700 font-extrabold hover:underline flex items-center gap-0.5 cursor-pointer bg-red-50 px-1.5 py-0.5 rounded-md"
                    title="Lihat rincian dan ubah data pengeluaran"
                  >
                    <Pencil className="h-2.5 w-2.5" /> Ubah / Detail
                  </button>
                </div>
                <p className="text-[10px] text-slate-400">Termasuk Meta Ads & Bahan Baku</p>
              </div>
              <button
                onClick={() => setIsAllExpensesModalOpen(true)}
                className="p-3 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl transition-all cursor-pointer"
                title="Lihat rincian pengeluaran"
              >
                <ArrowDownRight className="h-6 w-6" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* SECTION 2: UNPAID CUSTOMERS FOLLOW UP (LEFT SIDE) */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h2 className="text-md font-bold text-slate-800 flex items-center">
                      <AlertTriangle className="h-5 w-5 mr-1.5 text-amber-500" />
                      Follow-Up Piutang Customer (Belum Transfer)
                    </h2>
                    <p className="text-xs text-slate-500">Kirim tagihan via WhatsApp & tandai pesanan lunas ketika transfer masuk</p>
                  </div>
                  <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-bold">
                    {unpaidTransactions.length} Pending
                  </span>
                </div>

                {unpaidTransactions.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">Semua Tagihan Lunas!</p>
                    <p className="text-xs mt-0.5">Hebat! Semua customer Anda telah mentransfer pembayaran mereka.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                    {unpaidTransactions.map(tx => (
                      <div key={tx.id} className="border border-slate-100 hover:border-slate-200 rounded-xl p-4 bg-amber-50/20 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-bold text-slate-800">{tx.customerName}</span>
                            {tx.customerPhone && (
                              <span className="text-xs text-slate-500 font-mono">({tx.customerPhone})</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-1">
                            <span className="font-semibold">Menu:</span> {tx.items.map(it => `${it.qty}x ${it.name}`).join(', ')}
                          </p>
                          {tx.customerAddress && (
                            <p className="text-[11px] text-slate-500 line-clamp-1 italic">
                              <span className="not-italic font-semibold">Alamat:</span> {tx.customerAddress}
                            </p>
                          )}
                          <p className="text-xs font-semibold text-slate-800 font-mono">
                            Tagihan: <span className="text-amber-700">{formatRupiah(tx.totalPrice)}</span> (inc. Ongkir)
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {tx.customerPhone && (
                            <a
                              href={getWhatsAppLink(tx)}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center shadow-sm cursor-pointer"
                            >
                              <MessageSquare className="h-3.5 w-3.5 mr-1" />
                              Reminder WA
                            </a>
                          )}
                          <button
                            onClick={() => onMarkAsPaid(tx)}
                            disabled={isProcessing}
                            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center shadow-sm disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-orange-400" />
                            Set Lunas
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
                  <div className="p-3 bg-orange-100 text-orange-800 rounded-xl">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Menu Terlaris (Populer)</p>
                    <h4 className="text-sm font-extrabold text-slate-800 line-clamp-1">{topProduct.name}</h4>
                    <p className="text-xs text-orange-600 font-bold mt-0.5">{topProduct.qty} pcs terjual</p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
                  <div className="p-3 bg-orange-50 text-orange-500 rounded-xl">
                    <Megaphone className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Online Ads</p>
                    <h4 className="text-sm font-extrabold text-slate-800">Meta Ads Optimized</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Budget vs. Profit dihitung di Sheets</p>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 3: QUICK INPUT EXPENSE / CASH FLOW (RIGHT SIDE) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="mb-4">
                  <h2 className="text-xs font-bold text-slate-800 flex items-center uppercase tracking-wider">
                    <ReceiptText className="h-5 w-5 mr-1.5 text-orange-500" />
                    Input Biaya Iklan / Operasional
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">Gunakan form cepat ini untuk input biaya Meta Ads atau bahan baku pepes langsung ke Sheets</p>
                </div>

                <form onSubmit={handleQuickExpenseSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase">Jumlah Pengeluaran (IDR)</label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-2.5 text-sm text-slate-400">Rp</span>
                      <input
                        type="number"
                        required
                        placeholder="Contoh: 150000"
                        value={quickAmount}
                        onChange={(e) => setQuickAmount(e.target.value)}
                        className="pl-9 w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase">Kategori Biaya</label>
                    <select
                      value={quickCategory}
                      onChange={(e) => setQuickCategory(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-1 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="Meta Ads">Meta Ads (Iklan Facebook/IG)</option>
                      <option value="Bahan Baku">Bahan Baku & Bumbu</option>
                      <option value="Packaging">Kemasan / Packaging</option>
                      <option value="Operasional">Gaji / Listrik / Gas</option>
                      <option value="Lain-lain">Biaya Lain-lain</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase">Catatan Pengeluaran</label>
                    <textarea
                      rows={2}
                      placeholder="Ketik keterangan pengeluaran..."
                      value={quickNotes}
                      onChange={(e) => setQuickNotes(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-1 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center shadow-md transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4 mr-1 text-orange-400" />
                    Catat Pengeluaran Ke Sheets
                  </button>
                </form>
              </div>

              {/* DAFTAR PENGELUARAN TERBARU */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                  <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <ReceiptText className="h-4 w-4 text-red-500" />
                    Pengeluaran Terbaru
                  </h3>
                  {sortedExpenses.length > 5 && (
                    <button
                      onClick={() => setIsAllExpensesModalOpen(true)}
                      className="text-[10px] text-orange-500 font-bold hover:underline cursor-pointer"
                    >
                      Lihat Semua ({sortedExpenses.length})
                    </button>
                  )}
                </div>

                {recentExpenses.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center italic">Belum ada pengeluaran dicatat.</p>
                ) : (
                  <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-0.5">
                    {recentExpenses.map(cf => (
                      <div key={cf.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-50 hover:border-slate-100 bg-slate-50/40 text-xs transition-all">
                        <div className="space-y-0.5 flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-slate-800 truncate max-w-[120px]">{cf.notes || cf.category}</span>
                            <span className="text-[9px] px-1.5 py-0.5 font-bold rounded bg-red-50 text-red-600 border border-red-100">
                              {cf.category}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400">{cf.date}</p>
                        </div>
                        <div className="flex items-center space-x-2 shrink-0">
                          <span className="font-mono font-bold text-red-500 text-xs">
                            -{formatRupiah(cf.amount)}
                          </span>
                          <div className="flex items-center space-x-0.5">
                            <button
                              onClick={() => setEditingExpense(cf)}
                              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                              title="Ubah Pengeluaran"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDetailDelete(cf)}
                              className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                              title="Hapus Pengeluaran"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Info Box */}
              <div className="bg-orange-50/50 rounded-2xl p-5 border border-orange-100 text-orange-800 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider flex items-center text-orange-950">
                  <Landmark className="h-4 w-4 mr-1 text-orange-500" />
                  Metode Keuangan UMKM
                </h4>
                <p className="text-xs text-orange-800 leading-relaxed">
                  Mencatat biaya iklan Meta Ads secara disiplin membantu mengukur rasio **ROAS** (Return on Ad Spend) di file spreadsheet Anda secara lebih presisi.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ALL EXPENSES MODAL */}
      {isAllExpensesModalOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                  Semua Riwayat Pengeluaran
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Daftar lengkap seluruh pencatatan pengeluaran (biaya iklan & operasional)</p>
              </div>
              <button
                onClick={() => setIsAllExpensesModalOpen(false)}
                className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari berdasarkan kategori, catatan, nominal, atau tanggal..."
                value={expenseSearch}
                onChange={(e) => setExpenseSearch(e.target.value)}
                className="pl-9 pr-4 w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 font-sans"
              />
            </div>

            {/* Content List */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-2 mb-4">
              {filteredAllExpenses.length === 0 ? (
                <div className="text-center py-12 text-slate-400 border border-dashed border-slate-100 rounded-xl">
                  <ReceiptText className="h-8 w-8 text-slate-350 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">Data Pengeluaran Tidak Ditemukan</p>
                  <p className="text-[10px] mt-0.5 text-slate-400">Tidak ada pengeluaran yang cocok dengan pencarian Anda.</p>
                </div>
              ) : (
                filteredAllExpenses.map(cf => (
                  <div key={cf.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 hover:border-slate-200 bg-white shadow-xs text-xs transition-all">
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-800">{cf.notes || cf.category}</span>
                        <span className="text-[9px] px-1.5 py-0.5 font-bold rounded bg-red-50 text-red-600 border border-red-100">
                          {cf.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono">
                        <span>Tanggal: {cf.date}</span>
                        <span>•</span>
                        <span className="truncate">ID: {cf.id}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 shrink-0">
                      <span className="font-mono font-extrabold text-red-500 text-sm">
                        -{formatRupiah(cf.amount)}
                      </span>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => {
                            setEditingExpense(cf);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          title="Ubah Pengeluaran"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            handleDetailDelete(cf);
                          }}
                          className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Pengeluaran"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Sum */}
            <div className="border-t border-slate-100 pt-4 flex items-center justify-between bg-slate-50/50 -mx-6 -mb-6 p-6 rounded-b-2xl">
              <span className="text-xs font-semibold text-slate-500">
                Menampilkan {filteredAllExpenses.length} dari {sortedExpenses.length} pengeluaran
              </span>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Difilter</span>
                <span className="text-base font-extrabold font-mono text-red-500">
                  {formatRupiah(filteredAllExpenses.reduce((sum, cf) => sum + cf.amount, 0))}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT EXPENSE MODAL */}
      {editingExpense && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Pencil className="h-5 w-5 text-orange-500" />
                Ubah Data Pengeluaran
              </h3>
              <button
                onClick={() => setEditingExpense(null)}
                className="p-1 hover:bg-slate-50 rounded text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Pengeluaran</label>
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-1 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Jumlah Pengeluaran (IDR)</label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">Rp</span>
                  <input
                    type="number"
                    required
                    placeholder="Contoh: 150000"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="pl-9 w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Kategori Biaya</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-1 focus:outline-none focus:ring-2 focus:ring-orange-500 font-sans"
                >
                  <option value="Meta Ads">Meta Ads (Iklan Facebook/IG)</option>
                  <option value="Bahan Baku">Bahan Baku & Bumbu</option>
                  <option value="Packaging">Kemasan / Packaging</option>
                  <option value="Operasional">Gaji / Listrik / Gas</option>
                  <option value="Lain-lain">Biaya Lain-lain</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Catatan Pengeluaran</label>
                <textarea
                  rows={2}
                  placeholder="Ketik keterangan pengeluaran..."
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-1 focus:outline-none focus:ring-2 focus:ring-orange-500 font-sans"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-2 border-t border-slate-100 pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => setEditingExpense(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 border border-slate-200 rounded-xl transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl shadow-md transition-all flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="h-3 w-3 mr-1" />
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { Transaction, CashFlow } from './types';
import { MENU_PRODUCTS } from './products';

// Component Imports
import Dashboard from './components/Dashboard';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import InventoryList from './components/InventoryList';
import CashFlowList from './components/CashFlowList';

// Icons
import {
  Leaf,
  LayoutDashboard,
  ShoppingCart,
  ClipboardList,
  Layers,
  Landmark,
  Download,
  Upload,
  Trash2,
  Database,
  HelpCircle
} from 'lucide-react';

export default function App() {
  // File Input Ref for Backup Restore
  const fileInputRef = useRef<HTMLInputElement>(null);

  // App States
  const [activeTab, setActiveTab] = useState<'dashboard' | 'input-penjualan' | 'daftar-penjualan' | 'monitor-stok' | 'alur-kas'>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cashFlows, setCashFlows] = useState<CashFlow[]>([]);
  const [customStartingStocks, setCustomStartingStocks] = useState<Record<string, number>>({});
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Custom Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
  };

  // 1. INITIAL LOAD
  useEffect(() => {
    const localTx = localStorage.getItem('pepesku_transactions');
    const localCf = localStorage.getItem('pepesku_cashflows');
    const localStocks = localStorage.getItem('pepesku_starting_stocks');

    if (localTx) setTransactions(JSON.parse(localTx));
    if (localCf) setCashFlows(JSON.parse(localCf));
    if (localStocks) setCustomStartingStocks(JSON.parse(localStocks));
  }, []);

  // 2. PERSIST CUSTOM STARTING STOCKS TO LOCALSTORAGE
  const handleUpdateStartingStock = (productId: string, stock: number) => {
    const updated = {
      ...customStartingStocks,
      [productId]: stock
    };
    setCustomStartingStocks(updated);
    localStorage.setItem('pepesku_starting_stocks', JSON.stringify(updated));
  };

  // 3. ACTION HANDLERS
  const handleSaveTransaction = async (txData: Omit<Transaction, 'id' | 'date'> & { date?: string }) => {
    setIsSaving(true);
    try {
      if (editingTransaction) {
        // EDIT MODE
        const updatedTx: Transaction = {
          ...editingTransaction,
          ...txData,
          date: txData.date || editingTransaction.date
        };

        const updatedList = transactions.map(t => t.id === editingTransaction.id ? updatedTx : t);
        setTransactions(updatedList);
        localStorage.setItem('pepesku_transactions', JSON.stringify(updatedList));

        setEditingTransaction(null);
        setActiveTab('daftar-penjualan');
        alert('Transaksi berhasil diupdate!');
      } else {
        // CREATE MODE
        const newTx: Transaction = {
          id: `TX-${Date.now()}`,
          date: txData.date || new Date().toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-'), // YYYY-MM-DD
          ...txData
        } as Transaction;

        const newList = [newTx, ...transactions];
        setTransactions(newList);
        localStorage.setItem('pepesku_transactions', JSON.stringify(newList));

        setActiveTab('daftar-penjualan');
        alert('Transaksi penjualan berhasil dicatat!');
      }
    } catch (err) {
      console.error(err);
      alert('Gagal memproses transaksi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateStatus = async (tx: Transaction, newStatus: 'Sudah Transfer' | 'Belum Transfer') => {
    setIsSaving(true);
    try {
      const updatedTx: Transaction = {
        ...tx,
        status: newStatus
      };

      const updatedList = transactions.map(t => t.id === tx.id ? updatedTx : t);
      setTransactions(updatedList);
      localStorage.setItem('pepesku_transactions', JSON.stringify(updatedList));
    } catch (err) {
      console.error(err);
      alert('Gagal memperbarui status pembayaran.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkAsPaid = async (tx: Transaction) => {
    await handleUpdateStatus(tx, 'Sudah Transfer');
  };

  const handleDeleteTransaction = async (tx: Transaction) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Transaksi Penjualan',
      message: `Apakah Anda yakin ingin menghapus transaksi penjualan untuk "${tx.customerName}" senilai ${formatRupiah(tx.totalPrice)} secara permanen?`,
      confirmText: 'Hapus',
      cancelText: 'Batal',
      onConfirm: () => {
        setIsSaving(true);
        try {
          const updatedList = transactions.filter(t => t.id !== tx.id);
          setTransactions(updatedList);
          localStorage.setItem('pepesku_transactions', JSON.stringify(updatedList));
        } catch (err) {
          console.error(err);
          alert('Gagal menghapus transaksi.');
        } finally {
          setIsSaving(false);
        }
      }
    });
  };

  const handleAddCashFlow = async (cfData: Omit<CashFlow, 'id' | 'date'>) => {
    setIsSaving(true);
    try {
      const newCf: CashFlow = {
        id: `CF-${Date.now()}`,
        date: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-'), // YYYY-MM-DD
        ...cfData
      };

      const newList = [newCf, ...cashFlows];
      setCashFlows(newList);
      localStorage.setItem('pepesku_cashflows', JSON.stringify(newList));
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan alur kas keuangan.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateCashFlow = async (updatedCf: CashFlow) => {
    setIsSaving(true);
    try {
      const updatedList = cashFlows.map(c => c.id === updatedCf.id ? updatedCf : c);
      setCashFlows(updatedList);
      localStorage.setItem('pepesku_cashflows', JSON.stringify(updatedList));
    } catch (err) {
      console.error(err);
      alert('Gagal memperbarui catatan alur kas.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddQuickExpense = async (amount: number, category: string, notes: string) => {
    await handleAddCashFlow({
      type: 'KELUAR',
      amount,
      category,
      notes
    });
  };

  const handleDeleteCashFlow = async (cf: CashFlow) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Catatan Alur Kas',
      message: `Apakah Anda yakin ingin menghapus catatan alur kas senilai ${formatRupiah(cf.amount)} (${cf.category}) secara permanen?`,
      confirmText: 'Hapus',
      cancelText: 'Batal',
      onConfirm: () => {
        setIsSaving(true);
        try {
          const updatedList = cashFlows.filter(c => c.id !== cf.id);
          setCashFlows(updatedList);
          localStorage.setItem('pepesku_cashflows', JSON.stringify(updatedList));
        } catch (err) {
          console.error(err);
          alert('Gagal menghapus catatan arus kas.');
        } finally {
          setIsSaving(false);
        }
      }
    });
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx);
    setActiveTab('input-penjualan');
  };

  const handleCancelEdit = () => {
    setEditingTransaction(null);
    setActiveTab('daftar-penjualan');
  };

  // 4. BACKUP & RESTORE UTILITIES
  const handleExportBackup = () => {
    try {
      const dataToExport = {
        transactions,
        cashFlows,
        customStartingStocks,
        version: '1.0',
        exportedAt: new Date().toISOString()
      };
      
      const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `pepesku_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Gagal mengekspor backup data.');
    }
  };

  const handleImportBackupClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && (Array.isArray(parsed.transactions) || Array.isArray(parsed.cashFlows))) {
          const importedTx = parsed.transactions || [];
          const importedCf = parsed.cashFlows || [];
          const importedStocks = parsed.customStartingStocks || {};

          setConfirmModal({
            isOpen: true,
            title: 'Impor Data Backup',
            message: `Apakah Anda yakin ingin mengimpor data ini?\n- ${importedTx.length} Transaksi\n- ${importedCf.length} Alur Kas\n\nTindakan ini akan menggantikan seluruh data yang ada saat ini secara permanen.`,
            confirmText: 'Impor Data',
            cancelText: 'Batal',
            onConfirm: () => {
              setTransactions(importedTx);
              setCashFlows(importedCf);
              setCustomStartingStocks(importedStocks);

              localStorage.setItem('pepesku_transactions', JSON.stringify(importedTx));
              localStorage.setItem('pepesku_cashflows', JSON.stringify(importedCf));
              localStorage.setItem('pepesku_starting_stocks', JSON.stringify(importedStocks));

              alert('Data berhasil diimpor!');
            }
          });
        } else {
          alert('Format file backup tidak valid.');
        }
      } catch (err) {
        console.error(err);
        alert('Gagal membaca file backup. Pastikan file berformat JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const handleResetData = () => {
    setConfirmModal({
      isOpen: true,
      title: 'HAPUS SEMUA DATA PERMANEN',
      message: 'PERINGATAN: Apakah Anda yakin ingin menghapus SEMUA data transaksi penjualan, pengeluaran/pemasukan, dan kustom stok awal secara permanen? Tindakan ini tidak bisa dibatalkan.',
      confirmText: 'Hapus Semua Data',
      cancelText: 'Batal',
      onConfirm: () => {
        setTransactions([]);
        setCashFlows([]);
        setCustomStartingStocks({});
        localStorage.removeItem('pepesku_transactions');
        localStorage.removeItem('pepesku_cashflows');
        localStorage.removeItem('pepesku_starting_stocks');
        alert('Semua data berhasil dibersihkan.');
        setActiveTab('dashboard');
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex flex-col font-sans text-slate-800">
      {/* 1. NAVIGATION BAR */}
      <nav className="bg-slate-900 text-white shadow-sm sticky top-0 z-40 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Branding */}
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-orange-500 rounded-lg">
                <Leaf className="h-6 w-6 text-white" />
              </div>
              <div>
                <span className="text-md font-black tracking-tight block leading-none text-white">PepesKU Finance</span>
                <span className="text-[9px] text-orange-400">Mitra UMKM Online Anda</span>
              </div>
            </div>

            {/* Local Backup & Management Tools */}
            <div className="flex items-center space-x-3">
              {/* Active Storage Indicator */}
              <div className="hidden sm:flex items-center space-x-1.5 bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
                <Database className="h-3.5 w-3.5 text-orange-400" />
                <span className="text-[11px] font-bold text-slate-300">Penyimpanan Lokal Aktif</span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2 border-l border-slate-800 pl-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImportBackup}
                  accept=".json"
                  className="hidden"
                />

                <button
                  onClick={handleExportBackup}
                  className="flex items-center space-x-1 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-700 transition-colors cursor-pointer"
                  title="Unduh backup data lengkap Anda dalam bentuk file JSON"
                >
                  <Download className="h-3.5 w-3.5 text-orange-400" />
                  <span className="hidden md:inline">Ekspor Backup</span>
                </button>

                <button
                  onClick={handleImportBackupClick}
                  className="flex items-center space-x-1 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-700 transition-colors cursor-pointer"
                  title="Unggah dan impor file backup JSON data Anda sebelumnya"
                >
                  <Upload className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden md:inline">Impor Backup</span>
                </button>

                <button
                  onClick={handleResetData}
                  className="p-1.5 bg-slate-800 hover:bg-red-950/40 hover:border-red-900 border border-slate-700 rounded-lg text-slate-400 hover:text-red-400 transition-all cursor-pointer"
                  title="Hapus semua data penjualan, stok, dan pengeluaran"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* 2. TAB CONTROLS */}
      <div className="bg-white border-b border-slate-100 sticky top-16 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8 overflow-x-auto py-1 scrollbar-none">
            <button
              onClick={() => { setActiveTab('dashboard'); setEditingTransaction(null); }}
              className={`py-3.5 px-1 border-b-2 font-bold text-xs flex items-center space-x-1.5 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'border-orange-500 text-orange-500'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Ringkasan Saldo & Piutang</span>
            </button>

            <button
              onClick={() => { setActiveTab('input-penjualan'); }}
              className={`py-3.5 px-1 border-b-2 font-bold text-xs flex items-center space-x-1.5 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'input-penjualan'
                  ? 'border-orange-500 text-orange-500'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200'
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              <span>{editingTransaction ? 'Ubah Penjualan' : 'Input Penjualan Baru'}</span>
            </button>

            <button
              onClick={() => { setActiveTab('daftar-penjualan'); setEditingTransaction(null); }}
              className={`py-3.5 px-1 border-b-2 font-bold text-xs flex items-center space-x-1.5 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'daftar-penjualan'
                  ? 'border-orange-500 text-orange-500'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              <span>Daftar Penjualan</span>
            </button>

            <button
              onClick={() => { setActiveTab('monitor-stok'); setEditingTransaction(null); }}
              className={`py-3.5 px-1 border-b-2 font-bold text-xs flex items-center space-x-1.5 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'monitor-stok'
                  ? 'border-orange-500 text-orange-500'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Monitor Stok Otomatis</span>
            </button>

            <button
              onClick={() => { setActiveTab('alur-kas'); setEditingTransaction(null); }}
              className={`py-3.5 px-1 border-b-2 font-bold text-xs flex items-center space-x-1.5 whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'alur-kas'
                  ? 'border-orange-500 text-orange-500'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200'
              }`}
            >
              <Landmark className="h-4 w-4" />
              <span>Uang Keluar & Masuk</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. CORE VIEW LAYOUT */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        {/* Tab Selection Render */}
        <div className="pb-12">
          {activeTab === 'dashboard' && (
            <Dashboard
              transactions={transactions}
              cashFlows={cashFlows}
              onMarkAsPaid={handleMarkAsPaid}
              onAddQuickExpense={handleAddQuickExpense}
              onUpdateCashFlow={handleUpdateCashFlow}
              onDeleteCashFlow={handleDeleteCashFlow}
              isProcessing={isSaving}
            />
          )}

          {activeTab === 'input-penjualan' && (
            <TransactionForm
              onSave={handleSaveTransaction}
              isSaving={isSaving}
              initialData={editingTransaction}
              onCancel={editingTransaction ? handleCancelEdit : undefined}
              transactions={transactions}
            />
          )}

          {activeTab === 'daftar-penjualan' && (
            <TransactionList
              transactions={transactions}
              onUpdateStatus={handleUpdateStatus}
              onEdit={handleEditTransaction}
              onDelete={handleDeleteTransaction}
              isProcessing={isSaving}
            />
          )}

          {activeTab === 'monitor-stok' && (
            <InventoryList
              transactions={transactions}
              customStartingStocks={customStartingStocks}
              onUpdateStartingStock={handleUpdateStartingStock}
            />
          )}

          {activeTab === 'alur-kas' && (
            <CashFlowList
              cashFlows={cashFlows}
              onAddCashFlow={handleAddCashFlow}
              onUpdateCashFlow={handleUpdateCashFlow}
              onDeleteCashFlow={handleDeleteCashFlow}
              isProcessing={isSaving}
            />
          )}
        </div>
      </main>

      {/* 4. LOCAL STORAGE FOOTER */}
      <footer className="bg-white border-t border-slate-100 py-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span className="font-semibold text-slate-500">PepesKU Finance — Aplikasi Kasir Lokal UMKM</span>
          <span className="text-[10px] text-slate-400">Semua data disimpan secara otomatis & aman langsung di memori browser perangkat ini. Gunakan fitur "Ekspor Backup" untuk mengunduh salinan data Anda.</span>
        </div>
      </footer>

      {/* 5. CUSTOM CONFIRMATION MODAL */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            <h3 className="text-base font-extrabold text-slate-900 mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              {confirmModal.title}
            </h3>
            <p className="text-xs text-slate-600 mb-6 leading-relaxed whitespace-pre-line">
              {confirmModal.message}
            </p>
            <div className="flex items-center justify-end space-x-3 border-t border-slate-50 pt-4">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-xl transition-all cursor-pointer"
              >
                {confirmModal.cancelText || 'Batal'}
              </button>
              <button
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(null);
                }}
                className={`px-4 py-2 text-xs font-bold text-white rounded-xl shadow-sm transition-all cursor-pointer ${
                  confirmModal.title.includes('HAPUS') || confirmModal.title.includes('Hapus')
                    ? 'bg-red-500 hover:bg-red-600'
                    : 'bg-orange-500 hover:bg-orange-600'
                }`}
              >
                {confirmModal.confirmText || 'Konfirmasi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

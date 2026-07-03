import React, { useState, useMemo, useEffect } from 'react';
import { CashFlow } from '../types';
import { ArrowUpRight, ArrowDownRight, Search, Calendar, Landmark, Plus, Trash2, Filter, Download, Pencil, X } from 'lucide-react';

interface CashFlowListProps {
  cashFlows: CashFlow[];
  onAddCashFlow: (cf: Omit<CashFlow, 'id' | 'date'>) => Promise<void>;
  onUpdateCashFlow: (cf: CashFlow) => Promise<void>;
  onDeleteCashFlow: (cf: CashFlow) => Promise<void>;
  isProcessing: boolean;
}

export default function CashFlowList({
  cashFlows,
  onAddCashFlow,
  onUpdateCashFlow,
  onDeleteCashFlow,
  isProcessing
}: CashFlowListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'MASUK' | 'KELUAR'>('all');

  // Form States
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'MASUK' | 'KELUAR'>('KELUAR');
  const [category, setCategory] = useState('Meta Ads');
  const [notes, setNotes] = useState('');

  // Edit State
  const [editingCashFlow, setEditingCashFlow] = useState<CashFlow | null>(null);

  // Sync form with editing CashFlow
  useEffect(() => {
    if (editingCashFlow) {
      setAmount(editingCashFlow.amount.toString());
      setType(editingCashFlow.type);
      setCategory(editingCashFlow.category);
      setNotes(editingCashFlow.notes);
    } else {
      setAmount('');
      setType('KELUAR');
      setCategory('Meta Ads');
      setNotes('');
    }
  }, [editingCashFlow]);

  // Adjust default category based on type when NOT editing or when switching type
  useEffect(() => {
    if (!editingCashFlow) {
      if (type === 'KELUAR') {
        setCategory('Meta Ads');
      } else {
        setCategory('Penjualan Manual');
      }
    }
  }, [type, editingCashFlow]);

  const filteredCashFlows = useMemo(() => {
    return cashFlows.filter(cf => {
      const matchesSearch =
        cf.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cf.notes.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType = typeFilter === 'all' || cf.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [cashFlows, searchTerm, typeFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parseFloat(amount);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert('Masukkan jumlah uang yang valid!');
      return;
    }

    try {
      if (editingCashFlow) {
        await onUpdateCashFlow({
          ...editingCashFlow,
          type,
          amount: amountVal,
          category,
          notes: notes.trim() || `Transaksi ${category}`
        });
        setEditingCashFlow(null);
        alert('Arus kas berhasil diperbarui!');
      } else {
        await onAddCashFlow({
          type,
          amount: amountVal,
          category,
          notes: notes.trim() || `Transaksi ${category}`
        });
        setAmount('');
        setNotes('');
        alert('Arus kas berhasil dicatat secara lokal!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteClick = async (cf: CashFlow) => {
    await onDeleteCashFlow(cf);
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
  };

  const handleDownloadCSV = () => {
    const headers = ['ID', 'Tanggal', 'Jenis', 'Jumlah (IDR)', 'Kategori', 'Catatan/Keterangan'];
    
    const rows = filteredCashFlows.map(cf => [
      cf.id || '',
      cf.date || '',
      cf.type,
      cf.amount,
      cf.category,
      cf.notes || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => 
        row.map(val => {
          const stringVal = String(val).replace(/"/g, '""');
          return stringVal.includes(',') || stringVal.includes('\n') || stringVal.includes('"') 
            ? `"${stringVal}"` 
            : stringVal;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `arus_kas_pepes_buntil_${new Date().toISOString().substring(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans" id="cashflow-list-element">
      {/* LEFT: FORM INPUT */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-fit">
        <h2 className="text-md font-bold text-slate-800 mb-2 flex items-center">
          {editingCashFlow ? (
            <>
              <Pencil className="h-5 w-5 mr-1.5 text-orange-500 animate-pulse" />
              Edit Alur Kas
            </>
          ) : (
            <>
              <Plus className="h-5 w-5 mr-1.5 text-orange-500" />
              Catat Alur Kas Baru
            </>
          )}
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          {editingCashFlow 
            ? `Sedang mengedit transaksi dengan ID ${editingCashFlow.id}` 
            : 'Input biaya iklan, pembelian ikan, bumbu, buntil, atau pemasukan lainnya'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Arah Arus Kas</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType('MASUK')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                  type === 'MASUK'
                    ? 'bg-orange-50 text-orange-800 border-orange-200 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ArrowUpRight className="h-4 w-4 mr-1 text-orange-500" />
                Uang Masuk
              </button>
              <button
                type="button"
                onClick={() => setType('KELUAR')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                  type === 'KELUAR'
                    ? 'bg-red-50 text-red-800 border-red-300 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ArrowDownRight className="h-4 w-4 mr-1 text-red-600" />
                Uang Keluar
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Jumlah Uang (IDR)</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-sm text-slate-400">Rp</span>
              <input
                type="number"
                required
                placeholder="Contoh: 100000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-9 w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Kategori Transaksi</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 font-semibold"
            >
              {type === 'KELUAR' ? (
                <>
                  <option value="Meta Ads">Meta Ads (Iklan Facebook/IG)</option>
                  <option value="Bahan Baku">Bahan Baku & Bumbu</option>
                  <option value="Packaging">Kemasan / Packaging</option>
                  <option value="Operasional">Gaji / Listrik / Gas / Transport</option>
                  <option value="Lain-lain">Biaya Lain-lain</option>
                </>
              ) : (
                <>
                  <option value="Penjualan Manual">Penjualan Offline / Manual</option>
                  <option value="Investasi">Tambahan Modal</option>
                  <option value="Pemasukan Lain">Pemasukan Lain-lain</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Keterangan / Catatan</label>
            <textarea
              rows={3}
              placeholder="e.g. Pembelian bumbu dapur untuk buntil daun singkong"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {editingCashFlow ? (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingCashFlow(null)}
                className="py-2.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4 mr-1 text-slate-500" />
                Batal
              </button>
              <button
                type="submit"
                disabled={isProcessing}
                className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center shadow-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 mr-1" />
                Simpan Edit
              </button>
            </div>
          ) : (
            <button
              type="submit"
              disabled={isProcessing}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center shadow-md transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-1 text-orange-400" />
              Catat Alur Kas
            </button>
          )}
        </form>
      </div>

      {/* RIGHT: HISTORY TABLE */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-md font-bold text-slate-800 flex items-center">
                <Landmark className="h-5 w-5 mr-1.5 text-orange-500" />
                Histori Arus Kas Keuangan
              </h2>
              <p className="text-xs text-slate-500">Rekaman keluar masuk kas selain transaksi penjualan online</p>
            </div>
            <div className="flex items-center space-x-2 w-full sm:w-auto justify-between sm:justify-end">
              <button
                onClick={handleDownloadCSV}
                className="inline-flex items-center px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-colors shadow-sm cursor-pointer"
                title="Download data arus kas terfilter sebagai CSV"
              >
                <Download className="h-4 w-4 mr-1.5" />
                Unduh CSV
              </button>
              <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1.5 rounded-xl font-bold">
                Total Record: {filteredCashFlows.length}
              </span>
            </div>
          </div>

          {/* SEARCH & FILTER */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-150">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari kategori atau catatan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-slate-400 shrink-0" />
              <div className="flex w-full rounded-lg border border-slate-200 overflow-hidden text-xs bg-white">
                <button
                  onClick={() => setTypeFilter('all')}
                  className={`flex-1 py-1.5 font-semibold text-center transition-all ${typeFilter === 'all' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Semua
                </button>
                <button
                  onClick={() => setTypeFilter('MASUK')}
                  className={`flex-1 py-1.5 font-semibold text-center transition-all border-x border-slate-200 ${typeFilter === 'MASUK' ? 'bg-orange-50 text-orange-800 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Masuk
                </button>
                <button
                  onClick={() => setTypeFilter('KELUAR')}
                  className={`flex-1 py-1.5 font-semibold text-center transition-all ${typeFilter === 'KELUAR' ? 'bg-red-50 text-red-700' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Keluar
                </button>
              </div>
            </div>
          </div>

          {/* HISTORY LIST */}
          <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-28">Tanggal</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-24">Tipe</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-36">Kategori</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Keterangan / Catatan</th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider w-36">Jumlah</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-16">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {filteredCashFlows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400 text-xs">
                        Belum ada catatan alur kas masuk atau keluar.
                      </td>
                    </tr>
                  ) : (
                    filteredCashFlows.map(cf => (
                      <tr key={cf.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3.5 text-xs text-slate-500 font-mono whitespace-nowrap">
                          {cf.date}
                        </td>
                        <td className="px-4 py-3.5">
                          {cf.type === 'MASUK' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-800">
                              <ArrowUpRight className="h-3 w-3 mr-0.5" />
                              Masuk
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700">
                              <ArrowDownRight className="h-3 w-3 mr-0.5" />
                              Keluar
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-bold text-slate-700">
                          {cf.category}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 max-w-xs truncate" title={cf.notes}>
                          {cf.notes}
                        </td>
                        <td className={`px-4 py-3.5 text-right font-bold font-mono text-xs ${cf.type === 'MASUK' ? 'text-orange-600' : 'text-red-500'}`}>
                          {cf.type === 'MASUK' ? '+' : '-'}{formatRupiah(cf.amount)}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <button
                              onClick={() => setEditingCashFlow(cf)}
                              disabled={isProcessing}
                              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
                              title="Edit Alur Kas"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(cf)}
                              disabled={isProcessing}
                              className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                              title="Hapus Alur Kas"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

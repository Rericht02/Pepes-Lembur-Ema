import React, { useState, useMemo } from 'react';
import { Transaction } from '../types';
import { Search, Calendar, Phone, MapPin, ClipboardList, CheckCircle2, AlertCircle, Edit, Trash2, MessageSquare, Copy, ExternalLink, Filter, Download } from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
  onUpdateStatus: (tx: Transaction, newStatus: 'Sudah Transfer' | 'Belum Transfer') => Promise<void>;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => Promise<void>;
  isProcessing: boolean;
}

export default function TransactionList({
  transactions,
  onUpdateStatus,
  onEdit,
  onDelete,
  isProcessing
}: TransactionListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Sudah Transfer' | 'Belum Transfer'>('all');
  const [dateFilter, setDateFilter] = useState('');

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchesSearch =
        t.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.customerPhone.includes(searchTerm) ||
        t.customerAddress.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;

      const matchesDate = !dateFilter || t.date === dateFilter;

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [transactions, searchTerm, statusFilter, dateFilter]);

  const handleDeleteClick = async (tx: Transaction) => {
    await onDelete(tx);
  };

  const handleCopyDetails = (tx: Transaction) => {
    const listMenu = tx.items.map(it => `- ${it.qty}x ${it.name}`).join('\n');
    const details = `Customer: ${tx.customerName}\nTelepon: ${tx.customerPhone}\nAlamat: ${tx.customerAddress}\n\nPesanan:\n${listMenu}\n\nTotal Bayar: ${formatRupiah(tx.totalPrice)}`;
    navigator.clipboard.writeText(details);
    alert('Detail pesanan berhasil disalin ke clipboard!');
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
  };

  const getWhatsAppLink = (tx: Transaction) => {
    const listMenu = tx.items.map(it => `- ${it.qty}x ${it.name} (${formatRupiah(it.price * it.qty)})`).join('\n');
    const text = `Halo Kak ${tx.customerName},\n\nTerima kasih sudah memesan Pepes di toko kami! 😊\nBerikut adalah rincian pesanan Kakak:\n\n${listMenu}\n\nSubtotal: ${formatRupiah(tx.totalPrice - tx.shippingFee)}\nOngkir: ${formatRupiah(tx.shippingFee)}\n*Total Tagihan: ${formatRupiah(tx.totalPrice)}*\n\nAlamat Pengiriman:\n${tx.customerAddress || '-'}\n\nPembayaran dapat ditransfer ke rekening kami. Apabila sudah transfer, silakan kirimkan bukti transfernya ya Kak. Terima kasih banyak! 🙏`;
    return `https://wa.me/${tx.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`;
  };

  const handleDownloadCSV = () => {
    const headers = ['ID', 'Tanggal', 'Nama Customer', 'Telepon', 'Alamat', 'Menu Pesanan', 'Subtotal', 'Ongkir', 'Total Tagihan', 'Status Pembayaran', 'Catatan'];
    
    const rows = filteredTransactions.map(tx => {
      const itemsList = tx.items.map(it => `${it.qty}x ${it.name}`).join(' | ');
      const subtotal = tx.items.reduce((sum, it) => sum + (it.price * it.qty), 0);
      return [
        tx.id || '',
        tx.date || '',
        tx.customerName || '',
        tx.customerPhone || '',
        tx.customerAddress || '',
        itemsList,
        subtotal,
        tx.shippingFee,
        tx.totalPrice,
        tx.status,
        tx.notes || ''
      ];
    });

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
    link.setAttribute('download', `penjualan_pepes_buntil_${new Date().toISOString().substring(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6" id="transaction-list-element">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-md font-bold text-slate-800 flex items-center">
            <ClipboardList className="h-5 w-5 mr-1.5 text-orange-500" />
            Daftar Penjualan Pepes & Buntil
          </h2>
          <p className="text-xs text-slate-500">Lihat semua transaksi yang tersimpan di Google Sheet & atur status pembayaran</p>
        </div>
        <div className="flex items-center space-x-2 w-full sm:w-auto justify-between sm:justify-end">
          <button
            onClick={handleDownloadCSV}
            className="inline-flex items-center px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-colors shadow-sm cursor-pointer"
            title="Download data transaksi terfilter sebagai CSV"
          >
            <Download className="h-4 w-4 mr-1.5" />
            Unduh CSV
          </button>
          <span className="bg-orange-50 text-orange-950 text-xs px-2.5 py-1.5 rounded-xl font-bold border border-orange-200/50">
            Total: {filteredTransactions.length} Order
          </span>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
        {/* Search */}
        <div className="md:col-span-5 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari nama, no telp, atau alamat customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-sm"
          />
        </div>

        {/* Date Filter / Calendar Picker */}
        <div className="md:col-span-4 flex items-center space-x-1.5">
          <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
          <div className="relative flex-1">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono shadow-sm"
              title="Pilih tanggal pesanan spesifik"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="absolute right-2 top-2 text-xs text-red-500 hover:text-red-700 font-bold bg-white px-1"
                title="Hapus filter tanggal"
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDateFilter(new Date().toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-'))}
            className="px-2.5 py-2 bg-orange-50 hover:bg-orange-100 text-orange-950 text-[11px] font-bold rounded-lg border border-orange-200/50 transition-all cursor-pointer whitespace-nowrap shadow-sm"
            title="Saring hanya transaksi hari ini"
          >
            Hari Ini
          </button>
        </div>

        {/* Payment Filter */}
        <div className="md:col-span-3 flex items-center space-x-2">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <div className="flex w-full rounded-lg border border-slate-200 overflow-hidden text-xs bg-white shadow-sm">
            <button
              onClick={() => setStatusFilter('all')}
              className={`flex-1 py-1.5 font-semibold text-center transition-all cursor-pointer ${statusFilter === 'all' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Semua
            </button>
            <button
              onClick={() => setStatusFilter('Sudah Transfer')}
              className={`flex-1 py-1.5 font-semibold text-center transition-all border-x border-slate-200 cursor-pointer ${statusFilter === 'Sudah Transfer' ? 'bg-orange-50 text-orange-950 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Sudah TF
            </button>
            <button
              onClick={() => setStatusFilter('Belum Transfer')}
              className={`flex-1 py-1.5 font-semibold text-center transition-all cursor-pointer ${statusFilter === 'Belum Transfer' ? 'bg-amber-100 text-amber-800 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Belum TF
            </button>
          </div>
        </div>
      </div>

      {/* CARDS FOR MOBILE AND TABLE FOR DESKTOP */}
      <div className="space-y-4">
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-12 text-slate-400 border border-dashed border-slate-100 rounded-xl">
            Belum ada transaksi terekam atau tidak sesuai pencarian.
          </div>
        ) : (
          <div className="hidden lg:block border border-slate-100 rounded-xl overflow-hidden shadow-sm">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-28">Tanggal</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Customer</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Detail Menu</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider w-28">Total Biaya</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-36">Pembayaran</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-40">Aksi</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredTransactions.map(tx => (
                  <tr key={tx.id} className="hover:bg-slate-50/30 transition-colors">
                    {/* Date */}
                    <td className="px-4 py-4 text-xs text-slate-500 font-mono whitespace-nowrap">
                      {tx.date}
                    </td>

                    {/* Customer Info */}
                    <td className="px-4 py-4">
                      <div className="space-y-0.5">
                        <span className="text-sm font-semibold text-slate-800 block">{tx.customerName}</span>
                        {tx.customerPhone && (
                          <span className="text-xs text-slate-500 flex items-center font-mono">
                            <Phone className="h-3 w-3 mr-1 text-slate-400" />
                            {tx.customerPhone}
                          </span>
                        )}
                        {tx.customerAddress && (
                          <span className="text-[11px] text-slate-400 flex items-start max-w-xs line-clamp-1 italic">
                            <MapPin className="h-3 w-3 mr-1 mt-0.5 text-slate-400 shrink-0" />
                            {tx.customerAddress}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Order Details */}
                    <td className="px-4 py-4">
                      <div className="space-y-0.5 max-w-sm">
                        {tx.items.map((it, idx) => (
                          <span key={idx} className="block text-xs font-medium text-slate-700">
                            {it.qty}x {it.name} <span className="text-slate-400 font-normal font-mono">({formatRupiah(it.price * it.qty)})</span>
                          </span>
                        ))}
                        {tx.notes && (
                          <span className="inline-block text-[10px] bg-orange-50 text-orange-850 px-1.5 py-0.5 rounded font-bold mt-1">
                            Catatan: {tx.notes}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Total Price */}
                    <td className="px-4 py-4 text-right">
                      <span className="text-sm font-bold text-slate-800 font-mono block">
                        {formatRupiah(tx.totalPrice)}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        inc. {formatRupiah(tx.shippingFee)} ongkir
                      </span>
                    </td>

                    {/* Status Toggle */}
                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => onUpdateStatus(tx, tx.status === 'Sudah Transfer' ? 'Belum Transfer' : 'Sudah Transfer')}
                        disabled={isProcessing}
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                          tx.status === 'Sudah Transfer'
                            ? 'bg-orange-50 text-orange-950 border-orange-200 hover:bg-orange-100'
                            : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {tx.status === 'Sudah Transfer' ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-orange-500" />
                            Sudah TF
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-3.5 w-3.5 mr-1 text-amber-500" />
                            Belum TF
                          </>
                        )}
                      </button>
                    </td>

                    {/* Action buttons */}
                    <td className="px-4 py-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        {tx.customerPhone && (
                          <a
                            href={getWhatsAppLink(tx)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                            title="Kirim Pesan Tagihan WA"
                          >
                            <MessageSquare className="h-4.5 w-4.5" />
                          </a>
                        )}
                        <button
                          onClick={() => handleCopyDetails(tx)}
                          className="p-1.5 text-slate-500 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                          title="Salin Detail Order"
                        >
                          <Copy className="h-4.5 w-4.5" />
                        </button>
                        <button
                          onClick={() => onEdit(tx)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          title="Ubah Data Penjualan"
                        >
                          <Edit className="h-4.5 w-4.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(tx)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Data"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* MOBILE CARDS */}
        <div className="lg:hidden space-y-3">
          {filteredTransactions.map(tx => (
            <div key={tx.id} className="border border-slate-100 rounded-xl p-4 bg-white space-y-3 shadow-sm hover:border-slate-200 transition-all">
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <span className="text-xs font-mono text-slate-400">{tx.date}</span>
                  <h3 className="text-sm font-bold text-slate-800">{tx.customerName}</h3>
                </div>
                <button
                  onClick={() => onUpdateStatus(tx, tx.status === 'Sudah Transfer' ? 'Belum Transfer' : 'Sudah Transfer')}
                  disabled={isProcessing}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    tx.status === 'Sudah Transfer'
                      ? 'bg-orange-50 text-orange-950 border-orange-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {tx.status}
                </button>
              </div>

              <div className="border-t border-b border-slate-50 py-2 space-y-1">
                {tx.items.map((it, idx) => (
                  <p key={idx} className="text-xs font-medium text-slate-600">
                    {it.qty}x {it.name} <span className="font-mono text-slate-400">({formatRupiah(it.price)})</span>
                  </p>
                ))}
                {tx.notes && (
                  <p className="text-[10px] text-orange-850 bg-orange-50 px-1.5 py-0.5 rounded font-bold inline-block mt-1">
                    Catatan: {tx.notes}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div className="text-xs">
                  <span className="text-slate-400">Total Tagihan:</span>
                  <span className="font-extrabold text-slate-800 font-mono ml-1">{formatRupiah(tx.totalPrice)}</span>
                </div>

                <div className="flex items-center space-x-1 w-full sm:w-auto justify-end">
                  {tx.customerPhone && (
                    <a
                      href={getWhatsAppLink(tx)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg border border-slate-100 cursor-pointer"
                      title="WA Reminder"
                    >
                      <MessageSquare className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    onClick={() => handleCopyDetails(tx)}
                    className="p-1.5 text-slate-500 hover:bg-slate-50 border border-slate-100 rounded-lg cursor-pointer"
                    title="Copy Order"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onEdit(tx)}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 border border-slate-100 rounded-lg cursor-pointer"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteClick(tx)}
                    className="p-1.5 text-red-500 hover:bg-red-50 border border-slate-100 rounded-lg cursor-pointer"
                    title="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

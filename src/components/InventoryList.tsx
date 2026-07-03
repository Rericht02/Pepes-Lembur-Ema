import React, { useMemo, useState } from 'react';
import { MENU_PRODUCTS } from '../products';
import { Transaction } from '../types';
import { Search, AlertCircle, CheckCircle, Ban, RefreshCw, Layers } from 'lucide-react';

interface InventoryListProps {
  transactions: Transaction[];
  customStartingStocks: Record<string, number>;
  onUpdateStartingStock: (productId: string, stock: number) => void;
}

export default function InventoryList({
  transactions,
  customStartingStocks,
  onUpdateStartingStock
}: InventoryListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'buntil' | 'telur' | 'belut' | 'others'>('all');

  // 1. CALCULATE QUANTITIES SOLD PER PRODUCT FROM TRANSACTIONS
  const soldQuantities = useMemo(() => {
    const counts: Record<string, number> = {};
    transactions.forEach(tx => {
      // We count all transactions (even unpaid) since unpaid items are still physically delivered/sold
      tx.items.forEach(it => {
        // Find product ID by name mapping or ID
        const match = MENU_PRODUCTS.find(p => p.name === it.name || p.id === it.productId);
        if (match) {
          counts[match.id] = (counts[match.id] || 0) + it.qty;
        }
      });
    });
    return counts;
  }, [transactions]);

  // 2. ENRICH PRODUCTS WITH SOLD AND REMAINING STOCK
  const enrichedProducts = useMemo(() => {
    return MENU_PRODUCTS.map(p => {
      const startingStock = customStartingStocks[p.id] !== undefined ? customStartingStocks[p.id] : p.defaultStock;
      const sold = soldQuantities[p.id] || 0;
      const remaining = startingStock - sold;

      // Classify category for filtering
      let category: 'buntil' | 'telur' | 'belut' | 'others' = 'others';
      const nameLower = p.name.toLowerCase();
      if (nameLower.includes('buntil')) category = 'buntil';
      else if (nameLower.includes('telur') || nameLower.includes('telor')) category = 'telur';
      else if (nameLower.includes('belut')) category = 'belut';

      return {
        ...p,
        startingStock,
        sold,
        remaining,
        category
      };
    });
  }, [customStartingStocks, soldQuantities]);

  // 3. FILTER PRODUCTS
  const filteredProducts = useMemo(() => {
    return enrichedProducts.filter(p => {
      // Search matching
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());

      // Category matching
      const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;

      // Stock status matching
      let matchesStock = true;
      if (stockFilter === 'low') {
        matchesStock = p.remaining > 0 && p.remaining <= 5;
      } else if (stockFilter === 'out') {
        matchesStock = p.remaining <= 0;
      }

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [enrichedProducts, searchTerm, categoryFilter, stockFilter]);

  const handleStockChange = (productId: string, val: string) => {
    const num = parseInt(val);
    if (!isNaN(num) && num >= 0) {
      onUpdateStartingStock(productId, num);
    }
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6" id="inventory-list-element">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-md font-bold text-slate-800 flex items-center">
            <Layers className="h-5 w-5 mr-1.5 text-orange-500" />
            Pemantauan Stok Otomatis Pepes & Buntil
          </h2>
          <p className="text-xs text-slate-500">Stok sisa dihitung instan dari: Stok Awal - Total Terjual (Penjualan)</p>
        </div>
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
          <RefreshCw className="h-3.5 w-3.5 text-orange-500 mr-1" />
          Auto-Sync Active
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-150">
        {/* Search */}
        <div className="md:col-span-4 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari pepes, buntil, sambal..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        {/* Category Filter */}
        <div className="md:col-span-4 flex items-center space-x-2">
          <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">Filter Kategori:</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as any)}
            className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="all">Semua Menu (39 Macam)</option>
            <option value="buntil">Kategori Buntil (Awal 100)</option>
            <option value="telur">Kategori Telur (Awal 100)</option>
            <option value="belut">Kategori Belut (Awal 50)</option>
            <option value="others">Menu Lainnya (Awal 20)</option>
          </select>
        </div>

        {/* Stock Status Filter */}
        <div className="md:col-span-4 flex items-center space-x-2">
          <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">Kondisi Stok:</label>
          <div className="flex w-full rounded-lg border border-slate-200 overflow-hidden text-xs bg-white">
            <button
              onClick={() => setStockFilter('all')}
              className={`flex-1 py-1.5 font-semibold text-center transition-all ${stockFilter === 'all' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Semua
            </button>
            <button
              onClick={() => setStockFilter('low')}
              className={`flex-1 py-1.5 font-semibold text-center transition-all border-x border-slate-200 ${stockFilter === 'low' ? 'bg-amber-500 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Menipis
            </button>
            <button
              onClick={() => setStockFilter('out')}
              className={`flex-1 py-1.5 font-semibold text-center transition-all ${stockFilter === 'out' ? 'bg-red-500 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              Habis
            </button>
          </div>
        </div>
      </div>

      {/* TABLE */}
      <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Nama Menu Pepes</th>
                <th className="px-4 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider w-36">Harga Standar</th>
                <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-28">Stok Awal</th>
                <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-24">Terjual</th>
                <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-28">Sisa Stok</th>
                <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-36">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400 text-xs">
                    Tidak ada menu yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredProducts.map(p => {
                  let badge = (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-850">
                      <CheckCircle className="h-3 w-3 mr-0.5 text-orange-500" />
                      Ready ({p.remaining} Pcs)
                    </span>
                  );

                  if (p.remaining <= 0) {
                    badge = (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                        <Ban className="h-3 w-3 mr-0.5" />
                        Habis
                      </span>
                    );
                  } else if (p.remaining <= 5) {
                    badge = (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 animate-pulse">
                        <AlertCircle className="h-3 w-3 mr-0.5" />
                        Tipis (Sisa {p.remaining})
                      </span>
                    );
                  }

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3.5 text-sm font-semibold text-slate-700">
                        {p.name}
                        <span className="block text-[10px] text-slate-400 font-normal uppercase tracking-wider mt-0.5">
                          Kategori: {p.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-600">
                        {formatRupiah(p.price)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="number"
                          min="0"
                          value={p.startingStock}
                          onChange={(e) => handleStockChange(p.id, e.target.value)}
                          className="w-16 text-center text-xs border border-slate-200 rounded py-1 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-orange-500 font-semibold text-slate-700"
                        />
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-500 font-mono text-xs">
                        {p.sold}
                      </td>
                      <td className={`px-4 py-3.5 text-center font-bold font-mono text-sm ${p.remaining <= 0 ? 'text-red-600' : p.remaining <= 5 ? 'text-amber-600' : 'text-orange-600'}`}>
                        {p.remaining}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {badge}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

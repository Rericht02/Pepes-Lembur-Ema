import React, { useMemo, useState } from 'react';
import { Transaction } from '../types';
import { 
  TrendingUp, 
  BarChart3, 
  LineChart, 
  Calendar, 
  ChevronDown, 
  ChevronUp, 
  ShoppingBag, 
  CheckCircle2, 
  MessageSquare, 
  Clock, 
  ArrowRight,
  Sparkles,
  Info,
  Download
} from 'lucide-react';

interface DailySalesDashboardProps {
  transactions: Transaction[];
  onMarkAsPaid: (tx: Transaction) => Promise<void>;
  isProcessing: boolean;
}

type DateRangePreset = '7days' | '30days' | 'month' | 'all';
type ChartType = 'bar' | 'line';

export default function DailySalesDashboard({
  transactions,
  onMarkAsPaid,
  isProcessing
}: DailySalesDashboardProps) {
  const [datePreset, setDatePreset] = useState<DateRangePreset>('30days');
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [expandedDateKey, setExpandedDateKey] = useState<string | null>(null);
  const [hoveredDataIndex, setHoveredDataIndex] = useState<number | null>(null);

  // Helper formatting
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { 
      style: 'currency', 
      currency: 'IDR', 
      minimumFractionDigits: 0, 
      maximumFractionDigits: 0 
    }).format(num);
  };

  const formatDateFriendly = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length < 3) return dateStr;
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (e) {
      return dateStr;
    }
  };

  const handleDownloadDailyCSV = () => {
    const headers = ['Tanggal', 'Total Omset (IDR)', 'Total Pesanan', 'Total Qty Terjual (Pcs)', 'Sudah Bayar', 'Belum Bayar', 'Rincian Item'];
    
    const rows = filteredDailyData.map(d => {
      const rincian = Object.entries(d.itemBreakdown)
        .map(([name, qty]) => `${qty}x ${name}`)
        .join(' | ');
      return [
        d.dateKey,
        d.totalPrice,
        d.ordersCount,
        d.totalQty,
        d.paidCount,
        d.unpaidCount,
        rincian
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
    link.setAttribute('download', `laporan_omset_harian_${new Date().toISOString().substring(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDateShort = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length < 3) return dateStr;
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const day = parseInt(parts[2]);
      const monthIdx = parseInt(parts[1]) - 1;
      return `${day} ${months[monthIdx]}`;
    } catch (e) {
      return dateStr;
    }
  };

  // 1. Group & Aggregate Transactions by Date
  const aggregatedData = useMemo(() => {
    const dailyMap: Record<string, {
      dateKey: string;
      subtotal: number;
      totalPrice: number;
      ordersCount: number;
      totalQty: number;
      paidCount: number;
      unpaidCount: number;
      itemBreakdown: Record<string, number>;
      transactions: Transaction[];
    }> = {};

    transactions.forEach(tx => {
      // Parse YYYY-MM-DD from date
      const dateKey = tx.date ? tx.date.substring(0, 10) : 'Tanpa Tanggal';
      if (dateKey === 'Tanpa Tanggal') return;

      if (!dailyMap[dateKey]) {
        dailyMap[dateKey] = {
          dateKey,
          subtotal: 0,
          totalPrice: 0,
          ordersCount: 0,
          totalQty: 0,
          paidCount: 0,
          unpaidCount: 0,
          itemBreakdown: {},
          transactions: []
        };
      }

      const dayGroup = dailyMap[dateKey];
      
      // Calculate transaction subtotal
      const txSubtotal = tx.items.reduce((sum, it) => sum + (it.price * it.qty), 0);
      const txQty = tx.items.reduce((sum, it) => sum + it.qty, 0);

      dayGroup.subtotal += txSubtotal;
      dayGroup.totalPrice += tx.totalPrice; // Including shipping
      dayGroup.ordersCount += 1;
      dayGroup.totalQty += txQty;

      if (tx.status === 'Sudah Transfer') {
        dayGroup.paidCount += 1;
      } else {
        dayGroup.unpaidCount += 1;
      }

      // Track item breakdown
      tx.items.forEach(it => {
        dayGroup.itemBreakdown[it.name] = (dayGroup.itemBreakdown[it.name] || 0) + it.qty;
      });

      dayGroup.transactions.push(tx);
    });

    // Convert to array
    return Object.values(dailyMap).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [transactions]);

  // 2. Filter aggregated data based on date presets
  const filteredDailyData = useMemo(() => {
    if (aggregatedData.length === 0) return [];

    const now = new Date();
    let cutoffDate: Date | null = null;

    if (datePreset === '7days') {
      cutoffDate = new Date();
      cutoffDate.setDate(now.getDate() - 7);
    } else if (datePreset === '30days') {
      cutoffDate = new Date();
      cutoffDate.setDate(now.getDate() - 30);
    } else if (datePreset === 'month') {
      // Start of current month
      cutoffDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    if (!cutoffDate) {
      // Sort oldest to newest for chronological flow if needed (chart uses ascending, table uses descending)
      return [...aggregatedData];
    }

    const cutoffStr = cutoffDate.toISOString().substring(0, 10);
    return aggregatedData.filter(d => d.dateKey >= cutoffStr);
  }, [aggregatedData, datePreset]);

  // Data sorted chronologically (ascending) specifically for the chart
  const chronologicalData = useMemo(() => {
    return [...filteredDailyData].reverse();
  }, [filteredDailyData]);

  // 3. Highlight Stats for Selected Filter
  const statsOverview = useMemo(() => {
    const totalOmset = filteredDailyData.reduce((sum, d) => sum + d.totalPrice, 0);
    const totalOrders = filteredDailyData.reduce((sum, d) => sum + d.ordersCount, 0);
    const totalQty = filteredDailyData.reduce((sum, d) => sum + d.totalQty, 0);
    const averageOmset = filteredDailyData.length > 0 ? totalOmset / filteredDailyData.length : 0;

    return {
      totalOmset,
      totalOrders,
      totalQty,
      averageOmset,
      daysCount: filteredDailyData.length
    };
  }, [filteredDailyData]);

  // SVG Chart Helper calculations
  const chartHeight = 220;
  const chartWidth = 650;
  const paddingLeft = 60;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 30;

  const chartMetrics = useMemo(() => {
    if (chronologicalData.length === 0) {
      return { maxOmset: 100000, points: [], bars: [] };
    }

    const maxOmsetVal = Math.max(...chronologicalData.map(d => d.totalPrice));
    // Dynamic upper bound (at least 100,000 IDR, rounded to neat increments)
    const maxOmset = Math.max(100000, Math.ceil(maxOmsetVal / 100000) * 100000);

    const plotWidth = chartWidth - paddingLeft - paddingRight;
    const plotHeight = chartHeight - paddingTop - paddingBottom;

    const barWidth = chronologicalData.length > 0 
      ? Math.max(8, Math.min(40, (plotWidth / chronologicalData.length) * 0.6))
      : 20;

    const points: { x: number; y: number; val: number; label: string; dateKey: string }[] = [];
    const bars: { x: number; y: number; width: number; height: number; val: number; label: string; dateKey: string }[] = [];

    chronologicalData.forEach((d, idx) => {
      // Calculate horizontal positioning
      const x = paddingLeft + (idx * (plotWidth / (Math.max(1, chronologicalData.length - 1 || 1)))) + (chronologicalData.length === 1 ? plotWidth / 2 : 0);
      const barX = paddingLeft + (idx * (plotWidth / chronologicalData.length)) + (plotWidth / chronologicalData.length - barWidth) / 2;

      // Calculate vertical ratio
      const ratio = d.totalPrice / maxOmset;
      const y = paddingTop + plotHeight * (1 - ratio);
      const height = plotHeight * ratio;

      points.push({
        x,
        y,
        val: d.totalPrice,
        label: formatDateShort(d.dateKey),
        dateKey: d.dateKey
      });

      bars.push({
        x: barX,
        y,
        width: barWidth,
        height: Math.max(2, height), // Show at least a 2px sliver for non-zero values
        val: d.totalPrice,
        label: formatDateShort(d.dateKey),
        dateKey: d.dateKey
      });
    });

    return {
      maxOmset,
      points,
      bars
    };
  }, [chronologicalData]);

  // WA template
  const getWhatsAppLink = (tx: Transaction) => {
    const listMenu = tx.items.map(it => `- ${it.qty}x ${it.name} (${formatRupiah(it.price * it.qty)})`).join('\n');
    const text = `Halo Kak ${tx.customerName},\n\nTerima kasih sudah memesan Pepes di toko kami! 😊\nBerikut adalah rincian pesanan Kakak:\n\n${listMenu}\n\nSubtotal: ${formatRupiah(tx.totalPrice - tx.shippingFee)}\nOngkir: ${formatRupiah(tx.shippingFee)}\n*Total Tagihan: ${formatRupiah(tx.totalPrice)}*\n\nAlamat Pengiriman:\n${tx.customerAddress || '-'}\n\nPembayaran dapat ditransfer ke rekening kami. Apabila sudah transfer, silakan kirimkan bukti transfernya ya Kak. Terima kasih banyak! 🙏`;
    return `https://wa.me/${tx.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`;
  };

  const handleRowClick = (dateKey: string) => {
    setExpandedDateKey(expandedDateKey === dateKey ? null : dateKey);
  };

  return (
    <div className="space-y-6">
      {/* 1. FILTER HEADER & CHIPS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-md font-bold text-slate-800 flex items-center">
              <Calendar className="h-5 w-5 mr-1.5 text-orange-500" />
              Laporan & Grafik Omset Penjualan Pertanggal
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Pantau total penjualan harian, pesanan masuk, dan volume produk terjual secara otomatis dari Google Sheets
            </p>
          </div>
          
          {/* Preset Buttons & Export */}
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
              <button
                onClick={() => { setDatePreset('7days'); setSelectedDateKey(null); }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  datePreset === '7days' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                7 Hari Terakhir
              </button>
              <button
                onClick={() => { setDatePreset('30days'); setSelectedDateKey(null); }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  datePreset === '30days' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                30 Hari Terakhir
              </button>
              <button
                onClick={() => { setDatePreset('month'); setSelectedDateKey(null); }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  datePreset === 'month' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Bulan Ini
              </button>
              <button
                onClick={() => { setDatePreset('all'); setSelectedDateKey(null); }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  datePreset === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Semua Waktu
              </button>
            </div>

            <button
              onClick={handleDownloadDailyCSV}
              className="inline-flex items-center px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-colors shadow-sm cursor-pointer"
              title="Unduh laporan omset harian sebagai CSV"
            >
              <Download className="h-4 w-4 mr-1.5" />
              Unduh Laporan
            </button>
          </div>
        </div>

        {/* 2. CHIPS STATS OVERVIEW */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-4">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-0.5">Total Omset Penjualan</span>
            <div className="text-base md:text-lg font-black font-mono text-orange-600">
              {formatRupiah(statsOverview.totalOmset)}
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Dari {statsOverview.totalOrders} Pesanan</span>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-4">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-0.5">Rata-rata Omset Harian</span>
            <div className="text-base md:text-lg font-black font-mono text-slate-800">
              {formatRupiah(statsOverview.averageOmset)}
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Diukur dalam {statsOverview.daysCount} hari aktif</span>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-4">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-0.5">Total Pesanan</span>
            <div className="text-base md:text-lg font-black font-mono text-slate-800 flex items-center">
              <ShoppingBag className="h-4 w-4 mr-1 text-slate-400" />
              {statsOverview.totalOrders} Order
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Pesanan lunas & pending</span>
          </div>

          <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-4">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-0.5">Total Qty Produk</span>
            <div className="text-base md:text-lg font-black font-mono text-slate-800">
              {statsOverview.totalQty} Pcs
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Pepes, buntil & bumbu</span>
          </div>
        </div>
      </div>

      {/* 3. CHART CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-2">
            <TrendingUp className="h-4 w-4 text-orange-500" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Grafik Fluktuasi Omset</h3>
          </div>

          {/* Chart Type Toggle */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setChartType('bar')}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${chartType === 'bar' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-400 hover:text-slate-700'}`}
              title="Bar Chart"
            >
              <BarChart3 className="h-4 w-4" />
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${chartType === 'line' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-400 hover:text-slate-700'}`}
              title="Line Chart"
            >
              <LineChart className="h-4 w-4" />
            </button>
          </div>
        </div>

        {chronologicalData.length === 0 ? (
          <div className="h-48 flex flex-col justify-center items-center text-slate-400 border border-dashed border-slate-200 rounded-xl">
            <Info className="h-8 w-8 mb-1.5 text-slate-300" />
            <span className="text-xs font-medium">Belum ada data penjualan pada range tanggal terpilih</span>
          </div>
        ) : (
          <div className="w-full overflow-x-auto select-none">
            <div className="min-w-[650px] relative">
              {/* Tooltip Overlay */}
              {hoveredDataIndex !== null && chronologicalData[hoveredDataIndex] && (
                <div 
                  className="absolute bg-slate-950 text-white rounded-xl p-3 shadow-xl z-10 text-xs border border-slate-800 space-y-1"
                  style={{
                    left: `${
                      chartType === 'bar' 
                        ? chartMetrics.bars[hoveredDataIndex].x + chartMetrics.bars[hoveredDataIndex].width / 2 + 10
                        : chartMetrics.points[hoveredDataIndex].x + 10
                    }px`,
                    top: `${
                      chartType === 'bar'
                        ? Math.min(chartHeight - 80, chartMetrics.bars[hoveredDataIndex].y - 30)
                        : Math.min(chartHeight - 80, chartMetrics.points[hoveredDataIndex].y - 30)
                    }px`,
                  }}
                >
                  <p className="font-bold text-orange-400">{formatDateFriendly(chronologicalData[hoveredDataIndex].dateKey)}</p>
                  <div className="flex justify-between space-x-6 text-[11px] text-slate-300">
                    <span>Omset Harian:</span>
                    <span className="font-bold text-white font-mono">{formatRupiah(chronologicalData[hoveredDataIndex].totalPrice)}</span>
                  </div>
                  <div className="flex justify-between space-x-6 text-[11px] text-slate-300">
                    <span>Transaksi:</span>
                    <span className="font-bold text-white">{chronologicalData[hoveredDataIndex].ordersCount} order</span>
                  </div>
                  <div className="flex justify-between space-x-6 text-[11px] text-slate-300">
                    <span>Produk Terjual:</span>
                    <span className="font-bold text-white">{chronologicalData[hoveredDataIndex].totalQty} pcs</span>
                  </div>
                </div>
              )}

              {/* Responsive SVG Drawing */}
              <svg 
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-auto overflow-visible"
              >
                {/* Horizontal Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                  const y = paddingTop + (chartHeight - paddingTop - paddingBottom) * ratio;
                  const value = chartMetrics.maxOmset * (1 - ratio);
                  return (
                    <g key={index}>
                      <line 
                        x1={paddingLeft} 
                        y1={y} 
                        x2={chartWidth - paddingRight} 
                        y2={y} 
                        stroke="#F1F5F9" 
                        strokeWidth="1" 
                        strokeDasharray="4 4"
                      />
                      <text 
                        x={paddingLeft - 10} 
                        y={y + 4} 
                        textAnchor="end" 
                        className="text-[9px] fill-slate-400 font-bold font-mono"
                      >
                        {value >= 1000000 
                          ? `${(value / 1000000).toFixed(1)}jt` 
                          : value >= 1000 
                          ? `${(value / 1000).toFixed(0)}rb` 
                          : '0'}
                      </text>
                    </g>
                  );
                })}

                {/* Line Chart Draw */}
                {chartType === 'line' && (
                  <>
                    {/* Shadow Area below the line */}
                    <path
                      d={`
                        M ${chartMetrics.points[0].x} ${chartHeight - paddingBottom}
                        ${chartMetrics.points.map(p => `L ${p.x} ${p.y}`).join(' ')}
                        L ${chartMetrics.points[chartMetrics.points.length - 1].x} ${chartHeight - paddingBottom}
                        Z
                      `}
                      fill="url(#gradient-orange)"
                      opacity="0.15"
                    />

                    {/* Main stroke line */}
                    <path
                      d={chartMetrics.points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                      fill="none"
                      stroke="#f97316"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Interactive circles */}
                    {chartMetrics.points.map((p, idx) => (
                      <g 
                        key={idx}
                        onMouseEnter={() => setHoveredDataIndex(idx)}
                        onMouseLeave={() => setHoveredDataIndex(null)}
                        onClick={() => {
                          setSelectedDateKey(p.dateKey);
                          setExpandedDateKey(p.dateKey);
                          // Scroll down to the selected date detail or row
                          document.getElementById(`row-${p.dateKey}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className="cursor-pointer group"
                      >
                        {/* Hidden outer touch targets */}
                        <circle 
                          cx={p.x} 
                          cy={p.y} 
                          r="16" 
                          fill="transparent" 
                        />
                        <circle 
                          cx={p.x} 
                          cy={p.y} 
                          r={hoveredDataIndex === idx || selectedDateKey === p.dateKey ? "7" : "4.5"} 
                          fill={selectedDateKey === p.dateKey ? "#f97316" : "#ffffff"} 
                          stroke="#f97316"
                          strokeWidth={hoveredDataIndex === idx || selectedDateKey === p.dateKey ? "3.5" : "2"}
                          className="transition-all duration-150"
                        />
                      </g>
                    ))}
                  </>
                )}

                {/* Bar Chart Draw */}
                {chartType === 'bar' && (
                  chartMetrics.bars.map((bar, idx) => (
                    <g 
                      key={idx}
                      onMouseEnter={() => setHoveredDataIndex(idx)}
                      onMouseLeave={() => setHoveredDataIndex(null)}
                      onClick={() => {
                        setSelectedDateKey(bar.dateKey);
                        setExpandedDateKey(bar.dateKey);
                        document.getElementById(`row-${bar.dateKey}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                      className="cursor-pointer"
                    >
                      {/* Interactive background slice to make hovering easy */}
                      <rect
                        x={bar.x - bar.width * 0.5}
                        y={paddingTop}
                        width={bar.width * 2}
                        height={chartHeight - paddingTop - paddingBottom}
                        fill="transparent"
                      />
                      {/* Actual visual bar */}
                      <rect
                        x={bar.x}
                        y={bar.y}
                        width={bar.width}
                        height={bar.height}
                        rx={bar.width > 6 ? 3 : 1}
                        fill={selectedDateKey === bar.dateKey ? "#f97316" : hoveredDataIndex === idx ? "#fb923c" : "#fdba74"}
                        className="transition-all duration-150"
                      />
                    </g>
                  ))
                )}

                {/* X-axis bottom label dates */}
                {chartMetrics.points.map((p, idx) => {
                  // Only render every Nth label if there are too many items to avoid visual clutter
                  const total = chartMetrics.points.length;
                  const step = total > 15 ? 3 : total > 8 ? 2 : 1;
                  if (idx % step !== 0 && idx !== total - 1) return null;

                  return (
                    <text 
                      key={idx}
                      x={p.x} 
                      y={chartHeight - paddingBottom + 16} 
                      textAnchor="middle" 
                      className="text-[9px] fill-slate-400 font-bold"
                    >
                      {p.label}
                    </text>
                  );
                })}

                {/* Left vertical Y axis stroke */}
                <line 
                  x1={paddingLeft} 
                  y1={paddingTop} 
                  x2={paddingLeft} 
                  y2={chartHeight - paddingBottom} 
                  stroke="#E2E8F0" 
                  strokeWidth="1.5"
                />

                {/* Bottom X axis stroke */}
                <line 
                  x1={paddingLeft} 
                  y1={chartHeight - paddingBottom} 
                  x2={chartWidth - paddingRight} 
                  y2={chartHeight - paddingBottom} 
                  stroke="#E2E8F0" 
                  strokeWidth="1.5"
                />

                {/* Definitions for Gradients */}
                <defs>
                  <linearGradient id="gradient-orange" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" />
                    <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* 4. DAILY GROUP DETAILS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold flex items-center uppercase tracking-wider">
              <Sparkles className="h-4.5 w-4.5 text-orange-400 mr-2" />
              Tabel Omset Harian ({filteredDailyData.length} Hari Aktif)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Klik pada baris tanggal untuk melihat daftar transaksi dan menu yang laku di tanggal tersebut
            </p>
          </div>
        </div>

        {filteredDailyData.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Calendar className="h-10 w-10 text-slate-200 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">Tidak Ada Transaksi</p>
            <p className="text-xs mt-0.5">Silakan tambahkan data transaksi penjualan baru terlebih dahulu.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredDailyData.map(day => {
              const isExpanded = expandedDateKey === day.dateKey;
              const isSelected = selectedDateKey === day.dateKey;

              return (
                <div 
                  key={day.dateKey} 
                  id={`row-${day.dateKey}`}
                  className={`transition-all duration-150 ${
                    isSelected ? 'bg-orange-50/25 border-l-4 border-orange-500' : 'hover:bg-slate-50'
                  }`}
                >
                  {/* Row Summary Trigger */}
                  <div 
                    onClick={() => handleRowClick(day.dateKey)}
                    className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-xl text-xs font-black ${
                        isExpanded ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {day.dateKey.substring(8, 10)}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">
                          {formatDateFriendly(day.dateKey)}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5 font-medium">
                          {day.ordersCount} Transaksi • {day.totalQty} Pcs Pepes/Buntil Terjual
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-6 justify-between md:justify-end">
                      {/* Paid status visual badge summary */}
                      <div className="flex items-center space-x-2">
                        {day.unpaidCount > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="h-3 w-3 mr-0.5 animate-pulse" />
                            {day.unpaidCount} Pending TF
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-850 border border-orange-200/50">
                            <CheckCircle2 className="h-3 w-3 mr-0.5 text-orange-500" />
                            Lunas Semua
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-400 font-bold block uppercase tracking-wider text-[9px]">Omset Harian</span>
                        <span className="text-sm font-black font-mono text-slate-800">
                          {formatRupiah(day.totalPrice)}
                        </span>
                      </div>

                      <div className="text-slate-400">
                        {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                      </div>
                    </div>
                  </div>

                  {/* Row Expanded Transaction list */}
                  {isExpanded && (
                    <div className="px-6 pb-6 pt-2 bg-slate-50/55 border-t border-slate-100 space-y-4">
                      {/* Favorite item tag lists */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                        <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">Item Terlaris Tanggal Ini:</h5>
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(day.itemBreakdown).map(([name, qty]) => (
                            <span 
                              key={name}
                              className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-orange-50 text-orange-800 border border-orange-100"
                            >
                              {name} <span className="ml-1 text-orange-500">x{qty}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Transactions detail lists */}
                      <div className="space-y-3">
                        <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-400">Daftar Order Customer ({day.ordersCount}):</h5>
                        {day.transactions.map(tx => (
                          <div 
                            key={tx.id} 
                            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <span className="text-xs font-extrabold text-slate-800">{tx.customerName}</span>
                                {tx.customerPhone && (
                                  <span className="text-xs text-slate-500 font-mono font-medium">({tx.customerPhone})</span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 font-medium">
                                <span className="text-slate-400 font-bold">Rincian:</span> {tx.items.map(it => `${it.qty}x ${it.name}`).join(', ')}
                              </p>
                              {tx.customerAddress && (
                                <p className="text-[11px] text-slate-500 italic font-medium line-clamp-1">
                                  Alamat: {tx.customerAddress}
                                </p>
                              )}
                              <p className="text-xs font-bold text-slate-800 font-mono">
                                Total Bayar: <span className="text-slate-700">{formatRupiah(tx.totalPrice)}</span> (inc. {formatRupiah(tx.shippingFee)} ongkir)
                              </p>
                            </div>

                            <div className="flex items-center gap-2 self-start md:self-center">
                              {/* Inline Status label toggling */}
                              <button
                                onClick={() => onMarkAsPaid(tx)}
                                disabled={isProcessing}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center transition-all cursor-pointer ${
                                  tx.status === 'Sudah Transfer'
                                    ? 'bg-orange-50 text-orange-950 border-orange-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {tx.status === 'Sudah Transfer' ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-orange-500" />
                                    Sudah TF
                                  </>
                                ) : (
                                  <>
                                    <Clock className="h-3.5 w-3.5 mr-1 text-amber-500" />
                                    Set Lunas
                                  </>
                                )}
                              </button>

                              {tx.customerPhone && (
                                <a
                                  href={getWhatsAppLink(tx)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                                  title="WhatsApp Reminder Tagihan"
                                >
                                  <MessageSquare className="h-4.5 w-4.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export interface Product {
  id: string;
  name: string;
  price: number;
  defaultStock: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  qty: number;
  price: number; // Price when purchased (might be customized)
}

export interface Transaction {
  id: string;
  date: string; // ISO date string or YYYY-MM-DD
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderItem[];
  shippingFee: number; // Always 22000 by default
  totalPrice: number; // subtotal + shippingFee
  status: 'Sudah Transfer' | 'Belum Transfer';
  notes?: string;
  rowNumber?: number; // Used for tracking Row in Google Sheet
}

export interface CashFlow {
  id: string;
  date: string;
  type: 'MASUK' | 'KELUAR';
  amount: number;
  category: string; // e.g., 'Meta Ads', 'Bahan Baku', 'Penjualan', 'Operasional'
  notes: string;
  rowNumber?: number; // Used for tracking Row in Google Sheet
}

import { Product } from './types';

export const RAW_PRODUCTS = [
  { id: '1', name: 'Pepes Peda', price: 25000 },
  { id: '2', name: 'Pepes Ayam Kampung', price: 35000 },
  { id: '3', name: 'Pepes Jamur', price: 25000 },
  { id: '4', name: 'Pepes Tahu', price: 20000 },
  { id: '5', name: 'Pepes ikan mas jumbo duri lunak 700 gram', price: 100000 },
  { id: '6', name: 'Pepes telor ikan mas 150 gram', price: 50000 },
  { id: '7', name: 'Pepes Nila 350g', price: 50000 },
  { id: '8', name: 'Pepes Ikan Mas Duri Lunak 350g', price: 50000 },
  { id: '9', name: 'Pepes Ikan Mas Jumbo duri lunak 500 gr', price: 75000 },
  { id: '10', name: 'Pepes Patin 500g', price: 75000 },
  { id: '11', name: 'Pepes Gurame 500g', price: 100000 },
  { id: '12', name: 'Buntil Daun Singkong (isi 2 + kuah)', price: 50000 },
  { id: '13', name: 'Buntil daun pepaya (isi 2 + kuah)', price: 50000 },
  { id: '14', name: 'Pepes Teri', price: 30000 },
  { id: '15', name: 'Pepes Telur Bebek', price: 25000 },
  { id: '16', name: 'Bakakak Ayam Kampung Asli (siap makan)', price: 150000 },
  { id: '17', name: 'Semur Jengkol ¼ kg', price: 45000 },
  { id: '18', name: 'Pepes Jantung Pisang Mangala', price: 35000 },
  { id: '19', name: 'Pepes jeroan ikan mas', price: 35000 },
  { id: '20', name: 'Sambal Goreng Khas 200 ML', price: 65000 },
  { id: '21', name: 'Pepes Ayam', price: 25000 },
  { id: '22', name: 'Pepes Ati Ampela', price: 25000 },
  { id: '23', name: 'Rendang sapi 180 gram', price: 135000 },
  { id: '24', name: 'Balado ikan mas 500 gram', price: 75000 },
  { id: '25', name: 'Pepes Ikan Mas 1Kg', price: 145000 },
  { id: '26', name: 'Pepes belut 200 gram', price: 45000 },
  { id: '27', name: 'Sambel Pete 200Ml', price: 65000 },
  { id: '28', name: 'Pepes lompong daun talas 200 gram', price: 25000 },
  { id: '29', name: 'Buntil daun talas isi 2 kuah terpisah', price: 50000 },
  { id: '30', name: 'Balado lompong talas 200 gram', price: 25000 },
  { id: '31', name: 'Pepes lemak ikan mas', price: 50000 },
  { id: '32', name: 'Balado telur ikan mas', price: 50000 },
  { id: '33', name: 'Sambel cumi 200 ML', price: 65000 },
  { id: '34', name: 'Pepes ikan mas bertelur 600 gram', price: 150000 },
  { id: '35', name: 'Pepes usus 200 Gram', price: 25000 },
  { id: '36', name: 'Pepes Ikan Bawal 250 Gram', price: 40000 },
  { id: '37', name: 'Pepes Ikan kembung 180 Gram', price: 30000 },
  { id: '38', name: 'Pepes jambal', price: 65000 },
  { id: '39', name: 'Sambal Terong', price: 35000 }
];

export const getProductDefaultStock = (name: string): number => {
  const lowerName = name.toLowerCase();
  if (lowerName.includes('buntil')) {
    return 100;
  }
  if (lowerName.includes('telur') || lowerName.includes('telor')) {
    return 100;
  }
  if (lowerName.includes('belut')) {
    return 50;
  }
  return 20;
};

export const MENU_PRODUCTS: Product[] = RAW_PRODUCTS.map(p => ({
  ...p,
  defaultStock: getProductDefaultStock(p.name)
}));

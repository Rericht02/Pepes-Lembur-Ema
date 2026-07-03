import { Transaction, CashFlow, OrderItem } from './types';

export const SPREADSHEET_ID = '1a_eeGBaP1qpbxxMJeH64HP7zv3vh1eeMQoIjnaDq6Yo';

const HEADERS_PENJUALAN = [
  'Tanggal',
  'ID Transaksi',
  'Nama Customer',
  'No Telpon',
  'Alamat',
  'Daftar Pepes',
  'Subtotal',
  'Ongkir',
  'Total Bayar',
  'Status Pembayaran',
  'Catatan'
];

const HEADERS_KAS = [
  'Tanggal',
  'ID Kas',
  'Tipe',
  'Jumlah',
  'Kategori',
  'Catatan'
];

async function sheetsFetch(url: string, accessToken: string, options: RequestInit = {}) {
  const headers = {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Sheets API Error: ${response.status} - ${errText}`);
  }
  return response.json();
}

export async function initializeSheetsStructure(accessToken: string): Promise<void> {
  // 1. Get spreadsheet metadata to check if sheets exist
  const metadata = await sheetsFetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}`, accessToken);
  const existingSheets: string[] = metadata.sheets.map((s: any) => s.properties.title);

  const sheetsToCreate: string[] = [];
  if (!existingSheets.includes('Penjualan')) sheetsToCreate.push('Penjualan');
  if (!existingSheets.includes('Kas Keuangan')) sheetsToCreate.push('Kas Keuangan');

  // 2. Create missing sheets
  if (sheetsToCreate.length > 0) {
    const requests = sheetsToCreate.map(title => ({
      addSheet: {
        properties: { title }
      }
    }));

    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ requests })
      }
    );
  }

  // 3. Write headers for sheets if they were just created or are empty
  for (const title of sheetsToCreate) {
    const headers = title === 'Penjualan' ? HEADERS_PENJUALAN : HEADERS_KAS;
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${title}!A1:Z1?valueInputOption=USER_ENTERED`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({ values: [headers] })
      }
    );
  }
}

export async function fetchTransactionsFromSheet(accessToken: string): Promise<Transaction[]> {
  try {
    const data = await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/Penjualan!A2:K10000`,
      accessToken
    );

    if (!data.values || data.values.length === 0) {
      return [];
    }

    return data.values.map((row: string[], idx: number) => {
      // rowNumber in sheets is 2-indexed since A2 is index 0
      const rowNumber = idx + 2;
      const [
        date,
        id,
        customerName,
        customerPhone,
        customerAddress,
        itemsStr,
        subtotalStr,
        shippingFeeStr,
        totalPriceStr,
        status,
        notes
      ] = row;

      // Parse itemsStr like "2x Pepes Tahu (40000), 1x Pepes Peda (25000)"
      // Or fallback to empty order if parse fails
      const items: OrderItem[] = [];
      if (itemsStr) {
        const itemParts = itemsStr.split(', ');
        itemParts.forEach(p => {
          // match: "2x Pepes Tahu (40000)" or similar
          const regex = /^(\d+)x\s+(.+?)\s*\((\d+)\)$/;
          const match = p.trim().match(regex);
          if (match) {
            const qty = parseInt(match[1]);
            const name = match[2];
            const price = parseInt(match[3]) / qty; // price per item
            items.push({
              productId: name, // simplified
              name,
              qty,
              price
            });
          } else {
            // simpler parser for "2x Pepes Tahu"
            const simpleRegex = /^(\d+)x\s+(.+)$/;
            const simpleMatch = p.trim().match(simpleRegex);
            if (simpleMatch) {
              const qty = parseInt(simpleMatch[1]);
              const name = simpleMatch[2];
              items.push({
                productId: name,
                name,
                qty,
                price: 0
              });
            }
          }
        });
      }

      return {
        id: id || `TX-legacy-${idx}`,
        date: date || '',
        customerName: customerName || '',
        customerPhone: customerPhone || '',
        customerAddress: customerAddress || '',
        items,
        shippingFee: parseInt(shippingFeeStr) || 22000,
        totalPrice: parseInt(totalPriceStr) || 0,
        status: (status === 'Sudah Transfer' ? 'Sudah Transfer' : 'Belum Transfer') as any,
        notes: notes || '',
        rowNumber
      };
    });
  } catch (err) {
    console.error('Error fetching transactions:', err);
    return [];
  }
}

export async function fetchCashFlowsFromSheet(accessToken: string): Promise<CashFlow[]> {
  try {
    const data = await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/Kas%20Keuangan!A2:F10000`,
      accessToken
    );

    if (!data.values || data.values.length === 0) {
      return [];
    }

    return data.values.map((row: string[], idx: number) => {
      const rowNumber = idx + 2;
      const [date, id, type, amountStr, category, notes] = row;

      return {
        id: id || `CF-legacy-${idx}`,
        date: date || '',
        type: (type === 'KELUAR' ? 'KELUAR' : 'MASUK') as any,
        amount: parseInt(amountStr) || 0,
        category: category || '',
        notes: notes || '',
        rowNumber
      };
    });
  } catch (err) {
    console.error('Error fetching cashflows:', err);
    return [];
  }
}

export async function appendTransactionToSheet(accessToken: string, tx: Transaction): Promise<void> {
  const itemsStr = tx.items
    .map(it => `${it.qty}x ${it.name} (${it.qty * it.price})`)
    .join(', ');

  const row = [
    tx.date,
    tx.id,
    tx.customerName,
    tx.customerPhone,
    tx.customerAddress,
    itemsStr,
    tx.totalPrice - tx.shippingFee, // subtotal
    tx.shippingFee,
    tx.totalPrice,
    tx.status,
    tx.notes || ''
  ];

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/Penjualan!A:A:append?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ values: [row] })
    }
  );
}

export async function appendCashFlowToSheet(accessToken: string, cf: CashFlow): Promise<void> {
  const row = [
    cf.date,
    cf.id,
    cf.type,
    cf.amount,
    cf.category,
    cf.notes
  ];

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/Kas%20Keuangan!A:A:append?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ values: [row] })
    }
  );
}

export async function updateTransactionInSheet(accessToken: string, tx: Transaction): Promise<void> {
  if (!tx.rowNumber) {
    // If we don't have a row number, we need to find it by scanning the sheet
    const existing = await fetchTransactionsFromSheet(accessToken);
    const found = existing.find(e => e.id === tx.id);
    if (found && found.rowNumber) {
      tx.rowNumber = found.rowNumber;
    } else {
      throw new Error(`Transaction with ID ${tx.id} was not found in the spreadsheet to update.`);
    }
  }

  const itemsStr = tx.items
    .map(it => `${it.qty}x ${it.name} (${it.qty * it.price})`)
    .join(', ');

  const row = [
    tx.date,
    tx.id,
    tx.customerName,
    tx.customerPhone,
    tx.customerAddress,
    itemsStr,
    tx.totalPrice - tx.shippingFee, // subtotal
    tx.shippingFee,
    tx.totalPrice,
    tx.status,
    tx.notes || ''
  ];

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/Penjualan!A${tx.rowNumber}:K${tx.rowNumber}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [row] })
    }
  );
}

export async function deleteTransactionInSheet(accessToken: string, tx: Transaction): Promise<void> {
  if (!tx.rowNumber) {
    const existing = await fetchTransactionsFromSheet(accessToken);
    const found = existing.find(e => e.id === tx.id);
    if (found && found.rowNumber) {
      tx.rowNumber = found.rowNumber;
    } else {
      return; // Already gone or not found
    }
  }

  // Clear row content (writing empty values)
  const emptyRow = Array(11).fill('');
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/Penjualan!A${tx.rowNumber}:K${tx.rowNumber}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [emptyRow] })
    }
  );
}

export async function deleteCashFlowInSheet(accessToken: string, cf: CashFlow): Promise<void> {
  if (!cf.rowNumber) {
    const existing = await fetchCashFlowsFromSheet(accessToken);
    const found = existing.find(e => e.id === cf.id);
    if (found && found.rowNumber) {
      cf.rowNumber = found.rowNumber;
    } else {
      return;
    }
  }

  const emptyRow = Array(6).fill('');
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/Kas%20Keuangan!A${cf.rowNumber}:F${cf.rowNumber}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [emptyRow] })
    }
  );
}

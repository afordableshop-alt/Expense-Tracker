import { Expense } from '../types';

export function exportExpensesToCsv(expenses: Expense[], currencyCode: string = 'USD', filenamePrefix = 'Expense_Report') {
  if (!expenses || expenses.length === 0) {
    alert('No expenses available to export.');
    return;
  }

  const headers = [
    'ID',
    'Title / Merchant',
    'Amount',
    'Currency',
    'Category',
    'Date',
    'Type',
    'Notes',
    'Tags',
    'Line Items Summary',
    'Created At'
  ];

  const escapeCsvValue = (val: string | number | undefined | null) => {
    if (val === undefined || val === null) return '""';
    const stringVal = String(val).replace(/"/g, '""'); // Escape double quotes
    return `"${stringVal}"`;
  };

  const rows = expenses.map(expense => {
    const lineItemsStr = expense.lineItems && expense.lineItems.length > 0
      ? expense.lineItems.map(item => `${item.name} ($${item.amount.toFixed(2)})`).join('; ')
      : '';

    const tagsStr = expense.tags && expense.tags.length > 0
      ? expense.tags.join(', ')
      : '';

    return [
      escapeCsvValue(expense.id),
      escapeCsvValue(expense.title),
      expense.amount.toFixed(2),
      escapeCsvValue(currencyCode),
      escapeCsvValue(expense.category),
      escapeCsvValue(expense.date),
      escapeCsvValue(expense.type),
      escapeCsvValue(expense.notes || ''),
      escapeCsvValue(tagsStr),
      escapeCsvValue(lineItemsStr),
      escapeCsvValue(expense.createdAt)
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  
  const todayStr = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `${filenamePrefix}_${todayStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportExpensesToGoogleSheets(expenses: Expense[], currencyCode: string = 'USD') {
  if (!expenses || expenses.length === 0) {
    alert('No expenses available to export.');
    return;
  }

  const headers = [
    'ID',
    'Title / Merchant',
    'Amount',
    'Currency',
    'Category',
    'Date',
    'Type',
    'Notes',
    'Tags',
    'Line Items Summary'
  ];

  const escapeCsvValue = (val: string | number | undefined | null) => {
    if (val === undefined || val === null) return '""';
    const stringVal = String(val).replace(/"/g, '""');
    return `"${stringVal}"`;
  };

  const rows = expenses.map(expense => {
    const lineItemsStr = expense.lineItems && expense.lineItems.length > 0
      ? expense.lineItems.map(item => `${item.name} ($${item.amount.toFixed(2)})`).join('; ')
      : '';

    const tagsStr = expense.tags && expense.tags.length > 0
      ? expense.tags.join(', ')
      : '';

    return [
      escapeCsvValue(expense.id),
      escapeCsvValue(expense.title),
      expense.amount.toFixed(2),
      escapeCsvValue(currencyCode),
      escapeCsvValue(expense.category),
      escapeCsvValue(expense.date),
      escapeCsvValue(expense.type),
      escapeCsvValue(expense.notes || ''),
      escapeCsvValue(tagsStr),
      escapeCsvValue(lineItemsStr)
    ].join(',');
  });

  // Add formula total row for Google Sheets
  const totalRow = [
    '""',
    '"TOTAL SPENT"',
    `"=SUM(C2:C${expenses.length + 1})"`,
    escapeCsvValue(currencyCode),
    '""',
    '""',
    '""',
    '""',
    '""',
    '""'
  ].join(',');

  const csvContent = [headers.join(','), ...rows, totalRow].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  
  const todayStr = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `Google_Sheets_Expense_Report_${todayStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function copyTsvForGoogleSheets(expenses: Expense[], currencyCode: string = 'USD'): string {
  const headers = ['ID', 'Title / Merchant', 'Amount', 'Currency', 'Category', 'Date', 'Type', 'Notes', 'Tags'];
  const rows = expenses.map(e => [
    e.id,
    e.title,
    e.amount.toFixed(2),
    currencyCode,
    e.category,
    e.date,
    e.type,
    e.notes || '',
    (e.tags || []).join(', ')
  ].join('\t'));

  const tsv = [headers.join('\t'), ...rows].join('\n');
  return tsv;
}

export function exportExpensesToPdf(
  expenses: Expense[], 
  currencySymbol: string = '$', 
  currencyCode: string = 'USD',
  dateFilterLabel: string = 'All Dates',
  categoryFilterLabel: string = 'All Categories'
) {
  if (!expenses || expenses.length === 0) {
    alert('No expenses available to export to PDF.');
    return;
  }

  const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>TrackMyExp - Expense Report (${dateStr})</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; padding: 40px; margin: 0; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #6366f1; padding-bottom: 20px; margin-bottom: 25px; }
    .logo { font-size: 24px; font-weight: 800; color: #4338ca; }
    .logo span { font-size: 12px; color: #6366f1; background: #e0e7ff; padding: 3px 8px; border-radius: 12px; margin-left: 8px; font-weight: 600; }
    .meta { text-align: right; font-size: 12px; color: #64748b; }
    .title { font-size: 20px; font-weight: 700; margin-bottom: 15px; color: #0f172a; }
    .summary-box { display: flex; gap: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 25px; }
    .summary-card { flex: 1; }
    .summary-card .label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px; }
    .summary-card .value { font-size: 22px; font-weight: 800; color: #4338ca; margin-top: 4px; }
    .filters-info { font-size: 12px; color: #475569; margin-bottom: 20px; padding: 10px 15px; background: #e0e7ff; border-radius: 8px; display: flex; gap: 20px; flex-wrap: wrap; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
    th { background: #f1f5f9; text-align: left; padding: 10px 12px; color: #475569; font-weight: 700; text-transform: uppercase; font-size: 10px; letter-spacing: 0.5px; border-bottom: 2px solid #cbd5e1; }
    td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; color: #334155; }
    tr:nth-child(even) { background: #f8fafc; }
    .amount { font-weight: 700; color: #0f172a; text-align: right; }
    .category-badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 10px; font-weight: 600; background: #e0e7ff; color: #3730a3; }
    .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px; }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 20px; background: #312e81; color: white; padding: 12px 20px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center;">
    <span style="font-size: 13px; font-weight: 600;">📄 Printable PDF Export Preview</span>
    <button onclick="window.print()" style="background: #6366f1; color: white; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer;">Print / Save as PDF</button>
  </div>

  <div class="header">
    <div class="logo">TrackMyExp <span>Official Report</span></div>
    <div class="meta">
      <div>Generated: ${dateStr}</div>
      <div>Currency: ${currencyCode} (${currencySymbol})</div>
    </div>
  </div>

  <div class="title">Expense Statement & Export Analysis</div>

  <div class="filters-info">
    <div><strong>Date Range:</strong> ${dateFilterLabel}</div>
    <div><strong>Categories:</strong> ${categoryFilterLabel}</div>
    <div><strong>Matching Items:</strong> ${expenses.length}</div>
  </div>

  <div class="summary-box">
    <div class="summary-card">
      <div class="label">Filtered Total Expenditure</div>
      <div class="value">${currencySymbol}${totalAmount.toFixed(2)}</div>
    </div>
    <div class="summary-card">
      <div class="label">Average Transaction</div>
      <div class="value">${currencySymbol}${(expenses.length > 0 ? totalAmount / expenses.length : 0).toFixed(2)}</div>
    </div>
    <div class="summary-card">
      <div class="label">Total Items Included</div>
      <div class="value">${expenses.length}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Merchant / Description</th>
        <th>Category</th>
        <th>Source</th>
        <th>Notes / Tags</th>
        <th style="text-align: right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${expenses.map(e => `
        <tr>
          <td>${e.date}</td>
          <td><strong>${e.title}</strong></td>
          <td><span class="category-badge">${e.category}</span></td>
          <td>${e.type}</td>
          <td>${e.notes ? e.notes : (e.tags ? e.tags.join(', ') : '-')}</td>
          <td class="amount">${currencySymbol}${e.amount.toFixed(2)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    Generated by TrackMyExp • Confidential Expense Report
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 300);
    };
  </script>
</body>
</html>`;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  } else {
    alert('Please allow popups for this site to generate and view the PDF report.');
  }
}

/**
 * Helper utility for generating executive Excel/CSV files and PDF Report documents
 */

export interface SummaryCard {
  label: string;
  value: string | number;
  subtext?: string;
  color?: string;
}

export interface PdfReportOptions {
  title: string;
  subtitle?: string;
  dateStr?: string;
  summaryCards?: SummaryCard[];
  headers: string[];
  rows: (string | number)[][];
  cinemaName?: string;
}

/**
 * Format any Date input into a 100% consistent DD/MM/YYYY string
 */
export function formatDateUniform(dateInput: any): string {
  if (!dateInput) return 'N/A';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return String(dateInput);
  
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Format any Date input into a 100% consistent DD/MM/YYYY, hh:mm AM/PM string
 */
export function formatDateTimeUniform(dateInput: any): string {
  if (!dateInput) return 'N/A';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return String(dateInput);
  
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  
  const timeStr = d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
  return `${day}/${month}/${year}, ${timeStr}`;
}

/**
 * Format any cell value cleanly for CSV export without `=` or formula syntax artifacts
 */
export function formatExcelText(val: any): string {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  // Wrap in standard double quotes only if string contains commas, quotes, or newlines
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Download formatted Excel / CSV file
 */
export function downloadExcelCsv(filename: string, headers: string[], rows: any[][]) {
  const csvHeaders = headers.map(h => formatExcelText(h)).join(',');
  const csvRows = rows.map(row => 
    row.map(cell => formatExcelText(cell)).join(',')
  );
  
  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [csvHeaders, ...csvRows].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generate and open an executive PDF Print Document
 */
export function generatePdfReport(options: PdfReportOptions) {
  const { title, subtitle, dateStr, summaryCards, headers, rows, cinemaName } = options;
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow pop-ups for this site to generate the PDF report.');
    return;
  }

  const nowIST = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  const summaryHtml = summaryCards && summaryCards.length > 0 ? `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 15px; margin-bottom: 25px;">
      ${summaryCards.map(c => `
        <div style="border: 1px solid #e2e8f0; background: #f8fafc; padding: 12px 16px; border-radius: 8px;">
          <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 0.5px;">${c.label}</div>
          <div style="font-size: 20px; font-weight: 800; color: ${c.color || '#0f172a'}; margin-top: 4px;">${c.value}</div>
          ${c.subtext ? `<div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">${c.subtext}</div>` : ''}
        </div>
      `).join('')}
    </div>
  ` : '';

  const tableHeaderHtml = headers.map(h => `<th style="padding: 10px 12px; background: #0f172a; color: #ffffff; text-align: left; font-size: 12px; font-weight: 600; border: 1px solid #0f172a;">${h}</th>`).join('');

  const tableRowsHtml = rows.map((row, idx) => `
    <tr style="background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
      ${row.map((cell, cIdx) => `<td style="padding: 8px 12px; border: 1px solid #cbd5e1; font-size: 11px; font-family: ${cIdx === 1 ? 'monospace' : 'inherit'}; color: #1e293b;">${cell !== null && cell !== undefined ? cell : ''}</td>`).join('')}
    </tr>
  `).join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title} - ${dateStr || nowIST}</title>
        <style>
          @page { size: A4 portrait; margin: 15mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; background: #fff; }
          .header-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; border-bottom: 2px solid #0f172a; padding-bottom: 15px; }
          .report-title { font-size: 22px; font-weight: 800; color: #0f172a; margin: 0; }
          .report-subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
          table.data-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          .footer { margin-top: 40px; padding-top: 15px; border-top: 1px solid #cbd5e1; display: flex; justify-space-between; font-size: 10px; color: #94a3b8; }
          @media print {
            body { padding: 0; }
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="background: #fbbf24; padding: 12px 20px; border-radius: 8px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; font-weight: bold; font-size: 14px;">
          <span>📄 PDF Print Preview - Choose "Save as PDF" in your print options</span>
          <button onclick="window.print()" style="background: #0f172a; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer;">🖨️ Print / Save as PDF</button>
        </div>

        <table class="header-table">
          <tr>
            <td>
              <h1 class="report-title">${cinemaName || 'Fusion Cinemas'}</h1>
              <div class="report-subtitle">${title} ${subtitle ? `| ${subtitle}` : ''}</div>
            </td>
            <td style="text-align: right;">
              <div style="font-size: 12px; font-weight: bold; color: #0f172a;">REPORT DATE</div>
              <div style="font-size: 12px; color: #64748b;">${dateStr || nowIST}</div>
            </td>
          </tr>
        </table>

        ${summaryHtml}

        <table class="data-table">
          <thead>
            <tr>${tableHeaderHtml}</tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>

        <div style="margin-top: 30px; display: flex; justify-content: space-between; align-items: flex-end;">
          <div style="font-size: 11px; color: #64748b;">
            Total Records: <strong>${rows.length}</strong>
          </div>
          <div style="text-align: right; border-top: 1px solid #0f172a; padding-top: 5px; width: 200px;">
            <div style="font-size: 10px; color: #64748b;">Authorized Manager Signature</div>
          </div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          }
        </script>
      </body>
    </html>
  `;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

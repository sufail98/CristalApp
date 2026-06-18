import React from 'react'
import { store } from '../../../../redux/store'

// ─── Get branch data from Redux store ─────────────────────────────────────────

function getBranchData() {
  const state = store.getState()
  return state?.branch?.branchData || {}
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function numberToWords(amount) {
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ]
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
  ]

  if (amount === 0) return 'Zero'

  function helper(n) {
    if (n === 0) return ''
    if (n < 20) return ones[n] + ' '
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '') + ' '
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred ' + helper(n % 100)
    if (n < 100000) return helper(Math.floor(n / 1000)) + 'Thousand ' + helper(n % 1000)
    if (n < 10000000) return helper(Math.floor(n / 100000)) + 'Lakh ' + helper(n % 100000)
    return helper(Math.floor(n / 10000000)) + 'Crore ' + helper(n % 10000000)
  }

  const intPart = Math.floor(amount)
  const decPart = Math.round((amount - intPart) * 100)
  let result = 'SAR ' + helper(intPart).trim()
  if (decPart > 0) result += ' and ' + helper(decPart).trim() + ' Halalah'
  result += ' only'
  return result
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d)) return dateStr
  const day = String(d.getDate()).padStart(2, '0')
  const month = d.toLocaleString('en-IN', { month: 'short' })
  const year = d.getFullYear()
  return `${day}-${month}-${year}`
}

function formatDateTime(dateStr) {
  if (!dateStr) {
    const now = new Date()
    dateStr = now.toISOString()
  }
  const d = new Date(dateStr)
  if (isNaN(d)) return dateStr
  const day = String(d.getDate()).padStart(2, '0')
  const month = d.toLocaleString('en-IN', { month: 'short' })
  const year = d.getFullYear()
  let hours = d.getHours()
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const ampm = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12 || 12
  return `${day}-${month}-${year} ${hours}:${minutes} ${ampm}`
}

// ─── Build address string from branch data ────────────────────────────────────

function buildAddress(branch) {
  const parts = [
    branch.place,
    branch.post_Pin,
    branch.District,
    branch.State,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(', ') : ''
}

// ─── Build contact string from branch data ────────────────────────────────────

function buildContact(branch) {
  const parts = []
  const phone = branch.Phone1 || branch.Phone2 || branch.Mobile
  if (phone) parts.push(`Phone: ${phone}`)
  if (branch.Email) parts.push(`Email: ${branch.Email}`)
  return parts.join(' | ')
}

// ─── Print trigger (standalone, no React needed) ──────────────────────────────

export function printFeeReceipt(data) {
  const branch = getBranchData()

  const {
    schoolName = branch.branchName || 'School Name',
    schoolAddress = buildAddress(branch),
    schoolPhone = branch.Phone1 || branch.Phone2 || branch.Mobile || '',
    schoolEmail = branch.Email || '',
    schoolAffiliation = branch.Sector || '',
    schoolLogo = branch.logo || '',
    schoolWebsite = branch.Website || '',
    schoolTaxNo = branch.TaxNo || '',
    schoolPanNo = branch.panNo || '',
    receiptNo,
    date,
    admNo,
    studentName,
    className,
    accYear,
    cashBank = 'Cash',
    details = [],
    totalAmount,
    paidAmount,
    balance,
    discount,
    fineAmount,
    netAmount,
    narration = '',
    preparedBy = 'admin',
  } = data

  const amountInWords = numberToWords(parseFloat(paidAmount) || 0)
  const contactLine = buildContact(branch)
  const printDateTime = formatDateTime()

  const rows = details.map((d, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${d.FeeMonth || ''}</td>
      <td>${d.LedgerName || ''}</td>
      <td>${parseFloat(d.DueAmount || 0).toFixed(2)}</td>
      <td>${parseFloat(d.PaidAmount || 0).toFixed(2)}</td>
    </tr>
  `).join('')

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Fee Receipt - ${receiptNo || ''}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #000; background: #fff; }
    .receipt { width: 700px; margin: 20px auto; padding: 24px; border: 1px solid #ccc; }

    /* ── Header: Logo left, text center ── */
    .header-wrapper {
      display: flex;
      align-items: center;
      margin-bottom: 10px;
      position: relative;
    }
    .header-logo {
      width: 70px;
      height: 70px;
      object-fit: contain;
      flex-shrink: 0;
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
    }
    .header-center {
      flex: 1;
      text-align: center;
    }
    .header-center .affiliation {
      font-size: 9px;
      color: #666;
      margin-bottom: 3px;
      letter-spacing: 0.5px;
    }
    .header-center h1 {
      font-size: 20px;
      font-weight: bold;
      text-transform: uppercase;
      margin: 0 0 3px;
      color: #1a1a1a;
      letter-spacing: 1px;
    }
    .header-center .address {
      font-size: 11px;
      color: #444;
      margin-top: 1px;
    }
    .header-center .contact {
      font-size: 11px;
      color: #444;
    }
    .header-center .website {
      font-size: 10px;
      color: #0066cc;
    }
    .header-center .tax-info {
      font-size: 9px;
      color: #888;
      margin-top: 2px;
    }

    /* ── Receipt No + Date/Time bar ── */
    .receipt-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 8px 0 6px;
      padding: 6px 0;
    }
    .receipt-no {
      font-size: 14px;
      font-weight: bold;
      color: #cc0000;
      letter-spacing: 0.5px;
    }
    .print-datetime {
      font-size: 11px;
      color: #555;
    }

    .title-bar { text-align: center; margin: 8px 0; }
    .title-bar h2 {
      font-size: 14px;
      font-weight: bold;
      text-decoration: underline;
      letter-spacing: 1px;
      text-transform: uppercase;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 20px;
      margin-bottom: 10px;
      font-size: 12px;
    }
    .meta-grid .row { display: flex; gap: 6px; }
    .meta-grid .label { font-weight: bold; min-width: 80px; }

    .cash-bank { margin-bottom: 8px; font-size: 12px; }
    .cash-bank span { font-weight: bold; }

    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { border: 1px solid #999; padding: 5px 8px; text-align: left; font-size: 11px; }
    th { background: #f0f0f0; font-weight: bold; text-align: center; }
    td:nth-child(1) { text-align: center; }
    td:nth-child(4), td:nth-child(5) { text-align: right; }

    .totals-table { width: 100%; border-collapse: collapse; }
    .totals-table td { border: none; padding: 3px 8px; font-size: 12px; }
    .totals-table .right { text-align: right; font-weight: bold; }
    .totals-table .label-col { text-align: right; padding-right: 12px; }

    .words-row { margin: 8px 0; font-size: 11px; }
    .words-row span { font-weight: bold; }
    .narration-row { font-size: 11px; margin-bottom: 12px; }

    .footer { display: flex; justify-content: space-between; margin-top: 24px; font-size: 11px; }
    .footer .prepared { align-self: flex-end; }
    .footer .signatory { text-align: right; }
    .footer .signatory .line { border-top: 1px solid #000; margin-top: 30px; padding-top: 4px; }

    hr { border: none; border-top: 1.5px solid #aaa; margin: 6px 0; }

    @media print {
      body { margin: 0; }
      .receipt { border: none; margin: 0; width: 100%; }
    }
  </style>
</head>
<body>
  <div class="receipt">

    <!-- ═══ HEADER: Logo left, School info center ═══ -->
    <div class="header-wrapper">
      ${schoolLogo ? `<img src="${schoolLogo}" alt="Logo" class="header-logo" />` : ''}
      <div class="header-center">
        ${schoolAffiliation ? `<div class="affiliation">${schoolAffiliation}</div>` : ''}
        <h1>${schoolName}</h1>
        ${schoolAddress ? `<div class="address">${schoolAddress}</div>` : ''}
        ${contactLine ? `<div class="contact">${contactLine}</div>` : ''}
        ${schoolWebsite ? `<div class="website">${schoolWebsite}</div>` : ''}
        ${(schoolTaxNo || schoolPanNo) ? `
          <div class="tax-info">
            ${schoolTaxNo ? `Tax No: ${schoolTaxNo}` : ''}
            ${schoolTaxNo && schoolPanNo ? ' | ' : ''}
            ${schoolPanNo ? `PAN: ${schoolPanNo}` : ''}
          </div>
        ` : ''}
      </div>
    </div>

    <hr />

    <!-- ═══ RECEIPT NO (bold red) + DATE/TIME ═══ -->
    <div class="receipt-bar">
      <div class="receipt-no">Receipt No: ${receiptNo || ''}</div>
      <div class="print-datetime">${printDateTime}</div>
    </div>

    <div class="title-bar"><h2>Fee Receipt</h2></div>

    <!-- ═══ STUDENT META ═══ -->
    <div class="meta-grid">
      <div class="row"><span class="label">Name</span><span>: ${studentName || ''}</span></div>
      <div class="row"><span class="label">AdmNo</span><span>: ${admNo || ''}</span></div>
      <div class="row"><span class="label">Class</span><span>: ${className || ''}</span></div>
      <div class="row"><span class="label">AccYear</span><span>: ${accYear || ''}</span></div>
      <div class="row"><span class="label">Date</span><span>: ${formatDate(date)}</span></div>
      <div class="row"><span class="label">Cash/Bank</span><span>: ${cashBank}</span></div>
    </div>

    <!-- ═══ FEE TABLE ═══ -->
    <table>
      <thead>
        <tr>
          <th style="width:45px">SL</th>
          <th>Month/Term</th>
          <th>Fee Head</th>
          <th style="width:100px">Due Amount</th>
          <th style="width:100px">Paid Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
        <tr>
          <td colspan="3" style="text-align:right; font-weight:bold;">Total</td>
          <td style="text-align:right; font-weight:bold;">${parseFloat(totalAmount || 0).toFixed(2)}</td>
          <td style="text-align:right; font-weight:bold;">${parseFloat(paidAmount || 0).toFixed(2)}</td>
        </tr>
      </tbody>
    </table>

    <!-- ═══ TOTALS ═══ -->
    <table class="totals-table">
      <tr>
        <td></td>
        <td class="label-col">Total Amount :</td>
        <td class="right" style="width:120px">${parseFloat(totalAmount || 0).toFixed(2)}</td>
      </tr>
      ${parseFloat(discount || 0) > 0 ? `
      <tr>
        <td></td>
        <td class="label-col">Discount :</td>
        <td class="right">- ${parseFloat(discount || 0).toFixed(2)}</td>
      </tr>` : ''}
      ${parseFloat(fineAmount || 0) > 0 ? `
      <tr>
        <td></td>
        <td class="label-col">Fine :</td>
        <td class="right">+ ${parseFloat(fineAmount || 0).toFixed(2)}</td>
      </tr>` : ''}
      ${(parseFloat(discount || 0) > 0 || parseFloat(fineAmount || 0) > 0) ? `
      <tr>
        <td></td>
        <td class="label-col">Net Amount :</td>
        <td class="right">${parseFloat(netAmount || totalAmount || 0).toFixed(2)}</td>
      </tr>` : ''}
      <tr>
        <td></td>
        <td class="label-col">Paid Amount :</td>
        <td class="right">${parseFloat(paidAmount || 0).toFixed(2)}</td>
      </tr>
     
    </table>

    <div class="words-row">Amount in words: &nbsp;<span>${amountInWords}</span></div>
    ${narration ? `<div class="narration-row">Narration: &nbsp;<span>${narration}</span></div>` : ''}

    <!-- ═══ FOOTER ═══ -->
    <div class="footer">
      <div class="prepared">Prepared by: ${preparedBy}</div>
      <div class="signatory">
        <div>for, ${schoolName}</div>
        <div class="line">Authorised Signatory</div>
      </div>
    </div>
  </div>

  <script>
    window.onload = function () { window.print(); window.onafterprint = function () { window.close(); }; };
  </script>
</body>
</html>`

  const win = window.open('', '_blank', 'width=750,height=650')
  if (win) {
    win.document.write(html)
    win.document.close()
  }
}

// ─── React component (optional inline preview) ────────────────────────────────

const FeeReceiptPrint = ({ data }) => {
  if (!data) return null

  const branch = getBranchData()

  const {
    schoolName = branch.branchName || 'School Name',
    schoolAddress = buildAddress(branch),
    schoolLogo = branch.logo || '',
    schoolAffiliation = branch.Sector || '',
    receiptNo, date, admNo, studentName, className, accYear,
    cashBank = 'Cash', details = [],
    totalAmount, paidAmount, balance, discount, fineAmount, netAmount,
    narration = '', preparedBy = 'admin',
  } = data
  

  const contactLine = buildContact(branch)
  const amountInWords = numberToWords(parseFloat(paidAmount) || 0)
  const printDateTime = formatDateTime()

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", fontSize: 12, width: 700, margin: '20px auto', padding: 24, border: '1px solid #ccc' }}>

      {/* ═══ HEADER: Logo left, info center ═══ */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10, position: 'relative' }}>
        {schoolLogo && (
          <img
            src={schoolLogo}
            alt="Logo"
            style={{
              width: 70, height: 70, objectFit: 'contain', flexShrink: 0,
              position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)',
            }}
          />
        )}
        <div style={{ flex: 1, textAlign: 'center' }}>
          {schoolAffiliation && (
            <div style={{ fontSize: 9, color: '#666', marginBottom: 3 }}>{schoolAffiliation}</div>
          )}
          <h1 style={{ fontSize: 20, fontWeight: 'bold', textTransform: 'uppercase', margin: '0 0 3px', color: '#1a1a1a', letterSpacing: 1 }}>
            {schoolName}
          </h1>
          {schoolAddress && <div style={{ fontSize: 11, color: '#444' }}>{schoolAddress}</div>}
          {contactLine && <div style={{ fontSize: 11, color: '#444' }}>{contactLine}</div>}
          {branch.Website && <div style={{ fontSize: 10, color: '#0066cc' }}>{branch.Website}</div>}
          {(branch.TaxNo || branch.panNo) && (
            <div style={{ fontSize: 9, color: '#888', marginTop: 2 }}>
              {branch.TaxNo && `Tax No: ${branch.TaxNo}`}
              {branch.TaxNo && branch.panNo && ' | '}
              {branch.panNo && `PAN: ${branch.panNo}`}
            </div>
          )}
        </div>
      </div>

      <hr style={{ border: 'none', borderTop: '1.5px solid #aaa', margin: '6px 0' }} />

      {/* ═══ RECEIPT NO (bold red) + DATE/TIME ═══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0 6px', padding: '6px 0' }}>
        <div style={{ fontSize: 14, fontWeight: 'bold', color: '#cc0000', letterSpacing: 0.5 }}>
          Receipt No: {receiptNo || ''}
        </div>
        <div style={{ fontSize: 11, color: '#555' }}>
          {printDateTime}
        </div>
      </div>

      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <h2 style={{ fontSize: 14, fontWeight: 'bold', textDecoration: 'underline', letterSpacing: 1 }}>
          FEE RECEIPT
        </h2>
      </div>

      {/* ═══ META GRID ═══ */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 20px', marginBottom: 10 }}>
        {[
          ['Name', studentName],
          ['AdmNo', admNo],
          ['Class', className],
          ['AccYear', accYear],
          ['Date', formatDate(date)],
          ['Cash/Bank', cashBank],
        ].map(([label, val]) => (
          <div key={label} style={{ display: 'flex', gap: 6 }}>
            <span style={{ fontWeight: 'bold', minWidth: 80 }}>{label}</span>
            <span>: {val || ''}</span>
          </div>
        ))}
      </div>

      {/* ═══ FEE TABLE ═══ */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 10 }}>
        <thead>
          <tr>
            {['SL', 'Month/Term', 'Fee Head', 'Due Amount', 'Paid Amount'].map((h) => (
              <th key={h} style={{ border: '1px solid #999', padding: '5px 8px', background: '#f0f0f0', textAlign: 'center', fontSize: 11 }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {details.map((d, i) => (
            <tr key={i}>
              <td style={{ border: '1px solid #999', padding: '5px 8px', textAlign: 'center', fontSize: 11 }}>{i + 1}</td>
              <td style={{ border: '1px solid #999', padding: '5px 8px', fontSize: 11 }}>{d.FeeMonth || ''}</td>
              <td style={{ border: '1px solid #999', padding: '5px 8px', fontSize: 11 }}>{d.LedgerName || ''}</td>
              <td style={{ border: '1px solid #999', padding: '5px 8px', textAlign: 'right', fontSize: 11 }}>
                {parseFloat(d.DueAmount || 0).toFixed(2)}
              </td>
              <td style={{ border: '1px solid #999', padding: '5px 8px', textAlign: 'right', fontSize: 11 }}>
                {parseFloat(d.PaidAmount || 0).toFixed(2)}
              </td>
            </tr>
          ))}
          <tr>
            <td colSpan={3} style={{ border: '1px solid #999', padding: '5px 8px', textAlign: 'right', fontWeight: 'bold', fontSize: 11 }}>
              Total
            </td>
            <td style={{ border: '1px solid #999', padding: '5px 8px', textAlign: 'right', fontWeight: 'bold', fontSize: 11 }}>
              {parseFloat(totalAmount || 0).toFixed(2)}
            </td>
            <td style={{ border: '1px solid #999', padding: '5px 8px', textAlign: 'right', fontWeight: 'bold', fontSize: 11 }}>
              {parseFloat(paidAmount || 0).toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* ═══ TOTALS ═══ */}
      {[
        ['Total Amount', totalAmount, false],
        ...(parseFloat(discount || 0) > 0 ? [['Discount', `- ${parseFloat(discount).toFixed(2)}`, false]] : []),
        ...(parseFloat(fineAmount || 0) > 0 ? [['Fine', `+ ${parseFloat(fineAmount).toFixed(2)}`, false]] : []),
        ...((parseFloat(discount || 0) > 0 || parseFloat(fineAmount || 0) > 0) ? [['Net Amount', netAmount || totalAmount, false]] : []),
        ['Paid Amount', paidAmount, false],
        ['Balance', balance, parseFloat(balance || 0) > 0],
      ].map(([label, val, isRed]) => (
        <div key={label} style={{ display: 'flex', justifyContent: 'flex-end', gap: 16, fontSize: 12, marginBottom: 2 }}>
          <span style={{ fontWeight: label === 'Balance' ? 'bold' : 'normal' }}>{label} :</span>
          <span style={{
            fontWeight: 'bold', minWidth: 80, textAlign: 'right',
            ...(isRed ? { color: '#cc0000', fontSize: 13 } : {}),
          }}>
            {typeof val === 'string' ? val : parseFloat(val || 0).toFixed(2)}
          </span>
        </div>
      ))}

      <div style={{ margin: '8px 0', fontSize: 11 }}>
        Amount in words: &nbsp;<strong>{amountInWords}</strong>
      </div>
      {narration && (
        <div style={{ fontSize: 11, marginBottom: 12 }}>
          Narration: &nbsp;<strong>{narration}</strong>
        </div>
      )}

      {/* ═══ FOOTER ═══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, fontSize: 11 }}>
        <div>Prepared by: {preparedBy}</div>
        <div style={{ textAlign: 'right' }}>
          <div>for, {schoolName}</div>
          <div style={{ borderTop: '1px solid #000', marginTop: 30, paddingTop: 4 }}>
            Authorised Signatory
          </div>
        </div>
      </div>
    </div>
  )
}

export default FeeReceiptPrint
export const PDF_CSS_STYLES = `
  @page {
    size: A4 portrait;
    margin: 12mm 15mm 15mm 15mm;
  }
  * { box-sizing: border-box; }
  body {
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
    color: #0f172a;
    margin: 0;
    padding: 0;
    font-size: 11px;
    line-height: 1.4;
    background: #ffffff;
  }
  .page {
    page-break-after: always;
    position: relative;
    min-height: 94vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .page:last-child {
    page-break-after: avoid;
  }
  .no-break { break-inside: avoid; page-break-inside: avoid; }

  /* Capa */
  .cover-box {
    border: 3px solid #1e40af;
    border-radius: 16px;
    padding: 2.5rem;
    height: 100%;
    min-height: 90vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
  }
  .header-brand {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid #cbd5e1;
    padding-bottom: 1.2rem;
  }
  .brand-title { font-size: 20px; font-weight: 900; color: #0f172a; margin: 0; }
  .logo-img { max-height: 55px; object-fit: contain; }
  
  .cover-title-area {
    text-align: center;
    margin: 3rem 0;
  }
  .cover-icon { font-size: 42px; margin-bottom: 8px; }
  .cover-main-title { font-size: 28px; font-weight: 900; color: #1e3a8a; margin: 0 0 10px 0; letter-spacing: -0.5px; }
  .cover-subtitle { font-size: 13px; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 1.5px; }

  .meta-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    padding: 18px;
    border-radius: 12px;
  }
  .meta-item { font-size: 11px; }
  .meta-item b { color: #1e293b; font-weight: 700; }

  .badge {
    display: inline-block;
    background: #dbeafe;
    color: #1e40af;
    padding: 3px 10px;
    border-radius: 9999px;
    font-weight: 800;
    font-size: 10px;
    text-transform: uppercase;
  }

  /* Seções e Títulos */
  .section-header {
    font-size: 14px;
    font-weight: 900;
    color: #1e3a8a;
    border-bottom: 2.5px solid #2563eb;
    padding-bottom: 5px;
    margin-top: 1.5rem;
    margin-bottom: 1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  /* Tabelas */
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 0.5rem;
    margin-bottom: 1rem;
    font-size: 10.5px;
  }
  th, td {
    border: 1px solid #cbd5e1;
    padding: 6px 9px;
    text-align: left;
  }
  th {
    background: #f1f5f9;
    font-weight: 800;
    color: #0f172a;
    text-transform: uppercase;
    font-size: 9.5px;
    letter-spacing: 0.3px;
  }
  .text-right { text-align: right; }
  .text-center { text-align: center; }
  .font-bold { font-weight: 800; }

  /* Cards e Caixas */
  .card-box {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 12px;
    background: #f8fafc;
    margin-bottom: 1rem;
  }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }

  .stat-card {
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    border-radius: 8px;
    padding: 8px 10px;
    text-align: center;
  }
  .stat-val { font-size: 15px; font-weight: 900; color: #1e40af; }
  .stat-lbl { font-size: 9px; color: #475569; text-transform: uppercase; font-weight: 700; }

  /* Diagrama de Disjuntores Visual */
  .din-rail {
    background: #e2e8f0;
    border: 2px solid #cbd5e1;
    border-radius: 12px;
    padding: 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    justify-content: center;
    align-items: flex-end;
    margin-top: 1rem;
  }
  .breaker-module {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 50px;
  }
  .breaker-module.double { width: 90px; }
  .breaker-top-tag {
    background: #ef4444;
    color: #ffffff;
    font-size: 8.5px;
    font-weight: 900;
    padding: 1px 4px;
    border-radius: 4px;
    margin-bottom: 3px;
  }
  .breaker-body {
    width: 100%;
    height: 100px;
    background: linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%);
    border: 2px solid #94a3b8;
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    padding: 4px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }
  .breaker-switch {
    width: 80%;
    height: 22px;
    background: #1e293b;
    border-radius: 2px;
  }
  .breaker-bottom-amp {
    background: #10b981;
    color: #ffffff;
    font-size: 9px;
    font-weight: 900;
    padding: 1px 5px;
    border-radius: 4px;
    margin-top: 3px;
  }
  .breaker-code {
    background: #fbbf24;
    color: #0f172a;
    font-size: 9.5px;
    font-weight: 900;
    padding: 1px 5px;
    border-radius: 4px;
    margin-top: 2px;
  }

  /* Diagrama Unifilar Schematics */
  .unifilar-box {
    border: 2px solid #0f172a;
    border-radius: 12px;
    padding: 16px;
    background: #ffffff;
    text-align: center;
  }
  .unifilar-line {
    width: 2px;
    height: 20px;
    background: #0f172a;
    margin: 0 auto;
  }
  .unifilar-busbar {
    width: 90%;
    height: 6px;
    background: #0f172a;
    margin: 8px auto;
    border-radius: 3px;
  }

  /* Assinaturas e Rodapé */
  .signature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
    margin-top: 3rem;
    text-align: center;
  }
  .sig-line {
    border-top: 1.5px solid #0f172a;
    padding-top: 4px;
    font-weight: 800;
    font-size: 11px;
  }

  .footer-print {
    font-size: 9px;
    color: #64748b;
    text-align: center;
    padding-top: 10px;
    border-top: 1px solid #e2e8f0;
    margin-top: 20px;
  }
`;
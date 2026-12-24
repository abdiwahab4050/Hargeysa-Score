'use client';

import React, { useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { useLeague } from '@/context/LeagueContext';
import type { Report } from '@/domain/reports';
import { downloadExcel, downloadPdf } from '@/utils/exportReport';

export const ExportButtons: React.FC<{ report: Report; scope: string }> = ({ report, scope }) => {
  const { notify } = useLeague();
  const [busy, setBusy] = useState(false);
  const run = async (download: typeof downloadPdf) => {
    setBusy(true);
    try {
      notify('Report downloaded', await download(report, scope));
    } catch (error) {
      console.error(error);
      notify('The report could not be created', 'Please try again.', 'error');
    }
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button" disabled={busy} onClick={() => run(downloadPdf)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg hover:bg-[#F8FAFC] disabled:opacity-50"
      >
        <FileDown className="w-3.5 h-3.5" />
        Export PDF
      </button>
      <button
        type="button" disabled={busy} onClick={() => run(downloadExcel)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg disabled:opacity-50"
      >
        <FileSpreadsheet className="w-3.5 h-3.5" />
        Export Excel
      </button>
    </div>
  );
};

export const ReportTable: React.FC<{ report: Report }> = ({ report }) =>
  report.rows.length === 0 ? (
    <p className="p-6 text-xs text-[#475569]">There are no records for this report yet.</p>
  ) : (
    <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
      <table className="w-full text-xs">
        <caption className="sr-only">{report.title}</caption>
        <thead className="bg-[#F8FAFC] border-b border-[#DCE3EB] text-[#475569]">
          <tr>
            {report.columns.map((c) => (
              <th key={c.label} scope="col" className={`py-3 px-4 font-semibold whitespace-nowrap ${c.numeric ? 'text-right' : 'text-left'}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EDF2F7]">
          {report.rows.map((row, r) => (
            <tr key={r}>
              {row.map((value, i) => (
                <td key={i} className={`py-2.5 px-4 ${report.columns[i].numeric ? 'text-right font-mono-num' : ''}`}>
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

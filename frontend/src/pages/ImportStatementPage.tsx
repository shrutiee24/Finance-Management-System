import React, { useState, useEffect } from 'react';
import { 
  FileUp, Download, CheckCircle2, AlertCircle, 
  RefreshCw, ArrowRight, FileText, Check 
} from 'lucide-react';
import { csvApi, accountsApi, formatINR } from '../api/client';
import { Account } from '../types';
import { CategoryBadge } from '../components/CategoryBadge';
import { useSync } from '../context/SyncContext';

export const ImportStatementPage: React.FC = () => {
  const { triggerSyncNotification } = useSync();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<number | ''>('');
  const [file, setFile] = useState<File | null>(null);

  const [previewData, setPreviewData] = useState<any | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAccounts = async () => {
      try {
        const res = await accountsApi.getAccounts();
        setAccounts(res.data);
        if (res.data.length > 0) {
          setSelectedAccount(res.data[0].id);
        }
      } catch (err) {
        console.error(err);
      }
    };
    loadAccounts();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setPreviewData(null);
      setImportResult(null);
      setError(null);
    }
  };

  const handlePreview = async () => {
    if (!file || !selectedAccount) return;
    setIsPreviewing(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('account_id', selectedAccount.toString());

    try {
      const res = await csvApi.preview(formData);
      setPreviewData(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to parse CSV statement.');
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!previewData || !selectedAccount) return;
    setIsImporting(true);
    setError(null);

    try {
      const res = await csvApi.confirm({
        account_id: Number(selectedAccount),
        filename: previewData.filename,
        approved_rows: previewData.rows,
      });

      setImportResult(res.data);
      triggerSyncNotification(
        `Successfully imported ${res.data.imported_count} transactions from statement!`,
        'success'
      );
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Import failed.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Bank Statement CSV Import</h2>
          <p className="text-xs text-slate-400">
            Import official bank statements (HDFC, SBI, ICICI) with automatic column detection & duplicate protection
          </p>
        </div>

        <a
          href={csvApi.getSampleUrl()}
          download="sample_bank_statement.csv"
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition flex items-center gap-2 self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>Download Sample Statement CSV</span>
        </a>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Box */}
      <div className="glass-panel p-6 rounded-3xl space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Select Target Account to Import Into
            </label>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs text-white bg-slate-900"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.bank_name} - {a.account_name} ({formatINR(a.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Statement CSV File
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="w-full px-3 py-1.5 rounded-xl glass-input text-xs text-slate-300 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-500/20 file:text-emerald-400 hover:file:bg-emerald-500/30"
            />
          </div>
        </div>

        {file && !previewData && !importResult && (
          <button
            onClick={handlePreview}
            disabled={isPreviewing}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-glow-blue transition flex items-center gap-2"
          >
            {isPreviewing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            <span>{isPreviewing ? 'Analyzing CSV Columns & Deduplicating...' : 'Preview Statement'}</span>
          </button>
        )}
      </div>

      {/* Import Result Banner */}
      {importResult && (
        <div className="glass-panel p-6 rounded-3xl border-emerald-500/40 bg-emerald-950/30 space-y-4 animate-scale-up">
          <div className="flex items-center gap-3 text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
            <h3 className="text-lg font-bold">Statement Import Completed Successfully!</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <p className="text-slate-400 text-[10px] uppercase">Total Rows</p>
              <p className="text-lg font-bold text-white">{importResult.total_processed}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <p className="text-slate-400 text-[10px] uppercase">Imported</p>
              <p className="text-lg font-bold text-emerald-400">{importResult.imported_count}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <p className="text-slate-400 text-[10px] uppercase">Duplicates Skipped</p>
              <p className="text-lg font-bold text-amber-400">{importResult.skipped_duplicates}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <p className="text-slate-400 text-[10px] uppercase">Account New Balance</p>
              <p className="text-lg font-bold text-white">{formatINR(importResult.account_new_balance)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Preview Table */}
      {previewData && !importResult && (
        <div className="glass-panel p-6 rounded-3xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Statement Transaction Preview</h3>
              <p className="text-xs text-slate-400">
                Found {previewData.total_detected_rows} rows • {previewData.valid_new_rows} ready to import • {previewData.duplicate_rows} duplicates detected
              </p>
            </div>

            <button
              onClick={handleConfirmImport}
              disabled={isImporting || previewData.valid_new_rows === 0}
              className="px-6 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald transition flex items-center gap-2 self-start sm:self-auto disabled:opacity-50"
            >
              {isImporting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{isImporting ? 'Importing Transactions...' : `Confirm & Import ${previewData.valid_new_rows} Transactions`}</span>
            </button>
          </div>

          <div className="overflow-x-auto max-h-[450px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-900 z-10 border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">Row</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Description</th>
                  <th className="py-3 px-4 font-semibold">AI Predicted Category</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                  <th className="py-3 px-4 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-medium">
                {previewData.rows.map((r: any) => (
                  <tr key={r.row_number} className={`hover:bg-slate-900/40 transition ${r.is_duplicate ? 'opacity-50 bg-amber-950/10' : ''}`}>
                    <td className="py-2.5 px-4 font-mono text-slate-500">#{r.row_number}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-400 text-[11px]">
                      {new Date(r.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="py-2.5 px-4 text-slate-200">{r.description}</td>
                    <td className="py-2.5 px-4">
                      <CategoryBadge category={r.category} confidence={r.confidence_score} showConfidence />
                    </td>
                    <td className={`py-2.5 px-4 text-right font-mono font-bold ${r.type === 'debit' ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {r.type === 'debit' ? '-' : '+'}{formatINR(r.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      {r.is_duplicate ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-950/80 border border-amber-800 text-amber-300">
                          DUPLICATE
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950/80 border border-emerald-800 text-emerald-400">
                          NEW
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

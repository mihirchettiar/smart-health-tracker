// ============================================================
// History Page - Health Records with CRUD + Pagination
// ============================================================
import { useState, useEffect } from 'react';
import { Trash2, Edit3, Filter, Download, ChevronLeft, ChevronRight, X, Check, Search } from 'lucide-react';
import api from '../utils/api';
import { formatDateTime, getBMIColor, getBMIBgColor } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function HistoryPage() {
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ startDate: '', endDate: '', category: '', page: 1 });
  const [editRecord, setEditRecord] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchRecords(); }, [filters.page, filters.category]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: filters.page, limit: 10 });
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.category) params.append('category', filters.category);
      const res = await api.get(`/health?${params}`);
      setRecords(res.data.records);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await api.delete(`/health/${id}`);
      toast.success('Record deleted');
      fetchRecords();
    } catch (err) {
      toast.error('Delete failed');
    }
  };

  const openEdit = (record) => {
    setEditRecord(record._id);
    setEditForm({ weight: record.weight, height: record.height, notes: record.notes || '' });
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      await api.put(`/health/${editRecord}`, editForm);
      toast.success('Record updated');
      setEditRecord(null);
      fetchRecords();
    } catch (err) {
      toast.error('Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      toast.loading('Generating PDF report...');
      const res = await api.get('/reports/pdf', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `health-report-${Date.now()}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.dismiss();
      toast.success('PDF downloaded!');
    } catch (err) {
      toast.dismiss();
      toast.error('PDF generation failed');
    }
  };

  const applyFilters = () => { setFilters(f => ({ ...f, page: 1 })); fetchRecords(); };

  const CATEGORIES = ['Underweight', 'Normal', 'Overweight', 'Obese'];

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Health History</h1>
          <p className="text-white/40 text-sm mt-1">All your logged health records</p>
        </div>
        <button onClick={handleExportPDF}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 transition-all text-sm font-medium">
          <Download className="w-4 h-4" /> Export PDF
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-3 flex-wrap">
          <Filter className="w-4 h-4 text-white/40 flex-shrink-0" />
          <input type="date" value={filters.startDate} onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))}
            className="input-dark max-w-[160px] py-2 text-sm" />
          <span className="text-white/30 text-sm">to</span>
          <input type="date" value={filters.endDate} onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))}
            className="input-dark max-w-[160px] py-2 text-sm" />

          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setFilters(f => ({ ...f, category: f.category === cat ? '' : cat, page: 1 }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
                  ${filters.category === cat ? `${getBMIBgColor(cat)} ${getBMIColor(cat)}` : 'border-white/10 text-white/50 hover:border-white/20 hover:text-white/70'}`}>
                {cat}
              </button>
            ))}
          </div>

          <button onClick={applyFilters}
            className="px-4 py-1.5 rounded-lg bg-green-500/15 border border-green-500/25 text-green-400 text-xs font-medium hover:bg-green-500/25 transition-all flex items-center gap-1.5">
            <Search className="w-3 h-3" /> Search
          </button>

          {(filters.startDate || filters.endDate || filters.category) && (
            <button onClick={() => setFilters({ startDate: '', endDate: '', category: '', page: 1 })}
              className="text-white/30 hover:text-white/60 text-xs flex items-center gap-1">
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Records Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-12 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-green-500/30 border-t-green-500 rounded-full animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-white/30 text-sm">No records found. Start logging your health!</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    {['Date', 'Weight', 'Height', 'BMI', 'Category', 'Notes', 'Actions'].map(h => (
                      <th key={h} className="text-left text-xs font-medium text-white/40 px-5 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.map(record => (
                    <tr key={record._id} className="border-b border-white/3 hover:bg-white/2 transition-colors">
                      {editRecord === record._id ? (
                        <>
                          <td className="px-5 py-3 text-sm text-white/60">{formatDateTime(record.recordedAt)}</td>
                          <td className="px-5 py-3">
                            <input type="number" step="0.1" value={editForm.weight}
                              onChange={e => setEditForm(f => ({...f, weight: e.target.value}))}
                              className="input-dark py-1.5 text-sm w-20" />
                          </td>
                          <td className="px-5 py-3">
                            <input type="number" step="0.1" value={editForm.height}
                              onChange={e => setEditForm(f => ({...f, height: e.target.value}))}
                              className="input-dark py-1.5 text-sm w-20" />
                          </td>
                          <td className="px-5 py-3 text-white/60">—</td>
                          <td className="px-5 py-3 text-white/60">—</td>
                          <td className="px-5 py-3">
                            <input type="text" value={editForm.notes}
                              onChange={e => setEditForm(f => ({...f, notes: e.target.value}))}
                              className="input-dark py-1.5 text-sm w-32" />
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex gap-2">
                              <button onClick={handleUpdate} disabled={saving}
                                className="p-1.5 rounded-lg bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-all">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => setEditRecord(null)}
                                className="p-1.5 rounded-lg bg-white/5 text-white/40 hover:bg-white/10 transition-all">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-5 py-3 text-sm text-white/60">{formatDateTime(record.recordedAt)}</td>
                          <td className="px-5 py-3 text-white font-mono font-medium">{record.weight} kg</td>
                          <td className="px-5 py-3 text-white font-mono">{record.height} cm</td>
                          <td className="px-5 py-3 font-mono font-bold">
                            <span className={getBMIColor(record.bmiCategory)}>{record.bmi}</span>
                          </td>
                          <td className="px-5 py-3">
                            <span className={`bmi-badge ${getBMIBgColor(record.bmiCategory)} ${getBMIColor(record.bmiCategory)}`}>
                              {record.bmiCategory}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-white/40 text-sm max-w-32 truncate">{record.notes || '—'}</td>
                          <td className="px-5 py-3">
                            <div className="flex gap-2">
                              <button onClick={() => openEdit(record)}
                                className="p-1.5 rounded-lg bg-white/5 text-white/40 hover:text-blue-400 hover:bg-blue-500/10 transition-all">
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => handleDelete(record._id)}
                                className="p-1.5 rounded-lg bg-white/5 text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-all">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-white/5">
              {records.map(record => (
                <div key={record._id} className="p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`font-mono font-bold text-lg ${getBMIColor(record.bmiCategory)}`}>{record.bmi}</span>
                      <span className={`bmi-badge text-xs ${getBMIBgColor(record.bmiCategory)} ${getBMIColor(record.bmiCategory)}`}>{record.bmiCategory}</span>
                    </div>
                    <p className="text-white/50 text-sm">{record.weight} kg · {record.height} cm</p>
                    <p className="text-white/30 text-xs mt-0.5">{formatDateTime(record.recordedAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(record)} className="p-2 rounded-lg bg-white/5 text-white/40 hover:text-blue-400"><Edit3 className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(record._id)} className="p-2 rounded-lg bg-white/5 text-white/40 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-white/40 text-sm">
            Showing {((filters.page - 1) * 10) + 1}–{Math.min(filters.page * 10, pagination.totalRecords)} of {pagination.totalRecords}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))} disabled={!pagination.hasPrev}
              className="p-2 rounded-lg bg-white/5 text-white/50 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all">
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
              .filter(p => Math.abs(p - filters.page) <= 2)
              .map(p => (
                <button key={p} onClick={() => setFilters(f => ({ ...f, page: p }))}
                  className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${filters.page === p ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'text-white/40 hover:bg-white/5 hover:text-white/70'}`}>
                  {p}
                </button>
              ))}
            <button onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))} disabled={!pagination.hasNext}
              className="p-2 rounded-lg bg-white/5 text-white/50 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

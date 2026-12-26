import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  Search,
  Eye,
  Download,
  Trash2,
  CheckCircle2,
  X,
  Check,
  Filter,
  Loader2
} from 'lucide-react';
import ConfirmationModal from '../components/ConfirmationModal';
import {
  getAnalysisHistory,
  getAnalysis,
  deleteAnalysisRecord,
  normalizeStoredDetailToLiveShape,
} from '../services/api';

function formatDateTime(isoString) {
  if (!isoString) {
    return { dateStr: 'Recent', timeStr: '' };
  }
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return { dateStr: String(isoString).slice(0, 10), timeStr: '' };
  }
  return {
    dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    timeStr: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
  };
}

function mapHistoryRowToUi(row) {
  const { dateStr, timeStr } = formatDateTime(row.created_at);
  const topMatch = Math.round(Number(row.top_match_score_pct || row.overall_resume_score || 0));
  const resumeScore = Math.round(Number(row.overall_resume_score || 0));
  return {
    id: row.analysis_id || row.history_id,
    historyId: row.history_id,
    analysisId: row.analysis_id,
    resumeId: row.resume_id,
    fileName: row.filename || 'Uploaded_Resume.pdf',
    fileSize: `${row.skills_identified_count || 0} Skills • ${row.predicted_domain || 'IT'}`,
    uploadDate: dateStr,
    uploadTime: timeStr,
    predictedRole: row.predicted_role || 'Data Scientist',
    predictedDomain: row.predicted_domain || 'INFORMATION-TECHNOLOGY',
    matchScore: topMatch,
    resumeQualityScore: resumeScore,
    topRecommendedJob: row.predicted_role || 'Recommended Role',
    topJobMatch: topMatch,
    skillsCount: Number(row.skills_identified_count || 0),
    recommendedJobsCount: Number(row.recommended_jobs_count || 0),
    status: row.status || 'Completed',
    topSkills: [],
  };
}

export default function AnalysisHistory() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('All Dates');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getAnalysisHistory();
      const rows = (res?.history || []).map(mapHistoryRowToUi);
      setRecords(rows);
    } catch {
      setRecords([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
    const onRefresh = () => fetchHistory();
    window.addEventListener('analysisUpdated', onRefresh);
    window.addEventListener('authChanged', onRefresh);
    return () => {
      window.removeEventListener('analysisUpdated', onRefresh);
      window.removeEventListener('authChanged', onRefresh);
    };
  }, [fetchHistory]);

  const handleViewRecord = async (item) => {
    setSelectedRecord(item);
    setIsLoadingDetail(true);
    try {
      const detail = await getAnalysis(item.analysisId);
      if (detail) {
        setSelectedRecord((prev) => ({
          ...prev,
          topSkills: detail.extracted_skills || [],
          educationSummary: detail.education_summary || '',
          experienceYears: detail.experience_years || 0,
          topRecommendedJob:
            detail.recommended_jobs?.[0]?.job_title || detail.predicted_role || item.topRecommendedJob,
          topJobMatch: Math.round(
            detail.recommended_jobs?.[0]?.match_score_percentage || item.topJobMatch
          ),
          fullDetail: detail,
        }));
      }
    } catch {
      // keep summary fields if detail fetch fails
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const availableDates = useMemo(() => {
    const months = new Set();
    records.forEach((r) => {
      if (r.uploadDate && r.uploadDate !== 'Recent') {
        const parts = r.uploadDate.replace(',', '').split(' ');
        if (parts.length >= 3) {
          months.add(`${parts[0]} ${parts[2]}`);
        }
      }
    });
    return ['All Dates', ...Array.from(months)];
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.fileName.toLowerCase().includes(q) ||
        item.predictedRole.toLowerCase().includes(q) ||
        item.predictedDomain.toLowerCase().includes(q) ||
        item.topRecommendedJob.toLowerCase().includes(q) ||
        (item.topSkills && item.topSkills.some((s) => s.toLowerCase().includes(q)));

      const matchesStatus =
        statusFilter === 'All Statuses' ||
        item.status.toLowerCase() === statusFilter.toLowerCase() ||
        (statusFilter === 'Analyzed' && item.status === 'Completed');

      let matchesDate = true;
      if (dateFilter !== 'All Dates') {
        const [monthPart, yearPart] = dateFilter.split(' ');
        matchesDate =
          item.uploadDate.toLowerCase().includes((monthPart || '').slice(0, 3).toLowerCase()) &&
          (!yearPart || item.uploadDate.includes(yearPart));
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [records, searchQuery, dateFilter, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    const target = recordToDelete;
    setRecordToDelete(null);
    try {
      await deleteAnalysisRecord(target.analysisId);
      setRecords((prev) => prev.filter((r) => r.analysisId !== target.analysisId));
      window.dispatchEvent(new Event('analysisUpdated'));
      showToast(`Deleted "${target.fileName}" from Excel analysis history.`);
    } catch (err) {
      showToast(err.message || 'Unable to delete record.');
    }
  };

  const handleDownloadReport = async (item) => {
    let skillsList = item.topSkills || [];
    if (skillsList.length === 0 && item.analysisId) {
      try {
        const det = await getAnalysis(item.analysisId);
        skillsList = det?.extracted_skills || [];
      } catch {
        // ignore
      }
    }

    const reportText = [
      'CAREERMATCH AI - HISTORICAL RESUME ANALYSIS REPORT',
      '===================================================',
      `Analysis ID: ${item.analysisId}`,
      `Resume File: ${item.fileName}`,
      `Upload Date: ${item.uploadDate} ${item.uploadTime}`,
      `Predicted Career Category: ${item.predictedRole} (${item.predictedDomain})`,
      `Top Job Match Score: ${item.matchScore}%`,
      `Overall Resume Quality Score: ${item.resumeQualityScore}%`,
      `Total Skills Identified: ${item.skillsCount}`,
      `Status: ${item.status}`,
      `Extracted Skills: ${skillsList.join(', ') || 'See detail view'}`,
    ].join('\n');

    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.fileName.replace(/\.pdf$/i, '')}_Analysis_Report.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded report for "${item.fileName}"`);
  };

  return (
    <div className="space-y-6 pb-14 font-sans animate-fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#172033] text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-sm font-semibold animate-fade-in border border-white/10">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="p-2.5 rounded-xl bg-[#EEF2FF] text-[#635BFF] shadow-2xs">
              <History className="w-6 h-6" />
            </span>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[#172033] tracking-tight">
              Analysis History
            </h1>
          </div>
          <p className="text-[15px] text-[#64748B] max-w-2xl leading-relaxed">
            Review your past resume analyses stored in the Excel workbook database, inspect extracted skills, and download evaluation reports.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/resume-analyzer')}
          className="self-start sm:self-auto h-11 px-6 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white text-sm font-bold shadow-md shadow-[#635BFF]/25 transition-all cursor-pointer"
        >
          + New Resume Analysis
        </button>
      </div>

      {/* ENLARGED SEARCH & FILTER CONTROLS */}
      <div className="card-premium p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          {/* Enlarged Search Input */}
          <div className="md:col-span-6">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Search History
            </label>
            <div className="flex items-center gap-3 w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 transition-all">
              <Search className="w-5 h-5 text-[#64748B] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by resume name, predicted role or domain..."
                className="w-full h-full bg-transparent text-[15px] text-[#172033] placeholder-[#64748B] font-medium focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Date Filter */}
          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Date Filter
            </label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] text-[15px] text-[#172033] font-semibold focus:bg-white focus:outline-none focus:border-[#635BFF] cursor-pointer"
            >
              {availableDates.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] text-[15px] text-[#172033] font-semibold focus:bg-white focus:outline-none focus:border-[#635BFF] cursor-pointer"
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* DESKTOP TABLE & MOBILE CARDS */}
      {isLoading ? (
        <div className="card-premium p-12 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#635BFF] animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#172033]">
            Loading your saved resume analyses from Excel database...
          </p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="card-premium p-10 text-center space-y-3">
          <Filter className="w-8 h-8 text-[#635BFF] mx-auto" />
          <h3 className="text-lg font-extrabold text-[#172033]">No Analysis Records Found</h3>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            {records.length === 0
              ? 'You have not analyzed any resumes yet. Upload a PDF resume in the Resume Analyzer to automatically save your results here.'
              : 'No history records matched your current search or filter criteria.'}
          </p>
          {records.length === 0 ? (
            <button
              type="button"
              onClick={() => navigate('/resume-analyzer')}
              className="h-11 px-5 rounded-xl bg-[#635BFF] text-white text-sm font-bold cursor-pointer"
            >
              Analyze Your First Resume
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDateFilter('All Dates');
                setStatusFilter('All Statuses');
              }}
              className="h-11 px-5 rounded-xl bg-[#635BFF] text-white text-sm font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block card-premium overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7F8FC] border-b border-[#E8EAF2] text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
                    <th className="py-4 px-6">Resume File Name</th>
                    <th className="py-4 px-5">Analysis Date</th>
                    <th className="py-4 px-5">Match Score</th>
                    <th className="py-4 px-5">Resume Category</th>
                    <th className="py-4 px-5">Skills Count</th>
                    <th className="py-4 px-5">Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EAF2] text-[14px]">
                  {filteredRecords.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#F7F8FC]/80 transition-colors"
                    >
                      {/* 1. Resume File Name */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 font-extrabold text-xs flex items-center justify-center border border-rose-200 shrink-0">
                            PDF
                          </div>
                          <div>
                            <div className="font-bold text-[15px] text-[#172033]">
                              {item.fileName}
                            </div>
                            <div className="text-xs text-[#64748B] mt-0.5">
                              {item.fileSize} • Quality Score: {item.resumeQualityScore}%
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Upload Date */}
                      <td className="py-4 px-5 text-[#475569] font-medium">
                        <div>{item.uploadDate}</div>
                        <div className="text-xs text-[#64748B]">{item.uploadTime}</div>
                      </td>

                      {/* 3. Match Score */}
                      <td className="py-4 px-5">
                        <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#EEF2FF] text-[#635BFF] border border-indigo-200">
                          {item.matchScore}% Match
                        </span>
                      </td>

                      {/* 4. Resume Category */}
                      <td className="py-4 px-5">
                        <div className="font-bold text-[#172033]">{item.predictedRole}</div>
                        <div className="text-xs text-[#16A34A] font-semibold">
                          {item.predictedDomain}
                        </div>
                      </td>

                      {/* 5. Skills Count */}
                      <td className="py-4 px-5">
                        <span className="font-bold text-[#172033]">{item.skillsCount}</span>{' '}
                        <span className="text-[#64748B] text-xs">Skills</span>
                      </td>

                      {/* 6. Status */}
                      <td className="py-4 px-5">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {item.status}
                        </span>
                      </td>

                      {/* 7. Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewRecord(item)}
                            title="View Analysis"
                            className="h-9 px-3.5 rounded-xl bg-[#EEF2FF] hover:bg-[#635BFF] text-[#635BFF] hover:text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDownloadReport(item)}
                            title="Download Report"
                            className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#172033] border border-[#E8EAF2] text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-[#635BFF]" />
                            <span>Report</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setRecordToDelete(item)}
                            title="Delete History"
                            className="h-9 w-9 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-[#E8EAF2] hover:border-rose-200 transition-colors inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRecords.map((item) => (
              <div key={item.id} className="card-premium p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 font-extrabold text-xs flex items-center justify-center border border-rose-200 shrink-0">
                      PDF
                    </div>
                    <div>
                      <h3 className="font-bold text-[16px] text-[#172033]">{item.fileName}</h3>
                      <p className="text-xs text-[#64748B]">
                        {item.uploadDate} • {item.predictedRole}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                    {item.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] text-center">
                  <div>
                    <span className="text-[11px] text-[#64748B] block">Match Score</span>
                    <strong className="text-sm font-extrabold text-[#635BFF]">
                      {item.matchScore}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#64748B] block">Category</span>
                    <strong className="text-xs font-bold text-[#172033] truncate block">
                      {item.predictedRole}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#64748B] block">Skills</span>
                    <strong className="text-sm font-extrabold text-[#172033]">
                      {item.skillsCount}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleViewRecord(item)}
                    className="flex-1 h-10 rounded-xl bg-[#EEF2FF] text-[#635BFF] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Analysis
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadReport(item)}
                    className="flex-1 h-10 rounded-xl border border-[#E8EAF2] text-[#172033] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#635BFF]" /> Download
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecordToDelete(item)}
                    className="h-10 w-10 rounded-xl border border-[#E8EAF2] text-rose-500 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* VIEW ANALYSIS MODAL */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0F172A]/60 backdrop-blur-xs animate-fade-in"
            onClick={() => setSelectedRecord(null)}
          />
          <div className="relative z-10 bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-[#E8EAF2] shadow-2xl space-y-5 animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {selectedRecord.status} • {selectedRecord.uploadDate}
                </span>
                <h2 className="text-xl font-extrabold text-[#172033] mt-2">
                  {selectedRecord.fileName}
                </h2>
                <p className="text-sm text-[#64748B]">
                  {selectedRecord.predictedRole} ({selectedRecord.predictedDomain}) • {selectedRecord.uploadTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#172033] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2] text-center">
              <div>
                <span className="text-xs font-semibold text-[#64748B] block">Match Score</span>
                <strong className="text-xl font-extrabold text-[#635BFF]">
                  {selectedRecord.matchScore}%
                </strong>
              </div>
              <div>
                <span className="text-xs font-semibold text-[#64748B] block">Skills Count</span>
                <strong className="text-xl font-extrabold text-[#172033]">
                  {selectedRecord.skillsCount}
                </strong>
              </div>
              <div>
                <span className="text-xs font-semibold text-[#64748B] block">Quality Score</span>
                <strong className="text-xl font-extrabold text-[#16A34A]">
                  {selectedRecord.resumeQualityScore}%
                </strong>
              </div>
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#64748B] block mb-1">
                Predicted Career Category & Top Recommended Role
              </span>
              <p className="text-base font-extrabold text-[#172033]">
                {selectedRecord.predictedRole} • Top Match: {selectedRecord.topRecommendedJob} ({selectedRecord.topJobMatch}%)
              </p>
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#64748B] block mb-2">
                Extracted Skills ({selectedRecord.topSkills?.length || selectedRecord.skillsCount})
              </span>
              {isLoadingDetail ? (
                <div className="flex items-center gap-2 text-xs text-[#635BFF] font-semibold">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading full skill list from Excel workbook...</span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(selectedRecord.topSkills || []).map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1 rounded-xl bg-[#EEF2FF] text-[#635BFF] text-xs font-bold"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8EAF2]">
              <button
                type="button"
                onClick={() => handleDownloadReport(selectedRecord)}
                className="h-11 px-5 rounded-xl border border-[#E8EAF2] text-sm font-bold text-[#172033] hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#635BFF]" /> Download Report
              </button>
              <button
                type="button"
                onClick={() => {
                  if (selectedRecord.fullDetail) {
                    const normalized = normalizeStoredDetailToLiveShape(selectedRecord.fullDetail);
                    sessionStorage.setItem('cm_latest_analysis', JSON.stringify(normalized));
                    window.dispatchEvent(new Event('analysisUpdated'));
                  }
                  setSelectedRecord(null);
                  navigate('/resume-analyzer');
                }}
                className="h-11 px-6 rounded-xl bg-[#635BFF] text-white text-sm font-bold cursor-pointer"
              >
                Load in Analyzer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmationModal
        isOpen={Boolean(recordToDelete)}
        onClose={() => setRecordToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Analysis Record?"
        message={
          recordToDelete
            ? `Are you sure you want to permanently remove "${recordToDelete.fileName}" from your Excel analysis history?`
            : ''
        }
        confirmText="Delete Record"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}

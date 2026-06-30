import React, { useState, useEffect } from 'react';
import { getHistory, deleteReport, downloadPDF } from '../utils/api';
import { History as HistoryIcon, Calendar, Info, Trash2, FileDown, Search, ArrowUpDown, X, Shield, AlertTriangle, Heart } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function History() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting states
  const [severityFilter, setSeverityFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  // Modal active state
  const [selectedReport, setSelectedReport] = useState(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const data = await getHistory({
        severity: severityFilter !== 'all' ? severityFilter : undefined,
        sort: sortOrder
      });
      setReports(data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load history reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [severityFilter, sortOrder]);

  const handleDelete = async (reportId, e) => {
    e.stopPropagation(); // Avoid opening the modal on click
    if (!window.confirm('Are you sure you want to permanently delete this report?')) return;

    try {
      const res = await deleteReport(reportId);
      if (res.success) {
        toast.success('Report deleted successfully');
        // Clear active modal if deleted
        if (selectedReport?._id === reportId) {
          setSelectedReport(null);
        }
        setReports(prev => prev.filter(r => r._id !== reportId));
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete report.');
    }
  };

  const handleDownloadPDF = async (reportId, e) => {
    if (e) e.stopPropagation();
    const downloadToast = toast.loading('Generating PDF summary...');
    try {
      const blob = await downloadPDF(reportId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `SymptomSense_Report_${reportId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('PDF report saved!', { id: downloadToast });
    } catch (err) {
      console.error(err);
      toast.error('Failed to download PDF summary.', { id: downloadToast });
    }
  };

  const getSeverityStyles = (severity) => {
    switch (severity.toLowerCase()) {
      case 'emergency':
        return 'bg-red-500/10 text-red-400 border border-red-500/25';
      case 'high':
        return 'bg-orange-500/10 text-orange-400 border border-orange-500/25';
      case 'medium':
        return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/25';
      case 'low':
        return 'bg-green-500/10 text-green-400 border border-green-500/25';
      default:
        return 'bg-gray-500/10 text-gray-400 border border-gray-500/25';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 bg-[#0f0f13]">
      
      {/* Header Info */}
      <div className="flex items-center gap-3">
        <div className="bg-indigo-500/10 p-3 rounded-2xl border border-indigo-500/20">
          <HistoryIcon className="h-6 w-6 text-indigo-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Symptom Log History</h1>
          <p className="text-xs text-gray-500">Access, sort, and download previous AI report summaries.</p>
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="bg-[#13131b]/60 border border-indigo-950/40 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between">
        
        {/* Severity Filter buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-gray-500 mr-1">Severity:</span>
          {['all', 'low', 'medium', 'high', 'emergency'].map(sev => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border capitalize transition-colors ${
                severityFilter === sev
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-indigo-950/15 border-indigo-950/60 text-gray-400 hover:text-gray-200'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        {/* Sort Order Toggle */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs font-semibold text-gray-500">Sort:</span>
          <button
            onClick={() => setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-950/15 border border-indigo-950/60 text-xs text-gray-300 hover:text-white transition-colors"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
          </button>
        </div>
      </div>

      {/* Grid Log Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-[#13131b]/30 border border-indigo-950/45 p-6 rounded-2xl h-44 animate-pulse space-y-4">
              <div className="h-4 bg-indigo-950/30 rounded w-1/2" />
              <div className="h-3 bg-indigo-950/15 rounded w-5/6" />
              <div className="h-3 bg-indigo-950/15 rounded w-4/5" />
              <div className="h-6 bg-indigo-950/20 rounded-full w-24" />
            </div>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-[#13131b]/20 border border-indigo-950/30 rounded-2xl p-12 text-center max-w-lg mx-auto space-y-4">
          <div className="bg-indigo-500/5 p-4 rounded-full w-fit mx-auto border border-indigo-500/10">
            <HistoryIcon className="h-10 w-10 text-indigo-400/50" />
          </div>
          <h3 className="text-md font-bold text-white">No Reports Found</h3>
          <p className="text-xs text-gray-500">You haven't run any symptom checker logs matching the selected filters yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reports.map((report) => {
            const aiResult = report.aiResult || {};
            const topCondition = aiResult.possibleConditions?.[0]?.name || 'Unidentified Condition';
            const date = formatDate(report.createdAt);
            const severityClass = getSeverityStyles(aiResult.severity || 'low');

            return (
              <div
                key={report._id}
                onClick={() => setSelectedReport(report)}
                className="group bg-[#13131b]/60 border border-indigo-950/40 hover:border-indigo-500/20 p-6 rounded-2xl flex flex-col justify-between h-48 cursor-pointer transition-all duration-300 relative overflow-hidden"
              >
                {/* Date / Time */}
                <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                    {date}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => handleDownloadPDF(report._id, e)}
                      className="p-1.5 bg-indigo-950/10 border border-indigo-950/30 text-gray-400 hover:text-indigo-400 rounded-lg hover:bg-indigo-950/40"
                      title="Download PDF Summary"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(report._id, e)}
                      className="p-1.5 bg-indigo-950/10 border border-indigo-950/30 text-gray-400 hover:text-red-400 rounded-lg hover:bg-red-950/15 hover:border-red-500/20"
                      title="Delete log"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Symptoms snippets */}
                <div className="mt-3 flex-grow">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Symptoms snippet</p>
                  <p className="text-xs text-gray-300 mt-1 line-clamp-2 leading-relaxed italic">
                    "{report.symptoms}"
                  </p>
                  <p className="text-xs text-gray-500 mt-2 font-medium truncate">
                    Top Cause: <span className="text-indigo-300">{topCondition}</span>
                  </p>
                </div>

                {/* Severity Indicators */}
                <div className="mt-4 flex items-center justify-between">
                  <span className={`text-[10px] uppercase font-extrabold px-3 py-1 rounded-full ${severityClass}`}>
                    {aiResult.severity}
                  </span>
                  <span className="text-[10px] text-indigo-400 group-hover:underline flex items-center gap-1">
                    View full details
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DETAIL MODAL OVERLAY */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050508]/80 backdrop-blur-sm">
          <div className="bg-[#13131b] border border-indigo-950/60 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto relative glow-border p-6 sm:p-8 space-y-6">
            
            {/* Modal Exit */}
            <button
              onClick={() => setSelectedReport(null)}
              className="absolute top-4 right-4 p-2 bg-[#0f0f13] border border-indigo-950/45 text-gray-400 hover:text-white rounded-xl"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Modal Branding Title */}
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-extrabold">Detailed Symptom Report</span>
              <h2 className="text-xl font-bold text-white">{formatDate(selectedReport.createdAt)}</h2>
              <div className="flex gap-4 text-xs text-gray-400 pt-1">
                <span>Age: <span className="text-gray-300 font-semibold">{selectedReport.patientContext?.age || 'N/A'}</span></span>
                <span>Gender: <span className="text-gray-300 font-semibold capitalize">{selectedReport.patientContext?.gender || 'N/A'}</span></span>
                <span>Language: <span className="text-gray-300 font-semibold">{selectedReport.language || 'English'}</span></span>
              </div>
            </div>

            {/* Reported Raw Text */}
            <div className="bg-[#0f0f13] border border-indigo-950/40 p-4 rounded-xl">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Reported Symptoms:</p>
              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed italic">"{selectedReport.symptoms}"</p>
            </div>

            {/* Severity Rating */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-gray-400">Assessed Severity:</span>
              <span className={`text-[10px] uppercase font-extrabold px-3 py-1 rounded-full ${getSeverityStyles(selectedReport.aiResult?.severity || 'low')}`}>
                {selectedReport.aiResult?.severity}
              </span>
            </div>

            {/* Conditions grid */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                <Info className="h-4 w-4 text-indigo-400" /> Possible Diagnoses
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedReport.aiResult?.possibleConditions?.map((cond, idx) => (
                  <div key={idx} className="bg-indigo-950/5 border border-indigo-950/35 p-4 rounded-xl space-y-1.5">
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-semibold text-xs text-gray-200">{cond.name}</span>
                      <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/10">
                        {cond.likelihood}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 leading-normal">{cond.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Precautions & Remedies grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-indigo-950/15">
              
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-indigo-400" /> Precautionary Steps
                </p>
                <ul className="space-y-1.5">
                  {selectedReport.aiResult?.precautions?.map((prec, idx) => (
                    <li key={idx} className="text-xs text-gray-500 leading-normal flex items-start gap-1">
                      <span className="text-indigo-400">•</span>
                      <span>{prec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-indigo-400" /> Home Remedies
                </p>
                <ul className="space-y-1.5">
                  {selectedReport.aiResult?.homeRemedies?.map((rem, idx) => (
                    <li key={idx} className="text-xs text-gray-500 leading-normal flex items-start gap-1">
                      <span className="text-indigo-400">•</span>
                      <span>{rem}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Seek Doctor Warnings */}
            {selectedReport.aiResult?.seekDoctorIf && selectedReport.aiResult.seekDoctorIf.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-indigo-950/15">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-orange-400" /> Seek Professional Attention If:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedReport.aiResult.seekDoctorIf.map((cond, idx) => (
                    <li key={idx} className="bg-orange-500/5 p-2.5 rounded-lg text-xs text-orange-300 leading-normal">
                      • {cond}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Disclaimer */}
            <p className="text-[9px] text-gray-650 italic leading-relaxed text-center border-t border-indigo-950/10 pt-4">
              * Disclaimer: {selectedReport.aiResult?.disclaimer}
            </p>

            {/* Action Row */}
            <div className="flex gap-4 pt-2">
              <button
                onClick={() => handleDownloadPDF(selectedReport._id)}
                className="flex-1 py-3 bg-indigo-650 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
              >
                <FileDown className="h-4 w-4" /> Download PDF Report
              </button>
              <button
                onClick={(e) => handleDelete(selectedReport._id, e)}
                className="py-3 px-6 bg-red-950/10 border border-red-500/20 hover:bg-red-500/10 hover:border-red-500 text-red-400 rounded-xl text-xs transition-all flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" /> Delete Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

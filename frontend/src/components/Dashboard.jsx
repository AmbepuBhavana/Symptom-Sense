import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getHistory } from '../utils/api';
import { Stethoscope, MessageSquare, History, Activity, Calendar, AlertCircle, ArrowRight } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalReports: 0,
    lastSeverity: 'None',
    lastCheckDate: 'None',
    loading: true
  });

  useEffect(() => {
    async function fetchDashboardStats() {
      try {
        const reports = await getHistory({ limit: 5 }); // Fetch latest logs
        if (reports && reports.length > 0) {
          const lastReport = reports[0];
          const checkDate = new Date(lastReport.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          });
          setStats({
            totalReports: reports.length, // Client estimate of history size
            lastSeverity: lastReport.aiResult?.severity || 'low',
            lastCheckDate: checkDate,
            loading: false
          });
        } else {
          setStats({
            totalReports: 0,
            lastSeverity: 'None',
            lastCheckDate: 'None',
            loading: false
          });
        }
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
        setStats(prev => ({ ...prev, loading: false }));
      }
    }
    fetchDashboardStats();
  }, []);

  const getSeverityStyles = (severity) => {
    switch (severity.toLowerCase()) {
      case 'emergency':
        return { text: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' };
      case 'high':
        return { text: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' };
      case 'medium':
        return { text: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' };
      case 'low':
        return { text: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' };
      default:
        return { text: 'text-gray-400', bg: 'bg-gray-500/10 border-gray-500/20' };
    }
  };

  const severityStyle = getSeverityStyles(stats.lastSeverity);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 bg-[#0f0f13]">
      
      {/* Welcome Card */}
      <div className="bg-gradient-to-r from-indigo-950/40 via-[#13131b] to-indigo-950/20 p-8 rounded-2xl glow-border relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
            Healthcare Assistant
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Hello, {user?.name || 'Friend'}
          </h1>
          <p className="text-gray-400 max-w-xl text-base">
            Understand your health symptoms in real time. Describe how you feel in plain language and receive guided suggestions and immediate precautions.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Metric 1 */}
        <div className="bg-[#13131b]/60 border border-indigo-950/40 p-6 rounded-2xl flex items-center gap-4 transition-all duration-300 hover:border-indigo-500/20">
          <div className="bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/20">
            <Activity className="h-6 w-6 text-indigo-400" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Total Symptom Checks</p>
            <p className="text-2xl font-bold text-white mt-0.5">
              {stats.loading ? '...' : stats.totalReports}
            </p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#13131b]/60 border border-indigo-950/40 p-6 rounded-2xl flex items-center gap-4 transition-all duration-300 hover:border-indigo-500/20">
          <div className={`p-3 rounded-xl border ${stats.loading ? 'bg-gray-500/10 border-gray-550' : severityStyle.bg}`}>
            <AlertCircle className={`h-6 w-6 ${stats.loading ? 'text-gray-400' : severityStyle.text}`} />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Latest Severity Status</p>
            <p className={`text-2xl font-bold mt-0.5 capitalize ${stats.loading ? 'text-gray-400' : severityStyle.text}`}>
              {stats.loading ? '...' : stats.lastSeverity}
            </p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#13131b]/60 border border-indigo-950/40 p-6 rounded-2xl flex items-center gap-4 transition-all duration-300 hover:border-indigo-500/20">
          <div className="bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/20">
            <Calendar className="h-6 w-6 text-indigo-400" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Last Analysis Date</p>
            <p className="text-2xl font-bold text-white mt-0.5">
              {stats.loading ? '...' : stats.lastCheckDate}
            </p>
          </div>
        </div>
      </div>

      {/* Action Sections */}
      <div>
        <h2 className="text-lg font-bold text-gray-300 mb-4">Quick Health Services</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Action 1 */}
          <Link
            to="/check"
            className="group bg-[#13131b]/40 border border-indigo-950/40 p-6 rounded-2xl flex flex-col justify-between h-48 hover:border-indigo-500/30 transition-all duration-300"
          >
            <div className="bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/10 w-fit group-hover:border-indigo-500/30 transition-colors">
              <Stethoscope className="h-6 w-6 text-indigo-400" />
            </div>
            <div className="mt-4">
              <h3 className="text-md font-bold text-white group-hover:text-indigo-300 transition-colors">Analyze Symptoms</h3>
              <p className="text-xs text-gray-500 mt-1">Describe symptoms, choose language, get immediate AI reports & PDF guides.</p>
            </div>
            <div className="flex items-center text-xs font-semibold text-indigo-400 mt-4 group-hover:text-indigo-300">
              Launch Checker
              <ArrowRight className="h-4 w-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Action 2 */}
          <Link
            to="/chat"
            className="group bg-[#13131b]/40 border border-indigo-950/40 p-6 rounded-2xl flex flex-col justify-between h-48 hover:border-indigo-500/30 transition-all duration-300"
          >
            <div className="bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/10 w-fit group-hover:border-indigo-500/30 transition-colors">
              <MessageSquare className="h-6 w-6 text-indigo-400" />
            </div>
            <div className="mt-4">
              <h3 className="text-md font-bold text-white group-hover:text-indigo-300 transition-colors">Conversational Chat</h3>
              <p className="text-xs text-gray-500 mt-1">Chat directly with the AI medical assistant for specific clarifying details.</p>
            </div>
            <div className="flex items-center text-xs font-semibold text-indigo-400 mt-4 group-hover:text-indigo-300">
              Open Chat Room
              <ArrowRight className="h-4 w-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Action 3 */}
          <Link
            to="/history"
            className="group bg-[#13131b]/40 border border-indigo-950/40 p-6 rounded-2xl flex flex-col justify-between h-48 hover:border-indigo-500/30 transition-all duration-300"
          >
            <div className="bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/10 w-fit group-hover:border-indigo-500/30 transition-colors">
              <History className="h-6 w-6 text-indigo-400" />
            </div>
            <div className="mt-4">
              <h3 className="text-md font-bold text-white group-hover:text-indigo-300 transition-colors">Analysis Log History</h3>
              <p className="text-xs text-gray-500 mt-1">Review, filter, download, or delete previous health check summaries.</p>
            </div>
            <div className="flex items-center text-xs font-semibold text-indigo-400 mt-4 group-hover:text-indigo-300">
              View Log Index
              <ArrowRight className="h-4 w-4 ml-1 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

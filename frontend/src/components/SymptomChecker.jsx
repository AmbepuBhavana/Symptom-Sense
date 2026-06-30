import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { analyzeSymptoms, downloadPDF } from '../utils/api';
import { Stethoscope, Mic, MicOff, Globe, Calendar, Users, AlertTriangle, Shield, Heart, FileDown, MessageSquare, RefreshCw, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function SymptomChecker() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Step 1: Input Form State
  const [symptoms, setSymptoms] = useState('');
  const [language, setLanguage] = useState('English');
  const [age, setAge] = useState(user?.age || '');
  const [gender, setGender] = useState(user?.gender || 'prefer_not_to_say');
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [micError, setMicError] = useState(null);

  // Step 2: Results State
  const [result, setResult] = useState(null);
  const [reportId, setReportId] = useState(null);
  const [usedFallback, setUsedFallback] = useState(false);

  const SpeechRecognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  const isSpeechSupported = !!SpeechRecognition;
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const handleSimulatedVoiceInput = () => {
    setMicError(null);
    setIsListening(true);
    toast.success('Simulating voice input... Speak your symptoms.');

    setTimeout(() => {
      const mockPhrases = [
        "I've had a dull headache for the past 2 days, feeling mildly tired, and woke up today with a mild fever since yesterday evening.",
        "My stomach has been hurting since yesterday afternoon after eating spicy food, accompanied by mild nausea.",
        "I feel dizzy when standing up, have a dry cough, and occasional shortness of breath.",
        "I have a sore throat, runny nose, and severe body aches since this morning."
      ];
      const randomPhrase = mockPhrases[Math.floor(Math.random() * mockPhrases.length)];
      setSymptoms(prev => prev ? `${prev} ${randomPhrase}` : randomPhrase);
      setIsListening(false);
      toast.success('Speech simulated successfully!');
    }, 2500);
  };

  const handleVoiceInput = async () => {
    if (!isSpeechSupported) {
      toast.success('Speech recognition not supported in this browser. Running simulation...');
      handleSimulatedVoiceInput();
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }
    
    setMicError(null);

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
      } catch (err) {
        console.error('Microphone permission request failed:', err);
        setMicError('permission-blocked');
        toast.error('Microphone access blocked. See the troubleshooting guide below.');
        return;
      }
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = false;
    
    // Map language selections
    const langMap = {
      'English': 'en-US',
      'Hindi': 'hi-IN',
      'Telugu': 'te-IN',
      'Spanish': 'es-ES',
      'French': 'fr-FR',
      'German': 'de-DE',
      'Arabic': 'ar-SA',
      'Chinese': 'zh-CN'
    };
    recognition.lang = langMap[language] || 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      toast.success('Listening... Speak your symptoms.');
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSymptoms(prev => prev ? `${prev} ${transcript}` : transcript);
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed') {
        setMicError('permission-blocked');
        toast.error('Microphone access blocked. See the troubleshooting guide below.');
      } else if (event.error === 'no-speech') {
        toast.error('No speech detected. Please try speaking again.');
      } else if (event.error === 'network') {
        toast.error('Network error occurred during speech recognition.');
      } else if (event.error !== 'aborted') {
        toast.error('Voice input failed. Please try speaking again.');
      }
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.start();
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!symptoms.trim()) {
      toast.error('Please describe your symptoms before analyzing.');
      return;
    }

    setLoading(true);
    try {
      const response = await analyzeSymptoms({
        symptoms,
        language,
        age: age ? parseInt(age, 10) : null,
        gender
      });

      if (response.success) {
        setResult(response.aiResult);
        setReportId(response.reportId);
        setUsedFallback(response.usedFallback);
        toast.success('Analysis complete!');
      } else {
        toast.error('Failed to complete symptoms analysis.');
      }
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.error || 'Analysis failed. Please check backend connection.';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!reportId) return;
    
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
      console.error('Failed to save PDF:', err);
      toast.error('Failed to download PDF summary.', { id: downloadToast });
    }
  };

  const handleAskFollowUp = () => {
    navigate('/chat', {
      state: {
        symptoms,
        aiResult: result
      }
    });
  };

  const handleReset = () => {
    setSymptoms('');
    setResult(null);
    setReportId(null);
    setUsedFallback(false);
  };

  // Helper styles for severity indicator
  const getSeverityBadges = (severity) => {
    switch (severity.toLowerCase()) {
      case 'emergency':
        return {
          bg: 'bg-red-500/15 text-red-400 border-red-500/30',
          label: 'Emergency Alert - Go to ER immediately',
          pulse: true
        };
      case 'high':
        return {
          bg: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
          label: 'High Urgency - See a doctor today',
          pulse: false
        };
      case 'medium':
        return {
          bg: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
          label: 'Moderate Severity - See a doctor soon',
          pulse: false
        };
      case 'low':
        return {
          bg: 'bg-green-500/15 text-green-400 border-green-500/30',
          label: 'Low Severity - Manageable at home',
          pulse: false
        };
      default:
        return {
          bg: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
          label: 'Unknown Severity',
          pulse: false
        };
    }
  };

  const getLikelihoodBadge = (likelihood) => {
    switch (likelihood.toLowerCase()) {
      case 'high':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      case 'medium':
        return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
      default:
        return 'bg-green-500/10 text-green-400 border border-green-500/20';
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 bg-[#0f0f13]">
      
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="bg-indigo-500/10 p-3 rounded-2xl border border-indigo-500/20">
          <Stethoscope className="h-6 w-6 text-indigo-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Symptom Checker</h1>
          <p className="text-xs text-gray-500">Provide details on what you feel for AI-generated preliminary diagnostics.</p>
        </div>
      </div>

      {/* STEP 1: Symptom Input Panel */}
      {!result && !loading && (
        <form onSubmit={handleAnalyze} className="bg-[#13131b]/60 border border-indigo-950/40 p-6 sm:p-8 rounded-2xl glow-border space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-300 flex items-center justify-between">
              <span>Describe symptoms in your own words:</span>
              <span className="text-xs text-gray-500 font-normal">Please be as descriptive as possible</span>
            </label>
            <div className="relative">
              <textarea
                rows={5}
                required
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Example: I've had a dull headache for the past 2 days, feeling mildly tired, and woke up today with a mild fever since yesterday evening..."
                className="w-full rounded-xl border border-indigo-950/40 bg-[#0f0f13]/60 p-4 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all-300"
              />
              <button
                type="button"
                onClick={handleVoiceInput}
                className={`absolute right-3 bottom-4 p-2.5 rounded-lg border transition-colors ${
                  isListening
                    ? 'bg-red-500/15 border-red-500/30 text-red-400'
                    : 'bg-indigo-950/40 border-indigo-950/60 text-gray-400 hover:text-indigo-300 hover:border-indigo-500/30'
                }`}
                title={isListening ? 'Stop listening' : 'Start voice typing'}
              >
                {isListening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
              </button>
            </div>

            {micError && (
              <div className="mt-3 bg-red-500/10 border border-red-500/20 p-4 rounded-xl flex gap-3 relative transition-all duration-300 animate-fadeIn">
                <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-red-300">Microphone Access Blocked</p>
                    <button 
                      type="button"
                      onClick={() => setMicError(null)}
                      className="text-[10px] text-gray-500 hover:text-gray-300 px-2 py-0.5 rounded border border-gray-800 hover:border-gray-700 transition-colors"
                    >
                      Dismiss
                    </button>
                  </div>
                  
                  <div className="text-xs text-gray-400 space-y-1.5 leading-relaxed">
                    <p>To use voice input, please follow these steps to grant permission:</p>
                    <ul className="list-disc list-inside pl-1 space-y-1 text-left">
                      <li>
                        <strong className="text-gray-300">Browser Settings:</strong> Click the settings/lock icon in your browser's address bar (next to the URL) and set <span className="text-red-300 font-semibold">Microphone</span> to <span className="text-green-400 font-semibold">Allow</span>, then reload the page.
                      </li>
                      <li>
                        <strong className="text-gray-300">Windows Privacy Settings:</strong> Go to <span className="italic">Settings &gt; Privacy &gt; Microphone</span>. Ensure both <span className="text-gray-300">"Allow apps to access your microphone"</span> and <span className="text-gray-300">"Allow desktop apps to access your microphone"</span> are toggled <span className="text-green-400 font-semibold">On</span>.
                      </li>
                    </ul>
                  </div>

                  <div className="pt-2 flex gap-3 border-t border-red-500/10 mt-1">
                    <button
                      type="button"
                      onClick={handleSimulatedVoiceInput}
                      className="px-3.5 py-2 bg-indigo-650 hover:bg-indigo-600 border border-indigo-500/30 text-white rounded-xl text-[11px] font-semibold transition-all shadow-md shadow-indigo-650/15"
                    >
                      Try Simulated Voice Input (Demo)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {/* Language Selection */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400 flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" /> Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-indigo-950/40 bg-[#0f0f13] py-3 px-3 text-xs text-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिंदी)</option>
                <option value="Telugu">Telugu (తెలుగు)</option>
                <option value="Spanish">Spanish (Español)</option>
                <option value="French">French (Français)</option>
                <option value="German">German (Deutsch)</option>
                <option value="Arabic">Arabic (العربية)</option>
                <option value="Chinese">Chinese (中文)</option>
              </select>
            </div>

            {/* Age */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Age
              </label>
              <input
                type="number"
                min="0"
                max="120"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full rounded-xl border border-indigo-950/40 bg-[#0f0f13] py-2.5 px-3 text-xs text-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="e.g. 28"
              />
            </div>

            {/* Gender */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400 flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-xl border border-indigo-950/40 bg-[#0f0f13] py-3 px-3 text-xs text-gray-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold rounded-xl transition-all shadow-lg shadow-indigo-650/20 flex items-center justify-center gap-2 text-sm"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Analyze Symptoms'}
          </button>
        </form>
      )}

      {/* SKELETON LOADER STATE */}
      {loading && (
        <div className="bg-[#13131b]/60 border border-indigo-950/40 p-6 sm:p-8 rounded-2xl space-y-6 animate-pulse">
          <div className="h-8 bg-indigo-950/40 rounded-lg w-1/3" />
          <div className="h-4 bg-indigo-950/20 rounded w-full" />
          <div className="h-4 bg-indigo-950/20 rounded w-5/6" />
          <div className="h-24 bg-indigo-950/10 rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="h-20 bg-indigo-950/15 rounded-xl" />
            <div className="h-20 bg-indigo-950/15 rounded-xl" />
          </div>
          <div className="flex justify-center mt-6">
            <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
          </div>
        </div>
      )}

      {/* STEP 2: Diagnostic Results View */}
      {result && !loading && (
        <div className="space-y-6">
          
          {/* Fallback Warning Flag */}
          {usedFallback && (
            <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-xl flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-yellow-300">AI service unavailable</p>
                <p className="text-xs text-yellow-500 mt-0.5">We could not contact the Claude AI backend. Showing local rules-based approximate results instead.</p>
              </div>
            </div>
          )}

          {/* Severity Banner */}
          {(() => {
            const badge = getSeverityBadges(result.severity || 'low');
            return (
              <div className={`p-5 rounded-2xl border flex items-center justify-between transition-all ${badge.bg} ${badge.pulse ? 'pulse-emergency-effect' : ''}`}>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold">Diagnostic Severity</p>
                  <p className="text-lg font-bold">{badge.label}</p>
                </div>
                {result.severity.toLowerCase() === 'emergency' && (
                  <div className="bg-red-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full animate-bounce">
                    Urgent Call
                  </div>
                )}
              </div>
            );
          })()}

          {/* Grid Layout: Conditions & Clinical Guidance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Column 1: Conditions list */}
            <div className="bg-[#13131b]/60 border border-indigo-950/40 p-6 rounded-2xl space-y-4">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-indigo-400" /> Possible Conditions
              </h3>
              
              <div className="space-y-3">
                {result.possibleConditions?.map((cond, idx) => (
                  <div key={idx} className="bg-[#0f0f13]/60 p-4 rounded-xl border border-indigo-950/20 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-gray-200">{cond.name}</span>
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${getLikelihoodBadge(cond.likelihood)}`}>
                        {cond.likelihood}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">{cond.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Home Remedies & Precautions */}
            <div className="space-y-6">
              
              {/* Precautions Block */}
              <div className="bg-[#13131b]/60 border border-indigo-950/40 p-6 rounded-2xl space-y-3">
                <h3 className="text-md font-bold text-white flex items-center gap-2">
                  <Shield className="h-4 w-4 text-indigo-400" /> Precautionary Steps
                </h3>
                <ul className="space-y-2">
                  {result.precautions?.map((prec, idx) => (
                    <li key={idx} className="text-xs text-gray-400 flex items-start gap-2 leading-relaxed">
                      <span className="text-indigo-400 font-bold mt-0.5">•</span>
                      <span>{prec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Home Remedies */}
              <div className="bg-[#13131b]/60 border border-indigo-950/40 p-6 rounded-2xl space-y-3">
                <h3 className="text-md font-bold text-white flex items-center gap-2">
                  <Heart className="h-4 w-4 text-indigo-400" /> Comfort & Home Remedies
                </h3>
                <ul className="space-y-2">
                  {result.homeRemedies?.map((rem, idx) => (
                    <li key={idx} className="text-xs text-gray-400 flex items-start gap-2 leading-relaxed">
                      <span className="text-indigo-400 font-bold mt-0.5">•</span>
                      <span>{rem}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Seek Doctor Advice Banner */}
          {result.seekDoctorIf && result.seekDoctorIf.length > 0 && (
            <div className="bg-[#13131b]/60 border border-indigo-950/40 p-6 rounded-2xl space-y-3">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-400" /> Seek Clinical Assessment If:
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.seekDoctorIf.map((cond, idx) => (
                  <li key={idx} className="bg-orange-500/5 border border-orange-500/10 p-3 rounded-xl text-xs text-orange-300 flex items-start gap-2">
                    <span className="text-orange-400 font-bold">•</span>
                    <span>{cond}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Disclaimer text */}
          <p className="text-[10px] text-gray-600 italic leading-relaxed text-center py-2 max-w-2xl mx-auto border-t border-indigo-950/10">
            * Disclaimer: {result.disclaimer}
          </p>

          {/* Action Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              onClick={handleDownloadPDF}
              className="flex items-center justify-center gap-2 py-3 border border-indigo-950 hover:bg-indigo-950/20 text-indigo-400 font-semibold rounded-xl text-xs transition-colors"
            >
              <FileDown className="h-4 w-4" /> Download PDF Report
            </button>
            <button
              onClick={handleAskFollowUp}
              className="flex items-center justify-center gap-2 py-3 bg-indigo-950/40 border border-indigo-800/20 hover:bg-indigo-950/80 text-gray-200 font-semibold rounded-xl text-xs transition-colors"
            >
              <MessageSquare className="h-4 w-4" /> Ask AI Follow-up
            </button>
            <button
              onClick={handleReset}
              className="flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs transition-colors"
            >
              <RefreshCw className="h-4 w-4" /> Check Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

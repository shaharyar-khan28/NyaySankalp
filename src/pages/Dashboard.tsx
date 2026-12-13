import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, Briefcase, FileText, 
  MessageSquare, Settings, LogOut, 
  Plus, User, Zap,
  TrendingUp, Clock, Gavel, Scale, Trash2, FileUp, Sparkles, Send, ShieldCheck, ArrowLeft, ChevronRight, Search,
  Copy, Check, Download
} from 'lucide-react';
import { apiService, type Case, type CaseAnalysisResult, type DashboardMetrics } from '../services/api';
import CaseForm from '../components/CaseForm';
import CaseAnalysisReport from '../components/CaseAnalysisReport';

const renderMarkdown = (text: string) => {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    let trimmed = line.trim();
    if (!trimmed) return <div key={lineIdx} style={{ height: '0.5rem' }} />;
    
    const isBullet = trimmed.startsWith('*') || trimmed.startsWith('-');
    if (isBullet) {
      trimmed = trimmed.replace(/^[\*\-]\s*/, '');
    }

    const parts = [];
    let currentIdx = 0;
    const regex = /\*\*(.*?)\*\*/g;
    let match;

    while ((match = regex.exec(trimmed)) !== null) {
      if (match.index > currentIdx) {
        parts.push(trimmed.substring(currentIdx, match.index));
      }
      parts.push(
        <strong key={match.index} style={{ color: 'var(--color-gold)', fontWeight: 700 }}>
          {match[1]}
        </strong>
      );
      currentIdx = regex.lastIndex;
    }

    if (currentIdx < trimmed.length) {
      parts.push(trimmed.substring(currentIdx));
    }

    if (isBullet) {
      return (
        <div key={lineIdx} style={{ display: 'flex', gap: '0.6rem', marginLeft: '0.8rem', marginBottom: '0.4rem', alignItems: 'flex-start' }}>
          <span style={{ color: 'var(--color-gold)', marginTop: '0.1rem' }}>•</span>
          <div style={{ flex: 1 }}>{parts}</div>
        </div>
      );
    }

    return (
      <p key={lineIdx} style={{ margin: '0 0 0.6rem 0', lineHeight: 1.6 }}>
        {parts}
      </p>
    );
  });
};

const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [cases, setCases] = useState<Case[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    total_records: 0,
    bail_success_prob: "N/A",
    trial_duration: "N/A",
    relevant_precedents: 0
  });
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [prefilledFacts, setPrefilledFacts] = useState('');
  const [analysisResult, setAnalysisResult] = useState<CaseAnalysisResult | null>(null);

  // Evidence & OCR state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [extractedOcrText, setExtractedOcrText] = useState('');
  const [extractedOcrUrl, setExtractedOcrUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Petition Drafter State
  const [draftCaseId, setDraftCaseId] = useState('');
  const [petitionType, setPetitionType] = useState('Bail Application (Sec 439 CrPC / Sec 482 BNSS)');
  const [draftText, setDraftText] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Chat State
  const [selectedChatCaseId, setSelectedChatCaseId] = useState('');
  const [chatSessions, setChatSessions] = useState<Record<string, Array<{ id: string; name: string; messages: Array<{ role: 'user' | 'model'; content: string }> }>>>(() => {
    const saved = localStorage.getItem('nyay_sankalp_chat_sessions');
    if (saved) return JSON.parse(saved);
    
    // Upgrade legacy chat history format
    const legacy = localStorage.getItem('nyay_sankalp_chat_histories');
    if (legacy) {
      try {
        const parsedLegacy = JSON.parse(legacy);
        const upgraded: Record<string, any> = {};
        Object.keys(parsedLegacy).forEach(caseId => {
          upgraded[caseId] = [
            {
              id: 'legacy-' + Date.now(),
              name: 'Previous Chat Session',
              messages: parsedLegacy[caseId]
            }
          ];
        });
        return upgraded;
      } catch (e) {
        return {};
      }
    }
    return {};
  });
  const [activeSessionId, setActiveSessionId] = useState<Record<string, string>>({});
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'model'; content: string }>>([
    { role: 'model', content: 'Hello! I am your Nyay Sankalp legal strategy assistant. Select an active case from the sidebar, and ask me anything about legal codes, argument strategies, or bail drafting.' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem('nyay_sankalp_chat_sessions', JSON.stringify(chatSessions));
  }, [chatSessions]);

  // Outcome Predictor State (Sliders)
  const [severity, setSeverity] = useState(50); // 0 to 100
  const [firstOffense, setFirstOffense] = useState(true);
  const [cooperation, setCooperation] = useState('medium'); // low, medium, high
  const [evidenceStrength, setEvidenceStrength] = useState('circumstantial'); // weak, circumstantial, strong
  const [advocateExperience, setAdvocateExperience] = useState('experienced'); // novice, experienced, elite

  // Settings State
  const [advName, setAdvName] = useState('Adv. Rajesh Sharma');
  const [firmName, setFirmName] = useState('Sharma & Associates Legal LLP');
  const [barAssociation, setBarAssociation] = useState('Supreme Court of India / Delhi High Court');
  const [darkMode, setDarkMode] = useState(true); // Default to Dark theme for luxury feel

  const fetchDashboardData = async () => {
    try {
      const [casesData, metricsData] = await Promise.all([
        apiService.getCases(),
        apiService.getMetrics()
      ]);
      setCases(casesData);
      setMetrics(metricsData);
    } catch (error) {
      console.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = apiService.getCurrentUser();
    if (!user || !user.token) {
      apiService.logout();
      window.location.href = '/';
      return;
    }
    setAdvName(user.fullName);
    setFirmName(user.firmName);
    fetchDashboardData();
  }, []);

  // Update theme dynamically
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.style.setProperty('--color-bg', '#08090C');
      root.style.setProperty('--color-primary', '#0F1015');
      root.style.setProperty('--color-primary-light', '#16181F');
      root.style.setProperty('--color-text', '#F8FAFC');
      root.style.setProperty('--color-text-muted', '#94A3B8');
      root.style.setProperty('--glass-bg', 'rgba(15, 16, 21, 0.7)');
      root.style.setProperty('--glass-border', 'rgba(255, 255, 255, 0.04)');
      root.style.setProperty('--glass-shadow', '0 20px 50px rgba(0, 0, 0, 0.85)');
      root.style.setProperty('--logo-color', '#B0B5C0');
    } else {
      root.style.setProperty('--color-bg', '#F4F6FC');
      root.style.setProperty('--color-primary', '#FFFFFF');
      root.style.setProperty('--color-primary-light', '#F8FAFC');
      root.style.setProperty('--color-text', '#0F172A');
      root.style.setProperty('--color-text-muted', '#64748B');
      root.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.75)');
      root.style.setProperty('--glass-border', 'rgba(15, 23, 42, 0.06)');
      root.style.setProperty('--glass-shadow', '0 20px 40px rgba(15, 23, 42, 0.05)');
      root.style.setProperty('--logo-color', '#334155');
    }
  }, [darkMode]);

  const handleAnalysisSuccess = (result: CaseAnalysisResult) => {
    setIsFormOpen(false);
    setAnalysisResult(result);
    fetchDashboardData();
    setActiveTab('Overview'); // View the report
  };

  const handleViewAnalysis = async (caseId: string) => {
    setLoading(true);
    try {
      const result = await apiService.getCaseAnalysis(caseId);
      setAnalysisResult(result);
    } catch (error) {
      alert("AI report is generating or not found for this case. Try analyzing it again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCase = async (caseId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this case and its analysis?")) {
      try {
        await apiService.deleteCase(caseId);
        fetchDashboardData();
        if (selectedChatCaseId === caseId) {
          setSelectedChatCaseId('');
          setChatMessages([{ role: 'model', content: 'Hello! Selected case was deleted. Please choose another case.' }]);
        }
      } catch (error) {
        alert("Failed to delete case.");
      }
    }
  };

  // Petition Drafter handlers
  const handleGenerateDraft = async () => {
    if (!draftCaseId) return;
    setDraftLoading(true);
    try {
      const res = await apiService.draftPetition(draftCaseId, petitionType);
      setDraftText(res.draft);
    } catch (error: any) {
      alert(error.message || "Failed to generate draft. Please try again.");
    } finally {
      setDraftLoading(false);
    }
  };

  const handleCopyDraft = () => {
    navigator.clipboard.writeText(draftText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };



  const handleDownloadPdf = () => {
    const runPdfGeneration = () => {
      try {
        const { jsPDF } = (window as any).jspdf;
        const doc = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4"
        });
        
        const selectedCase = cases.find(c => c.id === draftCaseId);
        const caseTitleStr = selectedCase ? selectedCase.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() : 'petition';
        const typeStr = petitionType.split('(')[0].trim().replace(/[^a-z0-9]/gi, '_').toLowerCase();

        doc.setFont("times", "normal");
        doc.setFontSize(12);

        // Split text to fit page width (210mm - 30mm margins)
        const splitText = doc.splitTextToSize(draftText, 180);
        
        let y = 25;
        const pageHeight = 297;
        const margin = 20;
        const maxLineHeight = pageHeight - margin;

        for (let i = 0; i < splitText.length; i++) {
          if (y > maxLineHeight) {
            doc.addPage();
            y = 25;
          }
          doc.text(splitText[i], 15, y);
          y += 7.5;
        }

        doc.save(`${caseTitleStr}_${typeStr}_draft.pdf`);
      } catch (err) {
        console.error("PDF generation failed, falling back to print", err);
        handlePrintFallback();
      }
    };

    const handlePrintFallback = () => {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert("Please allow popups to save the PDF via printing.");
        return;
      }
      const selectedCase = cases.find(c => c.id === draftCaseId);
      const caseTitle = selectedCase ? selectedCase.title : 'Legal Petition';

      printWindow.document.write(`
        <html>
          <head>
            <title>${caseTitle} - Petition Draft</title>
            <style>
              body {
                font-family: 'Times New Roman', Times, serif;
                padding: 2.5cm 2cm 2.5cm 2.5cm;
                line-height: 1.8;
                font-size: 12pt;
                color: #000000;
                background-color: #ffffff;
                white-space: pre-wrap;
              }
              @media print {
                body { padding: 0; }
                @page { size: A4; margin: 2.5cm 2cm 2.5cm 2.5cm; }
              }
            </style>
          </head>
          <body>${draftText}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    };

    if ((window as any).jspdf) {
      runPdfGeneration();
    } else {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      script.onload = () => {
        runPdfGeneration();
      };
      script.onerror = () => {
        handlePrintFallback();
      };
      document.body.appendChild(script);
    }
  };

  // OCR Document trigger
  const handleOcrSubmit = async () => {
    if (!selectedFile) return;
    setOcrLoading(true);
    try {
      const res = await apiService.analyzeDocument(selectedFile);
      setExtractedOcrText(res.text);
      setExtractedOcrUrl(res.file_url || '');
    } catch (error) {
      alert("Failed to parse document. Please ensure Flask server is running and file type is correct.");
    } finally {
      setOcrLoading(false);
    }
  };

  const handleDownloadSummary = () => {
    if (!extractedOcrText) return;

    const runPdfGeneration = () => {
      try {
        const { jsPDF } = (window as any).jspdf;
        const doc = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4"
        });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text("Parsed Evidence Summary", 15, 20);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);

        // Split text to fit page width (210mm - 30mm margins)
        const splitText = doc.splitTextToSize(extractedOcrText, 180);
        
        let y = 30;
        const pageHeight = 297;
        const margin = 20;
        const maxLineHeight = pageHeight - margin;

        for (let i = 0; i < splitText.length; i++) {
          if (y > maxLineHeight) {
            doc.addPage();
            y = 20;
          }
          doc.text(splitText[i], 15, y);
          y += 6.5;
        }

        doc.save("parsed_evidence_summary.pdf");
      } catch (err) {
        console.error("PDF generation failed, falling back to text download", err);
        // Fallback to text file download
        const element = document.createElement("a");
        const file = new Blob([extractedOcrText], { type: 'text/plain;charset=utf-8' });
        element.href = URL.createObjectURL(file);
        element.download = "parsed_evidence_summary.txt";
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
      }
    };

    if ((window as any).jspdf) {
      runPdfGeneration();
    } else {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      script.onload = () => {
        runPdfGeneration();
      };
      script.onerror = () => {
        // Fallback to text file download
        const element = document.createElement("a");
        const file = new Blob([extractedOcrText], { type: 'text/plain;charset=utf-8' });
        element.href = URL.createObjectURL(file);
        element.download = "parsed_evidence_summary.txt";
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
      };
      document.body.appendChild(script);
    }
  };

  const handleStartNewChat = (caseId: string) => {
    const caseObj = cases.find(c => c.id === caseId);
    const caseSessions = chatSessions[caseId] || [];
    const newSessionNumber = caseSessions.length + 1;
    const newSession = {
      id: 'session-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      name: `Chat Session ${newSessionNumber}`,
      messages: [
        { role: 'model' as const, content: `Hello! I have loaded the case brief for '${caseObj?.title || 'this case'}'. Ask me any questions regarding defense arguments, statutory citations under IPC, or bail draft guidelines.` }
      ]
    };
    
    const updatedSessions = [...caseSessions, newSession];
    setChatSessions(prev => ({ ...prev, [caseId]: updatedSessions }));
    setActiveSessionId(prev => ({ ...prev, [caseId]: newSession.id }));
    setChatMessages(newSession.messages);
  };

  const handleSwitchSession = (caseId: string, sessionId: string) => {
    const caseSessions = chatSessions[caseId] || [];
    const targetSession = caseSessions.find(s => s.id === sessionId);
    if (targetSession) {
      setActiveSessionId(prev => ({ ...prev, [caseId]: sessionId }));
      setChatMessages(targetSession.messages);
    }
  };

  const handleDeleteSession = (caseId: string, sessionId: string) => {
    if (!window.confirm("Are you sure you want to delete this chat session?")) return;
    
    const caseSessions = chatSessions[caseId] || [];
    const updatedSessions = caseSessions.filter(s => s.id !== sessionId);
    
    setChatSessions(prev => ({ ...prev, [caseId]: updatedSessions }));
    
    if (activeSessionId[caseId] === sessionId && updatedSessions.length > 0) {
      const nextActive = updatedSessions[0];
      setActiveSessionId(prev => ({ ...prev, [caseId]: nextActive.id }));
      setChatMessages(nextActive.messages);
    }
  };

  // Chat send trigger
  const handleChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedChatCaseId) return;

    const userMessage = chatInput;
    setChatInput('');
    const updatedMessages = [...chatMessages, { role: 'user' as const, content: userMessage }];
    setChatMessages(updatedMessages);

    const currentSessionId = activeSessionId[selectedChatCaseId];
    setChatSessions(prev => {
      const caseSessions = prev[selectedChatCaseId] || [];
      const updatedSessions = caseSessions.map(s => {
        if (s.id === currentSessionId) {
          let newName = s.name;
          if (s.name.startsWith('Chat Session')) {
            newName = userMessage.length > 25 ? userMessage.substring(0, 25) + '...' : userMessage;
          }
          return { ...s, name: newName, messages: updatedMessages };
        }
        return s;
      });
      return { ...prev, [selectedChatCaseId]: updatedSessions };
    });

    setChatLoading(true);

    try {
      const chatHistory = updatedMessages.slice(-8); // send last 8 messages for context
      const res = await apiService.sendChatMessage(selectedChatCaseId, chatHistory);
      const finalMessages = [...updatedMessages, { role: 'model' as const, content: res.reply }];
      setChatMessages(finalMessages);
      
      setChatSessions(prev => {
        const caseSessions = prev[selectedChatCaseId] || [];
        const updatedSessions = caseSessions.map(s => {
          if (s.id === currentSessionId) {
            return { ...s, messages: finalMessages };
          }
          return s;
        });
        return { ...prev, [selectedChatCaseId]: updatedSessions };
      });
    } catch (error) {
      const errorMessages = [...updatedMessages, { role: 'model' as const, content: 'Failed to communicate with legal engine. Please try again.' }];
      setChatMessages(errorMessages);
      
      setChatSessions(prev => {
        const caseSessions = prev[selectedChatCaseId] || [];
        const updatedSessions = caseSessions.map(s => {
          if (s.id === currentSessionId) {
            return { ...s, messages: errorMessages };
          }
          return s;
        });
        return { ...prev, [selectedChatCaseId]: updatedSessions };
      });
    } finally {
      setChatLoading(false);
    }
  };

  // Simple formula for legal outcome prediction slider interface
  const calculateWinProbability = () => {
    let base = 50;
    base -= (severity - 50) * 0.4;
    if (firstOffense) base += 15;
    else base -= 10;
    if (cooperation === 'high') base += 10;
    else if (cooperation === 'low') base -= 10;
    if (evidenceStrength === 'strong') base += 20;
    else if (evidenceStrength === 'weak') base -= 15;
    if (advocateExperience === 'elite') base += 15;
    else if (advocateExperience === 'novice') base -= 10;
    return Math.max(5, Math.min(95, Math.round(base)));
  };

  const getPredictorAnalysis = (prob: number) => {
    if (prob > 75) return { text: "High probability of favorable acquittal or summary dismissal. Precedents indicate strong defence holds under section parameters.", color: '#10B981' };
    if (prob > 50) return { text: "Moderate chance of success. Strategy should highlight procedural delays and focus on mitigating arguments to seek compoundable settlement.", color: '#F59E0B' };
    return { text: "Low success rate predicted. Highly advise seeking an early bail application, coordinating a plea deal, or looking for procedural errors in FIR lodging.", color: '#EF4444' };
  };

  const renderMainContent = () => {
    if (analysisResult) {
      return (
        <CaseAnalysisReport 
          result={analysisResult} 
          onBack={() => setAnalysisResult(null)} 
          onDraftPetition={(caseId) => {
            setAnalysisResult(null);
            setDraftCaseId(caseId);
            setDraftText('');
            setActiveTab('Petition Drafter');
          }}
        />
      );
    }

    const filteredCases = cases.filter(c => {
      const query = searchQuery.toLowerCase().trim();
      if (!query) return true;
      const titleMatch = (c.title || '').toLowerCase().includes(query);
      const idMatch = (c.id || '').toLowerCase().includes(query) || `#ns-d${(c.id || '').substring(0,4)}`.toLowerCase().includes(query) || `#ns-${(c.id || '').substring(0,4)}`.toLowerCase().includes(query);
      const descMatch = (c.description || '').toLowerCase().includes(query);
      const typeMatch = (c.case_type || '').toLowerCase().includes(query);
      return titleMatch || idMatch || descMatch || typeMatch;
    });

    switch (activeTab) {
      case 'My Cases':
        return (
          <div className="animate-fade-in">
            <button 
              onClick={() => setActiveTab('Overview')} 
              className="btn-secondary" 
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', padding: '0.5rem 1.1rem', fontSize: '0.85rem', borderRadius: '10px' }}
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
              <div>
                <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-text)' }}>My Cases</h1>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', marginTop: '0.2rem' }}>Manage client briefs and explore AI strategy documents.</p>
              </div>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div style={{ position: 'relative', width: '280px' }}>
                  <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', opacity: 0.7 }} />
                  <input 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search cases by title, facts, ID..."
                    className="glass-input"
                    style={{ paddingLeft: '2.8rem', paddingTop: '0.6rem', paddingBottom: '0.6rem', borderRadius: '12px', fontSize: '0.9rem' }}
                  />
                </div>
                <button onClick={() => setIsFormOpen(true)} className="btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.8rem 1.6rem', borderRadius: '14px', flexShrink: 0 }}>
                  <Plus size={18} /> New Case Input
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '2rem' }}>
              {filteredCases.length > 0 ? filteredCases.map((c) => (
                <div key={c.id} className="premium-card card-gold-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '250px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span style={{ 
                          padding: '0.35rem 0.8rem', borderRadius: '50px', fontSize: '0.75rem', fontWeight: 700,
                          background: 'rgba(212,175,55,0.08)', color: 'var(--color-gold)', border: '1px solid rgba(212,175,55,0.15)'
                        }}>
                          {c.case_type}
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>
                          #NS-D{(c.id || '').substring(0, 4).toUpperCase()}
                        </span>
                      </div>
                      <button onClick={(e) => handleDeleteCase(c.id, e)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-danger)', opacity: 0.7, padding: '4px', transition: 'opacity 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.opacity = '1'} onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'} title="Delete case">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.6rem', color: 'var(--color-text)' }}>{c.title}</h3>
                    <p style={{ 
                      color: 'var(--color-text-muted)', fontSize: '0.9rem', 
                      display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis',
                      lineHeight: 1.5, marginBottom: '1.5rem'
                    }}>
                      {c.description || "No facts uploaded."}
                    </p>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1.2rem', marginTop: 'auto' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      {new Date(c.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    {c.status === "Analyzed" ? (
                      <button onClick={() => handleViewAnalysis(c.id)} className="btn-primary" style={{ padding: '0.5rem 1.2rem', fontSize: '0.85rem', borderRadius: '10px' }}>
                        View Strategy
                      </button>
                    ) : (
                      <span style={{ 
                        padding: '0.4rem 1rem', borderRadius: '50px', fontSize: '0.75rem', fontWeight: 700,
                        background: 'rgba(245, 158, 11, 0.1)', color: 'var(--color-warning)', border: '1px solid rgba(245,158,11,0.2)'
                      }}>
                        Analyzing...
                      </span>
                    )}
                  </div>
                </div>
              )) : (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '6rem 0', color: 'var(--color-text-muted)' }}>
                  <Scale size={56} style={{ opacity: 0.25, marginBottom: '1.5rem' }} />
                  <p style={{ fontSize: '1.1rem' }}>No case briefs match your search query.</p>
                </div>
              )}
            </div>
          </div>
        );

      case 'Evidence & OCR':
        return (
          <div className="animate-fade-in" style={{ maxWidth: '850px', margin: '0 auto' }}>
            <button 
              onClick={() => setActiveTab('Overview')} 
              className="btn-secondary" 
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', padding: '0.5rem 1.1rem', fontSize: '0.85rem', borderRadius: '10px' }}
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-text)' }}>Evidence Parser & OCR</h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', marginTop: '0.2rem', marginBottom: '3rem' }}>Upload legal petitions, FIR transcripts, or contract scans to parse and extract key arguments using Gemini.</p>

            <div className="premium-card" style={{ marginBottom: '2.5rem' }}>
              <div style={{
                border: '2px dashed rgba(212,175,55,0.25)', borderRadius: '20px', padding: '3.5rem', textAlign: 'center', cursor: 'pointer', background: 'rgba(255,255,255,0.01)', transition: 'border-color 0.3s'
              }}
              onClick={() => document.getElementById('ocr-file-upload')?.click()}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--color-gold)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'rgba(212,175,55,0.25)'}
              >
                <input 
                  id="ocr-file-upload" type="file" accept=".pdf,.txt,.png,.jpg,.jpeg" style={{ display: 'none' }}
                  onChange={(e) => e.target.files && setSelectedFile(e.target.files[0])}
                />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '60px', height: '60px', background: 'rgba(212,175,55,0.08)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-gold)', border: '1px solid rgba(212,175,55,0.2)', marginBottom: '0.5rem' }}>
                    <FileUp size={28} />
                  </div>
                  {selectedFile ? (
                    <>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)' }}>{selectedFile.name}</h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{(selectedFile.size / 1024).toFixed(1)} KB • Ready to extract facts</p>
                    </>
                  ) : (
                    <>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--color-text)' }}>Select Brief or Evidence File</h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Supports PDFs, scans (PNG/JPG), and TXT files</p>
                    </>
                  )}
                </div>
              </div>

              {selectedFile && (
                <button onClick={handleOcrSubmit} disabled={ocrLoading} className="btn-gold" style={{ width: '100%', padding: '1.1rem', marginTop: '2rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.6rem', borderRadius: '14px' }}>
                  {ocrLoading ? (
                    <>
                      <div className="spinner" style={{ width: '18px', height: '18px', border: '2px solid rgba(0,0,0,0.2)', borderTopColor: '#000', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
                      Extracting facts and formatting transcript...
                    </>
                  ) : (
                    <><Sparkles size={18} /> Parse Document with AI</>
                  )}
                </button>
              )}
            </div>

            {extractedOcrText && (
              <div className="premium-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-text)' }}>Parsed Evidence Summary</h3>
                  <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                    <button 
                      onClick={handleDownloadSummary} 
                      className="btn-secondary" 
                      style={{ padding: '0.5rem 1.2rem', fontSize: '0.85rem', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
                    >
                      <Download size={14} /> Download Summary
                    </button>
                    <button onClick={() => {
                      setPrefilledFacts(extractedOcrText);
                      setIsFormOpen(true);
                    }} className="btn-gold" style={{ padding: '0.5rem 1.2rem', fontSize: '0.85rem', borderRadius: '10px' }}>
                      <Sparkles size={14} /> Create Case brief
                    </button>
                  </div>
                </div>
                <div style={{ 
                  background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '16px', maxHeight: '420px', overflowY: 'auto',
                  fontFamily: 'monospace', fontSize: '0.9rem', whiteSpace: 'pre-wrap', lineHeight: 1.6, border: '1px solid rgba(255,255,255,0.04)', color: '#CBD5E1'
                }}>
                  {extractedOcrText}
                </div>
              </div>
            )}
          </div>
        );

      case 'Strategy Assistant':
        const analyzedCases = cases.filter(c => c.status === "Analyzed");

        return (
          <div className="animate-fade-in" style={{ height: 'calc(100vh - 170px)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '1rem' }}>
              <button 
                onClick={() => setActiveTab('Overview')} 
                className="btn-secondary" 
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.8rem', padding: '0.5rem 1.1rem', fontSize: '0.85rem', borderRadius: '10px' }}
              >
                <ArrowLeft size={14} /> Back to Dashboard
              </button>
              <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--color-text)' }}>Neural Strategy Assistant</h1>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem', marginTop: '0.1rem' }}>Engage with our legal model initialized with the exact facts of your briefs.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '2rem', flex: 1, minHeight: 0, alignItems: 'stretch' }}>
              {/* Sidebar: Case selector */}
              <div className="premium-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', padding: '1.5rem 1.2rem', height: '100%', boxSizing: 'border-box', overflow: 'hidden' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--color-gold)', margin: 0 }}>Select Active Brief</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '160px', overflowY: 'auto', paddingRight: '4px' }}>
                  {analyzedCases.map(c => (
                    <button 
                      key={c.id} 
                      onClick={() => {
                        setSelectedChatCaseId(c.id);
                        const caseSessions = chatSessions[c.id] || [];
                        const currentActiveId = activeSessionId[c.id];
                        
                        if (caseSessions.length === 0) {
                          const newSession = {
                            id: 'session-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                            name: 'Chat Session 1',
                            messages: [
                              { role: 'model' as const, content: `Hello! I have loaded the case brief for '${c.title}'. Ask me any questions regarding defense arguments, statutory citations under IPC, or bail draft guidelines.` }
                            ]
                          };
                          setChatSessions(prev => ({ ...prev, [c.id]: [newSession] }));
                          setActiveSessionId(prev => ({ ...prev, [c.id]: newSession.id }));
                          setChatMessages(newSession.messages);
                        } else {
                          const activeSession = caseSessions.find(s => s.id === currentActiveId) || caseSessions[0];
                          if (activeSession) {
                            setActiveSessionId(prev => ({ ...prev, [c.id]: activeSession.id }));
                            setChatMessages(activeSession.messages);
                          }
                        }
                      }}
                      style={{
                        padding: '1rem', borderRadius: '14px', border: '1px solid',
                        borderColor: selectedChatCaseId === c.id ? 'var(--color-accent)' : 'rgba(255,255,255,0.06)',
                        background: selectedChatCaseId === c.id ? 'var(--color-accent-glow)' : 'rgba(255,255,255,0.02)',
                        textAlign: 'left', cursor: 'pointer', transition: 'all 0.2s',
                        color: selectedChatCaseId === c.id ? '#fff' : 'var(--color-text-muted)',
                        fontWeight: selectedChatCaseId === c.id ? 700 : 500
                      }}
                      onMouseEnter={(e) => { if(selectedChatCaseId !== c.id) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; }}
                      onMouseLeave={(e) => { if(selectedChatCaseId !== c.id) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; }}
                    >
                      <div style={{ fontSize: '0.9rem', marginBottom: '0.3rem', color: selectedChatCaseId === c.id ? '#fff' : 'var(--color-text)' }}>{c.title}</div>
                      <span style={{ fontSize: '0.75rem', opacity: 0.75 }}>{c.case_type}</span>
                    </button>
                  ))}
                  {analyzedCases.length === 0 && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                      No analyzed portfolios. Please analyze a portfolio first.
                    </p>
                  )}
                </div>

                {selectedChatCaseId && (
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, gap: '0.6rem' }}>
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', margin: '0.4rem 0' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--color-gold)' }}>Saved Chats</span>
                      <button 
                        onClick={() => handleStartNewChat(selectedChatCaseId)}
                        style={{ background: 'rgba(212,163,89,0.1)', color: 'var(--color-gold)', border: '1px solid rgba(212,163,89,0.2)', padding: '0.3rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}
                      >
                        + New
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
                      {(chatSessions[selectedChatCaseId] || []).map(session => (
                        <div
                          key={session.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.4rem',
                            padding: '0.6rem 0.8rem',
                            borderRadius: '10px',
                            border: '1px solid',
                            borderColor: activeSessionId[selectedChatCaseId] === session.id ? 'var(--color-accent)' : 'rgba(255,255,255,0.04)',
                            background: activeSessionId[selectedChatCaseId] === session.id ? 'var(--color-accent-glow)' : 'rgba(255,255,255,0.01)',
                            transition: 'all 0.2s'
                          }}
                        >
                          <button
                            onClick={() => handleSwitchSession(selectedChatCaseId, session.id)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: activeSessionId[selectedChatCaseId] === session.id ? '#fff' : 'var(--color-text-muted)',
                              fontSize: '0.8rem',
                              textAlign: 'left',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              flex: 1,
                              padding: 0
                            }}
                          >
                            <MessageSquare size={12} style={{ flexShrink: 0, color: 'var(--color-gold)' }} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{session.name}</span>
                          </button>
                          
                          {(chatSessions[selectedChatCaseId] || []).length > 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSession(selectedChatCaseId, session.id);
                              }}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'rgba(255,255,255,0.3)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '0.2rem',
                                borderRadius: '4px',
                                transition: 'all 0.2s'
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.color = '#EF4444'; e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.3)'; e.currentTarget.style.background = 'transparent'; }}
                              title="Delete Chat Session"
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Thread */}
              <div className="premium-card" style={{ display: 'flex', flexDirection: 'column', minHeight: 0, padding: 0, height: '100%', boxSizing: 'border-box', overflow: 'hidden' }}>
                {/* Chat header */}
                <div style={{ padding: '1.2rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.01)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.8rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: selectedChatCaseId ? 'var(--color-success)' : 'var(--color-text-muted)' }}></div>
                    <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-text)' }}>
                      {selectedChatCaseId ? `AI Strategy Link: Active` : 'Strategy Link: Offline (Select Brief)'}
                    </span>
                  </div>
                  {selectedChatCaseId && (
                    <button
                      onClick={() => {
                        if (window.confirm("Are you sure you want to clear this chat session's history?")) {
                          const activeCase = cases.find(c => c.id === selectedChatCaseId);
                          const resetMsg = [
                            { role: 'model' as const, content: `Hello! I have loaded the case brief for '${activeCase?.title || 'this case'}'. Ask me any questions regarding defense arguments, statutory citations under IPC, or bail draft guidelines.` }
                          ];
                          setChatMessages(resetMsg);
                          
                          const currentSessionId = activeSessionId[selectedChatCaseId];
                          setChatSessions(prev => {
                            const caseSessions = prev[selectedChatCaseId] || [];
                            const updatedSessions = caseSessions.map(s => {
                              if (s.id === currentSessionId) {
                                return { ...s, name: `Chat Session 1`, messages: resetMsg };
                              }
                              return s;
                            });
                            return { ...prev, [selectedChatCaseId]: updatedSessions };
                          });
                        }
                      }}
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.4rem', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#EF4444', background: 'transparent', cursor: 'pointer', transition: 'all 0.2s' }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      <Trash2 size={12} /> Clear Chat
                    </button>
                  )}
                </div>
                
                {/* Chat window */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                  {chatMessages.map((m, idx) => (
                    <div 
                      key={idx} 
                      style={{ 
                        alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                        background: m.role === 'user' ? 'var(--grad-ai)' : 'rgba(255,255,255,0.03)',
                        color: 'white',
                        padding: '1.1rem 1.5rem',
                        borderRadius: m.role === 'user' ? '22px 22px 4px 22px' : '22px 22px 22px 4px',
                        maxWidth: '75%',
                        border: m.role === 'user' ? 'none' : '1px solid rgba(255,255,255,0.04)',
                        lineHeight: 1.6,
                        fontSize: '0.95rem',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
                        whiteSpace: 'pre-wrap'
                      }}
                    >
                      {renderMarkdown(m.content)}
                    </div>
                  ))}
                  {chatLoading && (
                    <div style={{ alignSelf: 'flex-start', background: 'rgba(255,255,255,0.03)', padding: '1.1rem 1.5rem', borderRadius: '22px 22px 22px 4px', color: 'var(--color-text-muted)', border: '1px solid rgba(255,255,255,0.04)', display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <div className="spinner" style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.2)', borderTopColor: 'var(--color-accent-light)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
                      Formulating response...
                    </div>
                  )}
                </div>

                {/* Chat input form */}
                <form onSubmit={handleChatSend} style={{ display: 'flex', gap: '1rem', padding: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.01)' }}>
                  <input 
                    type="text" 
                    value={chatInput} 
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={!selectedChatCaseId || chatLoading}
                    placeholder={selectedChatCaseId ? "Ask a legal strategy or draft command..." : "Please select a brief folder on the left sidebar..."}
                    className="glass-input"
                    style={{ borderRadius: '14px' }}
                  />
                  <button type="submit" disabled={!selectedChatCaseId || chatLoading || !chatInput.trim()} className="btn-primary" style={{ width: '54px', height: '54px', borderRadius: '14px', padding: 0, justifyContent: 'center', flexShrink: 0 }}>
                    <Send size={18} />
                  </button>
                </form>
              </div>
            </div>
          </div>
        );

      case 'Petition Drafter':
        const draftCases = cases.filter(c => c.status === "Analyzed");

        return (
          <div className="animate-fade-in" style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <button 
              onClick={() => setActiveTab('Overview')} 
              className="btn-secondary" 
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', padding: '0.5rem 1.1rem', fontSize: '0.85rem', borderRadius: '10px' }}
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-text)' }}>AI Petition Drafter</h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', marginTop: '0.2rem', marginBottom: '2.5rem' }}>Draft standard, professional Indian Court petitions (Bail, Writs, Legal Notices) custom-fit to your case files.</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '2.5rem', alignItems: 'stretch' }}>
              {/* Controls Panel */}
              <div className="premium-card" style={{ padding: '2rem', background: 'var(--glass-bg)', display: 'flex', flexDirection: 'column', gap: '1.5rem', height: 'fit-content' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.6rem', fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-text)' }}>Select Brief Portfolio</label>
                  <select 
                    value={draftCaseId}
                    onChange={(e) => {
                      setDraftCaseId(e.target.value);
                      setDraftText('');
                    }}
                    className="glass-input"
                    style={{ background: 'var(--color-primary-light)', padding: '0.8rem 1rem', borderRadius: '10px', fontSize: '0.95rem' }}
                  >
                    <option value="">-- Choose Analyzed Case --</option>
                    {draftCases.map(c => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.6rem', fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-text)' }}>Select Petition Template</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {[
                      'Bail Application (Sec 439 CrPC / Sec 482 BNSS)',
                      'Writ Petition (Article 226/32)',
                      'Written Statement / Counter Reply',
                      'Legal Notice for Breach of Contract',
                      'Application for Condonation of Delay'
                    ].map(type => (
                      <button
                        key={type}
                        onClick={() => {
                          setPetitionType(type);
                          setDraftText('');
                        }}
                        style={{
                          padding: '0.9rem 1.1rem', borderRadius: '12px', border: '1px solid',
                          borderColor: petitionType === type ? 'var(--color-accent)' : 'var(--glass-border)',
                          background: petitionType === type ? 'var(--color-accent-glow)' : 'rgba(255,255,255,0.01)',
                          color: petitionType === type ? 'var(--color-text)' : 'var(--color-text-muted)',
                          textAlign: 'left', cursor: 'pointer', transition: 'all 0.2s', fontSize: '0.88rem', fontWeight: 600
                        }}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleGenerateDraft}
                  disabled={!draftCaseId || draftLoading}
                  className="btn-gold"
                  style={{ width: '100%', padding: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.6rem', borderRadius: '12px', marginTop: '1rem' }}
                >
                  {draftLoading ? (
                    <>
                      <div className="spinner" style={{ width: '16px', height: '16px', border: '2px solid rgba(0,0,0,0.2)', borderTopColor: '#000', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
                      Drafting with legal model...
                    </>
                  ) : (
                    <><Sparkles size={16} /> Draft Legal Petition</>
                  )}
                </button>
              </div>

              {/* Preview Panel */}
              <div className="premium-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', minHeight: '500px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>Petition Document Draft</h3>
                  {draftText && (
                    <div style={{ display: 'flex', gap: '0.8rem' }}>
                      <button 
                        onClick={handleCopyDraft} 
                        className="btn-secondary" 
                        style={{ padding: '0.4rem 0.9rem', fontSize: '0.8rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                      >
                        {copied ? <Check size={14} color="var(--color-success)" /> : <Copy size={14} />} 
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                      <button 
                        onClick={handleDownloadPdf} 
                        className="btn-secondary" 
                        style={{ padding: '0.4rem 0.9rem', fontSize: '0.8rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                      >
                        <Download size={14} /> Download PDF
                      </button>
                    </div>
                  )}
                </div>

                {draftText ? (
                  <textarea
                    readOnly
                    value={draftText}
                    style={{
                      flex: 1,
                      background: 'rgba(0,0,0,0.15)',
                      color: 'var(--color-text)',
                      border: '1px solid var(--glass-border)',
                      borderRadius: '12px',
                      padding: '1.5rem',
                      fontFamily: 'monospace',
                      fontSize: '0.95rem',
                      lineHeight: 1.6,
                      resize: 'none',
                      outline: 'none',
                      whiteSpace: 'pre-wrap'
                    }}
                  />
                ) : (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', textAlign: 'center', gap: '1rem' }}>
                    <FileText size={48} style={{ opacity: 0.15 }} />
                    <p style={{ maxWidth: '320px', fontSize: '0.9rem' }}>Select a brief folder and click &quot;Draft Legal Petition&quot; to formulate the petition text.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 'Outcome Predictor':
        const winProb = calculateWinProbability();
        const winAnalysis = getPredictorAnalysis(winProb);

        // SVG Speedometer parameters
        const radius = 60;
        const strokeWidth = 14;
        const circumference = Math.PI * radius; // Semi-circle circumference
        const strokeDashoffset = circumference - (winProb / 100) * circumference;

        return (
          <div className="animate-fade-in">
            <button 
              onClick={() => setActiveTab('Overview')} 
              className="btn-secondary" 
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', padding: '0.5rem 1.1rem', fontSize: '0.85rem', borderRadius: '10px' }}
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-text)' }}>Outcome Predictor Playground</h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', marginTop: '0.2rem', marginBottom: '3rem' }}>Simulate and predict case probabilities by adjusting variable indicators.</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '3rem' }}>
              {/* Sliders card */}
              <div className="premium-card" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-gold)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>Simulation Parameters</h3>
                
                {/* 1. Offense Severity */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.6rem', fontWeight: 600, fontSize: '0.95rem' }}>
                    <span>Offense Severity Level</span>
                    <span style={{ color: 'var(--color-gold)' }}>{severity}%</span>
                  </div>
                  <input 
                    type="range" min="10" max="90" value={severity} onChange={(e) => setSeverity(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--color-gold)', height: '6px', borderRadius: '3px', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '6px' }}>
                    <span>Minor Bailable Offense</span>
                    <span>Severe / Non-Bailable</span>
                  </div>
                </div>

                {/* 2. First Offense Toggle */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', padding: '1.2rem 1.4rem', borderRadius: '16px' }}>
                  <div>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', color: 'var(--color-text)' }}>First-Time Offender</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>No criminal records or prior FIRs.</span>
                  </div>
                  <input 
                    type="checkbox" checked={firstOffense} onChange={(e) => setFirstOffense(e.target.checked)}
                    style={{ width: '22px', height: '22px', cursor: 'pointer', accentColor: 'var(--color-gold)' }}
                  />
                </div>

                {/* 3. Evidence Strength Select */}
                <div>
                  <label style={{ display: 'block', marginBottom: '0.6rem', fontWeight: 600, fontSize: '0.95rem' }}>Evidence Corroboration</label>
                  <select value={evidenceStrength} onChange={(e) => setEvidenceStrength(e.target.value)}
                    style={{ width: '100%', padding: '0.9rem 1.2rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', outline: 'none', background: 'var(--color-primary-light)', color: 'white', cursor: 'pointer' }}>
                    <option value="weak">Weak / Circumstantial</option>
                    <option value="circumstantial">Circumstantial with some testimony</option>
                    <option value="strong">Direct Evidence (Confessions, CCTV, Medico-legal scans)</option>
                  </select>
                </div>

                {/* 4. Cooperation Select */}
                <div>
                  <label style={{ display: 'block', marginBottom: '0.6rem', fontWeight: 600, fontSize: '0.95rem' }}>Cooperation with Police</label>
                  <select value={cooperation} onChange={(e) => setCooperation(e.target.value)}
                    style={{ width: '100%', padding: '0.9rem 1.2rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', outline: 'none', background: 'var(--color-primary-light)', color: 'white', cursor: 'pointer' }}>
                    <option value="low">Hostile / Non-Cooperative</option>
                    <option value="medium">Standard Cooperation</option>
                    <option value="high">Active Cooperation / Turned Approver</option>
                  </select>
                </div>

                {/* 5. Representation Select */}
                <div>
                  <label style={{ display: 'block', marginBottom: '0.6rem', fontWeight: 600, fontSize: '0.95rem' }}>Legal Representation Quality</label>
                  <select value={advocateExperience} onChange={(e) => setAdvocateExperience(e.target.value)}
                    style={{ width: '100%', padding: '0.9rem 1.2rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', outline: 'none', background: 'var(--color-primary-light)', color: 'white', cursor: 'pointer' }}>
                    <option value="novice">Junior Counsel / Novice</option>
                    <option value="experienced">Experienced Trial Advocate</option>
                    <option value="elite">Elite Firm / Senior Advocate Counsel</option>
                  </select>
                </div>
              </div>

              {/* Gauge and Analysis Result */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <div className="premium-card" style={{ textAlign: 'center', padding: '3.5rem 2rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '2rem' }}>Simulated Probability</h3>
                  
                  {/* SPEEDOMETER GAUGE SVG */}
                  <div style={{ position: 'relative', width: '220px', height: '120px', margin: '0 auto 1.5rem', overflow: 'hidden' }}>
                    <svg width="220" height="120" viewBox="0 0 160 100">
                      <defs>
                        <linearGradient id="gauge-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#EF4444" />
                          <stop offset="50%" stopColor="#F59E0B" />
                          <stop offset="100%" stopColor="#10B981" />
                        </linearGradient>
                      </defs>
                      
                      {/* Grey Track */}
                      <path 
                        d="M20,90 A60,60 0 0,1 140,90" 
                        fill="none" 
                        stroke="rgba(255,255,255,0.06)" 
                        strokeWidth={strokeWidth} 
                        strokeLinecap="round"
                      />
                      
                      {/* Active Progress */}
                      <path 
                        d="M20,90 A60,60 0 0,1 140,90" 
                        fill="none" 
                        stroke="url(#gauge-gradient)" 
                        strokeWidth={strokeWidth} 
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
                      />
                    </svg>
                    
                    {/* Centered Value */}
                    <div style={{ position: 'absolute', bottom: '10px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <span style={{ fontSize: '2.8rem', fontWeight: 800, color: 'var(--color-text)', lineHeight: 1 }}>{winProb}%</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '6px' }}>Acquittal Likelihood</span>
                    </div>
                  </div>

                  <p style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--color-text)', lineHeight: 1.6, marginTop: '1.5rem', padding: '0 1rem' }}>
                    {winAnalysis.text}
                  </p>
                </div>

                <div className="premium-card" style={{ background: 'var(--grad-premium)', border: '1px solid rgba(212,175,55,0.15)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1rem' }}>
                    <ShieldCheck color="var(--color-gold)" size={22} />
                    <h3 style={{ color: 'white', fontSize: '1.15rem', fontWeight: 700 }}>AI Strategic Note</h3>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)', lineHeight: 1.6 }}>
                    Adjusting representation from junior to elite firm improves probability by up to 25%. Providing solid documentation corroborating an alibi shifts courts' initial bail index parameters significantly.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Settings':
        return (
          <div className="animate-fade-in" style={{ maxWidth: '650px' }}>
            <button 
              onClick={() => setActiveTab('Overview')} 
              className="btn-secondary" 
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', padding: '0.5rem 1.1rem', fontSize: '0.85rem', borderRadius: '10px' }}
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-text)' }}>Settings</h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', marginTop: '0.2rem', marginBottom: '3rem' }}>Configure Advocate Profile details and workspace parameters.</p>

            <div className="premium-card">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-gold)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem', marginBottom: '1.8rem' }}>Profile Configuration</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text)' }}>Advocate Name</label>
                  <input 
                    type="text" value={advName} onChange={(e) => setAdvName(e.target.value)}
                    className="glass-input"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text)' }}>Firm / Chamber Name</label>
                  <input 
                    type="text" value={firmName} onChange={(e) => setFirmName(e.target.value)}
                    className="glass-input"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text)' }}>Bar Association / Jurisdiction</label>
                  <input 
                    type="text" value={barAssociation} onChange={(e) => setBarAssociation(e.target.value)}
                    className="glass-input"
                  />
                </div>

                {/* Theme toggle */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', marginTop: '1rem' }}>
                  <div>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', color: 'var(--color-text)' }}>Dark Theme</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Toggle high-end slate-obsidian layout theme</span>
                  </div>
                  <input 
                    type="checkbox" checked={darkMode} onChange={(e) => setDarkMode(e.target.checked)}
                    style={{ width: '40px', height: '20px', cursor: 'pointer', accentColor: 'var(--color-gold)' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <div>
                    <span style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', color: 'var(--color-success)' }}>Gemini AI Engine Status</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Live API key connected via rest transport</span>
                  </div>
                  <span style={{ 
                    background: 'rgba(16, 185, 129, 0.1)', color: 'var(--color-success)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '0.35rem 0.8rem', borderRadius: '50px', fontSize: '0.75rem', fontWeight: 700 
                  }}>
                    ACTIVE
                  </span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Overview':
      default:
        return (
          <div className="animate-fade-in">
            {/* Header */}
            <header style={{ 
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              marginBottom: '3.5rem'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                  <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>Legal Workspace</h1>
                  <span style={{ 
                    background: 'rgba(212,175,55,0.06)', 
                    color: 'var(--color-gold)', 
                    border: '1px solid rgba(212,175,55,0.2)', 
                    padding: '0.25rem 0.6rem', 
                    borderRadius: '6px', 
                    fontSize: '0.7rem', 
                    fontWeight: 700, 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '4px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    height: 'fit-content',
                    marginTop: '6px'
                  }}>
                    <Sparkles size={11} /> AI Engine Active
                  </span>
                </div>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.98rem', marginTop: '0.4rem', fontWeight: 500 }}>
                  Welcome back, <strong style={{ color: 'var(--color-text)' }}>{advName}</strong> • {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                <button 
                  onClick={() => setIsFormOpen(true)}
                  className="btn-gold" 
                  style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.8rem 1.6rem', borderRadius: '14px' }}
                >
                  <Plus size={18} /> New Case Input
                </button>
                <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--color-primary-light)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: 'var(--glass-shadow)' }}>
                  <User size={22} color="var(--color-gold)" />
                </div>
              </div>
            </header>

            {/* Intelligence Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.8rem', marginBottom: '3.5rem' }}>
              <WorkspaceCard 
                label="Active Briefs" 
                value={metrics.total_records.toString()} 
                change="AI database synchronised" 
                icon={<Briefcase size={18} />} 
                accentColor="var(--color-accent-light)" 
                />
              <WorkspaceCard 
                label="Avg. Chamber Success" 
                value={metrics.bail_success_prob} 
                icon={<TrendingUp size={18} />} 
                accentColor="var(--color-gold)" 
                />
              <WorkspaceCard 
                label="Avg. Chamber Trial" 
                value={metrics.trial_duration} 
                icon={<Clock size={18} />} 
                accentColor="var(--color-accent-light)" 
                />
              <WorkspaceCard 
                label="Total Precedents" 
                value={metrics.relevant_precedents.toString()} 
                icon={<Gavel size={18} />} 
                accentColor="var(--color-gold)" 
              />
            </div>

            {/* Secondary Content */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '2.5rem' }}>
              {/* Case Feed */}
              <div className="premium-card" style={{ padding: '2.5rem', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>Recent Case Activities</h3>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flex: 1, maxWidth: '320px' }}>
                    <div style={{ position: 'relative', width: '100%' }}>
                      <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)', opacity: 0.7 }} />
                      <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search cases..."
                        className="glass-input"
                        style={{ paddingLeft: '2.8rem', paddingTop: '0.6rem', paddingBottom: '0.6rem', borderRadius: '12px', fontSize: '0.9rem' }}
                      />
                    </div>
                  </div>
                  <button onClick={() => setActiveTab('My Cases')} style={{ background: 'none', border: 'none', color: 'var(--color-accent-light)', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem', padding: 0 }}>Comprehensive View</button>
                </div>
                
                {loading ? (
                  <p style={{ color: 'var(--color-text-muted)' }}>Synchronizing secure records...</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                    {filteredCases.length > 0 ? filteredCases.map((c) => (
                      <div 
                        key={c.id} 
                        onClick={() => c.status === "Analyzed" && handleViewAnalysis(c.id)}
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'space-between', 
                          padding: '1.2rem 1.5rem', 
                          background: 'rgba(255, 255, 255, 0.015)', 
                          border: '1px solid var(--glass-border)', 
                          borderRadius: '16px', 
                          cursor: c.status === "Analyzed" ? 'pointer' : 'default', 
                          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)' 
                        }}
                        onMouseEnter={(e) => { 
                          if(c.status === "Analyzed") {
                            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.035)';
                            e.currentTarget.style.transform = 'translateX(4px)';
                            e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.2)';
                          }
                        }}
                        onMouseLeave={(e) => { 
                          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.015)';
                          e.currentTarget.style.transform = 'none';
                          e.currentTarget.style.borderColor = 'var(--glass-border)';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{ 
                            width: '40px', height: '40px', borderRadius: '10px', 
                            background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.15)', 
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'var(--color-accent-light)'
                          }}>
                            <FileText size={18} />
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-text)', margin: 0 }}>{c.title}</h4>
                              <span style={{ fontSize: '0.72rem', color: 'var(--color-gold)', background: 'rgba(212,175,55,0.06)', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, border: '1px solid rgba(212,175,55,0.1)' }}>
                                #NS-D{(c.id || '').substring(0, 4).toUpperCase()}
                              </span>
                            </div>
                            <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                              Opened {new Date(c.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          </div>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                          <span style={{ 
                            padding: '0.35rem 0.8rem', borderRadius: '50px', fontSize: '0.75rem', fontWeight: 700,
                            background: 'rgba(255, 255, 255, 0.03)', color: 'var(--color-text-muted)', border: '1px solid var(--glass-border)'
                          }}>
                            {c.case_type}
                          </span>
                          
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ 
                              width: '6px', height: '6px', borderRadius: '50%',
                              background: c.status === 'Analyzed' ? 'var(--color-success)' : 'var(--color-warning)',
                              boxShadow: c.status === 'Analyzed' ? '0 0 8px var(--color-success)' : '0 0 8px var(--color-warning)'
                            }}></span>
                            <span style={{ 
                              padding: '0.4rem 0.9rem', borderRadius: '50px', fontSize: '0.75rem',
                              background: c.status === 'Analyzed' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                              color: c.status === 'Analyzed' ? 'var(--color-success)' : 'var(--color-warning)', 
                              border: c.status === 'Analyzed' ? '1px solid rgba(16, 185, 129, 0.15)' : '1px solid rgba(245, 158, 11, 0.15)',
                              fontWeight: 800,
                              textTransform: 'uppercase', letterSpacing: '0.5px'
                            }}>
                              {c.status}
                            </span>
                          </div>
                          
                          {c.status === "Analyzed" ? (
                            <ChevronRight size={18} color="var(--color-gold)" style={{ opacity: 0.8 }} />
                          ) : (
                            <div style={{ width: '18px' }} />
                          )}
                        </div>
                      </div>
                    )) : (
                      <div style={{ textAlign: 'center', padding: '5rem 0', color: 'var(--color-text-muted)' }}>
                        <Scale size={48} style={{ opacity: 0.2, marginBottom: '1.5rem' }} />
                        <p style={{ margin: 0, fontSize: '0.95rem' }}>No case briefs match your search query.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Sidebar Widgets Column */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.8rem' }}>
                {/* AI Strategy Panel */}
                <div className="premium-card" style={{ 
                  background: 'var(--glass-bg)', 
                  border: '1px solid var(--glass-border)', 
                  color: 'var(--color-text)', 
                  padding: '2.5rem', 
                  boxShadow: 'var(--glass-shadow)',
                  borderRadius: '24px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2.2rem' }}>
                    <div style={{ 
                      width: '42px', height: '42px', 
                      background: 'rgba(212, 175, 55, 0.08)', 
                      border: '1px solid rgba(212, 175, 55, 0.2)', 
                      borderRadius: '12px', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center' 
                    }}>
                      <Zap size={20} color="var(--color-gold)" />
                    </div>
                    <h3 style={{ color: 'var(--color-text)', fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>Neural Strategy Engine</h3>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
                    <div style={{ padding: '1.3rem 1.5rem', background: 'rgba(99, 102, 241, 0.03)', borderRadius: '18px', border: '1px solid rgba(99, 102, 241, 0.06)' }}>
                      <p style={{ fontSize: '0.75rem', color: 'var(--color-gold)', fontWeight: 800, marginBottom: '0.6rem', letterSpacing: '1px', textTransform: 'uppercase', margin: 0 }}>Workflow Integration</p>
                      <p style={{ fontSize: '0.92rem', fontWeight: 500, color: 'var(--color-text-muted)', margin: '0.4rem 0 0 0', lineHeight: 1.5 }}>Upload documents or enter facts. AI extracts sections and parses similar cases automatically.</p>
                    </div>

                    <div style={{ padding: '1.3rem 1.5rem', background: 'rgba(99, 102, 241, 0.03)', borderRadius: '18px', border: '1px solid rgba(99, 102, 241, 0.06)' }}>
                      <p style={{ fontSize: '0.75rem', color: 'var(--color-gold)', fontWeight: 800, marginBottom: '0.6rem', letterSpacing: '1px', textTransform: 'uppercase', margin: 0 }}>5-Judgment Parsing</p>
                      <p style={{ fontSize: '0.92rem', fontWeight: 500, color: 'var(--color-text-muted)', margin: '0.4rem 0 0 0', lineHeight: 1.5 }}>Identifies duration, verdicts, and detailed win/loss rationales of past precedents.</p>
                    </div>

                    <div style={{ padding: '1.3rem 1.5rem', background: 'rgba(99, 102, 241, 0.03)', borderRadius: '18px', border: '1px solid rgba(99, 102, 241, 0.06)' }}>
                      <p style={{ fontSize: '0.75rem', color: 'var(--color-gold)', fontWeight: 800, marginBottom: '0.6rem', letterSpacing: '1px', textTransform: 'uppercase', margin: 0 }}>Credibility Metrics</p>
                      <p style={{ fontSize: '0.92rem', fontWeight: 500, color: 'var(--color-text-muted)', margin: '0.4rem 0 0 0', lineHeight: 1.5 }}>Generates a strength score (0-100) and outlines the credibility factors of the case.</p>
                    </div>
                  </div>
                  
                  <button onClick={() => setIsFormOpen(true)} className="btn-gold" style={{ marginTop: '2.5rem', width: '100%', padding: '1.1rem', fontSize: '1.05rem', justifyContent: 'center' }}>
                    Initialize New Analysis
                  </button>
                </div>

                {/* Caseload Analytics Panel */}
                <div className="premium-card" style={{ 
                  background: 'var(--glass-bg)', 
                  border: '1px solid var(--glass-border)', 
                  color: 'var(--color-text)', 
                  padding: '2.2rem 2.5rem', 
                  boxShadow: 'var(--glass-shadow)',
                  borderRadius: '24px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.8rem' }}>
                    <div style={{ 
                      width: '36px', height: '36px', 
                      background: 'rgba(99, 102, 241, 0.08)', 
                      border: '1px solid rgba(99, 102, 241, 0.2)', 
                      borderRadius: '10px', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center' 
                    }}>
                      <Scale size={18} color="var(--color-accent-light)" />
                    </div>
                    <h3 style={{ color: 'var(--color-text)', fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Caseload Analytics</h3>
                  </div>

                  {(() => {
                    const criminalCount = cases.filter(c => c.case_type === 'Criminal').length;
                    const civilCount = cases.filter(c => c.case_type === 'Civil').length;
                    const corporateCount = cases.filter(c => c.case_type === 'Corporate').length;
                    const familyCount = cases.filter(c => c.case_type === 'Family').length;
                    const total = cases.length || 1;
                    
                    const crimPct = (criminalCount / total) * 100;
                    const civPct = (civilCount / total) * 100;
                    const corpPct = (corporateCount / total) * 100;
                    const famPct = (familyCount / total) * 100;

                    return (
                      <div>
                        {/* Visual Segment Bar */}
                        <div style={{ 
                          height: '10px', borderRadius: '50px', background: 'rgba(255,255,255,0.05)', 
                          overflow: 'hidden', display: 'flex', marginBottom: '1.5rem', border: '1px solid var(--glass-border)' 
                        }}>
                          {criminalCount > 0 && <div style={{ width: `${crimPct}%`, background: 'var(--color-danger)', transition: 'width 0.5s' }} />}
                          {civilCount > 0 && <div style={{ width: `${civPct}%`, background: 'var(--color-accent-light)', transition: 'width 0.5s' }} />}
                          {corporateCount > 0 && <div style={{ width: `${corpPct}%`, background: 'var(--color-gold)', transition: 'width 0.5s' }} />}
                          {familyCount > 0 && <div style={{ width: `${famPct}%`, background: 'var(--color-success)', transition: 'width 0.5s' }} />}
                          {cases.length === 0 && <div style={{ width: '100%', background: 'rgba(255,255,255,0.08)' }} />}
                        </div>

                        {/* Legend Details */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-danger)' }}></div>
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text)' }}>Criminal Briefs</span>
                            </div>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>{criminalCount} ({Math.round(crimPct)}%)</span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-accent-light)' }}></div>
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text)' }}>Civil Litigation</span>
                            </div>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>{civilCount} ({Math.round(civPct)}%)</span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-gold)' }}></div>
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text)' }}>Corporate Contracts</span>
                            </div>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>{corporateCount} ({Math.round(corpPct)}%)</span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-success)' }}></div>
                              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text)' }}>Family Disputes</span>
                            </div>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>{familyCount} ({Math.round(famPct)}%)</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="dashboard-root" style={{ display: 'flex', minHeight: '100vh', background: 'var(--color-bg)' }}>
      <AnimatePresence>
        {isFormOpen && (
          <CaseForm 
            initialFacts={prefilledFacts}
            initialEvidenceText={extractedOcrText}
            initialEvidenceName={selectedFile?.name}
            initialEvidenceUrl={extractedOcrUrl}
            onClose={() => { setIsFormOpen(false); setPrefilledFacts(''); setExtractedOcrUrl(''); }} 
            onSuccess={handleAnalysisSuccess} 
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside style={{ 
        width: '280px', background: 'rgba(15, 16, 21, 0.95)', color: 'white',
        padding: '2.5rem 1.5rem', display: 'flex', flexDirection: 'column',
        position: 'fixed', height: '100vh', borderRight: '1px solid rgba(255,255,255,0.03)',
        backdropFilter: 'blur(20px)', zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '4rem', cursor: 'pointer' }} onClick={() => { setAnalysisResult(null); setActiveTab('Overview'); }}>
          <div style={{ width: '36px', height: '36px', background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.25)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Scale size={18} color="var(--color-gold)" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="font-heading" style={{ fontSize: '1.2rem', fontWeight: 800, lineHeight: 1, letterSpacing: '0.5px', color: 'var(--logo-color)' }}>NYAY SANKALP</span>
            <span style={{ fontSize: '0.6rem', color: 'var(--color-gold)', fontWeight: 700, letterSpacing: '1px', marginTop: '2px' }}>न्यायसंकल्प</span>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          <NavItem icon={<LayoutDashboard size={18} />} label="Overview" active={activeTab === 'Overview' && !analysisResult} onClick={() => { setAnalysisResult(null); setActiveTab('Overview'); }} />
          <NavItem icon={<Briefcase size={18} />} label="My Cases" active={activeTab === 'My Cases' && !analysisResult} onClick={() => { setAnalysisResult(null); setActiveTab('My Cases'); }} />
          <NavItem icon={<FileText size={18} />} label="Evidence & OCR" active={activeTab === 'Evidence & OCR' && !analysisResult} onClick={() => { setAnalysisResult(null); setActiveTab('Evidence & OCR'); }} />
          <NavItem icon={<MessageSquare size={18} />} label="Strategy Assistant" active={activeTab === 'Strategy Assistant' && !analysisResult} onClick={() => { setAnalysisResult(null); setActiveTab('Strategy Assistant'); }} />
          <NavItem icon={<FileText size={18} />} label="Petition Drafter" active={activeTab === 'Petition Drafter' && !analysisResult} onClick={() => { setAnalysisResult(null); setActiveTab('Petition Drafter'); }} />
          <NavItem icon={<TrendingUp size={18} />} label="Outcome Predictor" active={activeTab === 'Outcome Predictor' && !analysisResult} onClick={() => { setAnalysisResult(null); setActiveTab('Outcome Predictor'); }} />
        </nav>

        <div style={{ paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <NavItem icon={<Settings size={18} />} label="Settings" active={activeTab === 'Settings' && !analysisResult} onClick={() => { setAnalysisResult(null); setActiveTab('Settings'); }} />
          <button 
            onClick={() => {
              apiService.logout();
              window.location.href = '/';
            }}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.9rem 1.2rem',
              borderRadius: '14px', cursor: 'pointer', background: 'transparent', border: 'none',
              color: 'rgba(255,255,255,0.4)', width: '100%', textAlign: 'left', transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#fff'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}
          >
            <LogOut size={18} />
            <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main style={{ 
        marginLeft: '280px', 
        flex: 1, 
        padding: '3.5rem 4rem', 
        minHeight: '100vh', 
        overflowY: 'auto',
        background: 'var(--color-bg)',
        backgroundImage: 'radial-gradient(at 0% 0%, rgba(212, 175, 55, 0.035) 0, transparent 50%), radial-gradient(at 100% 0%, rgba(212, 175, 55, 0.02) 0, transparent 50%)',
        transition: 'all 0.3s ease'
      }}>
        {renderMainContent()}
      </main>
      
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .spinner {
          border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.2);
          border-top-color: #fff;
          animation: spin 0.8s linear infinite;
        }
      `}</style>
    </div>
  );
};

const NavItem = ({ icon, label, active = false, onClick }: any) => (
  <div onClick={onClick} style={{ 
    display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.9rem 1.2rem',
    borderRadius: '14px', cursor: 'pointer',
    background: active ? 'rgba(255,255,255,0.05)' : 'transparent',
    color: active ? 'var(--color-gold)' : 'rgba(255,255,255,0.4)',
    border: active ? '1px solid rgba(212,175,55,0.15)' : '1px solid transparent',
    transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
    fontWeight: active ? 600 : 500
  }}>
    {icon}
    <span style={{ fontSize: '0.95rem' }}>{label}</span>
  </div>
);

const WorkspaceCard = ({ label, value, change, icon, accentColor = 'var(--color-gold)' }: any) => {
  const isGold = accentColor.includes('gold') || accentColor.includes('accent');
  const isDanger = accentColor.includes('danger');
  const bg = isGold ? 'rgba(212, 175, 55, 0.08)' : (isDanger ? 'rgba(239, 68, 68, 0.08)' : 'rgba(212, 175, 55, 0.05)');
  const border = isGold ? 'rgba(212, 175, 55, 0.15)' : (isDanger ? 'rgba(239, 68, 68, 0.15)' : 'rgba(212, 175, 55, 0.1)');
  
  // Custom Sparkline paths for each card to add high-fidelity data dashboard look
  let sparklinePath = "M0 15C10 15 8 5 20 8C32 11 30 2 40 4C50 6 52 15 60 10"; // Default
  if (label.includes("Bail")) {
    sparklinePath = "M0 18C10 18 12 12 20 12C28 12 30 6 40 6C50 6 52 2 60 2"; // Upward curve
  } else if (label.includes("Duration")) {
    sparklinePath = "M0 2C10 2 12 8 20 8C28 8 30 14 40 14C50 14 52 18 60 18"; // Downward curve
  } else if (label.includes("Precedents")) {
    sparklinePath = "M0 15C5 12 12 15 18 8C24 2 30 18 36 10C42 2 48 15 54 8C58 4 59 12 60 5"; // Oscillations
  }

  const strokeColor = isGold ? 'var(--color-gold)' : 'var(--color-accent-light)';

  return (
    <div className="premium-card card-gold-hover" style={{ 
      padding: '1.8rem', 
      boxShadow: 'var(--glass-shadow)',
      borderTop: `3px solid ${accentColor}`,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      background: 'var(--glass-bg)',
      backdropFilter: 'blur(20px)',
      borderRadius: '20px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background soft lighting glow inside the card */}
      <div style={{
        position: 'absolute',
        bottom: '-20px',
        right: '-20px',
        width: '80px',
        height: '80px',
        background: `radial-gradient(circle, ${isGold ? 'rgba(212,175,55,0.04)' : 'rgba(212,175,55,0.02)'} 0%, transparent 70%)`,
        pointerEvents: 'none'
      }}></div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', position: 'relative', zIndex: 2 }}>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', margin: 0 }}>{label}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800, margin: 0, color: 'var(--color-text)', letterSpacing: '-0.5px' }}>{value}</h2>
          
          {/* Mini Sparkline Chart */}
          <svg width="55" height="20" viewBox="0 0 60 20" fill="none" style={{ opacity: 0.85, overflow: 'visible' }}>
            <path d={sparklinePath} stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        {change ? (
          <p style={{ color: isGold ? 'var(--color-gold)' : 'var(--color-accent-light)', fontSize: '0.78rem', fontWeight: 600, margin: '0.1rem 0 0 0' }}>{change}</p>
        ) : (
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem', fontWeight: 500, margin: '0.1rem 0 0 0', opacity: 0.75 }}>Predictive parameter</p>
        )}
      </div>
      {icon && (
        <div style={{ 
          color: accentColor, 
          background: bg, 
          padding: '12px', 
          borderRadius: '12px', 
          border: `1px solid ${border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          zIndex: 2
        }}>
          {icon}
        </div>
      )}
    </div>
  );
};

export default Dashboard;

import React, { useState } from 'react';
import { apiService, type CaseAnalysisResult } from '../services/api';
import { 
  ArrowLeft, Gavel, FileText, CheckCircle, Crosshair, 
  AlertTriangle, ShieldCheck, ListChecks, TrendingUp, 
  Hourglass, Trophy, ThumbsDown, Award, ChevronDown, ChevronUp, Download, ExternalLink, Copy, Check
} from 'lucide-react';

interface CaseAnalysisReportProps {
  result: CaseAnalysisResult;
  onBack: () => void;
  onDraftPetition?: (caseId: string) => void;
}

const getCourtTypeLabel = (j: any) => {
  if (j.court_type) return j.court_type;
  const titleLower = j.title.toLowerCase();
  if (
    titleLower.includes('chanchal') || 
    titleLower.includes('hanumantha') || 
    titleLower.includes('bhagat') || 
    titleLower.includes('pratibha') || 
    titleLower.includes('bhuwan') ||
    titleLower.includes('salim') ||
    titleLower.includes('darshan') ||
    titleLower.includes('kashirao') ||
    titleLower.includes('hari kishan') ||
    titleLower.includes('viren')
  ) {
    return 'SCR';
  }
  return 'High Court';
};

const getShortSearchQuery = (title: string, courtType?: string) => {
  if (!title) return '';
  let clean = title
    .replace(/&?\s*Ors\.?/gi, '')
    .replace(/&?\s*Anr\.?/gi, '')
    .replace(/,\s*$/g, '')
    .trim();
  
  if (courtType === 'High Court') {
    clean = clean.replace(/\s+Vs\.\s+/gi, ' v. ').replace(/\s+V\.\s+/gi, ' v. ');
  } else {
    clean = clean.replace(/\s+Vs\.\s+/gi, ' vs. ').replace(/\s+V\.\s+/gi, ' vs. ');
  }
  return clean;
};

const CaseAnalysisReport: React.FC<CaseAnalysisReportProps> = ({ result, onBack, onDraftPetition }) => {
  // Accordion state to toggle details for each of the 5 past judgments
  const [expandedJudgments, setExpandedJudgments] = useState<Record<number, boolean>>({
    0: true, // Expand first by default
  });
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const toggleJudgment = (idx: number) => {
    setExpandedJudgments(prev => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  // Determine color for credibility
  const getCredibilityColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'high': return 'var(--color-success)';
      case 'medium': return 'var(--color-warning)';
      case 'low': return 'var(--color-danger)';
      default: return 'var(--color-text-muted)';
    }
  };

  const credColor = getCredibilityColor(result.credibility);

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '4rem' }}>
      {/* Back button */}
      <button className="no-print" onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', marginBottom: '2.5rem', fontWeight: 600, fontSize: '0.95rem', transition: 'color 0.2s' }}
        onMouseEnter={(e) => e.currentTarget.style.color = '#fff'}
        onMouseLeave={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}
      >
        <ArrowLeft size={18} /> Back to Dashboard
      </button>

      {/* Header and Summary */}
      <div style={{ marginBottom: '3.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ width: '8px', height: '24px', background: 'var(--grad-gold)', borderRadius: '4px' }}></div>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-gold)', letterSpacing: '1px', textTransform: 'uppercase' }}>AI Analysis Briefing</span>
          </div>
          {result.case_id && (
            <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
              <span className="print-badge" style={{ 
                padding: '0.4rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontFamily: 'monospace', fontWeight: 700,
                background: 'rgba(212,175,55,0.08)', color: 'var(--color-gold)', border: '1px solid rgba(212,175,55,0.15)'
              }}>
                Dossier ID: #NS-D{result.case_id.substring(0, 4).toUpperCase()}
              </span>
              <button 
                onClick={() => window.print()}
                className="btn-secondary no-print"
                style={{ 
                  padding: '0.4rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600,
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem', border: '1px solid rgba(255,255,255,0.08)',
                  cursor: 'pointer'
                }}
              >
                <Download size={14} /> Download Case Analysis
              </button>
            </div>
          )}
        </div>
        <h2 style={{ fontSize: '2.6rem', marginBottom: '1.2rem', fontWeight: 800, color: 'var(--color-text)', letterSpacing: '-0.5px' }}>
          {result.title || "Legal Strategy Report"}
        </h2>
        <div style={{ 
          padding: '1.5rem 2rem', 
          background: 'rgba(255, 255, 255, 0.01)', 
          borderLeft: '3px solid var(--color-gold)', 
          borderRadius: '0 16px 16px 0', 
          lineHeight: 1.7, 
          color: 'var(--color-text-muted)', 
          fontSize: '1.1rem' 
        }}>
          {result.analysis_summary}
        </div>
      </div>

      {/* Key Analytical Metrics */}
      <div className="metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', marginBottom: '3.5rem' }}>
        
        {/* Case Strength Card */}
        <div className="premium-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.2rem' }}>
              <div style={{ padding: '8px', background: 'rgba(99,102,241,0.08)', borderRadius: '10px', border: '1px solid rgba(99,102,241,0.15)', color: 'var(--color-accent-light)' }}>
                <TrendingUp size={18} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text)' }}>Case Strength Score</h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '0.8rem' }}>
              <h2 style={{ fontSize: '3rem', color: 'var(--color-text)', fontWeight: 800 }}>{result.strength_score}%</h2>
              <div style={{ flex: 1, height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ width: `${result.strength_score}%`, height: '100%', background: 'var(--grad-ai)', borderRadius: '10px' }}></div>
              </div>
            </div>
          </div>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', lineHeight: 1.4 }}>Probability parameters calculated using statutory matches & legal precedents.</p>
        </div>

        {/* Case Credibility Card */}
        <div className="premium-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.2rem' }}>
              <div style={{ padding: '8px', background: `${credColor}15`, borderRadius: '10px', border: `1px solid ${credColor}30`, color: credColor }}>
                <Award size={18} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text)' }}>Credibility Index</h3>
            </div>
            <div style={{ marginBottom: '0.8rem' }}>
              <span style={{ 
                padding: '0.4rem 1.1rem', borderRadius: '50px', fontSize: '0.85rem', fontWeight: 800,
                background: `${credColor}12`, color: credColor, border: `1px solid ${credColor}25`,
                textTransform: 'uppercase', letterSpacing: '0.5px'
              }}>
                {result.credibility} Credibility
              </span>
            </div>
          </div>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>{result.credibility_reason}</p>
        </div>

        {/* Outcome Prediction Card */}
        <div className="premium-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.2rem' }}>
              <div style={{ padding: '8px', background: 'rgba(212,175,55,0.08)', borderRadius: '10px', border: '1px solid rgba(212,175,55,0.15)', color: 'var(--color-gold)' }}>
                <Crosshair size={18} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text)' }}>Predicted Prognosis</h3>
            </div>
            <p style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--color-text)', lineHeight: 1.6 }}>
              {result.outcome_prediction}
            </p>
          </div>
          <div style={{ height: '8px' }}></div>
        </div>
      </div>

      {/* Main Analysis Sections */}
      <div className="report-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '3rem', alignItems: 'start' }}>
        
        {/* Left Column: Applicable Law & Past Precedents */}
        <div className="report-col-left" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          
          {/* Case Evidence File Section */}
          <div className="premium-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                <FileText color="var(--color-gold)" size={20} />
                <h3 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--color-text)', margin: 0 }}>Case Evidence File</h3>
              </div>
              {result.evidence_text ? (
                <button
                  onClick={() => setShowEvidenceModal(true)}
                  className="btn-secondary"
                  style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', borderRadius: '8px', cursor: 'pointer' }}
                >
                  View Document Summary
                </button>
              ) : (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', background: 'rgba(255,255,255,0.02)', padding: '0.3rem 0.6rem', borderRadius: '6px' }}>
                  No files attached
                </span>
              )}
            </div>
            {result.evidence_text ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', padding: '0.8rem 1rem', background: 'rgba(255,255,255,0.01)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(212,175,55,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-gold)' }}>
                    <FileText size={16} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {result.document_name || 'uploaded_evidence_document'}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                      AI-extracted summary linked to brief
                    </div>
                  </div>
                </div>
                
                {result.evidence_url && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-gold)' }}>Uploaded Document Preview:</span>
                    <div 
                      style={{ 
                        border: '1px solid rgba(255,255,255,0.06)', 
                        borderRadius: '12px', 
                        overflow: 'hidden', 
                        background: 'rgba(0,0,0,0.2)',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: '1rem',
                        maxHeight: '280px'
                      }}
                    >
                      {(result.evidence_url.toLowerCase().endsWith('.png') || 
                        result.evidence_url.toLowerCase().endsWith('.jpg') || 
                        result.evidence_url.toLowerCase().endsWith('.jpeg') || 
                        result.evidence_url.toLowerCase().endsWith('.webp') ||
                        result.evidence_url.toLowerCase().endsWith('.gif')) ? (
                        <img 
                          src={apiService.getEvidenceUrl(result.evidence_url)} 
                          alt="Evidence preview" 
                          style={{ maxWidth: '100%', maxHeight: '240px', objectFit: 'contain', borderRadius: '8px' }} 
                        />
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1rem' }}>
                          <FileText size={32} color="var(--color-gold)" />
                          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Document File (PDF / Word)</span>
                          <a 
                            href={apiService.getEvidenceUrl(result.evidence_url)} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            style={{ color: 'var(--color-gold)', fontSize: '0.8rem', textDecoration: 'underline' }}
                          >
                            Open in New Tab
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', margin: '0.5rem 0' }}>
                No OCR document summary attached to this brief.
              </p>
            )}
          </div>

          {/* Statutory Sections */}
          <div className="premium-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '2rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
              <FileText color="var(--color-gold)" size={20} />
              <h3 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--color-text)' }}>Applicable IPC/CrPC Sections</h3>
            </div>
            {result.ipc_sections && result.ipc_sections.length > 0 ? (
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {result.ipc_sections.map((section, idx) => (
                  <li key={idx} className="report-list-item" style={{ 
                    padding: '1.2rem 1.5rem', background: 'rgba(255, 255, 255, 0.01)', borderRadius: '14px', 
                    borderLeft: '4px solid var(--color-gold)', borderRight: '1px solid rgba(255,255,255,0.02)',
                    fontWeight: 500, fontSize: '0.95rem', color: '#E2E8F0', lineHeight: 1.6
                  }}>
                    {section}
                  </li>
                ))}
              </ul>
            ) : (
              <div style={{ padding: '1.5rem', background: 'rgba(255, 255, 255, 0.01)', borderRadius: '14px', border: '1px dashed rgba(255,255,255,0.05)', textAlign: 'center' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                  {result.case_type === 'Criminal' 
                    ? "No specific IPC/CrPC sections could be identified from the brief." 
                    : `This is a ${result.case_type || 'Civil'} matter. Standard criminal IPC/CrPC penal provisions do not apply.`
                  }
                </span>
              </div>
            )}
          </div>

          {/* Past Judgments Section */}
          <div className="premium-card precedents-card-wrapper">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '2rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
              <Gavel color="var(--color-gold)" size={20} />
              <h3 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--color-text)' }}>
                {result.past_judgments.length > 0 ? `${result.past_judgments.length} Relevant Indian Precedents` : 'Relevant Indian Precedents'}
              </h3>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {result.past_judgments.length > 0 ? (
                result.past_judgments.map((j, idx) => {
                  const isExpanded = !!expandedJudgments[idx];
                  const keySearchTerm = getShortSearchQuery(j.title, getCourtTypeLabel(j));
                  return (
                    <div key={idx} style={{ 
                      border: '1px solid rgba(255, 255, 255, 0.04)', borderRadius: '18px',
                      background: 'rgba(255, 255, 255, 0.01)', overflow: 'hidden', transition: 'all 0.3s'
                    }}>
                      {/* Judgment Header (Interactive Toggle) */}
                      <div 
                        onClick={() => toggleJudgment(idx)}
                        style={{ 
                          padding: '1.2rem 1.6rem', display: 'flex', flexWrap: 'wrap', 
                          justifyContent: 'space-between', alignItems: 'center', gap: '1rem',
                          cursor: 'pointer', background: isExpanded ? 'rgba(255,255,255,0.02)' : 'transparent',
                          transition: 'background-color 0.2s'
                        }}
                        onMouseEnter={(e) => { if(!isExpanded) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.01)'; }}
                        onMouseLeave={(e) => { if(!isExpanded) e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>{idx + 1}.</span>
                          <h4 style={{ color: 'var(--color-text)', fontSize: '1.05rem', fontWeight: 700 }}>{j.title}</h4>
                        </div>
                        
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <span style={{ 
                            background: getCourtTypeLabel(j) === 'SCR' ? 'rgba(239,68,68,0.08)' : 'rgba(6,182,212,0.08)', 
                            color: getCourtTypeLabel(j) === 'SCR' ? '#F87171' : '#22D3EE', 
                            border: getCourtTypeLabel(j) === 'SCR' ? '1px solid rgba(239,68,68,0.15)' : '1px solid rgba(6,182,212,0.15)', 
                            padding: '0.2rem 0.5rem', 
                            borderRadius: '6px', 
                            fontSize: '0.75rem', 
                            fontWeight: 700 
                          }}>
                            {getCourtTypeLabel(j) === 'SCR' ? 'SCR (Supreme Court)' : 'High Court'}
                          </span>
                          <span style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--color-text-muted)', padding: '0.2rem 0.5rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                            {j.year}
                          </span>
                          <span style={{ background: 'rgba(99,102,241,0.08)', color: 'var(--color-accent-light)', border: '1px solid rgba(99,102,241,0.15)', padding: '0.2rem 0.5rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                            {j.verdict}
                          </span>
                          <span style={{ background: 'rgba(212,175,55,0.08)', color: 'var(--color-gold)', border: '1px solid rgba(212,175,55,0.15)', padding: '0.2rem 0.5rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            <Hourglass size={11} /> {j.duration}
                          </span>
                          <div className="no-print" style={{ color: 'var(--color-text-muted)', marginLeft: '0.5rem' }}>
                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </div>
                        </div>
                      </div>

                      {/* Judgment Content (Expanded Slide-down) */}
                      <div className="judgment-details" style={{ 
                        display: isExpanded ? 'grid' : 'none',
                        padding: '1.6rem', borderTop: '1px solid rgba(255, 255, 255, 0.03)', 
                        gridTemplateColumns: '1fr 1fr', gap: '1.2rem', background: 'rgba(0,0,0,0.1)' 
                      }}>
                        <div style={{ background: 'rgba(16,185,129,0.02)', border: '1px solid rgba(16,185,129,0.1)', borderRadius: '12px', padding: '1.2rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.6rem', color: 'var(--color-success)', fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            <Trophy size={14} /> Winning Rationale
                          </div>
                          <p style={{ fontSize: '0.85rem', color: '#E2E8F0', lineHeight: 1.55 }}>{j.winning_reason}</p>
                        </div>

                        <div style={{ background: 'rgba(239,68,68,0.02)', border: '1px solid rgba(239,68,68,0.1)', borderRadius: '12px', padding: '1.2rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.6rem', color: 'var(--color-danger)', fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            <ThumbsDown size={14} /> Losing Rationale
                          </div>
                          <p style={{ fontSize: '0.85rem', color: '#E2E8F0', lineHeight: 1.55 }}>{j.losing_reason}</p>
                        </div>

                        <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.8rem', marginTop: '0.4rem' }}>
                          {/* Copy Key Search Term Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(keySearchTerm);
                              setCopiedIndex(idx);
                              setTimeout(() => setCopiedIndex(null), 2500);
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              color: copiedIndex === idx ? '#34D399' : '#60A5FA',
                              background: copiedIndex === idx ? 'rgba(52, 211, 153, 0.1)' : 'rgba(96, 165, 250, 0.08)',
                              border: copiedIndex === idx ? '1px solid rgba(52, 211, 153, 0.3)' : '1px solid rgba(96, 165, 250, 0.2)',
                              padding: '0.5rem 1rem',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.2s'
                            }}
                            title={`Copy unique search phrase "${keySearchTerm}" for 100% success on e-SCR`}
                          >
                            {copiedIndex === idx ? <Check size={14} color="#34D399" /> : <Copy size={14} />}
                            {copiedIndex === idx ? 'Copied Key Term!' : `Copy Key Search Term ("${keySearchTerm}")`}
                          </button>

                          {/* Open Official Portal Button */}
                          {(() => {
                            const isSupremeCourt = j.court_type === 'SCR' || j.title.toLowerCase().includes('(scr)');
                            const officialLink = isSupremeCourt 
                              ? "https://scr.sci.gov.in/scrsearch/" 
                              : "https://judgments.ecourts.gov.in/pdfsearch/index.php";
                            const portalName = isSupremeCourt ? "e-SCR Portal" : "e-Courts Portal";
                            return (
                              <a 
                                href={officialLink}
                                target="_blank" 
                                rel="noopener noreferrer"
                                title={`Search for "${j.title}" on official ${portalName}`}
                                style={{ 
                                  display: 'inline-flex', 
                                  alignItems: 'center', 
                                  gap: '0.4rem', 
                                  fontSize: '0.8rem', 
                                  fontWeight: 600, 
                                  color: 'var(--color-gold)', 
                                  textDecoration: 'none',
                                  padding: '0.5rem 1rem',
                                  borderRadius: '8px',
                                  background: 'rgba(212, 175, 55, 0.05)',
                                  border: '1px solid rgba(212, 175, 55, 0.15)',
                                  transition: 'all 0.2s',
                                  cursor: 'pointer'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = 'rgba(212, 175, 55, 0.1)';
                                  e.currentTarget.style.transform = 'translateY(-1px)';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = 'rgba(212, 175, 55, 0.05)';
                                  e.currentTarget.style.transform = 'translateY(0)';
                                }}
                              >
                                <ExternalLink size={13} /> Search on {portalName}
                              </a>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ 
                  textAlign: 'center', padding: '3rem 2rem', 
                  background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', 
                  borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' 
                }}>
                  <AlertTriangle size={36} color="var(--color-gold)" style={{ opacity: 0.8 }} />
                  <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: '400px', margin: 0 }}>
                    No matching precedents can be identified due to insufficient or ambiguous case facts. Please update case facts in your brief to view matching legal judgments.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* AI Generation Disclaimer Banner */}
          <div 
            className="premium-card" 
            style={{ 
              background: 'rgba(212, 175, 55, 0.03)', 
              border: '1px solid rgba(212, 175, 55, 0.25)', 
              boxShadow: '0 8px 30px rgba(212, 175, 55, 0.05)',
              borderRadius: '16px',
              padding: '1.8rem 2.2rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1.5rem',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ 
              width: '46px', 
              height: '46px', 
              background: 'rgba(212, 175, 55, 0.1)', 
              border: '1px solid rgba(212, 175, 55, 0.3)', 
              borderRadius: '12px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <ShieldCheck size={24} color="var(--color-gold)" />
            </div>
            <div style={{ flex: 1, minWidth: '280px' }}>
              <p style={{ margin: 0, fontSize: '0.98rem', lineHeight: 1.6, color: 'var(--color-text)' }}>
                <strong style={{ color: 'var(--color-gold)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Important Notice:
                </strong>{' '}
                This litigation analysis report is dynamically formulated using <strong>AI legal networks</strong>. 
                Final verification and <strong>human approval</strong> are mandatory. All strategies, filings, and decisions must be reviewed and executed by a <strong>certified legal professional</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Strategies, Remedies & Recommended Actions */}
        <div className="report-col-right" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          
          {/* Legal Strategy */}
          <div className="premium-card" style={{ background: 'var(--grad-premium)', border: '1px solid rgba(212,175,55,0.18)', boxShadow: '0 20px 40px rgba(0,0,0,0.5)', overflow: 'hidden' }}>
            {/* Soft gold radial flare in corner */}
            <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(212,175,55,0.08) 0%, transparent 70%)', pointerEvents: 'none' }}></div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.5rem', position: 'relative', zIndex: 1 }}>
              <ShieldCheck color="var(--color-gold)" size={22} />
              <h3 style={{ fontSize: '1.3rem', color: 'white', fontWeight: 800 }}>Recommended Strategy</h3>
            </div>
            <p style={{ fontSize: '1rem', lineHeight: 1.7, color: 'rgba(255,255,255,0.9)', fontWeight: 500, position: 'relative', zIndex: 1, marginBottom: 0 }}>
              {result.strategy}
            </p>
            
            {onDraftPetition && result.case_id && (
              <button 
                onClick={() => onDraftPetition(result.case_id!)}
                className="btn-gold" 
                style={{ 
                  marginTop: '1.8rem', width: '100%', padding: '0.9rem', 
                  borderRadius: '12px', zIndex: 2, position: 'relative',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem' 
                }}
              >
                <FileText size={16} /> Assist in Drafting Petition
              </button>
            )}
          </div>

          {/* Remedies */}
          <div className="premium-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
              <AlertTriangle color="var(--color-danger)" size={20} />
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--color-text)' }}>Available Remedies</h3>
            </div>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', paddingLeft: '1.2rem', fontSize: '0.95rem' }}>
              {result.remedies.map((remedy, idx) => (
                <li key={idx} style={{ color: 'var(--color-text)', fontWeight: 500, lineHeight: 1.4 }}>{remedy}</li>
              ))}
            </ul>
          </div>

          {/* Next Actions */}
          <div className="premium-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
              <ListChecks color="var(--color-accent-light)" size={20} />
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--color-text)' }}>Recommended Next Steps</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {result.next_actions.map((action, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '0.8rem', alignItems: 'flex-start' }}>
                  <CheckCircle color="var(--color-accent-light)" size={18} style={{ marginTop: '3px', flexShrink: 0 }} />
                  <p style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--color-text)', lineHeight: 1.5 }}>{action}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {showEvidenceModal && result.evidence_text && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(3, 6, 16, 0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 3000
        }}>
          <div className="premium-card animate-fade-in" style={{ 
            background: 'var(--color-primary-light)', 
            border: '1px solid var(--glass-border)',
            boxShadow: 'var(--glass-shadow)',
            width: '650px', 
            position: 'relative', 
            maxHeight: '80vh', 
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>Uploaded Evidence Summary</h3>
              <button 
                onClick={() => setShowEvidenceModal(false)}
                style={{ 
                  background: 'rgba(255,255,255,0.04)', border: 'none', 
                  borderRadius: '50%', width: '32px', height: '32px', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center', 
                  color: 'white', cursor: 'pointer' 
                }}
              >
                ✕
              </button>
            </div>
             {/* Scrollable content */}
            <div style={{ 
              flex: 1, overflowY: 'auto', padding: '2rem', 
              fontFamily: 'monospace', fontSize: '0.9rem', whiteSpace: 'pre-wrap', lineHeight: 1.6, color: '#CBD5E1' 
            }}>
              {result.evidence_url && (
                <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-gold)', fontFamily: 'sans-serif' }}>Original Evidence Document:</span>
                  <div style={{ display: 'flex', justifyContent: 'center', background: 'rgba(0,0,0,0.3)', borderRadius: '12px', padding: '1rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                    {(result.evidence_url.toLowerCase().endsWith('.png') || 
                      result.evidence_url.toLowerCase().endsWith('.jpg') || 
                      result.evidence_url.toLowerCase().endsWith('.jpeg') || 
                      result.evidence_url.toLowerCase().endsWith('.webp') ||
                      result.evidence_url.toLowerCase().endsWith('.gif')) ? (
                      <img 
                        src={apiService.getEvidenceUrl(result.evidence_url)} 
                        alt="Evidence Document" 
                        style={{ maxWidth: '100%', maxHeight: '300px', objectFit: 'contain', borderRadius: '8px' }} 
                      />
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1rem', fontFamily: 'sans-serif' }}>
                        <FileText size={36} color="var(--color-gold)" />
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Document File (PDF / Word)</span>
                        <a 
                          href={apiService.getEvidenceUrl(result.evidence_url)} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={{ color: 'var(--color-gold)', fontSize: '0.8rem', textDecoration: 'underline' }}
                        >
                          Open Document in New Tab
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {result.evidence_text}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CaseAnalysisReport;

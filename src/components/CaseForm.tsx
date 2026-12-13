import React, { useState } from 'react';
import { X, Sparkles, Upload, FileText } from 'lucide-react';
import { apiService, type CaseAnalysisResult } from '../services/api';

interface CaseFormProps {
  onClose: () => void;
  onSuccess: (result: CaseAnalysisResult) => void;
  initialFacts?: string;
  initialEvidenceText?: string;
  initialEvidenceName?: string;
  initialEvidenceUrl?: string;
}

const CaseForm: React.FC<CaseFormProps> = ({ onClose, onSuccess, initialFacts, initialEvidenceText, initialEvidenceName, initialEvidenceUrl }) => {
  const [title, setTitle] = useState('');
  const [facts, setFacts] = useState(initialFacts || '');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittingText, setSubmittingText] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setEvidenceFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let combinedFacts = facts;
      let evidenceText = '';
      let documentName = '';
      let evidenceUrl = '';
      
      if (evidenceFile) {
        setSubmittingText('Extracting facts from document via OCR...');
        const docResult = await apiService.analyzeDocument(evidenceFile);
        evidenceText = docResult.text;
        documentName = evidenceFile.name;
        evidenceUrl = docResult.file_url || '';
        combinedFacts += `\n\n[Evidence Document: ${evidenceFile.name}]\n${docResult.text}`;
      } else {
        if (initialEvidenceText) evidenceText = initialEvidenceText;
        if (initialEvidenceName) documentName = initialEvidenceName;
        if (initialEvidenceUrl) evidenceUrl = initialEvidenceUrl;
      }
      
      setSubmittingText('Running legal strategy engine...');
      const analysisResult = await apiService.analyzeCaseWorkflow(combinedFacts, title, evidenceText, documentName, evidenceUrl);
      
      onSuccess(analysisResult);
    } catch (error: any) {
      console.error(error);
      const errMsg = error.message || 'Error analyzing case. Please check your network connection and API key configuration.';
      alert(errMsg);
    } finally {
      setSubmitting(false);
      setSubmittingText('');
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      background: 'rgba(3, 6, 16, 0.75)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 2000
    }}>
      <div className="premium-card" style={{ 
        background: 'var(--color-primary-light)', 
        border: '1px solid var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        width: '650px', 
        position: 'relative', 
        maxHeight: '90vh', 
        overflowY: 'auto' 
      }}>
        {/* Close button at top-right */}
        <button onClick={onClose} style={{ 
          position: 'absolute', right: '20px', top: '20px', 
          background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)', 
          borderRadius: '50%', width: '36px', height: '36px', 
          display: 'flex', alignItems: 'center', justifyContent: 'center', 
          cursor: 'pointer', color: 'var(--color-text-muted)', transition: 'all 0.2s' 
        }}
          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-text)'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}
        >
          <X size={18} />
        </button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.2rem' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles size={20} color="var(--color-accent)" />
          </div>
          <h2 style={{ marginBottom: 0, color: 'var(--color-text)' }}>New Case Input</h2>
        </div>
        
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
          Enter the case details and optionally attach evidence/petition files for an integrated analysis.
        </p>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text)' }}>Case Title / Client Name (Optional)</label>
            <input 
              type="text" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. State vs. Malhotra or Reliance v. Amazon"
              className="glass-input"
              style={{ width: '100%' }}
              disabled={submitting}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text)' }}>Detailed Case Facts</label>
            <textarea required rows={5} value={facts} onChange={(e) => setFacts(e.target.value)}
              placeholder="Describe the incident, allegations, parties, date, and core arguments..."
              className="glass-input"
              style={{ width: '100%', resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text)' }}>Attach Case Evidence (Optional PDF, Text, or Image)</label>
            <div style={{
              border: '2px dashed var(--glass-border-focus)',
              borderRadius: '12px',
              padding: '1.5rem',
              textAlign: 'center',
              cursor: 'pointer',
              background: 'rgba(255, 255, 255, 0.01)',
              position: 'relative',
              transition: 'border-color 0.2s, background-color 0.2s'
            }}
            onClick={() => document.getElementById('file-upload-input')?.click()}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(99, 102, 241, 0.02)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.01)'}
            >
              <input 
                id="file-upload-input"
                type="file" 
                accept=".pdf,.png,.jpg,.jpeg,.txt"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                {evidenceFile ? (
                  <>
                    <FileText size={32} color="var(--color-accent)" />
                    <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--color-text)' }}>{evidenceFile.name}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{(evidenceFile.size / 1024).toFixed(1)} KB • Click to change</span>
                  </>
                ) : (
                  <>
                    <Upload size={32} color="var(--color-text-muted)" />
                    <span style={{ fontWeight: 500, fontSize: '0.95rem', color: 'var(--color-text)' }}>Click to upload petition or evidence file</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Supports PDF, TXT, PNG, JPG</span>
                  </>
                )}
              </div>
            </div>
          </div>
          
          {/* Submit and cancel button row */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.8rem' }}>
            <button 
              type="button" 
              onClick={onClose} 
              className="btn-secondary" 
              style={{ flex: 1, padding: '0.9rem', fontSize: '0.95rem', borderRadius: '12px', justifyContent: 'center' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-gold" 
              disabled={submitting} 
              style={{ flex: 2, padding: '0.9rem', fontSize: '0.95rem', borderRadius: '12px', justifyContent: 'center', gap: '0.5rem' }}
            >
              {submitting ? (
                <>
                  <div className="spinner" style={{
                    width: '18px', height: '18px', border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: 'var(--color-text)', borderRadius: '50%', animation: 'spin 0.8s linear infinite'
                  }}></div>
                  <span>{submittingText}</span>
                </>
              ) : (
                <><Sparkles size={16} /> Run AI Analysis Workflow</>
              )}
            </button>
          </div>
        </form>
      </div>
      
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default CaseForm;

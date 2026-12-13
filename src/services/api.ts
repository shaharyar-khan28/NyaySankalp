export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export type Case = {
  id: string;
  title: string;
  case_type: string;
  status: string;
  created_at: string;
  description?: string;
  analysis_id?: string;
  evidence_text?: string;
  document_name?: string;
  evidence_url?: string;
};

export type Judgment = {
  title: string;
  year: string;
  verdict: string;
  duration: string;
  winning_reason: string;
  losing_reason: string;
  court_type?: string;
};

export type CaseAnalysisResult = {
  case_id?: string;
  title?: string;
  case_type?: string;
  analysis_summary: string;
  ipc_sections: string[];
  past_judgments: Judgment[];
  strategy: string;
  credibility: string;
  credibility_reason: string;
  strength_score: number;
  outcome_prediction: string;
  remedies: string[];
  next_actions: string[];
  evidence_text?: string;
  document_name?: string;
  evidence_url?: string;
};

export type DashboardMetrics = {
  total_records: number;
  bail_success_prob: string;
  trial_duration: string;
  relevant_precedents: number;
};

export type UserSession = {
  email: string;
  fullName: string;
  firmName: string;
  token?: string;
};

// Helper to retrieve auth headers dynamically
const getAuthHeaders = (contentType: string | null = 'application/json') => {
  const userJson = localStorage.getItem('nyay_sankalp_user');
  const headers: Record<string, string> = {};
  
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  
  if (userJson) {
    try {
      const user = JSON.parse(userJson) as UserSession;
      if (user && user.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }
    } catch (e) {
      console.error("Failed to parse user session", e);
    }
  }
  
  return headers;
};

export const apiService = {
  // --- Auth Methods ---
  async login(email: string, password: string): Promise<UserSession> {
    const response = await fetch(`${API_BASE_URL}/auth/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.detail || 'Invalid email or password');
    }
    const sessionData = await response.json() as UserSession;
    localStorage.setItem('nyay_sankalp_user', JSON.stringify(sessionData));
    return sessionData;
  },

  async signup(email: string, password: string, fullName: string, firmName: string): Promise<UserSession> {
    const response = await fetch(`${API_BASE_URL}/auth/signup/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, fullName, firmName }),
    });
    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.detail || 'Signup failed');
    }
    const sessionData = await response.json() as UserSession;
    localStorage.setItem('nyay_sankalp_user', JSON.stringify(sessionData));
    return sessionData;
  },

  logout(): void {
    localStorage.removeItem('nyay_sankalp_user');
  },

  getCurrentUser(): UserSession | null {
    const userJson = localStorage.getItem('nyay_sankalp_user');
    if (!userJson) return null;
    try {
      return JSON.parse(userJson) as UserSession;
    } catch {
      return null;
    }
  },

  getEvidenceUrl(evidenceUrl?: string): string {
    if (!evidenceUrl) return '';
    const user = this.getCurrentUser();
    const base = `${API_BASE_URL}${evidenceUrl}`;
    if (user && user.token) {
      const sep = base.includes('?') ? '&' : '?';
      return `${base}${sep}token=${encodeURIComponent(user.token)}`;
    }
    return base;
  },

  // --- Portfolio Methods ---
  async getCases(): Promise<Case[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/cases/`, {
        headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error('Failed to fetch cases');
      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      // Fallback only if no credentials loaded to avoid cluttering fresh accounts
      const user = this.getCurrentUser();
      if (user && user.email === 'demo@nyaysankalp.ai') {
        return [
          { id: '1', title: 'State vs. Malhotra', case_type: 'Criminal', status: 'Analyzed', created_at: '2024-05-14', analysis_id: '1' },
          { id: '2', title: 'Reliance vs. Amazon', case_type: 'Corporate', status: 'Analyzing', created_at: '2024-05-13' }
        ];
      }
      return [];
    }
  },

  async createCase(caseData: { title: string; case_type: string; status: string; description: string }): Promise<Case> {
    const response = await fetch(`${API_BASE_URL}/cases/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(caseData),
    });
    if (!response.ok) throw new Error('Failed to create case');
    return await response.json();
  },

  async deleteCase(caseId: string): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${API_BASE_URL}/cases/${caseId}/`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to delete case');
    return await response.json();
  },

  async analyzeDocument(file: File): Promise<{ text: string, file_url?: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/analyze-document/`, {
      method: 'POST',
      headers: getAuthHeaders(null), // Boundary set by browser
      body: formData,
    });
    if (!response.ok) throw new Error('Document analysis failed');
    return await response.json();
  },

  async analyzeCaseWorkflow(facts: string, title?: string, evidenceText?: string, documentName?: string, evidenceUrl?: string): Promise<CaseAnalysisResult> {
    const response = await fetch(`${API_BASE_URL}/analyze-workflow/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ facts, title: title || '', evidence_text: evidenceText || '', document_name: documentName || '', evidence_url: evidenceUrl || '' }),
    });
    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.detail || 'Failed to analyze case workflow');
    }
    return await response.json();
  },

  async getCaseAnalysis(caseId: string): Promise<CaseAnalysisResult> {
    const response = await fetch(`${API_BASE_URL}/cases/${caseId}/analysis/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch case analysis');
    return await response.json();
  },

  async sendChatMessage(caseId: string, messages: { role: string; content: string }[]): Promise<{ reply: string }> {
    const response = await fetch(`${API_BASE_URL}/chat/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ case_id: caseId, messages }),
    });
    if (!response.ok) throw new Error('Failed to send chat message');
    return await response.json();
  },

  async getMetrics(): Promise<DashboardMetrics> {
    const response = await fetch(`${API_BASE_URL}/metrics/`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch metrics');
    return await response.json();
  },

  async draftPetition(caseId: string, petitionType: string): Promise<{ draft: string; case_title: string }> {
    const response = await fetch(`${API_BASE_URL}/draft-petition/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ case_id: caseId, petition_type: petitionType }),
    });
    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.detail || 'Failed to generate petition draft');
    }
    return await response.json();
  }
};

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Scale, ChevronRight, Search, FileText, BarChart, Shield, Globe, Zap, ArrowRight, Sun, Moon } from 'lucide-react';
import LoginModal from '../components/LoginModal';

const LandingPage: React.FC = () => {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  // Sync theme dynamically
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.style.setProperty('--color-bg', '#04060D');
      root.style.setProperty('--color-primary', '#0A0F24');
      root.style.setProperty('--color-primary-light', '#121938');
      root.style.setProperty('--color-text', '#F8FAFC');
      root.style.setProperty('--color-text-muted', '#94A3B8');
      root.style.setProperty('--glass-bg', 'rgba(10, 15, 36, 0.65)');
      root.style.setProperty('--glass-border', 'rgba(255, 255, 255, 0.05)');
      root.style.setProperty('--glass-shadow', '0 20px 50px rgba(0, 0, 0, 0.7)');
    } else {
      root.style.setProperty('--color-bg', '#F4F6FC');
      root.style.setProperty('--color-primary', '#FFFFFF');
      root.style.setProperty('--color-primary-light', '#F8FAFC');
      root.style.setProperty('--color-text', '#0F172A');
      root.style.setProperty('--color-text-muted', '#64748B');
      root.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.75)');
      root.style.setProperty('--glass-border', 'rgba(15, 23, 42, 0.06)');
      root.style.setProperty('--glass-shadow', '0 20px 40px rgba(15, 23, 42, 0.05)');
    }
  }, [darkMode]);

  return (
    <div className="landing-container" style={{ minHeight: '100vh', background: 'var(--color-bg)', color: 'var(--color-text)', position: 'relative', overflowX: 'hidden' }}>
      <AnimatePresence>
        {isLoginOpen && <LoginModal onClose={() => setIsLoginOpen(false)} />}
      </AnimatePresence>

      {/* Floating Animated Grid Background */}
      <div style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'hidden', top: 0, left: 0, pointerEvents: 'none', zIndex: 0, opacity: 0.35 }}>
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(99, 102, 241, 0.08)" strokeWidth="1" />
            </pattern>
            <radialGradient id="aurora-indigo" cx="30%" cy="20%" r="50%">
              <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.15" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="aurora-gold" cx="80%" cy="60%" r="45%">
              <stop offset="0%" stopColor="var(--color-gold)" stopOpacity="0.1" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <rect width="100%" height="100%" fill="url(#aurora-indigo)" />
          <rect width="100%" height="100%" fill="url(#aurora-gold)" />
        </svg>
      </div>

      {/* Navigation */}
      <nav style={{ 
        position: 'fixed', top: '1.5rem', left: '10%', right: '10%', zIndex: 1000, 
        padding: '0.8rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        transition: 'all 0.3s ease'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', cursor: 'pointer' }}>
          <div style={{ width: '40px', height: '40px', background: 'var(--color-primary-light)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(212,175,55,0.25)', boxShadow: 'var(--shadow-neon-gold)' }}>
            <Scale size={22} color="var(--color-gold)" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="font-heading" style={{ fontSize: '1.3rem', fontWeight: 800, lineHeight: 1, letterSpacing: '0.5px', color: 'var(--logo-color)' }}>NYAY SANKALP</span>
            <span style={{ fontSize: '0.65rem', color: 'var(--color-gold)', fontWeight: 700, letterSpacing: '1.5px', marginTop: '2px' }}>न्यायसंकल्प</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
          <a href="#features" style={{ color: 'var(--color-text-muted)', textDecoration: 'none', fontSize: '0.95rem', fontWeight: 500, transition: 'color 0.2s' }} onMouseOver={(e) => e.currentTarget.style.color = 'var(--color-text)'} onMouseOut={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}>Features</a>
          <button 
            onClick={() => setDarkMode(!darkMode)}
            style={{ 
              background: 'none', border: 'none', cursor: 'pointer', 
              color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', 
              justifyContent: 'center', padding: '6px', transition: 'color 0.2s',
              marginRight: '0.2rem'
            }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--color-text)'}
            onMouseOut={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}
            title={darkMode ? "Switch to Light Theme" : "Switch to Dark Theme"}
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button className="btn-gold" style={{ padding: '0.6rem 1.4rem', borderRadius: '12px', fontSize: '0.9rem' }} onClick={() => setIsLoginOpen(true)}>Get Started</button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero section-padding" style={{ 
        minHeight: '100vh', display: 'flex', alignItems: 'center', paddingTop: '160px', 
        position: 'relative', zIndex: 1
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '4rem', width: '100%', alignItems: 'center' }}>
          
          {/* Left Side: Headline */}
          <motion.div 
            initial={{ opacity: 0, x: -40 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(99, 102, 241, 0.08)', border: '1px solid rgba(99, 102, 241, 0.2)', padding: '0.4rem 1rem', borderRadius: '50px', marginBottom: '1.8rem' }}>
              <Zap size={14} color="var(--color-accent-light)" />
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-accent-light)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Next-Gen Indian Legal AI</span>
            </div>
            
            <h1 style={{ fontSize: '4.8rem', lineHeight: 1.1, marginBottom: '1.5rem', letterSpacing: '-1.5px', fontWeight: 800 }}>
              Precision in <span className="text-gradient-gold" style={{ fontStyle: 'italic', fontWeight: 700 }}>Justice</span>,<br/>
              Powered by <span className="text-gradient-ai">Intelligence</span>.
            </h1>
            
            <p style={{ fontSize: '1.25rem', color: 'var(--color-text-muted)', marginBottom: '3rem', maxWidth: '650px', lineHeight: 1.65 }}>
              Nyay Sankalp is the next-generation litigation support platform.
            </p>
            
            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
              <button className="btn-gold" style={{ padding: '1rem 2.5rem', fontSize: '1.05rem', gap: '0.8rem' }} onClick={() => setIsLoginOpen(true)}>
                Launch Workspace <ArrowRight size={18} />
              </button>
              <a href="#features" className="btn-secondary" style={{ padding: '1rem 2rem', fontSize: '1.05rem', textDecoration: 'none' }}>
                Explore Features
              </a>
            </div>
          </motion.div>

          {/* Right Side: Animated Abstract Legal Art */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}
          >
            <div className="animate-float" style={{ position: 'relative', width: '380px', height: '380px' }}>
              {/* Outer Glow Ring */}
              <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '120%', height: '120%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.1) 0%, transparent 70%)', filter: 'blur(10px)', pointerEvents: 'none' }}></div>
              
              {/* Decorative Circle Grids */}
              <svg width="100%" height="100%" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Orbital Path 1 */}
                <circle cx="200" cy="200" r="160" stroke="rgba(212,175,55,0.15)" strokeWidth="1" strokeDasharray="5 5" />
                {/* Orbital Path 2 */}
                <circle cx="200" cy="200" r="120" stroke="rgba(99,102,241,0.2)" strokeWidth="1.5" />
                {/* Orbital Path 3 */}
                <circle cx="200" cy="200" r="80" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                
                {/* Inner Balance Scale Icon Drawing */}
                <g transform="translate(130, 130) scale(1.8)" stroke="url(#goldGradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M40 70V10M40 10H10M40 10H70" strokeWidth="2"/>
                  <path d="M10 25L25 35H40M70 25L55 35H40" />
                  <path d="M10 25L2 60H18L10 25ZM70 25L62 60H78L70 25Z" fill="rgba(212,175,55,0.05)"/>
                  <path d="M25 70H55" strokeWidth="2"/>
                </g>

                {/* Animated Node Particles */}
                <circle cx="90" cy="120" r="6" fill="var(--color-accent)" style={{ filter: 'drop-shadow(0 0 8px var(--color-accent))' }} />
                <circle cx="310" cy="280" r="8" fill="var(--color-gold)" style={{ filter: 'drop-shadow(0 0 10px var(--color-gold))' }} />
                <circle cx="200" cy="40" r="5" fill="#8B5CF6" />
                <circle cx="340" cy="150" r="4" fill="var(--color-accent-light)" />

                {/* Connecting Lines */}
                <line x1="90" y1="120" x2="140" y2="155" stroke="rgba(99,102,241,0.25)" strokeWidth="1" />
                <line x1="310" y1="280" x2="270" y2="250" stroke="rgba(212,175,55,0.25)" strokeWidth="1" />

                <defs>
                  <linearGradient id="goldGradient" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#F3D070" />
                    <stop offset="100%" stopColor="#AA820A" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </motion.div>
        </div>
      </section>



      {/* Features Grid */}
      <section id="features" className="section-padding" style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: '6rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(212,175,55,0.06)', border: '1px solid rgba(212,175,55,0.2)', padding: '0.4rem 1rem', borderRadius: '50px', marginBottom: '1.2rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-gold)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Feature Matrix</span>
          </div>
          <h2 style={{ fontSize: '3.2rem', marginBottom: '1.2rem', fontWeight: 800 }}>Next-Gen Legal Intelligence</h2>
          <p style={{ color: 'var(--color-text-muted)', maxWidth: '700px', margin: '0 auto', fontSize: '1.15rem', lineHeight: 1.6 }}>
            Transforming unstructured legal filings and complex evidence timelines into clean visual dashboards, predictions, and citation reports.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '2.5rem' }}>
          <FeatureCard 
            icon={<Search size={28} />}
            title="Contextual Section Extractor"
            description="Our parser matches factual case incidents to relevant IPC (Indian Penal Code) & CrPC sections, highlighting statutory penalties and compounds."
          />
          <FeatureCard 
            icon={<BarChart size={28} />}
            title="Outcome Predictor Playground"
            description="Simulate trial outcomes and bail likelihood dynamically. Adjust parameters like severity, advocate experience, and evidence strength."
          />
          <FeatureCard 
            icon={<FileText size={28} />}
            title="Neural Case Summarization"
            description="Upload multi-page PDFs or low-resolution image scans. Extract structured facts, timelines, and arguments via intelligent OCR."
          />
          <FeatureCard 
            icon={<Shield size={28} />}
            title="Secure Client Portfolios"
            description="Organize your chamber records. Keep track of active client briefs, case analysis histories, and generated documents."
          />
          <FeatureCard 
            icon={<Globe size={28} />}
            title="Bilingual Search Capability"
            description="Engineered to parse regional Indian court terminology alongside standard English legalese for full coverage."
          />
          <FeatureCard 
            icon={<Zap size={28} />}
            title="AI Strategy Assistant Chat"
            description="Engage in conversation with a neural assistant containing context of your specific case details to formulate defense cross-examinations."
          />
        </div>
      </section>

      {/* Interactive Platform Mockup Showcase */}
      <section id="showcase" className="section-padding" style={{ position: 'relative', zIndex: 1, borderTop: '1px solid rgba(255,255,255,0.03)', background: 'radial-gradient(circle at 50% 0%, rgba(99,102,241,0.04) 0%, transparent 60%)' }}>
        <div style={{ textAlign: 'center', marginBottom: '5rem' }}>
          <h2 style={{ fontSize: '3rem', marginBottom: '1.2rem', fontWeight: 800 }}>Explore the Workspace</h2>
          <p style={{ color: 'var(--color-text-muted)', maxWidth: '650px', margin: '0 auto', fontSize: '1.15rem' }}>
            A unified dashboard designed to fit seamlessly into high-stakes litigation workflows.
          </p>
        </div>

        {/* Dashboard Mockup Panel */}
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0.8rem', background: 'rgba(10,15,36,0.5)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '28px', boxShadow: '0 25px 80px rgba(0,0,0,0.6)' }}>
          <div style={{ background: '#070B19', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.03)', overflow: 'hidden' }}>
            {/* Mock Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 2rem', background: '#0A0F24', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#EF4444' }}></div>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#F59E0B' }}></div>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10B981' }}></div>
              </div>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>nyaysankalp.ai/workspace/case-307</span>
              <div style={{ width: '36px' }}></div>
            </div>
            
            {/* Mock Body */}
            <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', minHeight: '420px' }}>
              {/* Mock Sidebar */}
              <div style={{ background: '#050814', borderRight: '1px solid rgba(255,255,255,0.05)', padding: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '2rem' }}>
                  <Scale size={18} color="var(--color-gold)" />
                  <span style={{ fontSize: '0.9rem', fontWeight: 800 }}>Workspace</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  <div style={{ padding: '0.6rem 0.8rem', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', color: 'var(--color-gold)', fontSize: '0.85rem', fontWeight: 600 }}>Overview</div>
                  <div style={{ padding: '0.6rem 0.8rem', borderRadius: '8px', color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem' }}>Case Folders</div>
                  <div style={{ padding: '0.6rem 0.8rem', borderRadius: '8px', color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem' }}>AI Assistant</div>
                </div>
              </div>
              
              {/* Mock Content */}
              <div style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ fontSize: '1.4rem', fontWeight: 700 }}>State of Maharashtra vs. Aman</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Case Type: Criminal • Section 379 IPC</p>
                  </div>
                  <span style={{ padding: '0.3rem 0.8rem', background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '50px', fontSize: '0.75rem', fontWeight: 700 }}>ANALYZED</span>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem' }}>
                  <div style={{ background: '#0A0F24', padding: '1.5rem', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <h5 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-gold)', marginBottom: '0.8rem' }}>Applicable Sections</h5>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
                      <strong>Section 379 IPC:</strong> Punishment for Theft. Prescribes imprisonment up to three years, or fine, or both, for theft.
                    </p>
                  </div>
                  <div style={{ background: '#0A0F24', padding: '1.5rem', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.04)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>STRENGTH SCORE</span>
                    <span style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--color-accent-light)', lineHeight: 1 }}>82%</span>
                    <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden', marginTop: '5px' }}>
                      <div style={{ width: '82%', height: '100%', background: 'var(--grad-ai)' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="section-padding" style={{ position: 'relative', zIndex: 1, textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.03)', background: 'linear-gradient(180deg, transparent 0%, rgba(10,15,36,0.3) 100%)' }}>
        <div className="premium-card card-gold-hover" style={{ maxWidth: '800px', margin: '0 auto', padding: '4rem 2rem', border: '1px solid rgba(212,175,55,0.1)' }}>
          <h2 style={{ fontSize: '2.8rem', marginBottom: '1.2rem', fontWeight: 800 }}>Ready to Modernize Your Practice?</h2>
          <p style={{ color: 'var(--color-text-muted)', maxWidth: '550px', margin: '0 auto 2.5rem', fontSize: '1.1rem', lineHeight: 1.6 }}>
            Gain direct access to Indian precedents, automated section mappings, and high-fidelity documents.
          </p>
          <button className="btn-gold" style={{ padding: '1rem 2.8rem', fontSize: '1.1rem' }} onClick={() => setIsLoginOpen(true)}>
            Deploy Nyay Sankalp <ChevronRight size={20} />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="section-padding" style={{ background: '#03050c', borderTop: '1px solid rgba(255,255,255,0.05)', color: 'white', position: 'relative', zIndex: 1, paddingBottom: '2.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '3rem', maxWidth: '1100px', margin: '0 auto 2.5rem', textAlign: 'left' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.5rem' }}>
              <Scale size={24} color="var(--color-gold)" />
              <span className="font-heading" style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--logo-color)' }}>NYAY SANKALP</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.6 }}>
              A high-precision litigation intelligence platform for Indian lawyers. Secure, reliable, and powered by domain-adapted neural networks.
            </p>
          </div>
          <div>
            <h5 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 700, marginBottom: '1.2rem' }}>Product</h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', fontSize: '0.85rem' }}>
              <a href="#" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>Workflow Engine</a>
              <a href="#" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>Outcome Simulator</a>
              <a href="#" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>Case Timelines</a>
            </div>
          </div>
          <div>
            <h5 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 700, marginBottom: '1.2rem' }}>Security & Legals</h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', fontSize: '0.85rem' }}>
              <a href="#" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>Privacy Protocol</a>
              <a href="#" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>Terms of Service</a>
              <a href="#" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>Bar Compliance</a>
            </div>
          </div>
        </div>
        
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.09)', paddingTop: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1100px', margin: '0 auto', fontSize: '0.85rem', color: 'var(--color-text-muted)', flexWrap: 'wrap', gap: '1.5rem' }}>
          <p>© 2026 Nyay Sankalp AI. All rights reserved.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>Shaharyar Khan</span>
            <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>|</span>
            <a href="mailto:shaharyar.devprojects@gmail.com" style={{ color: 'var(--color-text-muted)', textDecoration: 'none', transition: 'color 0.2s' }} onMouseOver={(e) => e.currentTarget.style.color = 'var(--color-gold)'} onMouseOut={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}>shaharyar.devprojects@gmail.com</a>
            <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>|</span>
            <a href="https://linkedin.com/in/shaharyar-khan-278051322" target="_blank" rel="noreferrer" style={{ color: 'var(--color-text-muted)', textDecoration: 'none', transition: 'color 0.2s' }} onMouseOver={(e) => e.currentTarget.style.color = 'var(--color-gold)'} onMouseOut={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}>linkedin.com/in/shaharyar-khan-278051322</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
  <motion.div 
    whileHover={{ y: -8, borderColor: 'rgba(99,102,241,0.2)' }} 
    className="premium-card"
    style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--glass-bg)' }}
  >
    <div style={{ 
      width: '48px',
      height: '48px', 
      background: 'rgba(99, 102, 241, 0.08)', 
      border: '1px solid rgba(99, 102, 241, 0.15)',
      borderRadius: '12px', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      color: 'var(--color-accent-light)',
      boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.05)'
    }}>
      {icon}
    </div>
    <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)' }}>{title}</h3>
    <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>{description}</p>
  </motion.div>
);

export default LandingPage;

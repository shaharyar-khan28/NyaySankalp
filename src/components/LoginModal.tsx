import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Scale, Mail, Lock, ShieldCheck, ArrowRight, User, Briefcase } from 'lucide-react';
import { apiService } from '../services/api';

interface LoginModalProps {
  onClose: () => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [firmName, setFirmName] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    
    try {
      if (isLogin) {
        await apiService.login(email, password);
      } else {
        await apiService.signup(email, password, fullName, firmName);
      }
      window.location.href = '/dashboard';
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please verify inputs.');
    } finally {
      setLoading(false);
    }
  };



  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      background: 'rgba(3, 6, 16, 0.85)', backdropFilter: 'blur(16px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
      padding: '2rem'
    }}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 30 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        style={{ 
          background: 'var(--color-primary)', width: '100%', maxWidth: '1000px', height: '620px',
          borderRadius: '28px', position: 'relative', overflow: 'hidden',
          display: 'flex', border: '1px solid rgba(255, 255, 255, 0.06)',
          boxShadow: '0 30px 70px rgba(0, 0, 0, 0.8)'
        }}
      >
        <button onClick={onClose} style={{ position: 'absolute', right: '24px', top: '24px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--color-text-muted)', zIndex: 10, transition: 'all 0.2s' }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#fff'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}
        >
          <X size={20} />
        </button>

        {/* Left Side: Branding & Info */}
        <div style={{ 
          flex: 1, background: 'var(--grad-premium)', color: 'white', padding: '4rem',
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          borderRight: '1px solid rgba(255, 255, 255, 0.05)', position: 'relative'
        }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'radial-gradient(circle at 10% 10%, rgba(99, 102, 241, 0.15) 0%, transparent 60%)', pointerEvents: 'none' }}></div>
          
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '4rem' }}>
              <div style={{ width: '38px', height: '38px', background: 'rgba(212, 175, 55, 0.1)', border: '1px solid rgba(212, 175, 55, 0.25)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Scale size={20} color="var(--color-gold)" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="font-heading" style={{ fontSize: '1.4rem', fontWeight: 800, lineHeight: 1, letterSpacing: '0.5px', color: 'var(--logo-color)' }}>NYAY SANKALP</span>
                <span style={{ fontSize: '0.65rem', color: 'var(--color-gold)', fontWeight: 700, letterSpacing: '1px', marginTop: '2px' }}>न्यायसंकल्प</span>
              </div>
            </div>
            
            <h2 style={{ fontSize: '2.5rem', lineHeight: 1.25, marginBottom: '1.5rem', color: 'white', fontWeight: 800 }}>
              Next-Generation<br/>Legal Intelligence.
            </h2>
            <p style={{ fontSize: '1.05rem', color: 'var(--color-text-muted)', lineHeight: 1.65, marginBottom: '2.5rem' }}>
              Securely access your personalized workspace. Analyze cases, predict trial outcomes, and generate strategies with unparalleled precision.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)', position: 'relative', zIndex: 1 }}>
            <ShieldCheck size={28} color="var(--color-gold)" style={{ flexShrink: 0 }} />
            <div>
              <h4 style={{ color: 'white', fontSize: '1rem', fontWeight: 700, marginBottom: '0.1rem' }}>Enterprise-Grade Security</h4>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>End-to-end encrypted workspace environment.</p>
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div style={{ flex: 1, padding: '3.5rem 3rem', display: 'flex', flexDirection: 'column', background: 'var(--color-primary-light)', overflowY: 'auto' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '2.2rem', color: 'var(--color-text)', marginBottom: '0.4rem', fontWeight: 800 }}>
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
              {isLogin ? 'Enter your details to access your portal.' : 'Register to deploy AI in your legal practice.'}
            </p>
          </div>

          {errorMsg && (
            <div style={{ padding: '0.8rem 1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.15)', color: 'var(--color-danger)', borderRadius: '12px', fontSize: '0.85rem', fontWeight: 500, marginBottom: '1.2rem' }}>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            {!isLogin && (
              <>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-text)' }}>Full Name</label>
                  <div style={{ position: 'relative' }}>
                    <User size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                    <input 
                      type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)}
                      placeholder="Adv. Rajesh Sharma"
                      className="glass-input"
                      style={{ paddingLeft: '3.2rem', padding: '0.85rem 1rem 0.85rem 3.2rem' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-text)' }}>Firm / Chamber Name</label>
                  <div style={{ position: 'relative' }}>
                    <Briefcase size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                    <input 
                      type="text" required value={firmName} onChange={(e) => setFirmName(e.target.value)}
                      placeholder="Sharma & Associates LLP"
                      className="glass-input"
                      style={{ paddingLeft: '3.2rem', padding: '0.85rem 1rem 0.85rem 3.2rem' }}
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-text)' }}>Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                <input 
                  type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="advocate@lawfirm.com"
                  className="glass-input"
                  style={{ paddingLeft: '3.2rem', padding: '0.85rem 1rem 0.85rem 3.2rem' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-text)' }}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                <input 
                  type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="glass-input"
                  style={{ paddingLeft: '3.2rem', padding: '0.85rem 1rem 0.85rem 3.2rem' }}
                />
              </div>
            </div>

            {isLogin && (
              <div style={{ textAlign: 'right', marginTop: '-0.6rem' }}>
                <a href="#" style={{ fontSize: '0.85rem', color: 'var(--color-accent-light)', textDecoration: 'none', fontWeight: 600 }}>Forgot password?</a>
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={loading} style={{ padding: '0.9rem', marginTop: '0.5rem', fontSize: '1rem', justifyContent: 'center', borderRadius: '12px' }}>
              {loading ? 'Authenticating...' : (isLogin ? 'Sign In to Workspace' : 'Create Secure Account')}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>



          <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              onClick={() => {
                setIsLogin(!isLogin);
                setErrorMsg('');
              }} 
              style={{ background: 'none', border: 'none', color: 'var(--color-accent-light)', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem', padding: 0 }}
            >
              {isLogin ? 'Sign Up' : 'Sign In'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginModal;

import React, { useState } from 'react';
import { AuthUser, requestEmailOtp, verifyEmailOtp } from '../api/authApi';
import '../styles/friendMock.css';

interface LoginPageProps {
  onSuccess: (user: AuthUser) => void;
  onBack?: () => void;
  pendingInviteNotice?: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onSuccess,
  onBack,
  pendingInviteNotice,
}) => {
  const [step, setStep] = useState<'details' | 'verify'>('details');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || username.trim().length < 2) {
      setError('Please enter a username (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await requestEmailOtp(email.trim(), username.trim());
      setDevOtpHint(res.dev_otp ?? null);
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!otpCode.trim()) {
      setError('Please enter the verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await verifyEmailOtp(email.trim(), username.trim(), otpCode.trim());
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fm-auth-shell">
      <div className="fm-auth-card">
        <div className="fm-auth-top">
          {onBack && (
            <button type="button" className="fm-pill-btn" onClick={onBack}>
              ← Back
            </button>
          )}
          <span className="fm-auth-brand">
            <img src="/rankup-logo.png" alt="" className="fm-auth-brand-logo" />
            <span>RankUp</span>
          </span>
        </div>

        <h1 className="fm-auth-title">
          {step === 'details' ? 'Sign in' : 'Verify email'}
        </h1>
        {pendingInviteNotice && (
          <p className="fm-auth-sub">Sign in to accept your Friend Mock invitation.</p>
        )}

        {error && <div className="fm-alert fm-alert--error">{error}</div>}
        {devOtpHint && (
          <div className="fm-alert fm-alert--info">
            Local preview mode (SMTP not configured): your code is <strong>{devOtpHint}</strong>
          </div>
        )}

        {step === 'details' ? (
          <form className="fm-form" onSubmit={handleRequestOtp}>
            <label className="fm-field">
              <span>Username</span>
              <input
                type="text"
                placeholder="e.g. Ibrahim"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </label>

            <label className="fm-field">
              <span>Email (Gmail)</span>
              <input
                type="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <button type="submit" className="fm-primary-btn" disabled={loading}>
              {loading ? 'Sending code...' : 'Send Verification Code →'}
            </button>
          </form>
        ) : (
          <form className="fm-form" onSubmit={handleVerifyOtp}>
            <label className="fm-field">
              <span>6-Digit Verification Code</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                required
              />
            </label>

            <button type="submit" className="fm-primary-btn" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify & Enter RankUp →'}
            </button>

            <button
              type="button"
              className="fm-link-btn"
              onClick={() => {
                setStep('details');
                setOtpCode('');
                setDevOtpHint(null);
                setError('');
              }}
            >
              Change email or resend code
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

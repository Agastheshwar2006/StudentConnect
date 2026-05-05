'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const INTEREST_OPTIONS = [
  'Web Development', 'Mobile Apps', 'AI/ML', 'Data Science', 'Cybersecurity',
  'Cloud Computing', 'Blockchain', 'DevOps', 'UI/UX Design', 'Game Development',
  'IoT', 'Open Source', 'Competitive Programming', 'Robotics', 'AR/VR'
];

export default function SignupPage() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    linkedinProfile: '', bio: '', interests: []
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const router = useRouter();

  const toggleInterest = (interest) => {
    setForm(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (!form.linkedinProfile.includes('linkedin.com')) {
      return setError('Please enter a valid LinkedIn profile URL.');
    }

    setLoading(true);
    try {
      await signup({
        name: form.name,
        email: form.email,
        password: form.password,
        linkedinProfile: form.linkedinProfile,
        bio: form.bio,
        interests: form.interests
      });
      router.push('/match');
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <h1>Join Student Connect</h1>
        <p>Create your account and start connecting</p>

        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="input-group">
            <label htmlFor="name">Full Name</label>
            <input id="name" type="text" className="input" placeholder="John Doe"
              value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required />
          </div>
          <div className="input-group">
            <label htmlFor="signup-email">Email</label>
            <input id="signup-email" type="email" className="input" placeholder="you@university.edu"
              value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="input-group">
              <label htmlFor="signup-password">Password</label>
              <input id="signup-password" type="password" className="input" placeholder="••••••••"
                value={form.password} onChange={(e) => setForm({...form, password: e.target.value})} required />
            </div>
            <div className="input-group">
              <label htmlFor="confirm-password">Confirm</label>
              <input id="confirm-password" type="password" className="input" placeholder="••••••••"
                value={form.confirmPassword} onChange={(e) => setForm({...form, confirmPassword: e.target.value})} required />
            </div>
          </div>
          <div className="input-group">
            <label htmlFor="linkedin">LinkedIn Profile *</label>
            <input id="linkedin" type="url" className="input" placeholder="https://linkedin.com/in/yourprofile"
              value={form.linkedinProfile} onChange={(e) => setForm({...form, linkedinProfile: e.target.value})} required />
          </div>
          <div className="input-group">
            <label htmlFor="bio">Bio (optional)</label>
            <textarea id="bio" className="input" placeholder="Tell us about yourself..."
              value={form.bio} onChange={(e) => setForm({...form, bio: e.target.value})} rows={2} />
          </div>
          <div className="input-group">
            <label>Interests (select a few)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              {INTEREST_OPTIONS.map(interest => (
                <button key={interest} type="button"
                  className={`badge ${form.interests.includes(interest) ? '' : ''}`}
                  style={{
                    cursor: 'pointer', border: 'none', padding: '6px 14px', fontSize: '0.8rem',
                    background: form.interests.includes(interest) ? 'var(--accent)' : 'rgba(var(--accent-rgb), 0.1)',
                    color: form.interests.includes(interest) ? '#fff' : 'var(--accent)'
                  }}
                  onClick={() => toggleInterest(interest)}>
                  {interest}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? 'Creating Account...' : '⚡ Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link href="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}

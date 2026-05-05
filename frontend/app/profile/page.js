'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { authAPI } from '@/lib/api';

const INTEREST_OPTIONS = [
  'Web Development', 'Mobile Apps', 'AI/ML', 'Data Science', 'Cybersecurity',
  'Cloud Computing', 'Blockchain', 'DevOps', 'UI/UX Design', 'Game Development',
  'IoT', 'Open Source', 'Competitive Programming', 'Robotics', 'AR/VR'
];

export default function ProfilePage() {
  const { user, loading: authLoading, updateUser } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', bio: '', linkedinProfile: '', interests: [] });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
    if (user) setForm({ name: user.name || '', bio: user.bio || '', linkedinProfile: user.linkedinProfile || '', interests: user.interests || [] });
  }, [user, authLoading, router]);

  const toggleInterest = (interest) => {
    setForm(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authAPI.updateProfile(form);
      updateUser(res.data.user);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  if (authLoading || !user) return <div className="loading-page"><div className="loader"></div></div>;

  return (
    <>
      <Navbar />
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: 8 }}>👤 Your Profile</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Manage your Student Connect profile</p>

        <div className="card" style={{ marginBottom: 24, textAlign: 'center', padding: 32 }}>
          <div className="match-avatar" style={{ margin: '0 auto 16px' }}>
            {user.name?.charAt(0).toUpperCase()}
          </div>
          <h2>{user.name}</h2>
          <p style={{ color: 'var(--text-secondary)' }}>{user.email}</p>
        </div>

        {saved && (
          <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: 'var(--success)', padding: '10px 16px', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: '0.9rem' }}>
            ✅ Profile updated successfully!
          </div>
        )}

        <form onSubmit={handleSave} className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="input-group">
              <label htmlFor="profile-name">Name</label>
              <input id="profile-name" className="input" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
            </div>
            <div className="input-group">
              <label htmlFor="profile-linkedin">LinkedIn Profile</label>
              <input id="profile-linkedin" className="input" value={form.linkedinProfile} onChange={(e) => setForm({...form, linkedinProfile: e.target.value})} />
            </div>
            <div className="input-group">
              <label htmlFor="profile-bio">Bio</label>
              <textarea id="profile-bio" className="input" value={form.bio} onChange={(e) => setForm({...form, bio: e.target.value})} rows={3} />
            </div>
            <div className="input-group">
              <label>Interests</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {INTEREST_OPTIONS.map(interest => (
                  <button key={interest} type="button"
                    style={{
                      cursor: 'pointer', border: 'none', padding: '6px 14px',
                      borderRadius: 100, fontSize: '0.8rem', fontWeight: 600, fontFamily: 'var(--font-main)',
                      background: form.interests.includes(interest) ? 'var(--accent)' : 'rgba(var(--accent-rgb), 0.1)',
                      color: form.interests.includes(interest) ? '#fff' : 'var(--accent)',
                      transition: 'var(--transition)'
                    }}
                    onClick={() => toggleInterest(interest)}>
                    {interest}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : '💾 Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

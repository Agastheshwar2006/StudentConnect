'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { hackathonAPI } from '@/lib/api';

const BANNERS = ['🚀', '💻', '🔐', '🌐', '📱', '🤖', '⛓️', '📊'];
const GRADIENTS = [
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
  'linear-gradient(135deg, #0ea5e9, #6366f1)',
  'linear-gradient(135deg, #f43f5e, #ec4899)',
  'linear-gradient(135deg, #10b981, #059669)',
  'linear-gradient(135deg, #f59e0b, #d97706)',
  'linear-gradient(135deg, #8b5cf6, #a855f7)',
  'linear-gradient(135deg, #ef4444, #f97316)',
  'linear-gradient(135deg, #14b8a6, #0ea5e9)',
];

export default function HackathonsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', city: '', online: '', tag: '' });
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) fetchHackathons();
  }, [user, filters]);

  const fetchHackathons = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.city) params.city = filters.city;
      if (filters.online) params.online = filters.online;
      if (filters.tag) params.tag = filters.tag;
      const res = await hackathonAPI.getAll(params);
      setHackathons(res.data.hackathons || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const registerForHackathon = async (id) => {
    setRegistering(true);
    try {
      await hackathonAPI.register(id);
      alert('Registered successfully!');
      fetchHackathons();
      setSelectedHackathon(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Registration failed.');
    }
    finally { setRegistering(false); }
  };

  if (authLoading || !user) return <div className="loading-page"><div className="loader"></div></div>;

  return (
    <>
      <Navbar />
      <div className="hackathon-page">
        <div className="hackathon-header">
          <h1>🏆 Hackathons & Events</h1>
          <p>Discover exciting hackathons, workshops, and meetups near you</p>
        </div>

        <div className="hackathon-filters">
          <input className="input" placeholder="🔍 Search hackathons..." value={filters.search}
            onChange={(e) => setFilters({...filters, search: e.target.value})} />
          <input className="input" placeholder="📍 City" value={filters.city}
            onChange={(e) => setFilters({...filters, city: e.target.value})} />
          <select className="input" value={filters.online}
            onChange={(e) => setFilters({...filters, online: e.target.value})}>
            <option value="">All Modes</option>
            <option value="false">🏢 Offline</option>
            <option value="true">🌐 Online</option>
          </select>
          <select className="input" value={filters.tag}
            onChange={(e) => setFilters({...filters, tag: e.target.value})}>
            <option value="">All Topics</option>
            <option value="AI">AI/ML</option>
            <option value="Web Development">Web Dev</option>
            <option value="Blockchain">Blockchain</option>
            <option value="Cybersecurity">Security</option>
            <option value="Mobile">Mobile</option>
            <option value="Data Science">Data Science</option>
            <option value="Open Source">Open Source</option>
          </select>
        </div>

        {loading ? <div className="loader"></div> : (
          <div className="hackathon-grid">
            {hackathons.length === 0 ? (
              <div className="empty-state" style={{ gridColumn: '1/-1' }}>
                <div className="emoji">🔍</div>
                <h3>No hackathons found</h3>
                <p>Try adjusting your filters</p>
              </div>
            ) : hackathons.map((h, i) => (
              <div key={h._id} className="hackathon-card" onClick={() => setSelectedHackathon(h)}>
                <div className="hackathon-card-banner" style={{ background: GRADIENTS[i % GRADIENTS.length] }}>
                  {BANNERS[i % BANNERS.length]}
                  <span className="hackathon-card-type">
                    <span className={`badge ${h.location?.isOnline ? 'badge-success' : 'badge-warning'}`}>
                      {h.location?.isOnline ? '🌐 Online' : '🏢 Offline'}
                    </span>
                  </span>
                </div>
                <div className="hackathon-card-body">
                  <h3>{h.title}</h3>
                  <div className="organizer">by {h.organizer} • {h.organizerType}</div>
                  <div className="hackathon-card-meta">
                    <span>📅 {new Date(h.startDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} - {new Date(h.endDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    <span>📍 {h.location?.isOnline ? 'Online' : `${h.location?.city}, ${h.location?.country}`}</span>
                    {h.maxParticipants > 0 && <span>👥 {h.registeredUsers?.length || 0}/{h.maxParticipants} registered</span>}
                  </div>
                  <div className="hackathon-card-tags">
                    {h.tags?.slice(0, 3).map(t => <span key={t} className="badge">{t}</span>)}
                  </div>
                </div>
                <div className="hackathon-card-footer">
                  <span className="hackathon-prize">🏅 {h.prizePool || 'TBA'}</span>
                  <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); registerForHackathon(h._id); }}>
                    Register
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedHackathon && (
          <div className="modal-overlay" onClick={() => setSelectedHackathon(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{selectedHackathon.title}</h2>
                <button className="modal-close" onClick={() => setSelectedHackathon(null)}>✕</button>
              </div>
              <div className="modal-body">
                <p>{selectedHackathon.description}</p>
                <div className="modal-detail-row"><strong>Organizer</strong> {selectedHackathon.organizer} ({selectedHackathon.organizerType})</div>
                <div className="modal-detail-row"><strong>Location</strong> {selectedHackathon.location?.isOnline ? 'Online' : `${selectedHackathon.location?.venue}, ${selectedHackathon.location?.city}`}</div>
                <div className="modal-detail-row"><strong>Dates</strong> {new Date(selectedHackathon.startDate).toLocaleDateString()} - {new Date(selectedHackathon.endDate).toLocaleDateString()}</div>
                <div className="modal-detail-row"><strong>Deadline</strong> {new Date(selectedHackathon.registrationDeadline).toLocaleDateString()}</div>
                <div className="modal-detail-row"><strong>Prize Pool</strong> {selectedHackathon.prizePool || 'TBA'}</div>
                {selectedHackathon.website && <div className="modal-detail-row"><strong>Website</strong> <a href={selectedHackathon.website} target="_blank" rel="noopener">{selectedHackathon.website}</a></div>}
                <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
                  <button className="btn btn-primary" onClick={() => registerForHackathon(selectedHackathon._id)} disabled={registering}>
                    {registering ? 'Registering...' : '🎯 Register Now'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

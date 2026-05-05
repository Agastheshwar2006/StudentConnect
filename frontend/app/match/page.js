'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { matchAPI, chatAPI } from '@/lib/api';
import { getSocket } from '@/lib/socket';

export default function MatchPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [match, setMatch] = useState(null);
  const [matchType, setMatchType] = useState('random');
  const [matchLoading, setMatchLoading] = useState(false);
  const [commonInterests, setCommonInterests] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [typing, setTyping] = useState(false);
  const [abuseWarning, setAbuseWarning] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callActive, setCallActive] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const messagesEndRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnection = useRef(null);
  const socketRef = useRef(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      socketRef.current = getSocket();
      const socket = socketRef.current;
      if (!socket) return;

      socket.on('message:received', (msg) => {
        setMessages(prev => [...prev, msg]);
      });
      socket.on('typing:start', () => setTyping(true));
      socket.on('typing:stop', () => setTyping(false));
      socket.on('message:abuse-warning', (data) => {
        setAbuseWarning(data.message);
        setTimeout(() => setAbuseWarning(''), 5000);
      });
      socket.on('video:incoming-call', (data) => setIncomingCall(data));
      socket.on('video:call-accepted', () => startVideoCall());
      socket.on('video:call-rejected', () => {
        setCallActive(false);
        alert('Call was declined.');
      });
      socket.on('video:offer', async (data) => {
        if (peerConnection.current) {
          await peerConnection.current.setRemoteDescription(new RTCSessionDescription(data.offer));
          const answer = await peerConnection.current.createAnswer();
          await peerConnection.current.setLocalDescription(answer);
          socket.emit('video:answer', { to: data.from, answer });
        }
      });
      socket.on('video:answer', async (data) => {
        if (peerConnection.current) {
          await peerConnection.current.setRemoteDescription(new RTCSessionDescription(data.answer));
        }
      });
      socket.on('video:ice-candidate', async (data) => {
        if (peerConnection.current && data.candidate) {
          await peerConnection.current.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
      });
      socket.on('video:call-ended', () => endVideoCall());
      socket.on('room:user-left', () => {
        setMatch(null); setShowChat(false); setMessages([]); endVideoCall();
      });

      return () => {
        socket.off('message:received');
        socket.off('typing:start');
        socket.off('typing:stop');
        socket.off('message:abuse-warning');
        socket.off('video:incoming-call');
        socket.off('video:call-accepted');
        socket.off('video:call-rejected');
        socket.off('video:offer');
        socket.off('video:answer');
        socket.off('video:ice-candidate');
        socket.off('video:call-ended');
        socket.off('room:user-left');
      };
    }
  }, [user]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const findMatch = async (type) => {
    setMatchLoading(true); setMatch(null); setShowChat(false);
    setMessages([]); setCommonInterests([]); setMatchType(type);
    try {
      const res = type === 'interest' ? await matchAPI.interestMatch() : await matchAPI.randomMatch();
      if (res.data.match) {
        setMatch(res.data.match);
        setCommonInterests(res.data.match.commonInterests || []);
        socketRef.current?.emit('room:join', res.data.match.roomId);
        const msgRes = await chatAPI.getMessages(res.data.match.roomId);
        setMessages(msgRes.data.messages || []);
      }
    } catch (err) { console.error('Match error:', err); }
    finally { setMatchLoading(false); }
  };

  const findNext = async () => {
    if (match) {
      socketRef.current?.emit('room:leave', match.roomId);
      endVideoCall();
    }
    setMatchLoading(true); setShowChat(false); setMessages([]);
    try {
      const res = await matchAPI.nextMatch({ currentMatchId: match?.roomId, type: matchType });
      if (res.data.match) {
        setMatch(res.data.match);
        setCommonInterests(res.data.match.commonInterests || []);
        socketRef.current?.emit('room:join', res.data.match.roomId);
      } else { setMatch(null); }
    } catch (err) { console.error(err); }
    finally { setMatchLoading(false); }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !match) return;
    socketRef.current?.emit('message:send', {
      content: newMessage.trim(), receiverId: match.user._id, roomId: match.roomId
    });
    setNewMessage('');
    socketRef.current?.emit('typing:stop', { roomId: match.roomId });
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    socketRef.current?.emit('typing:start', { roomId: match.roomId });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socketRef.current?.emit('typing:stop', { roomId: match.roomId });
    }, 1500);
  };

  const requestVideoCall = () => {
    if (!match) return;
    socketRef.current?.emit('video:call-request', { roomId: match.roomId, to: match.user._id });
    setCallActive(true);
  };

  const acceptCall = async () => {
    setIncomingCall(null);
    socketRef.current?.emit('video:call-accept', { to: incomingCall.from, roomId: incomingCall.roomId });
    await startVideoCall();
  };

  const rejectCall = () => {
    socketRef.current?.emit('video:call-reject', { to: incomingCall.from });
    setIncomingCall(null);
  };

  const startVideoCall = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      peerConnection.current = pc;

      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current?.emit('video:ice-candidate', {
            to: match.user._id, candidate: event.candidate
          });
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socketRef.current?.emit('video:offer', { to: match.user._id, offer });

      setShowVideo(true); setCallActive(true);
    } catch (err) { console.error('Video error:', err); alert('Could not access camera/microphone.'); }
  }, [match]);

  const endVideoCall = () => {
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }
    if (localVideoRef.current?.srcObject) {
      localVideoRef.current.srcObject.getTracks().forEach(t => t.stop());
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current?.srcObject) {
      remoteVideoRef.current.srcObject = null;
    }
    if (match) socketRef.current?.emit('video:end-call', { to: match.user._id });
    setShowVideo(false); setCallActive(false);
  };

  const reportUser = async () => {
    if (!reportReason.trim()) return;
    try {
      await matchAPI.reportUser({ userId: match.user._id, reason: reportReason });
      setShowReport(false); setReportReason('');
      alert('User reported successfully.');
    } catch (err) { console.error(err); }
  };

  const blockUser = async () => {
    if (!match) return;
    try {
      await matchAPI.blockUser({ userId: match.user._id });
      socketRef.current?.emit('room:leave', match.roomId);
      setMatch(null); setShowChat(false); setMessages([]); endVideoCall();
      alert('User blocked.');
    } catch (err) { console.error(err); }
  };

  if (authLoading || !user) return <div className="loading-page"><div className="loader"></div></div>;

  return (
    <>
      <Navbar />
      <div className="match-page">
        <div className="match-header">
          <h1>🎯 Find Your Match</h1>
          <p>Connect with students who share your passion</p>
        </div>

        <div className="match-actions">
          <button className="btn btn-primary" onClick={() => findMatch('random')} disabled={matchLoading}>
            🎲 Random Match
          </button>
          <button className="btn btn-secondary" onClick={() => findMatch('interest')} disabled={matchLoading}>
            💡 Interest Match
          </button>
          {match && (
            <button className="btn btn-secondary" onClick={findNext} disabled={matchLoading}>
              ⏭️ Next
            </button>
          )}
        </div>

        {matchLoading && <div className="loader"></div>}

        {!match && !matchLoading && (
          <div className="empty-state">
            <div className="emoji">👋</div>
            <h3>Ready to connect?</h3>
            <p>Click a button above to find a student to chat with!</p>
          </div>
        )}

        {match && !showChat && !showVideo && (
          <div className="match-card">
            <div className="match-avatar">{match.user.name?.charAt(0).toUpperCase()}</div>
            <h2>{match.user.name}</h2>
            {match.user.bio && <p className="match-bio">{match.user.bio}</p>}
            {commonInterests.length > 0 && (
              <>
                <div className="common-interests-label">✨ {commonInterests.length} shared interests</div>
                <div className="match-interests">
                  {commonInterests.map(i => <span key={i} className="badge badge-success">{i}</span>)}
                </div>
              </>
            )}
            {match.user.interests?.length > 0 && (
              <div className="match-interests">
                {match.user.interests.map(i => <span key={i} className="badge">{i}</span>)}
              </div>
            )}
            <div className="match-card-actions">
              <button className="btn btn-primary" onClick={() => setShowChat(true)}>💬 Chat</button>
              <button className="btn btn-secondary" onClick={requestVideoCall}>📹 Video Call</button>
              <a href={match.user.linkedinProfile} target="_blank" rel="noopener" className="btn btn-ghost btn-sm">🔗 LinkedIn</a>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowReport(true)}>⚠️ Report</button>
              <button className="btn btn-ghost btn-sm" onClick={blockUser} style={{color:'var(--danger)'}}>🚫 Block</button>
            </div>
          </div>
        )}

        {match && showChat && !showVideo && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="chat-header">
              <div className="chat-header-info">
                <div className="chat-header-avatar">{match.user.name?.charAt(0)}</div>
                <div>
                  <h3>{match.user.name}<span className="online-dot"></span></h3>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost btn-sm" onClick={requestVideoCall}>📹</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowChat(false)}>✕</button>
              </div>
            </div>
            <div className="chat-messages" style={{ height: 400 }}>
              {messages.length === 0 && (
                <div className="empty-state" style={{ padding: 20 }}>
                  <p>Say hi to {match.user.name}! 👋</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={msg._id || i} className={`message ${msg.sender?._id === user._id || msg.sender === user._id ? 'message-sent' : 'message-received'}`}>
                  <div className="message-bubble">{msg.content}</div>
                  <div className="message-time">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                </div>
              ))}
              {typing && <div className="typing-indicator">typing...</div>}
              <div ref={messagesEndRef} />
            </div>
            {abuseWarning && <div className="error-msg" style={{ margin: '0 16px' }}>{abuseWarning}</div>}
            <form className="chat-input-area" onSubmit={sendMessage}>
              <input className="input" placeholder="Type a message..." value={newMessage}
                onChange={handleTyping} autoFocus />
              <button type="submit" className="chat-send-btn">➤</button>
            </form>
          </div>
        )}

        {showVideo && (
          <div style={{ marginTop: 20 }}>
            <div className="video-container">
              <div className="video-wrapper">
                <video ref={localVideoRef} autoPlay muted playsInline />
                <label>You</label>
              </div>
              <div className="video-wrapper">
                <video ref={remoteVideoRef} autoPlay playsInline />
                <label>{match?.user.name}</label>
              </div>
            </div>
            <div className="video-controls">
              <button className="btn btn-icon btn-end" onClick={endVideoCall} title="End Call">📞</button>
              <button className="btn btn-icon" onClick={() => setShowChat(!showChat)} title="Toggle Chat">💬</button>
            </div>
          </div>
        )}

        {incomingCall && (
          <>
            <div className="video-overlay" onClick={rejectCall}></div>
            <div className="video-incoming">
              <h3>📹 Incoming Video Call</h3>
              <p>{incomingCall.fromName} wants to video chat</p>
              <div className="video-incoming-actions">
                <button className="btn btn-primary" onClick={acceptCall}>✅ Accept</button>
                <button className="btn btn-danger" onClick={rejectCall}>❌ Decline</button>
              </div>
            </div>
          </>
        )}

        {showReport && (
          <>
            <div className="video-overlay" onClick={() => setShowReport(false)}></div>
            <div className="video-incoming">
              <h3>⚠️ Report User</h3>
              <p>Report {match?.user.name} for inappropriate behavior</p>
              <div className="report-form">
                <textarea className="input" placeholder="Describe the issue..." value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)} rows={3} />
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                  <button className="btn btn-danger" onClick={reportUser}>Submit Report</button>
                  <button className="btn btn-secondary" onClick={() => setShowReport(false)}>Cancel</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

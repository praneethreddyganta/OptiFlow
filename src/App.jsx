import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  MapPin, 
  Calendar, 
  Users, 
  Wallet, 
  ShieldAlert, 
  CheckCircle, 
  XCircle, 
  ArrowRight, 
  QrCode, 
  RefreshCw, 
  Flame, 
  Award,
  Bell
} from 'lucide-react';

// Initial Mock Data
const INITIAL_EVENTS = [
  {
    id: 'ff-devfest',
    title: 'FlutterFlow India DevFest',
    description: 'The biggest regional developer gathering for FlutterFlow builders. High demand, strict limit.',
    date_time: '2026-07-06T10:00:00Z',
    location_name: 'Bangalore Tech Hub',
    max_capacity: 5,
    confirmed_count: 3,
    staking_amount: 99.0,
    tags: ['FlutterFlow', 'Mobile', 'UI/UX']
  }
];

const INITIAL_WAITLIST = [
  { id: 'user-1', name: 'Rohan Sharma', reputation: 95, speed: 85, staked: true, priority: 95 * 0.4 + 85 * 0.2 + 10 },
  { id: 'user-2', name: 'Aarav Mehta', reputation: 80, speed: 90, staked: false, priority: 80 * 0.4 + 90 * 0.2 },
  { id: 'user-3', name: 'Priya Patel', reputation: 45, speed: 70, staked: true, priority: 45 * 0.4 + 70 * 0.2 + 10 },
  { id: 'user-4', name: 'Kunal Sen', reputation: 30, speed: 40, staked: false, priority: 30 * 0.4 + 40 * 0.2 }
];

export default function App() {
  // App States
  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [waitlist, setWaitlist] = useState(INITIAL_WAITLIST);
  const [walletBalance, setWalletBalance] = useState(300.0);
  const [registration, setRegistration] = useState(null); // null, 'Waitlisted', 'Reserved', 'Confirmed', 'CheckedIn', 'Declined'
  const [isStaked, setIsStaked] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [stakingSelection, setStakingSelection] = useState('standard'); // 'standard' or 'staked'
  const [notifications, setNotifications] = useState([]);
  const [transactions, setTransactions] = useState([
    { id: 'tx-init', type: 'Deposit', amount: 300, timestamp: '13:00' }
  ]);

  // Priority queue variables for waitlist candidate additions
  const [customName, setCustomName] = useState('');
  const [customRep, setCustomRep] = useState(80);
  const [customStaked, setCustomStaked] = useState(false);

  // Helper: Trigger Notification Banner
  const addNotification = (title, message) => {
    const newNotif = { id: Date.now(), title, message };
    setNotifications(prev => [newNotif, ...prev]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== newNotif.id));
    }, 5000);
  };

  // Helper: Log Transaction
  const addTransaction = (type, amount) => {
    setTransactions(prev => [
      { id: `tx-${Date.now()}`, type, amount, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      ...prev
    ]);
  };

  // Priority sorting helper
  const getSortedWaitlist = () => {
    return [...waitlist].sort((a, b) => b.priority - a.priority);
  };

  // Submit Application Handler
  const handleApplySubmit = () => {
    setShowApplyModal(false);
    if (stakingSelection === 'staked') {
      if (walletBalance < 99) {
        addNotification("❌ Insufficient Funds", "Please add money to your Event Wallet to complete priority staking.");
        return;
      }
      setWalletBalance(prev => prev - 99);
      setIsStaked(true);
      addTransaction('Stake Locked', -99);
      
      // Determine if they get dynamic seat or waitlist
      if (events[0].confirmed_count < events[0].max_capacity) {
        setRegistration('Reserved');
        setEvents(prev => [{ ...prev[0], confirmed_count: prev[0].confirmed_count + 1 }]);
        addNotification("⏳ Seat Reserved!", "Your ticket is reserved. You must double-confirm to get your QR code.");
      } else {
        setRegistration('Waitlisted');
        addNotification("📋 Waitlisted (Priority)", "You have been added to the waitlist with a priority bonus.");
      }
    } else {
      setIsStaked(false);
      setRegistration('Waitlisted');
      addNotification("📋 Waitlisted (Standard)", "You are on the standard waitlist queue.");
    }
  };

  // User Double Confirmation
  const handleDoubleConfirm = () => {
    setRegistration('Confirmed');
    addNotification("✅ Ticket Confirmed!", "Your entry QR code is now active. See you at the venue!");
  };

  // User Seat Cancellation
  const handleCancelSeat = () => {
    if (isStaked) {
      setWalletBalance(prev => prev + 99);
      addTransaction('Stake Refunded', 99);
    }
    setRegistration('Declined');
    
    // Decrement confirmed counts
    if (registration === 'Confirmed' || registration === 'Reserved') {
      setEvents(prev => [{ ...prev[0], confirmed_count: Math.max(0, prev[0].confirmed_count - 1) }]);
    }
    
    addNotification("ℹ️ Seat Released", "Your slot was successfully released. Escrow stakes refunded.");

    // Trigger Waitlist promotion logic
    triggerWaitlistPromotion();
  };

  // Backend Trigger Simulator: Waitlist Promotion
  const triggerWaitlistPromotion = () => {
    setTimeout(() => {
      const sorted = getSortedWaitlist();
      if (sorted.length > 0) {
        const promotedCandidate = sorted[0];
        
        // Remove promoted from waitlist
        setWaitlist(prev => prev.filter(c => c.id !== promotedCandidate.id));
        
        // Output alert
        addNotification(
          "🔔 Promotion Alert (System)",
          `${promotedCandidate.name} secured a seat! Verification notification dispatched.`
        );
      }
    }, 1000);
  };

  // Simulator Control: Force Timeout
  const forceTimeoutRelease = () => {
    if (registration === 'Reserved') {
      setRegistration('Declined');
      setEvents(prev => [{ ...prev[0], confirmed_count: Math.max(0, prev[0].confirmed_count - 1) }]);
      addNotification("⏳ Deadline Expired (System)", "User registration timed out. Seat released.");
      triggerWaitlistPromotion();
    } else {
      addNotification("ℹ️ Simulator", "No unconfirmed reserved tickets found to expire.");
    }
  };

  // Simulator Control: Scan QR at Door
  const scanQrAtDoor = () => {
    if (registration === 'Confirmed') {
      setRegistration('CheckedIn');
      if (isStaked) {
        setWalletBalance(prev => prev + 99);
        addTransaction('Stake Refunded', 99);
        addNotification("🎉 Checked In!", "Check-in recorded. Stake deposit of ₹99 returned to your wallet.");
      } else {
        addNotification("🎉 Checked In!", "Attendance check-in successfully recorded.");
      }
    } else {
      addNotification("⚠️ Scanning Error", "Only fully confirmed tickets can be scanned at the door.");
    }
  };

  // Add custom waitlist user
  const handleAddWaitlistUser = (e) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const basePriority = customRep * 0.4 + 50 * 0.2;
    const finalPriority = customStaked ? basePriority + 10 : basePriority;

    const newUser = {
      id: `user-${Date.now()}`,
      name: customName,
      reputation: parseInt(customRep),
      speed: 50,
      staked: customStaked,
      priority: finalPriority
    };

    setWaitlist(prev => [...prev, newUser]);
    addNotification("📋 Waitlist Updated", `${customName} added with score ${finalPriority.toFixed(1)}`);
    setCustomName('');
  };

  return (
    <div className="container">
      {/* Dynamic Push Notifications Visualizer */}
      <div style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 100, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {notifications.map(n => (
          <div key={n.id} className="card glow-active" style={{ minWidth: '300px', background: 'rgba(15, 23, 42, 0.9)', borderLeft: '4px solid var(--primary)', padding: '1rem', animation: 'slideIn 0.3s ease' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              <Bell size={16} className="text-primary" />
              {n.title}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{n.message}</p>
          </div>
        ))}
      </div>

      {/* Header */}
      <header style={{ marginBottom: '2.5rem', textAlign: 'left', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Flame size={32} color="#3B82F6" />
          <h1>OptiFlow Sandbox</h1>
        </div>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
          Interactive Simulator Dashboard & Logic Engine • FlutterFlow Champions League Entry
        </p>
      </header>

      <div className="grid">
        {/* ================= LEFT COLUMN: ATTENDEE PORTAL ================= */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Wallet Widget */}
          <div className="card">
            <h2 className="card-title">
              <Wallet size={20} color="#3B82F6" />
              Event Wallet Balance
            </h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
              <div>
                <p style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
                  ₹{walletBalance.toFixed(2)}
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Staking Pool Balance (Escrow Integration Mocked)</p>
              </div>
              <button 
                onClick={() => {
                  setWalletBalance(prev => prev + 100);
                  addTransaction('Deposit', 100);
                  addNotification("💰 Funds Added", "Added ₹100.00 to your virtual Event Wallet.");
                }} 
                className="btn btn-secondary"
              >
                <Plus size={16} /> Add ₹100
              </button>
            </div>
          </div>

          {/* Browse / Event Card */}
          <div className="card">
            <h2 className="card-title">
              <Plus size={20} color="#3B82F6" />
              Active Discover Events
            </h2>
            
            {events.map(ev => (
              <div key={ev.id} style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1rem', marginTop: '1rem', background: 'rgba(15, 23, 42, 0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ fontSize: '1.15rem' }}>{ev.title}</h3>
                  <span className="badge badge-confirmed">₹{ev.staking_amount} Staking Fee</span>
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.5rem 0' }}>{ev.description}</p>
                
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)', margin: '1rem 0' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Calendar size={14} /> Tomorrow, 10:00 AM
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <MapPin size={14} /> Bangalore Tech Hub
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Users size={14} /> Cap: {ev.confirmed_count}/{ev.max_capacity} filled
                  </span>
                </div>

                {/* Staking Selection Trigger Button */}
                {!registration && (
                  <button onClick={() => setShowApplyModal(true)} className="btn btn-primary" style={{ width: '100%' }}>
                    Register & Apply
                  </button>
                )}
                {registration && (
                  <div style={{ padding: '0.75rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px dashed var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className={`badge badge-${registration.toLowerCase()}`}>{registration}</span>
                      {isStaked && <span style={{ fontSize: '0.75rem', color: 'var(--secondary)' }}>• Staked Deposit Locked</span>}
                    </span>
                    <button onClick={handleCancelSeat} className="btn btn-danger" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
                      Release Ticket
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Attendee Ticket Screen Visualization */}
          {registration && (
            <div className="card">
              <h2 className="card-title">
                <QrCode size={20} color="#3B82F6" />
                Active Ticket Visualizer
              </h2>

              <div style={{ marginTop: '1.25rem', border: '2px dashed var(--border-color)', borderRadius: '16px', padding: '1.5rem', background: 'rgba(30, 41, 59, 0.1)', textAlign: 'center', position: 'relative' }}>
                
                {/* Visual Opacity Overlays for states */}
                {(registration === 'Waitlisted' || registration === 'Declined' || registration === 'CheckedIn') && (
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(11, 15, 25, 0.85)', borderRadius: '14px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 10 }}>
                    {registration === 'Waitlisted' && (
                      <>
                        <ShieldAlert size={48} color="var(--warning)" style={{ marginBottom: '0.5rem' }} />
                        <h4 style={{ color: 'var(--warning)' }}>Waitlist Queue Active</h4>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', padding: '0 1.5rem' }}>Your profile has been prioritized. You will automatically secure a seat when one is released.</p>
                      </>
                    )}
                    {registration === 'Declined' && (
                      <>
                        <XCircle size={48} color="var(--error)" style={{ marginBottom: '0.5rem' }} />
                        <h4 style={{ color: 'var(--error)' }}>Ticket Cancelled / Released</h4>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>You are no longer registered for this event.</p>
                      </>
                    )}
                    {registration === 'CheckedIn' && (
                      <>
                        <CheckCircle size={48} color="var(--secondary)" style={{ marginBottom: '0.5rem' }} />
                        <h4 style={{ color: 'var(--secondary)' }}>Checked In Successful</h4>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Reputation increased. Deposit refunded.</p>
                      </>
                    )}
                  </div>
                )}

                {/* Reserved / Awaiting Confirm Panel */}
                {registration === 'Reserved' && (
                  <div style={{ marginBottom: '1.5rem', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '8px', padding: '1rem' }}>
                    <p style={{ fontSize: '0.85rem', color: 'var(--warning)', fontWeight: 600 }}>⚠️ Double-Confirmation Required</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.25rem 0' }}>Please confirm attendance to activate your QR code before the release deadline.</p>
                    <button onClick={handleDoubleConfirm} className="btn btn-primary" style={{ width: '100%', marginTop: '0.75rem', fontSize: '0.8rem', padding: '0.5rem' }}>
                      Double Confirm
                    </button>
                  </div>
                )}

                {/* General Event details inside ticket visual */}
                <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>Ticket Entry Code</p>
                <div style={{ background: '#FFF', padding: '1rem', width: '160px', height: '160px', margin: '1rem auto', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                  {/* Mock QR Code block */}
                  <div style={{ width: '130px', height: '130px', background: 'repeating-conic-gradient(#000 0% 25%, #FFF 0% 50%) 50% / 20px 20px', opacity: registration === 'Confirmed' ? 0.95 : 0.15 }}></div>
                </div>

                <h4 style={{ fontFamily: 'var(--font-heading)' }}>{events[0].title}</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Bengaluru Tech Hub • July 6, 10:00 AM</p>
              </div>
            </div>
          )}
        </section>

        {/* ================= RIGHT COLUMN: ORGANIZER PANEL & SIMULATION ================= */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Simulator Console Controls */}
          <div className="card">
            <h2 className="card-title">
              <RefreshCw size={20} color="#3B82F6" />
              Demo Simulator Console
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Simulate actions normally driven by background cloud trigger loops.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button 
                onClick={forceTimeoutRelease} 
                className="btn btn-secondary" 
                style={{ justifyContent: 'space-between' }}
              >
                <span>🕒 Simulate 2-Hour Expiration Timeout</span>
                <ArrowRight size={14} />
              </button>
              
              <button 
                onClick={scanQrAtDoor} 
                className="btn btn-secondary" 
                style={{ justifyContent: 'space-between' }}
              >
                <span>📷 Scan QR Code (Simulate Check-in)</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {/* Live Waitlist Priority Queue Panel */}
          <div className="card">
            <h2 className="card-title">
              <Award size={20} color="#3B82F6" />
              Active Waitlist Priority Queue
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.25rem' }}>
              {getSortedWaitlist().map((w, index) => (
                <div key={w.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem', marginRight: '0.5rem', color: 'var(--text-secondary)' }}>#{index + 1}</span>
                    <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{w.name}</span>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Reputation: {w.reputation}</span>
                      {w.staked && <span style={{ fontSize: '0.7rem', color: 'var(--secondary)' }}>• Staked</span>}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '0.95rem' }}>{w.priority.toFixed(1)}</div>
                    <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Priority Score</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Form to inject new waitlist users */}
            <form onSubmit={handleAddWaitlistUser} style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
              <h4 style={{ fontSize: '0.875rem', marginBottom: '0.75rem' }}>Inject Candidate for Demo</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <input 
                  type="text" 
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Full Name" 
                  style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', padding: '0.5rem', borderRadius: '6px', color: 'white', fontSize: '0.85rem' }} 
                />
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Reputation (1-100):</label>
                  <input 
                    type="number" 
                    value={customRep}
                    onChange={(e) => setCustomRep(e.target.value)}
                    max="100" 
                    min="1" 
                    style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)', padding: '0.35rem', borderRadius: '6px', color: 'white', width: '60px', fontSize: '0.85rem' }} 
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem' }}>
                  <input 
                    type="checkbox" 
                    id="injectStaked"
                    checked={customStaked}
                    onChange={(e) => setCustomStaked(e.target.checked)}
                  />
                  <label htmlFor="injectStaked" style={{ color: 'var(--text-secondary)' }}>Staked (Refundable Deposit Locked)</label>
                </div>
                <button type="submit" className="btn btn-secondary" style={{ padding: '0.5rem' }}>
                  Add to Queue
                </button>
              </div>
            </form>
          </div>

          {/* Ledger / Transaction Logs */}
          <div className="card">
            <h2 className="card-title">
              <Wallet size={20} color="#3B82F6" />
              Event Staking Ledger Audit
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto', marginTop: '1rem' }}>
              {transactions.map(tx => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <div>
                    <span style={{ fontWeight: 600, color: tx.amount < 0 ? 'var(--warning)' : 'var(--secondary)' }}>{tx.type}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginLeft: '0.5rem' }}>{tx.timestamp}</span>
                  </div>
                  <span style={{ fontWeight: 700, color: tx.amount < 0 ? 'var(--warning)' : 'var(--secondary)' }}>
                    {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </section>
      </div>

      {/* ================= OPTIONAL APPLY SELECTION MODAL ================= */}
      {showApplyModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(11, 15, 25, 0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(4px)' }}>
          <div className="card glow-active" style={{ maxWidth: '420px', width: '90%' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Registration Options</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Choose your entry path for the event:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <label 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.75rem', 
                  padding: '0.75rem', 
                  background: stakingSelection === 'standard' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(255,255,255,0.02)', 
                  border: `1px solid ${stakingSelection === 'standard' ? 'var(--primary)' : 'var(--border-color)'}`, 
                  borderRadius: '8px', 
                  cursor: 'pointer' 
                }}
              >
                <input 
                  type="radio" 
                  name="stakingOpt" 
                  value="standard"
                  checked={stakingSelection === 'standard'}
                  onChange={() => setStakingSelection('standard')}
                />
                <div>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem', display: 'block' }}>Standard Entry (Free Waitlist)</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Assigned to queue based purely on reputation metrics.</span>
                </div>
              </label>

              <label 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.75rem', 
                  padding: '0.75rem', 
                  background: stakingSelection === 'staked' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.02)', 
                  border: `1px solid ${stakingSelection === 'staked' ? 'var(--secondary)' : 'var(--border-color)'}`, 
                  borderRadius: '8px', 
                  cursor: 'pointer' 
                }}
              >
                <input 
                  type="radio" 
                  name="stakingOpt" 
                  value="staked"
                  checked={stakingSelection === 'staked'}
                  onChange={() => setStakingSelection('staked')}
                />
                <div>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem', display: 'block', color: 'var(--text-primary)' }}>Priority Staking (Refundable Deposit)</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Lock ₹99.00 deposit in escrow. Bypasses standard queue; fully refunded on QR scan.</span>
                </div>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowApplyModal(false)} className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }}>
                Cancel
              </button>
              <button onClick={handleApplySubmit} className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>
                Confirm Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

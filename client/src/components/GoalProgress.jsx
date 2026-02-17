import React from 'react';
import { CheckCircle, Circle } from 'lucide-react';

const GoalProgress = ({ entries, groups }) => {
    // Calculate today's totals per group
    const today = new Date();
    const offset = today.getTimezoneOffset() * 60000;
    const localDate = new Date(today.getTime() - offset).toISOString().split('T')[0];

    const todaysEntries = entries.filter(e => e.date === localDate);

    if (!groups || groups.length === 0) return null;

    return (
        <div className="card" style={{ marginBottom: '1rem' }}>
            <h2 className="card-title" style={{ marginBottom: '1rem' }}>Daily Goals</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                {groups.map(group => {
                    const groupEntries = todaysEntries.filter(e => e.group === group.name);
                    const total = groupEntries.reduce((sum, e) => sum + e.value, 0);
                    const progress = Math.min(100, Math.round((total / (group.target || 1)) * 100));
                    const isMet = total >= group.target;

                    return (
                        <div key={group.id} style={{
                            background: '#0f172a',
                            padding: '1rem',
                            borderRadius: '8px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center',
                            border: isMet ? '1px solid #4ade80' : '1px solid #334155'
                        }}>
                            <div style={{ marginBottom: '0.5rem', fontWeight: 'bold', color: '#f8fafc' }}>
                                {group.name}
                            </div>

                            {/* Circular-ish Progress or just Stats */}
                            <div style={{ position: 'relative', width: '80px', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.5rem' }}>
                                <svg width="80" height="80" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
                                    {/* Background Circle */}
                                    <circle cx="50" cy="50" r="45" fill="none" stroke="#1e293b" strokeWidth="10" />
                                    {/* Progress Circle */}
                                    <circle
                                        cx="50" cy="50" r="45"
                                        fill="none"
                                        stroke={isMet ? '#4ade80' : '#38bdf8'}
                                        strokeWidth="10"
                                        strokeDasharray={`${progress * 2.83} 283`} // 2 * PI * 45 ≈ 283
                                        strokeLinecap="round"
                                        style={{ transition: 'stroke-dasharray 0.5s ease' }}
                                    />
                                </svg>
                                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                    <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#f8fafc' }}>{Math.round(progress)}%</span>
                                </div>
                            </div>

                            <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}>
                                <span style={{ color: isMet ? '#4ade80' : '#f8fafc' }}>{total}</span> / {group.target}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default GoalProgress;

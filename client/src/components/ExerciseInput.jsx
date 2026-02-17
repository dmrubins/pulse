import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Activity, History, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

const ExerciseInput = ({ onEntryAdded, recentEntries, onDelete, lastValues, groups, defaultTypes }) => {
    // State to track inputs: { [groupName]: value }  <- Changed from per-type to per-group
    const [inputs, setInputs] = useState({});

    // State to track selected type per group: { [groupName]: typeName }
    const [selectedTypes, setSelectedTypes] = useState({});

    const [status, setStatus] = useState('');
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    // Initialize selected types (default to first type for each group)
    useEffect(() => {
        if (groups) {
            setSelectedTypes(prev => {
                const next = { ...prev };
                groups.forEach(g => {
                    const firstType = g.exercises.split(',')[0];
                    const smartDefault = defaultTypes ? defaultTypes[g.name] : null;

                    // If not set, use smart default or first type
                    if (!next[g.name]) {
                        next[g.name] = smartDefault || firstType;
                    }
                    // If currently set to the "dumb default" (first type) and we now have a better smart default, upgrade to it
                    // This handles the case where groups load before entries
                    else if (next[g.name] === firstType && smartDefault && smartDefault !== firstType) {
                        next[g.name] = smartDefault;
                    }
                });
                return next;
            });
        }
    }, [groups, defaultTypes]);

    const handleInputChange = (groupName, value) => {
        setInputs(prev => ({ ...prev, [groupName]: value }));
    };

    const handleTypeSelect = (groupName, type) => {
        setSelectedTypes(prev => ({ ...prev, [groupName]: type }));
        // Optional: Clear input when switching types? User didn't specify, but safer to keep if they just clicked wrong type
    };

    const handleSubmit = async (e, groupName = null, specificType = null, specificValue = null) => {
        if (e) e.preventDefault();
        setStatus('');

        const d = new Date();
        const offset = d.getTimezoneOffset() * 60000;
        const localDate = new Date(d.getTime() - offset).toISOString().split('T')[0];

        const entriesToSave = [];

        // Helper to process a single group
        const processGroup = (group) => {
            const val = inputs[group.name];
            const type = selectedTypes[group.name] || group.exercises.split(',')[0];

            if (val && val > 0) {
                entriesToSave.push({
                    date: localDate,
                    group: group.name,
                    type: type,
                    value: val,
                    goalSnapshot: group.target
                });
            }
        };

        if (groupName && specificType && specificValue) {
            // Quick Add (Auto Submit)
            const group = groups.find(g => g.name === groupName);
            if (group) {
                entriesToSave.push({
                    date: localDate,
                    group: group.name,
                    type: specificType,
                    value: specificValue,
                    goalSnapshot: group.target
                });
            }
        } else if (groupName) {
            const group = groups.find(g => g.name === groupName);
            if (group) processGroup(group);
        } else {
            // Batch all
            groups.forEach(processGroup);
        }

        if (entriesToSave.length === 0) {
            setStatus('Nothing to save');
            return;
        }

        try {
            await Promise.all(entriesToSave.map(entry => axios.post('/api/entries', entry)));
            setStatus('Saved!');
            onEntryAdded();

            // Clear inputs (but keep selected types)
            setInputs({});

            setTimeout(() => setStatus(''), 2000);
        } catch (err) {
            console.error(err);
            setStatus('Error saving entry');
        }
    };

    if (!groups || groups.length === 0) return <div className="card">Loading groups...</div>;

    return (
        <div className="card">
            <h2 className="card-title" style={{ marginBottom: '1rem' }}>Log Activity</h2>

            {/* Grid Layout for Groups */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', // Responsive 3-col
                gap: '1rem'
            }}>
                {groups.map(group => {
                    const activeType = selectedTypes[group.name] || group.exercises.split(',')[0];
                    const types = group.exercises.split(',');
                    const lastVal = lastValues[activeType] || 0;

                    return (
                        <div key={group.id} style={{
                            background: '#0f172a',
                            padding: '1rem',
                            borderRadius: '8px',
                            border: '1px solid #334155'
                        }}>
                            <div style={{
                                borderBottom: '1px solid #1e293b',
                                paddingBottom: '0.5rem',
                                marginBottom: '0.75rem',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'baseline'
                            }}>
                                <h3 style={{ margin: 0, fontSize: '1rem', color: '#f8fafc' }}>{group.name}</h3>
                                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Target: {group.target}</span>
                            </div>

                            {/* Type Toggles */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                                {types.map(type => (
                                    <button
                                        key={type}
                                        onClick={() => handleTypeSelect(group.name, type)}
                                        className={activeType === type ? 'btn-primary' : 'btn-secondary'}
                                        style={{
                                            fontSize: '0.75rem',
                                            padding: '0.3rem 0.6rem',
                                            flex: '1 0 auto',
                                            textAlign: 'center',
                                            opacity: activeType === type ? 1 : 0.6
                                        }}
                                    >
                                        {type}
                                    </button>
                                ))}
                            </div>

                            {/* Single Input Area */}
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                                    <label style={{ marginBottom: 0, fontSize: '0.85rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                        <Activity size={14} color="#38bdf8" /> {activeType}
                                    </label>
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem', height: 'auto', background: '#1e293b' }}
                                        onClick={(e) => handleSubmit(e, group.name, activeType, lastVal)}
                                        title={`Quick Add last value`}
                                    >
                                        Last: {lastVal}
                                    </button>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={inputs[group.name] || ''}
                                        onChange={(e) => handleInputChange(group.name, e.target.value)}
                                        className="input-field"
                                        style={{ flex: 1, padding: '0.4rem', fontSize: '0.9rem' }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleSubmit(e);
                                        }}
                                    />
                                    {/* Removed per-group button, relying on global button */}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <button
                className="btn-primary"
                style={{ width: '100%', marginTop: '1.5rem', padding: '0.75rem', fontSize: '1rem', fontWeight: 'bold' }}
                onClick={(e) => handleSubmit(e)}
            >
                Log Activity
            </button>


            <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                {status && (
                    <div className={status.includes('Error') ? 'status-error' : 'status-success'} style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}>
                        {status}
                    </div>
                )}
            </div>

            {/* Recent History Toggle */}
            {recentEntries && recentEntries.length > 0 && (
                <div style={{ marginTop: '1.5rem', borderTop: '1px solid #334155', paddingTop: '1rem' }}>
                    <div
                        onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                        style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            cursor: 'pointer', color: '#94a3b8',
                            userSelect: 'none'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                            <History size={16} />
                            <span>Today ({recentEntries.length})</span>
                        </div>
                        {isHistoryOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>

                    {isHistoryOpen && (
                        <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {recentEntries.map(entry => (
                                <div key={entry.id} style={{
                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    background: '#0f172a', padding: '0.5rem 0.75rem', borderRadius: '6px',
                                    fontSize: '0.85rem'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: '#f8fafc' }}>
                                        <span style={{ fontWeight: 'bold', color: '#38bdf8' }}>{entry.value}</span>
                                        <span style={{ color: '#cbd5e1' }}>{entry.type}</span>

                                    </div>
                                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{entry.group}</span>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDelete(entry.id);
                                            }}
                                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '0.2rem', color: '#ef4444' }}
                                            title="Delete Entry"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ExerciseInput;

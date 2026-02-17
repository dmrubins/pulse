import React, { useState, useEffect } from 'react';
import { Trash2, Plus, Save, X, RefreshCw } from 'lucide-react';

const SettingsModal = ({
    isOpen, onClose, settings, onSave,
    groups, onUpdateGroup, onAddGroup, onDeleteGroup,
    notificationPermission, onRequestPermission, onTestNotification, debugInfo
}) => {
    const [globalSettings, setGlobalSettings] = useState({
        startDate: '',
        autoIncrement: true
    });

    const [editingGroups, setEditingGroups] = useState({}); // { [id]: { ...tempData } }
    const [newGroup, setNewGroup] = useState({ name: '', target: 0, exercises: '' });
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        if (settings) {
            setGlobalSettings({
                startDate: settings.startDate || '',
                autoIncrement: settings.autoIncrement ?? true
            });
        }
    }, [settings]);

    const handleGlobalChange = (field, value) => {
        setGlobalSettings(prev => ({ ...prev, [field]: value }));
    };

    const handleSaveGlobal = () => {
        onSave(globalSettings);
        onClose();
    };

    // Group Handlers
    const startEditGroup = (group) => {
        setEditingGroups(prev => ({ ...prev, [group.id]: { ...group } }));
    };

    const cancelEditGroup = (groupId) => {
        const next = { ...editingGroups };
        delete next[groupId];
        setEditingGroups(next);
    };

    const handleGroupChange = (groupId, field, value) => {
        setEditingGroups(prev => ({
            ...prev,
            [groupId]: { ...prev[groupId], [field]: value }
        }));
    };

    const saveGroup = (groupId) => {
        onUpdateGroup(groupId, editingGroups[groupId]);
        cancelEditGroup(groupId);
    };

    const handleCreateGroup = () => {
        if (!newGroup.name) return alert("Name is required");
        onAddGroup(newGroup);
        setNewGroup({ name: '', target: 0, exercises: '' });
        setIsAdding(false);
    };

    if (!isOpen) return null;

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, padding: '1rem'
        }}>
            <div className="card" style={{ width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 className="card-title" style={{ margin: 0 }}>Settings</h2>
                    <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                        <X size={24} />
                    </button>
                </div>

                {/* Global Settings */}
                <section style={{ marginBottom: '2rem', borderBottom: '1px solid #1e293b', paddingBottom: '1rem' }}>
                    <h3 style={{ color: '#cbd5e1', marginBottom: '1rem', fontSize: '1rem' }}>Global Preferences</h3>

                    <div className="grid-responsive" style={{ gap: '1rem' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Start Date</label>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <input
                                    type="date"
                                    value={globalSettings.startDate}
                                    onChange={e => handleGlobalChange('startDate', e.target.value)}
                                    style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0f172a', color: 'white' }}
                                />
                                <button
                                    className="btn-secondary"
                                    onClick={() => handleGlobalChange('startDate', new Date().toISOString().split('T')[0])}
                                    title="Reset to Today"
                                >
                                    <RefreshCw size={16} />
                                </button>
                            </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1.8rem' }}>
                            <input
                                type="checkbox"
                                checked={globalSettings.autoIncrement}
                                onChange={e => handleGlobalChange('autoIncrement', e.target.checked)}
                                id="autoIncrement"
                                style={{ width: '1.2rem', height: '1.2rem' }}
                            />
                            <label htmlFor="autoIncrement" style={{ cursor: 'pointer' }}>Auto-Increase Goals (+10%/week)</label>
                        </div>
                    </div>
                </section>

                {/* Groups Management */}
                <section style={{ marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h3 style={{ color: '#cbd5e1', fontSize: '1rem', margin: 0 }}>Exercise Groups</h3>
                        {!isAdding && (
                            <button className="btn-primary" onClick={() => setIsAdding(true)} style={{ padding: '0.25rem 0.75rem', fontSize: '0.85rem' }}>
                                <Plus size={16} style={{ marginRight: '0.25rem' }} /> Add Group
                            </button>
                        )}
                    </div>

                    {isAdding && (
                        <div style={{ background: '#1e293b', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', border: '1px solid #38bdf8' }}>
                            <div className="grid-responsive" style={{ gap: '1rem', marginBottom: '1rem' }}>
                                <div>
                                    <label style={{ fontSize: '0.8rem' }}>Group Name</label>
                                    <input type="text" placeholder="e.g. Legs" value={newGroup.name} onChange={e => setNewGroup({ ...newGroup, name: e.target.value })} className="input-field" />
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.8rem' }}>Daily Target</label>
                                    <input type="number" placeholder="100" value={newGroup.target} onChange={e => setNewGroup({ ...newGroup, target: e.target.value })} className="input-field" />
                                </div>
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ fontSize: '0.8rem' }}>Exercises (comma separated)</label>
                                <input type="text" placeholder="Squats, Lunges, Calves" value={newGroup.exercises} onChange={e => setNewGroup({ ...newGroup, exercises: e.target.value })} className="input-field" />
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                <button className="btn-secondary" onClick={() => setIsAdding(false)}>Cancel</button>
                                <button className="btn-primary" onClick={handleCreateGroup}>Create Group</button>
                            </div>
                        </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {groups && groups.map(group => {
                            const isEditing = editingGroups[group.id];
                            const data = isEditing || group;

                            return (
                                <div key={group.id} style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '6px', border: '1px solid #334155' }}>
                                    {isEditing ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <input type="text" value={data.name} onChange={e => handleGroupChange(group.id, 'name', e.target.value)} className="input-field" style={{ flex: 1 }} />
                                                <input type="number" value={data.target} onChange={e => handleGroupChange(group.id, 'target', e.target.value)} className="input-field" style={{ width: '80px' }} />
                                            </div>
                                            <textarea
                                                value={data.exercises}
                                                onChange={e => handleGroupChange(group.id, 'exercises', e.target.value)}
                                                className="input-field"
                                                style={{ minHeight: '60px', fontFamily: 'monospace', fontSize: '0.85rem' }}
                                            />
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                <button className="btn-secondary" onClick={() => cancelEditGroup(group.id)}><X size={14} /></button>
                                                <button className="btn-primary" onClick={() => saveGroup(group.id)}><Save size={14} /></button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div>
                                                <div style={{ fontWeight: 'bold', color: '#f8fafc' }}>{group.name} <span style={{ color: '#38bdf8', fontSize: '0.9em' }}>Target: {group.target}</span></div>
                                                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{group.exercises}</div>
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <button className="btn-secondary" onClick={() => startEditGroup(group)} style={{ padding: '0.3rem' }}>Edit</button>
                                                <button className="btn-secondary" onClick={() => onDeleteGroup(group.id)} style={{ padding: '0.3rem', color: '#ef4444' }}><Trash2 size={14} /></button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Notifications & Footer */}
                <div style={{ borderTop: '1px solid #1e293b', paddingTop: '1.5rem', marginTop: '1rem' }}>
                    <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', color: '#94a3b8' }}>
                        <span>Desktop Reminders</span>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            {notificationPermission === 'granted' ? (
                                <>
                                    <button onClick={onTestNotification} className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}>Test</button>
                                    <span style={{ color: '#4ade80' }}>Enabled ✓</span>
                                </>
                            ) : (
                                <button onClick={onRequestPermission} className="btn-primary" style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}>Enable</button>
                            )}
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                        <button className="btn-secondary" onClick={onClose}>Close</button>
                        <button className="btn-primary" onClick={handleSaveGlobal}>Save Global Preferences</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SettingsModal;

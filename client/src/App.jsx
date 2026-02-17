import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ExerciseInput from './components/ExerciseInput';
import ProgressChart from './components/ProgressChart';
import GoalProgress from './components/GoalProgress';
import SettingsModal from './components/SettingsModal';
import useReminders from './hooks/useReminders';
import { differenceInCalendarWeeks, parseISO } from 'date-fns';

function App() {
  const [entries, setEntries] = useState([]);
  const [groups, setGroups] = useState([]);
  const [settings, setSettings] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [error, setError] = useState(null);

  const { permission, requestPermission, testNotification, debugInfo } = useReminders();

  const fetchData = async () => {
    try {
      setError(null);
      const [entriesRes, groupsRes, settingsRes] = await Promise.all([
        axios.get('/api/entries'),
        axios.get('/api/groups'),
        axios.get('/api/settings')
      ]);
      setEntries(entriesRes.data);
      setGroups(groupsRes.data);
      setSettings(settingsRes.data);
    } catch (err) {
      console.error("Failed to fetch data:", err);
      setError(`Sync Error: ${err.message}`);
    }
  };

  const handleSaveSettings = async (newSettings) => {
    try {
      await axios.post('/api/settings', newSettings);
      setSettings(newSettings);
      // specific group updates should be handled via group api if needed, 
      // but for now settings only has startDate/autoIncrement
    } catch (err) {
      console.error("Save Error:", err);
      alert(`Failed to save settings: ${err.message}`);
    }
  };

  const handleUpdateGroup = async (groupId, updatedData) => {
    try {
      await axios.put(`/api/groups/${groupId}`, updatedData);
      // Optimistic update or refetch
      setGroups(prev => prev.map(g => g.id === groupId ? { ...g, ...updatedData } : g));
    } catch (err) {
      console.error("Failed to update group:", err);
      alert("Failed to update group settings");
    }
  };

  const handleAddGroup = async (newGroup) => {
    try {
      const res = await axios.post('/api/groups', newGroup);
      setGroups(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add group:", err);
      alert("Failed to add group");
    }
  };

  const handleDeleteGroup = async (groupId) => {
    if (!window.confirm("Delete this group? This will NOT delete past entries, but will remove it from the list.")) return;
    try {
      await axios.delete(`/api/groups/${groupId}`);
      setGroups(prev => prev.filter(g => g.id !== groupId));
    } catch (err) {
      console.error("Failed to delete group:", err);
      alert("Failed to delete group");
    }
  };

  // Calculate today's progress
  const getLocalDate = () => {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().split('T')[0];
  };
  const todayStr = getLocalDate();

  // For History List: Filter and Sort (Newest First)
  const todaysEntries = entries
    .filter(e => e.date === todayStr)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const handleDeleteEntry = async (id) => {
    if (!window.confirm("Delete this entry?")) return;
    try {
      await axios.delete(`/api/entries/${id}`);
      fetchData(); // Refresh data
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete entry");
    }
  };

  // Calculate Last Values for Quick Buttons (by Type)
  // We need a map of { [type]: value }
  const lastValues = entries.reduce((acc, entry) => {
    if (!acc[entry.type] && entry.value > 0) {
      acc[entry.type] = entry.value;
    }
    return acc;
  }, {});

  // Calculate Last Used Type per Group
  const lastUsedTypes = entries.reduce((acc, entry) => {
    if (!acc[entry.group]) {
      acc[entry.group] = entry.type;
    }
    return acc;
  }, {});

  useEffect(() => {
    fetchData();
  }, []);



  // ... (rest of logic)

  return (
    <div className="container">
      {error && (
        <div style={{ background: '#ef4444', color: 'white', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', textAlign: 'center' }}>
          {error} <br /> <small>Check server connection</small>
        </div>
      )}
      <header style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ color: '#38bdf8', fontSize: '2.5rem', marginBottom: '0.5rem' }}>
            Pulse
          </h1>
          {/* Removed tagline as requested */}
        </div>
        <button className="btn-secondary" onClick={() => setIsSettingsOpen(true)} style={{ padding: '0.5rem' }}>
          ⚙️ Settings
        </button>
      </header>

      {/* Main Content - Exercise Input takes full width/center */}
      <div className="section-input" >
        <ExerciseInput
          onEntryAdded={fetchData}
          recentEntries={todaysEntries}
          onDelete={handleDeleteEntry}
          lastValues={lastValues}
          defaultTypes={lastUsedTypes}
          groups={groups}
        />
      </div>

      {/* Goal Progress Widget */}
      <GoalProgress entries={entries} groups={groups} />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={handleSaveSettings}
        groups={groups}
        onUpdateGroup={handleUpdateGroup}
        onAddGroup={handleAddGroup}
        onDeleteGroup={handleDeleteGroup}
        notificationPermission={permission}
        onRequestPermission={requestPermission}
        onTestNotification={testNotification}
        debugInfo={debugInfo}
      />

      <div className="section-chart">
        <ProgressChart entries={entries} groups={groups} settings={settings} />
      </div>


      {/* Footer Auth */}


    </div>
  );
}

export default App;

import React, { useState, useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from 'recharts';
import { format, subDays, eachDayOfInterval, isSameDay, subMonths, eachMonthOfInterval, isSameMonth, parseISO } from 'date-fns';

const RANGES = ['Week', 'Month', '3 Months', 'Year'];
const COLORS = [
    '#38bdf8', // Light Blue
    '#4ade80', // Green
    '#f472b6', // Pink
    '#fbbf24', // Amber
    '#a78bfa', // Violet
];

const ProgressChart = ({ entries, groups, settings }) => {
    const [range, setRange] = useState('Week');
    const [hidden, setHidden] = useState({});

    // 1. Process Data
    const { processedData, groupMaxEntries } = useMemo(() => {
        const data = entries || [];
        const now = new Date();
        let startDate;
        let isYearView = false;

        switch (range) {
            case 'Week': startDate = subDays(now, 7); break;
            case 'Month': startDate = subDays(now, 30); break;
            case '3 Months': startDate = subMonths(now, 3); break;
            case 'Year': startDate = subMonths(now, 12); isYearView = true; break;
            default: startDate = subDays(now, 7);
        }

        let timeIntervals;
        if (isYearView) {
            timeIntervals = eachMonthOfInterval({ start: startDate, end: now });
        } else {
            timeIntervals = eachDayOfInterval({ start: startDate, end: now });
        }

        // Helper to track max stack depth per group to generate enough Bar components
        const maxEntriesTracker = {};
        groups.forEach(g => maxEntriesTracker[g.name] = 0);

        const chartData = timeIntervals.map(date => {
            const dateStr = format(date, 'yyyy-MM-dd');
            // Filter entries for this time slice
            const sliceEntries = isYearView
                ? data.filter(e => isSameMonth(parseISO(e.date), date))
                : data.filter(e => isSameDay(parseISO(e.date), date));

            const dataPoint = {
                name: isYearView ? format(date, 'MMM') : format(date, 'MM/dd'),
                date: dateStr,
            };

            groups.forEach(group => {
                const groupEntries = sliceEntries.filter(e => e.group === group.name);

                // Track max depth for this group across all dates
                if (groupEntries.length > maxEntriesTracker[group.name]) {
                    maxEntriesTracker[group.name] = groupEntries.length;
                }

                // Map each entry to a specific stack segment
                groupEntries.forEach((entry, index) => {
                    const goal = entry.goalSnapshot || group.target || 1;
                    const percent = Math.min((entry.value / goal) * 100, 300); // Cap extreme outliers? 

                    // Key format: "GroupName_Index"
                    const key = `${group.name}_${index}`;

                    dataPoint[key] = percent;
                    dataPoint[`${key}_raw`] = entry.value;
                    dataPoint[`${key}_type`] = entry.type;
                    dataPoint[`${key}_goal`] = goal;
                });
            });

            return dataPoint;
        });

        return { processedData: chartData, groupMaxEntries: maxEntriesTracker };

    }, [entries, groups, range]);

    const handleLegendClick = (e) => {
        setHidden(prev => ({
            ...prev,
            [e.dataKey]: !prev[e.dataKey]
        }));
    };

    // 2. Dynamic Bar Generation
    // specific renderer to create X stacked bars for each group
    const renderBars = () => {
        const bars = [];
        groups.forEach((group, groupIndex) => {
            const groupName = group.name;
            const maxDepth = groupMaxEntries[groupName] || 0;
            const groupColor = COLORS[groupIndex % COLORS.length];

            // If a group is hidden, we don't render its stack
            if (hidden[groupName]) return;

            // Create a stack of bars: "GroupName_0", "GroupName_1", etc.

            for (let i = 0; i < maxDepth; i++) {
                const key = `${groupName}_${i}`;
                bars.push(
                    <Bar
                        key={key}
                        dataKey={key}
                        stackId={groupName} // Key to this group's stack
                        fill={groupColor}
                        stroke="#1e293b" // Dark stroke for "visual break"
                        strokeWidth={1}
                        // Only add Name/Legend to the first segment
                        name={i === 0 ? groupName : undefined}
                        legendType={i === 0 ? 'rect' : 'none'}
                    />
                );
            }

            // If no data exists for a group yet, add a placeholder for Legend
            if (maxDepth === 0) {
                bars.push(
                    <Bar
                        key={`${groupName}_placeholder`}
                        dataKey={`${groupName}_placeholder`}
                        stackId={groupName}
                        fill={groupColor}
                        name={groupName}
                        legendType="rect"
                    />
                );
            }
        });
        return bars;
    };

    // Custom Tooltip to Aggregate Segments
    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload || payload.length === 0) return null;

        const groupsData = {};

        payload.forEach(item => {
            if (!item.dataKey || !item.dataKey.includes('_')) return;

            // Extract Group Name from "GroupName_Index"
            // We know the last part is _Index, so we can join the rest
            const parts = item.dataKey.split('_');
            const groupName = parts.slice(0, -1).join('_');

            if (!groupName) return;

            const rawKey = `${item.dataKey}_raw`;
            const typeKey = `${item.dataKey}_type`;

            const rawValue = item.payload[rawKey];
            const type = item.payload[typeKey];

            if (rawValue === undefined) return; // Skip placeholders or empty slots

            if (!groupsData[groupName]) {
                groupsData[groupName] = { total: 0, entries: [] };
            }

            groupsData[groupName].entries.push({ val: rawValue, type });
            groupsData[groupName].total += rawValue;
        });

        return (
            <div style={{ backgroundColor: '#1e293b', padding: '0.75rem', border: '1px solid #334155', borderRadius: '6px' }}>
                <p style={{ fontWeight: 'bold', color: '#f8fafc', marginBottom: '0.5rem' }}>{label}</p>
                {Object.keys(groupsData).map(grp => {
                    const data = groupsData[grp];
                    return (
                        <div key={grp} style={{ marginBottom: '0.5rem' }}>
                            <div style={{ color: '#38bdf8', fontWeight: 'bold' }}>{grp}: {data.total}</div>
                            <div style={{ fontSize: '0.8rem', color: '#94a3b8', paddingLeft: '0.5rem' }}>
                                {data.entries.map((e, idx) => (
                                    <div key={idx}>• {e.val} {e.type}</div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="card">
            <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <h2 className="card-title">Progress (% of Goal)</h2>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {RANGES.map(r => (
                        <button
                            key={r}
                            className={range === r ? 'btn-primary' : 'btn-secondary'}
                            onClick={() => setRange(r)}
                            style={{ fontSize: '0.8rem', padding: '0.5rem 1rem' }}
                        >
                            {r}
                        </button>
                    ))}
                </div>
            </div>

            <div style={{ height: '350px', width: '100%' }}>
                <ResponsiveContainer>
                    <BarChart data={processedData} barCategoryGap="20%">
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickMargin={10} />

                        <YAxis
                            stroke="#94a3b8"
                            fontSize={12}
                            tickFormatter={(val) => `${val}%`}
                            domain={[0, 'auto']}
                        />

                        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#334155', opacity: 0.2 }} />
                        <Legend onClick={handleLegendClick} cursor="pointer" />

                        <ReferenceLine y={100} stroke="#cbd5e1" strokeDasharray="3 3" />

                        {renderBars()}

                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default ProgressChart;

import { useEffect, useState } from 'react';

const useReminders = () => {
    const [permission, setPermission] = useState(Notification.permission);

    const requestPermission = async () => {
        const result = await Notification.requestPermission();
        setPermission(result);
        if (result === 'granted') {
            new Notification("Notifications Enabled!", {
                body: "Pulse will remind you to exercise every 2 hours (8am-5pm, M-F). 💪"
            });
        }
    };

    const testNotification = () => {
        if (permission === 'granted') {
            const notification = new Notification("Test Notification", {
                body: "This is how your reminders will look! 💪",
                icon: '/pulse-icon.png',
                requireInteraction: true
            });
            notification.onclick = () => {
                window.focus();
                notification.close();
            };
        } else {
            alert("Please enable notifications first!");
        }
    };

    const [debugInfo, setDebugInfo] = useState({
        lastCheck: null,
        nextCheck: null,
        isWeekday: false,
        isTargetHour: false,
        hour: null,
        day: null
    });

    useEffect(() => {
        // Initial check
        if (permission === 'granted') {
            // We need to run checkTime once to populate debug info
            // But checkTime is defined inside the effect below currently.
            // Refactoring to pull checkTime out or duplicate logic slightly for state.
        }
    }, [permission]);

    const checkTime = () => {
        const now = new Date();
        const day = now.getDay(); // 0 = Sun, 1 = Mon, ...
        const hour = now.getHours();

        const isWeekday = day >= 1 && day <= 5;
        const isTargetHour = [8, 10, 12, 14, 16].includes(hour);

        setDebugInfo({
            lastCheck: now.toLocaleTimeString(),
            isWeekday,
            isTargetHour,
            hour,
            day,
            permission
        });

        if (permission !== 'granted') return;

        if (isWeekday && isTargetHour) {
            const key = `pulse-notified-${now.toDateString()}-${hour}`;
            if (!sessionStorage.getItem(key)) {
                const notification = new Notification("Pulse Reminder", {
                    body: "It's time for a quick set! Drop and give me 20! 🏋️‍♂️",
                    icon: '/pulse-icon.png',
                    requireInteraction: true
                });
                notification.onclick = () => {
                    window.focus();
                    notification.close();
                };
                sessionStorage.setItem(key, 'true');
            }
        }
    };

    useEffect(() => {
        checkTime(); // Run immediately
        const intervalId = setInterval(checkTime, 60 * 1000); // Run every minute
        return () => clearInterval(intervalId);
    }, [permission]);

    return { permission, requestPermission, testNotification, debugInfo };
};

export default useReminders;

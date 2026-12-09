# TaskGlow — To‑Do & Reminder Website

## Run it
1. Extract the ZIP.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).
3. Add a task, choose a date and time, and leave **Notify me at this time** checked.
4. Click the bell icon in the top-right and allow notifications.

## Features
- Add tasks with notes, date, time, priority and category
- Complete, edit task title, delete, search, filter and sort
- Dark/light appearance toggle
- Five colourful accent moods and 15 font choices
- Browser desktop notifications and optional sound alert
- Due today, completed and overdue counters
- Progress indicator, JSON export and clear-completed action
- Tasks and appearance preferences saved in browser localStorage

## Important notification limitation
This is a front-end-only website. Scheduled reminders work while the page is open in a browser tab. Browser notifications require permission and may be delayed if the browser/device sleeps or suspends the tab. It cannot reliably send reminders after the browser is fully closed or the device is off. Reliable background/push notifications require a hosted app, service worker, push subscription and a backend scheduler.

Fonts are loaded from Google Fonts, so the font list needs an internet connection. The rest of the app works locally.

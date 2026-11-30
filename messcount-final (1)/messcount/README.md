# MessCount

Tell the kitchen before it cooks.

Theme 05: Sustainability & Resilience

Live demo: https://nazia962.github.io/messcount/

## Problem (being validated)
A mess kitchen may not know how many students will eat, which could cause waste or shortages.

## Solution
Students report only the meals they will skip. The kitchen sees the expected headcount.

## Main feature: meals (uses Firebase)
- Skip or undo meals, or skip several days at once
- Skips saved in Cloud Firestore, with a live kitchen count
- Cutoffs checked in the app and in security rules
- Next deadline, 5-day forecast, cooking estimate and copyable summary

## Demo modules (saved only in the viewer's browser)
Maintenance and Wi-Fi complaints, laundry, leave requests and a food waste log.
Records are not shared between devices, and the staff view is not a login.

## Cutoffs (IST)
Breakfast: 10 PM the previous day. Lunch: 9 AM. Dinner: 3 PM.

## Try the demo
1. In Meals, skip an open meal.
2. Open Kitchen and choose that date.
3. Open another section, add a record, then switch to staff view.

## Tech
HTML, CSS, JavaScript, Firebase Anonymous Authentication, Cloud Firestore, GitHub Pages.

## Files
- `index.html`: screens
- `style.css`, `modules.css`, `theme.css`: design
- `app.js`: meal and kitchen screens
- `logic.js`: dates, cutoffs and counts
- `firebase.js`: sign-in and database
- `modules.js`: demo modules
- `firestore.rules`: security rules (publish in the Firebase console)

## Setup
Enable Anonymous sign-in, create a Firestore database, publish `firestore.rules`,
put your Firebase web config in `firebase.js`, then serve the folder with a local web server.

## Limitations
- Mess size and portion values are samples, saved only in the viewer's browser.
- The kitchen screen is open to everyone, and signed-in users can read skip records (random user ID, date, meal).
- One person can create several anonymous users. Real use needs verified accounts and roles.

## AI use
Code written with help from Claude, an AI assistant.

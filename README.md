# MessCount

Theme 05: Sustainability & Resilience

## Problem (being validated)
A mess kitchen may not know how many students will eat, which could cause waste or shortages.

## Solution
Students report only the meals they will skip. The kitchen sees the expected headcount.

## Features
- Skip or undo a meal for the next few days
- Skips saved in Cloud Firestore, with a live kitchen count
- Meal cutoffs checked in the app and in security rules
- No sign-up (Firebase Anonymous Authentication)

## Cutoffs (IST)
Breakfast: 10 PM the previous day. Lunch: 9 AM. Dinner: 3 PM.

## Try the demo
Open https://nazia962.github.io/messcount/, skip an open meal, then open Kitchen and choose that date.

## Tech
HTML, CSS, JavaScript, Firebase Authentication, Cloud Firestore, GitHub Pages.

## Files
- `index.html`: screens
- `style.css`: design
- `app.js`: interactions
- `logic.js`: dates, cutoffs and counts
- `firebase.js`: sign-in and database
- `firestore.rules`: security rules (publish in the Firebase console)

## Setup
Enable Anonymous sign-in, create a Firestore database, publish `firestore.rules`,
put your Firebase web config in `firebase.js`, then serve the folder with a local web server.

## Demo limitations
- The mess list size is sample data and is not saved.
- The kitchen screen is open to everyone, and signed-in users can read skip records (random user ID, date, meal).
- One person can create several anonymous users. Real use needs verified accounts.

## AI use
Code written with help from Claude, an AI assistant.

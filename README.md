# Camied Behills School Records

Record keeping for students, staff, attendance, academics and school communication.
It has no financial features.

**Demo only for now:** logins are placeholders checked in the browser. Do not enter real
pupils' or staff records until real sign-in and database rules are in place.

## Run it

    npm ci
    npm run dev

## Publish a demo on Firebase Hosting (free Spark plan)

Leave `.env` absent, so that data stays in each visitor's browser.

    npm run build
    npx firebase-tools login
    npx firebase-tools deploy --only hosting --project YOUR_PROJECT_ID

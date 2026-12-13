# Camied Behills School Records

Record keeping for students, staff, attendance, academics and school communication.
Fees and staff payments are recorded for the office; the app never collects or sends money.

## Run it

    npm ci
    npm run dev       # local demo with sample records
    npm run build     # real app, using the Firebase project in .env.production

## One-time Firebase setup

1. Authentication: enable Email/Password and add the first user.
2. Realtime Database: publish `database.rules.json` on the Rules tab.
3. Realtime Database, Data tab: add `profiles/<that user's UID>` with
   `firstName`, `lastName`, `email`, `role` = `super_admin`, `status` = `active`.

Further staff are added in the app under Admin Panel, User Management.
A teacher also needs a staff record with the same email address.

## Publish

    npx firebase-tools login
    npm run build
    npx firebase-tools deploy --project camied-behills-records

## Limits today

- There are no student accounts. A parent sees only children whose guardian email matches their login email.
- A screen shows other people's changes after a reload.

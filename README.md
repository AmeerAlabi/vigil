# Vigil

**Your campus has your back.**

Vigil is a one-tap safety app for students. A student in danger holds one button, and their location goes at once to verified student watchers, campus security and their own trusted contacts. Responders can call the student with one tap. It runs in the phone's browser, installs to the home screen, and still gets an alert out when mobile data is off.

Built for the AWS SBG Unilorin Community Day Pitch-a-thon 2026.

## Features

- **SOS button:** hold for two seconds to send your name and GPS location.
- **Live alert feed:** watchers and security see alerts appear without refreshing, with distance and a map link.
- **Respond and resolve:** "I'm responding", "I'm safe" and "Mark resolved".
- **One-tap calls:** through the phone's normal dialler, so they work with no data.
- **Trusted contacts:** up to three people who are emailed when you raise an alert.
- **Offline:** the app opens with no data, queues the alert until the connection returns, and offers to send it by SMS from your own phone.

## AWS services

| Service | Job |
|---|---|
| Amplify Hosting | Hosts the web app and deploys it from this repo |
| Cognito | Sign-up, login and the security group |
| AppSync | The API and the live updates on the alert feed |
| DynamoDB | Stores profiles, trusted contacts and alerts |
| Lambda | Sends notifications when an alert is raised, and handles email sign-ups |
| SNS | Delivers the alert emails |

## Run it locally

You need Node 22 and an AWS account.

```bash
npm install --legacy-peer-deps
npx ampx sandbox   # deploys a personal backend and writes amplify_outputs.json
npm run dev
```

To show the "Call security" button, set `VITE_SECURITY_PHONE` to the campus security number before building.

## Project layout

- `src/` is the React app: `Home.tsx` (SOS), `Feed.tsx` (alerts), `Me.tsx` (profile and contacts).
- `amplify/` is the backend: login, data model, and the two Lambda functions.
- `public/sw.js` is the service worker that lets the app open offline.

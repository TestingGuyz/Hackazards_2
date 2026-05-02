# MindMate (Expo React Native)

MindMate is a mobile-first mental health and mood tracking app built for hackathon demos with Expo.

## Features

- Daily mood logging (5 emoji levels) with optional journal + tags
- One mood entry per day (editable same day)
- Home dashboard with weekly chart, streak, average mood, top tag
- AI coping suggestions for low moods (`terrible`/`bad`) using:
  - Groq free model (primary)
  - OpenRouter free model (optional)
  - Local intelligent fallback (always available)
- History calendar with mood colors + monthly summary
- Insights screen with weekday pattern detection
- Crisis resources screen with India helplines
- Auto crisis prompt after 3 consecutive `terrible` days
- Settings: name personalization, light/dark toggle, reminder time
- Local persistence using AsyncStorage

## Tech Stack

- Expo + React Native + TypeScript
- React Navigation
- AsyncStorage
- Expo Notifications
- React Native Chart Kit
- React Native Calendars

## Setup

1. Install dependencies:

```bash
npm install
```

2. (Optional) Configure AI provider:

Create `.env` with one or both:

```env
EXPO_PUBLIC_GROQ_API_KEY=your_groq_key
EXPO_PUBLIC_GROQ_MODEL=llama-3.3-70b-versatile

EXPO_PUBLIC_OPENROUTER_API_KEY=your_openrouter_key
EXPO_PUBLIC_OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct:free
```

If no key is set, MindMate uses local fallback suggestions.

3. Run the app:

```bash
npx expo start
```

Then scan QR in Expo Go.

## APK / Build

For Android build:

```bash
npx expo prebuild
npx expo run:android
```

For cloud build (recommended for demo APK):

```bash
npx eas build -p android
```

## Required Flows To Demo

- Onboarding (name + reminder)
- Mood log save + edit same day
- Low mood => AI suggestions
- Home weekly graph/stats
- History + Insights
- Crisis modal after 3 terrible days in a row
- Settings persistence after restart

# Gym tracker

A simple, private workout tracker for the browser and for Android. It works offline, has no account and sends nothing anywhere.

| Today | Workout | Progress | One lift |
|---|---|---|---|
| <img src="docs/today.jpg" width="200" alt="Today screen with the week, calories eaten and the next workout"> | <img src="docs/workout.jpg" width="200" alt="Logging a set of leg press"> | <img src="docs/progress.jpg" width="200" alt="Calendar with trained and planned days, steps and calories"> | <img src="docs/lift.jpg" width="200" alt="Leg press weight going up over time"> |

The pictures show sample data.

## What it does

- **Log sets with big buttons.** It shows what you lifted last time and suggests when to add weight.
- **Rest timer** that starts after each set.
- **Change anything:** swap or skip an exercise, add your own, edit each workout, and choose what each day holds.
- **Easier days:** an easy version, or only the first three exercises.
- **Progress:** a calendar, a chart for each lift, and weight and waist measurements.
- **Steps and calories eaten** on Android, read from Health Connect. You can also type the calories.
- **Your plan** as a readable page and a PDF.
- **Back up and restore** to a file, and export a summary to share with an AI coach.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer, and Chrome or Edge for the PDF.

```sh
cd app
npm install
npm run plan
npm run dev
```

Open the address it prints. Add `?demo` to the address to see sample data, which is never saved.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app while you change it |
| `npm run plan` | Makes the plan page and PDF |
| `npm run build` | Makes the finished web app in `app/dist` |
| `npm run lint` | Checks the code |
| `npm run phone` | Makes the plan, web app and Android app |

`npm run plan` finds Chrome or Edge in the usual Windows folders. Elsewhere, set `CHROME_PATH` to the browser's program file.

## Use your own plan

1. Change the exercises, sets, reps and starting weights in [`app/src/lib/plan.ts`](app/src/lib/plan.ts). Set `BLOCK_START` to the date you begin.
2. Write the readable version in Markdown. `npm run plan` looks for `workout/current-plan.md` **in the folder that contains this repo**, so a personal plan stays out of Git. Without one, it uses [`app/sample-plan.md`](app/sample-plan.md).

## Build the Android app

The Android app is a small Java wrapper around the web app. It does not use Gradle or Android Studio. The build script works on **Windows only**.

1. Install Java 17 or newer.
2. Download two packages from Google and accept the Android SDK licence:
   - [Android 36 platform](https://dl.google.com/android/repository/platform-36_r02.zip). Unpack it so that `android/.sdk/platform/android-36/android.jar` exists.
   - [Build tools 36.1](https://dl.google.com/android/repository/build-tools_r36.1_windows.zip). Unpack it so that `android/.sdk/tools/android-16/aapt2.exe` exists.
3. Run `npm run phone` in `app`. The result is `android/gym-tracker.apk`.

The app needs Android 8 or newer. Steps and shared calories need Android 14 or newer.

The first build creates a signing key in `android/signing`. **Keep that folder and never publish it.** Without it, a new version cannot replace the installed one. The built app also contains your plan, so think before sharing the file.

## Privacy

- Workouts stay in the browser or on the phone. There is no server and no tracking.
- The Android app has no internet permission.
- It only reads steps and calories from Health Connect. It never changes them.
- Data leaves the device only when you choose to share or back up. Keep backup files out of Git.
- Browser data can be cleared and phones get lost, so back up regularly.

## How it is organised

```text
app/                      Web app: React, TypeScript, Vite, Tailwind, shadcn/ui
  src/screens/            One file for each screen
  src/lib/plan.ts         Exercises and workouts
  src/lib/store.ts        Saved data and progression rules
  src/lib/phone.ts        Connection to the Android app
  scripts/make-plan.mjs   Makes the plan page and PDF
android/                  Android app
  java/                   Storage, sharing, plan PDF and Health Connect
  build.mjs               Builds and signs the app
```

## Known limits

- The Android app buzzes at the end of a rest only while it is open on screen.
- Some food apps do not share calories with Health Connect. Type the day's total instead.
- There is no importer for plans.

## Not medical advice

This is a personal project. The exercises, weights and progression rules are examples, not advice for your body. Ask a professional if you have pain, an injury or a health condition.

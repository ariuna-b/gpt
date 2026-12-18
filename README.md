# Mongolian Cashmere Time

A small, cross-platform time tracking app for Mongolian Cashmere. It runs on iOS and Android with Expo and React Native. There is one company workspace, no public sign-up, and no multi-company setup.

## What is in the app

- Clock in and clock out against a production area.
- Add a manual time entry with a date, hours, and an optional note.
- Review a weekly timesheet and see a simple 40-hour progress indicator.
- See the five-person team and current shift status.
- Remove your own recent time entries.
- Keep company records in one shared Firestore database when Firebase is connected.

Until Firebase is configured, the app opens in **Preview Mode**. It uses fictional sample staff and timesheets, saves changes on the device, and labels the preview clearly.

## Free shared database

The app is set up for Firebase Cloud Firestore on the no-cost Spark plan. Firestore currently includes 1 GiB of stored data, 50,000 document reads per day, and 20,000 writes per day in its free quota. Five employees recording a normal work week should fit comfortably within those limits. If the Spark quota is exceeded, Firestore pauses that product until the quota resets; it does not automatically charge a payment method. Keep the Firebase project on Spark and do not link a Cloud Billing account if the database must stay free.

Firebase Authentication email-and-password sign-in is used for staff access. There is no sign-up screen: the company provisions up to five employee accounts. The app configuration values below are client configuration, not server credentials; Firestore rules enforce who can read and change the company data.

## Connect the company database

1. Create a Firebase project and leave it on the **Spark** plan. In the project, create a Cloud Firestore database.
2. In **Authentication → Sign-in method**, enable **Email/Password**. Add each employee account from **Authentication → Users**.
3. Register a Firebase Web app in the project and copy its config values into a new `.env` file based on `.env.example`:

   ```dotenv
   EXPO_PUBLIC_FIREBASE_API_KEY=...
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
   EXPO_PUBLIC_FIREBASE_APP_ID=...
   ```

4. For each employee, copy their Firebase Auth UID and create a Firestore document at `employees/{uid}` with fields like:

   ```json
   {
     "name": "Employee name",
     "department": "Finishing",
     "role": "employee",
     "active": true
   }
   ```

   Set the person responsible for the one-year cleanup to `"role": "manager"`. The other employees can use `"role": "employee"`.

5. Install the Firebase CLI, sign in, and publish the access rules from this folder:

   ```sh
   firebase deploy --only firestore:rules --project YOUR_FIREBASE_PROJECT_ID
   ```

   The rules limit access to active employee accounts, limit new entries to the signed-in employee, and reject records outside the 365-day window. Only a manager can delete expired entries; employees can remove their own current entries.

6. Restart Expo after creating `.env`, so it picks up the Firebase settings.

## One-year retention

New entries are limited to a rolling 365-day window, and normal timesheet reads cannot return older entries. When a manager opens the app, it removes expired entries from Firestore in small batches. This avoids a paid scheduled function and works well when the manager uses the app regularly.

Firebase's automatic Firestore TTL deletion requires billing, so the free setup does not run a background cleanup while nobody opens the app. A stale record may remain physically stored until a manager next opens the app, though staff cannot see it in normal timesheet screens. If guaranteed, unattended deletion becomes necessary, that requirement would need a scheduled service outside the no-cost Firebase setup.

## Run on a device or simulator

Use Node.js 22.13 or newer for the current Expo SDK.

```sh
npm install
npx expo start
```

Open the project in Expo Go on a phone, or start an iOS Simulator or Android emulator with the Expo CLI shortcuts. To make store-ready iOS and Android builds, use Expo Application Services (EAS Build) with the Apple and Google developer accounts for the company.
# gpt

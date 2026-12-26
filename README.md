# TechNexa

TechNexa is a responsive IT career platform built with React, Vite, Firebase Authentication, Cloud Firestore, and Firebase Hosting. Candidate and recruiter workspaces use Firestore Security Rules for data access. There is no PostgreSQL, JWT server, or paid Cloud Functions dependency.

## Firebase setup

1. Create a Firebase project on the Spark plan and add a **Web app**.
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. Create the default Cloud Firestore database in production mode.
4. Copy `frontend/.env.example` to `frontend/.env.local` and fill in the values from **Project settings → Your apps → SDK setup and configuration**.
5. Install the dependencies:

   ```sh
   npm install
   npm install --prefix frontend
   ```

6. Start the site:

   ```sh
   npm run dev
   ```

For local email/password sign-in, add `localhost` to Firebase Authentication’s authorized domains if it is not already listed.

To preview the login, signup, and candidate dashboard without a Firebase project, set `VITE_DEMO_MODE=true` in `frontend/.env.local`. The preview uses sample data and does not save accounts or changes to Firebase. Set it back to `false` when you connect a Firebase project.

## Firestore and sample content

Deploy the included rules and indexes before using the app:

```sh
npx firebase-tools login
npx firebase-tools use --add
npx firebase-tools deploy --only firestore:rules,firestore:indexes
```

To load the IT category tree and sample companies/jobs, use an Admin SDK service account locally. Enable the Firebase Admin SDK for your project, set `GOOGLE_APPLICATION_CREDENTIALS` to the path of the service-account JSON file and set `FIREBASE_PROJECT_ID` to your project ID, then run:

```sh
npm run seed
```

Do not put the service-account file in this repository or in `frontend/`.

## First administrator

Register the account through the site, then grant its Firebase Auth UID the admin custom claim from a trusted local environment. With the Admin SDK credentials above:

```sh
npm run set-admin -- YOUR_FIREBASE_AUTH_UID
```

Sign out and sign back in so Firebase refreshes the ID token. The admin dashboard and admin-only Firestore rules require this custom claim; selecting “recruiter” or “candidate” in the registration form cannot grant admin access.

## Firebase AI Logic

The career tools use the Firebase AI Logic JavaScript SDK and Gemini Developer API. In the Firebase console, open **AI Services → AI Logic**, choose the Gemini Developer API, and complete its setup. The model defaults to `gemini-2.5-flash`; change `VITE_GEMINI_MODEL` if your Firebase AI Logic setup uses another supported model. No Gemini key is stored in the frontend. For production, configure Firebase App Check with reCAPTCHA v3 and set `VITE_RECAPTCHA_SITE_KEY` before enforcing App Check for AI Logic.

AI tools require Firebase AI Logic to be enabled and have provider quota. If it is not configured, the tools show the Firebase error instead of invented analysis.

## Resume storage on the free plan

Firebase Storage currently requires the Blaze plan. To keep this app usable on Spark, resume files up to 5 MB are stored as base64 chunks in private Firestore subcollections. Firestore rules grant file access to the candidate and to recruiters the candidate explicitly shared the file with through an application. This uses Firestore document storage and reads/writes, so keep an eye on your project’s free quota. Replace this storage adapter with Firebase Storage if you later choose to enable billing.

## Deploy from GitHub to Firebase Hosting

The repository is configured to build and deploy to Firebase Hosting from GitHub Actions whenever a commit reaches `main` or `master`. Add these repository secrets in **GitHub → Settings → Secrets and variables → Actions**:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_API_KEY`
- `FIREBASE_AUTH_DOMAIN`
- `FIREBASE_APP_ID`
- `FIREBASE_SERVICE_ACCOUNT_JSON` (the service-account JSON contents)
- `RECAPTCHA_SITE_KEY` (optional until App Check is configured)

You can set the optional `GEMINI_MODEL` repository variable; it defaults to `gemini-2.5-flash`. The service account used by GitHub Actions needs permission to deploy Firebase Hosting and Firestore rules/indexes. Keep its JSON only in GitHub Secrets. No service-account key belongs in the repository.

Add your Firebase Hosting domains (`<project-id>.web.app` and `<project-id>.firebaseapp.com`) to Firebase Authentication’s authorized domains so Firebase Auth accepts users on the deployed site. Add any custom domain you connect as well. In **Firebase Hosting**, the live URL is shown after the first successful workflow run. You can start a run from **GitHub → Actions → Deploy TechNexa to Firebase Hosting → Run workflow** after adding the secrets.

For a local deployment, set the Firebase project with `npx firebase-tools use --add`, build with the values in `frontend/.env.local`, then run:

```sh
npm run build
npx firebase-tools deploy --only hosting,firestore:rules,firestore:indexes
```

`firebase.json` serves `frontend/dist` and rewrites client-side routes to `index.html`. Firebase Hosting serves the site; Firebase Authentication and Firestore provide the application services.

## Included workflows

- Candidate email/password registration, email verification, password reset, profile editing, resume management, saved jobs, application history, notifications, and AI career tools.
- Recruiter registration, company profiles, job posting and editing, application review, status updates, resume access after candidate sharing, and interview scheduling.
- Admin job review and account suspension through a Firebase Auth custom claim.
- IT categories, combined job filters, company pages, Firestore security rules, seed content, and responsive dark/light themes.

Password reset and email verification use Firebase Auth’s built-in email delivery. Customize those email templates in Firebase Authentication before launch.

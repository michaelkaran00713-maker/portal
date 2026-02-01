# Skoolint

## How to run

1. **Install dependencies** (one time):
   ```bash
   pnpm install
   ```
   Or: `npm install` if you use npm.

2. **Start the dev server**:
   ```bash
   pnpm run dev
   ```
   The app will be at **http://localhost:3000/**.

3. **Other commands**:
   - `pnpm run build` – build for production
   - `pnpm run start` – run production build (run `pnpm run build` first)
   - `pnpm run check` – TypeScript check (no emit)
   - `pnpm run test` – run tests

You can sign in with the demo admin account (Email: `admin@school.com`, Password: `admin`) or register a new account. No environment variables are required for local development.

---

## Environment variables

**Required to run:** None. The app runs locally with built-in defaults (password login, in-memory store).

Copy `.env.example` to `.env` only when you need OAuth, Firebase, database, or other optional features. See below for optional setup.

### Setting `OAUTH_SERVER_URL`

**Only needed if you use OAuth login.** If you use password-only login, you can leave it unset.

- **Using a `.env` file (recommended)**  
  In the project root (`d:\portal`), create or edit `.env` and add:
  ```env
  OAUTH_SERVER_URL=https://your-oauth-server.com
  ```
  Replace `https://your-oauth-server.com` with your OAuth server’s base URL (no trailing slash). Restart the dev server after changing `.env`.

- **Windows PowerShell (current session only)**  
  ```powershell
  $env:OAUTH_SERVER_URL = "https://your-oauth-server.com"
  ```
  Then run `pnpm run dev` in the same window.

- **Windows CMD (current session only)**  
  ```cmd
  set OAUTH_SERVER_URL=https://your-oauth-server.com
  ```
  Then run `pnpm run dev` in the same window.

- **Linux / macOS (current session only)**  
  ```bash
  export OAUTH_SERVER_URL=https://your-oauth-server.com
  ```
  Then run `pnpm run dev` in the same shell.

If the server loads a `.env` file (e.g. via `dotenv`), variables from `.env` are used automatically when you start the app.

### Firebase (free OAuth – Google Sign-In)

Skoolint supports **Firebase Authentication** for free OAuth (e.g. [Sign in with Google](https://firebase.google.com/docs/auth/web/google-signin)). No custom OAuth server needed.

1. **Create a Firebase project**  
   Go to [Firebase Console](https://console.firebase.google.com/) → Add project (or use an existing one).

2. **Enable Authentication**  
   In the project: **Build** → **Authentication** → **Get started** → enable **Google** (or other providers) and save.

3. **Get client config**  
   **Project settings** (gear) → **Your apps** → add a **Web** app if needed → copy the config object. Put in `.env`:
   ```env
   VITE_FIREBASE_API_KEY=your-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_APP_ID=your-app-id
   ```

4. **Get server credentials**  
   **Project settings** → **Service accounts** → **Generate new private key** → download JSON. From that file, set in `.env`:
   ```env
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   ```
   For `FIREBASE_PRIVATE_KEY`, use the full key including `\n` (or real newlines inside quotes).

5. **Restart the app**  
   Restart `pnpm run dev`. The login page will show **Sign in with Google** when these variables are set.

Docs: [Firebase Authentication](https://firebase.google.com/docs/auth).

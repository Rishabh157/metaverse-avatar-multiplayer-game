# Metaverse Avatar Multiplayer Interaction Game

A browser-based Metaverse-style multiplayer experience using PlayCanvas, Photon Realtime, and Appwrite.

## Features Included
- **Avatar Spawn System**: Uses PlayCanvas entities with customizable colors.
- **Third-person Movement**: Kinematic movement using WASD/Arrow keys.
- **Multiplayer Synchronization**: Real-time position and rotation sync via Photon SDK.
- **Name Tags**: Real-time updating player tags above avatars.
- **Interaction System**: Press `E` to wave to other players and interact with shared objects.
- **Interactive Object**: A shared synchronized jumping cube with color changing capabilities.
- **Backend Authentication**: Anonymous/Guest login and Email login powered by Appwrite.
- **Chat System**: Real-time in-game text chat across the room.

## Requirements
To run this project, you need:
- Node.js (for running Vite dev server)
- Photon Realtime Account
- Appwrite Cloud Account

## Setup Instructions

### 1. Appwrite Configuration
1. Go to [Appwrite Cloud](https://cloud.appwrite.io/) and create an account.
2. Create a new project.
3. Open `src/config.js` and replace `YOUR_APPWRITE_PROJECT_ID` with your actual Project ID.
   *(Note: For email authentication to work, ensure you enable Email/Password auth in the Appwrite Auth Settings).*

### 2. Photon Configuration
1. Go to [Photon Engine](https://dashboard.photonengine.com/) and create a free account.
2. Create a new App of type "Photon Realtime".
3. Copy the `App ID`.
4. Open `src/config.js` and replace `YOUR_PHOTON_APP_ID` with your actual App ID.

### 3. How to Run Locally
1. Clone this repository or open the project folder.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser to the local URL (usually `http://localhost:5173/`).
5. Open a second browser window to see the multiplayer in action.

## Building for Production
To build the project for hosting (e.g., on Vercel, Netlify, or GitHub Pages):
```bash
npm run build
```
This will compile the output to the `dist` folder.

## Video Demo Guidelines (For Submission)
1. **Architecture (30s):** explain the tech stack: PlayCanvas (rendering), Photon (syncing coordinates and events), Appwrite (authentication).
2. **Multiplayer Logic (1m):** Open two browser windows, join the same lobby, and show moving both avatars and the chat synchronization.
3. **Database Integration (30s):** Show the initial guest and email login prompts correctly interfacing with your Appwrite cloud instance.
4. **Challenges Faced (1m):** Talk about interpolating network movement and managing DOM-based UI for nametags synchronizing with 3D camera matrices.

---
Enjoy building the Metaverse!
# metaverse-avatar-multiplayer-game

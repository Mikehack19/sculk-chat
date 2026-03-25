# Sculk - School Messaging App

## Tech Stack
- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Backend**: Lovable Cloud (Supabase) - PostgreSQL, Auth, Realtime
- **UI Components**: shadcn/ui + custom components
- **Emoji**: emoji-mart

## Features
- One-on-one DMs and group chats
- Friends system (send/accept/reject requests)
- Real-time messaging with typing indicators
- Emoji support, delete own messages, block/report users
- Online/offline presence, light/dark theme toggle
- Admin reports view at `/admin`

## Streaks & Scores
- **Streaks**: Increase when both friends message within 24h. Reset if neither messages. Stored in `streaks` table.
- **Score**: +1 per message sent. Stored on `profiles.score`. Modify logic in `src/hooks/useChat.ts`.

## Running
Deployed automatically via Lovable. Click "Publish" to deploy.

-- Add public rooms support to conversations
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS room_slug TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS description TEXT;

-- Anyone authenticated can view public rooms
CREATE POLICY "Anyone can view public rooms" ON public.conversations
  FOR SELECT TO authenticated
  USING (is_public = TRUE);

-- Anyone authenticated can join a public room
CREATE POLICY "Anyone can join public rooms" ON public.conversation_members
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (SELECT 1 FROM public.conversations WHERE id = conversation_id AND is_public = TRUE)
  );

-- Members can view other members of public rooms
CREATE POLICY "Anyone can view public room members" ON public.conversation_members
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.conversations WHERE id = conversation_id AND is_public = TRUE)
  );

-- Anyone can send messages in public rooms they are a member of
-- (existing "Members can send messages" policy already covers this)

-- Seed starter public rooms (no created_by so they persist if admin leaves)
INSERT INTO public.conversations (type, name, is_public, room_slug, description)
VALUES
  ('group', 'Gaming Lounge',  TRUE, 'gaming-lounge',  'Talk about games, share tips & tricks'),
  ('group', 'General Chat',   TRUE, 'general-chat',   'Anything and everything'),
  ('group', 'Arcade Room',    TRUE, 'arcade-room',    'Chat about the Game Arcade')
ON CONFLICT (room_slug) DO NOTHING;

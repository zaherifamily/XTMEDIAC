
-- First drop ALL policies on conversations and conversation_participants to start clean
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE tablename = 'conversations' AND schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.conversations', pol.policyname);
    END LOOP;
    FOR pol IN SELECT policyname FROM pg_policies WHERE tablename = 'conversation_participants' AND schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.conversation_participants', pol.policyname);
    END LOOP;
    FOR pol IN SELECT policyname FROM pg_policies WHERE tablename = 'messages' AND schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.messages', pol.policyname);
    END LOOP;
END $$;

-- Recreate as PERMISSIVE (default)
CREATE POLICY "conv_insert" ON public.conversations FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "conv_select" ON public.conversations FOR SELECT TO authenticated USING (is_conversation_participant(id));

CREATE POLICY "cp_insert" ON public.conversation_participants FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "cp_select" ON public.conversation_participants FOR SELECT TO authenticated USING (is_conversation_participant(conversation_id));

CREATE POLICY "msg_insert" ON public.messages FOR INSERT TO authenticated WITH CHECK (is_conversation_participant(conversation_id) AND auth.uid() = sender_id);
CREATE POLICY "msg_select" ON public.messages FOR SELECT TO authenticated USING (is_conversation_participant(conversation_id));

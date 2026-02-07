-- Create word_selections table to track each word selection event
CREATE TABLE public.word_selections (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  word_id uuid REFERENCES public.words(id) ON DELETE CASCADE NOT NULL,
  letter_count integer NOT NULL,
  selected_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexes for performance
CREATE INDEX idx_word_selections_user_date ON public.word_selections(user_id, selected_at DESC);
CREATE INDEX idx_word_selections_letter_count ON public.word_selections(letter_count, selected_at DESC);
CREATE INDEX idx_word_selections_word_id ON public.word_selections(word_id);

-- Enable Row-Level Security
ALTER TABLE public.word_selections ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own selections
CREATE POLICY "Users can view their own word selections"
  ON public.word_selections
  FOR SELECT
  USING (auth.uid() = user_id);

-- RLS Policy: Users can insert their own selections
CREATE POLICY "Users can insert their own word selections"
  ON public.word_selections
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Allow users to view aggregate global statistics
-- (This will be used for global stats queries with no user filter)
CREATE POLICY "Users can view aggregated global statistics"
  ON public.word_selections
  FOR SELECT
  USING (true);

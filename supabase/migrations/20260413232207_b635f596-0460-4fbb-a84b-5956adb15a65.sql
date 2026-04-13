
-- Create acquisitions table
CREATE TABLE public.acquisitions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  date DATE NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  tier_price NUMERIC NOT NULL DEFAULT 0,
  interval TEXT NOT NULL DEFAULT 'month' CHECK (interval IN ('month', 'year', 'free')),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.acquisitions ENABLE ROW LEVEL SECURITY;

-- RLS policy
CREATE POLICY "Users manage own acquisitions"
ON public.acquisitions
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Timestamp trigger
CREATE TRIGGER update_acquisitions_updated_at
BEFORE UPDATE ON public.acquisitions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Clean up old CSV-imported data
DELETE FROM public.daily_entries;

-- Drop monthly_entries table
DROP TABLE public.monthly_entries;

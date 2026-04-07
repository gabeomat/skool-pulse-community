CREATE TABLE public.monthly_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  month date NOT NULL,
  new_mrr numeric NOT NULL DEFAULT 0,
  churn_revenue numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, month)
);

ALTER TABLE public.monthly_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own monthly entries"
  ON public.monthly_entries
  FOR ALL
  TO public
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_monthly_entries_updated_at
  BEFORE UPDATE ON public.monthly_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
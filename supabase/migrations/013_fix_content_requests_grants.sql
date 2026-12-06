-- Fix: content_requests was created after the blanket GRANT ALL migrations (008/009),
-- so service_role has no table privileges -> "permission denied for table content_requests".
GRANT ALL PRIVILEGES ON public.content_requests TO service_role;
GRANT INSERT ON public.content_requests TO anon, authenticated;

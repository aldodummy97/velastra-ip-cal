
-- Drop overly permissive UPDATE policy
DROP POLICY IF EXISTS "Anyone can update own student results" ON public.student_results;

-- Only admins can update student results
CREATE POLICY "Admins can update student results"
ON public.student_results
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

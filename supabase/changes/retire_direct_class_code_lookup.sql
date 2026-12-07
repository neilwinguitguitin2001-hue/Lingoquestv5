-- Apply after the production frontend uses /api/class-code.
revoke execute on function public.class_code_enrollment(text) from public, anon, authenticated;

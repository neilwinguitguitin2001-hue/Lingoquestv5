# Writing Lab grammar checker

Writing Lab checks a draft with Groq when the learner chooses **Check grammar**. A local grammar checker runs when the server check is unavailable. Typing alone does not send draft text, and the original draft stays in place until the learner applies an edit.

## Deployment

Configure the hosting environment with these server-side values.

- `GROQ_API_KEY` authorizes Groq requests.
- `SUPABASE_URL` and `SUPABASE_ANON_KEY` let the server verify the learner’s session.
- `SUPABASE_SERVICE_ROLE_KEY` authorizes the shared request limiter. The target database needs the [request limit migration](../supabase/migrations/20261203160000_shared_request_limits.sql).

Keep the Groq key and Supabase service role key out of the repository and browser environment variables.

## Behavior

The API accepts drafts of 10–5,000 characters, limits the response to 30 edits, and gives Groq 15 seconds to respond. The server and browser validate edit locations before offering changes. The API keeps drafts and credentials out of logs. Provider failures and rate limits fall back to the local checker.

After deploying, sign in with a test account and check a sample draft containing no personal information. The result identifies which checker ran.

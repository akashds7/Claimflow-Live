# ClaimFlow Live

A working AI-assisted motor insurance claim. The user describes an accident in their own words; a language model drafts the claim form; the interface shows **where each answer came from, how sure the AI is, and what it left empty**, and the user stays in control.

Part of my ClaimFlow case study. Designed and built by Akash Dharmaraj.

## The design problem
AI form-filling fails quietly: a confident wrong answer looks the same as a right one. People either trust everything or re-check everything.

## The design decision
Every field carries one of four states, shown with an icon and words (never colour alone):
- **Filled from your description**: the AI is confident; the exact words it relied on are quoted.
- **Please check**: the AI was unsure; the user must confirm or edit.
- **Not mentioned. Please fill in**: the AI left it empty instead of guessing.
- **Edited / Confirmed by you**: the user has taken over.

Submit stays disabled until every field is checked, and the user can skip the AI entirely ("Fill in manually").

## How the code supports that
- `netlify/functions/draft-claim.js` calls the Gemini API. The key stays on the server as an environment variable.
- The prompt forbids guessing and asks for a quoted piece of evidence for each answer.
- **The model is not trusted blindly.** `sanitize()` checks the output: a quote that is not really in the user's text is removed and the field is downgraded to "Please check"; yes/no values are normalised; broken or missing JSON becomes a friendly error with a manual fallback.
- `app.js` derives each field's state from its data, and records simple session metrics (time to complete, fields accepted, flagged, edited) that can be downloaded as CSV for testing.
- Tests: `node tests/sanitize.test.js` and `node tests/handler.test.js` (fake model, no API key needed).

## Run and deploy
1. Get a free key from Google AI Studio.
2. Deploy this folder on Netlify (drag the folder in, or connect the GitHub repo).
3. In Netlify: Site configuration > Environment variables > add `GEMINI_API_KEY`. Optional: `GEMINI_MODEL` (default `gemini-2.5-flash`; change it if Google retires that name).
4. Redeploy. Do not put the key in any file in this folder.

## What changed when people tried it
_To be filled in after testing (add real numbers only):_
- Testers: 
- Average time, AI mode vs manual mode: 
- Fields flagged "Please check" that testers confirmed as right / changed: 
- Where testers hesitated: 
- Change I made because of it (before and after): 

## Limits (honest)
Demo only. Small test group, no real personal data, one language model, one claim type.


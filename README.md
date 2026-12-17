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
- Testers: 1 person in AI mode, plus my own edge-case tests (vague text, messy text, a hidden instruction, missing details), all handled correctly.
- Result: 70 seconds to complete. The AI filled 10 of 11 fields; the tester accepted 8 unchanged, confirmed the 2 flagged "Please check" fields as right, and filled the 1 field the AI left empty.
- Hesitation: none observed.
- Trust: the tester said he trusted the answers but wanted to check them once before submitting.
- Feedback: the "Not mentioned" fields should stand out more, with a mild red background.
- Change I made: "Not mentioned" fields now have a soft red background and red edge, still with an icon and words so colour is not the only signal.
- Limit: one tester is too few to draw conclusions. This is early evidence, not a result.

## Limits (honest)
Demo only. Small test group, no real personal data, one language model, one claim type.


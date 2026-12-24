# Code0 evidence checklist

The assessment requires 3–5 genuine Code0 activities. Two user-provided records exist: [Activity 01](activity_01.md) and [Activity 02](activity_02.md). They were preserved as supplied.

Codex implementation and verification must not be claimed as Code0 interactions.

## Suggested real activity: ownership and lifecycle review

Run this in the installed Code0 extension:

> Review server/services/incidentService.ts, server/routes/incidentRoutes.ts, and server/tests/incidents.test.ts. Explain how each endpoint enforces creator ownership and identify gaps in lifecycle validation. Do not modify files. Suggest focused tests for the most important risks.

Save the actual prompt, response, and screenshot. Independently compare suggestions with the code and run the relevant tests. Record only what happened and what you verified.

## Suggested real activity: React workflow review

> Review the React incident detail and postmortem pages. Explain their state flow, error handling, token expiry behavior, and accessibility considerations. Identify one concrete improvement and explain how to test it.

Preserve the exchange and independently verify any adopted change. Follow the existing structure: task, assistance, independent verification, outcome.

## Submission checklist

- Confirm the actual deadline from the assessment email.
- Complete at least one further genuine Code0 activity; three to five are required.
- Understand the architecture and tradeoffs in README.md.
- Review Git changes; no environment secrets or dependencies should be tracked.
- Publish the intended repository publicly and verify access while signed out.
- Include setup instructions, screenshots, tests, limitations, and Code0 evidence.
- Verify submitted URLs and deployment if one is used.

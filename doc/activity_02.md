# Activity 02 – MongoDB Schema Design

## Tool Used

Code0 VS Code Extension with GitHub Copilot CLI.

## Objective

Design maintainable and secure MongoDB schemas for the IncidentIQ application using Mongoose and TypeScript.

## How Code0 Helped

Code0 recommended:

- TypeScript interfaces for database models.
- Secure password storage and email uniqueness.
- Embedded timeline entries and action items.
- Schema validation and enumeration constraints.
- MongoDB indexes for filtering and searching.
- Incident ownership and authorization rules.
- Timestamp consistency validation.
- Bounded embedded arrays.

## Independent Review and Design Decisions

The proposed design was reviewed against the MVP requirements.

The two-collection architecture was retained to avoid unnecessary complexity.

The following refinements were identified:

- Restrict incident access to the incident creator to prevent unauthorized cross-user access.
- Simplify action item ownership to a descriptive string.
- Avoid redundant unique email indexes.
- Validate plaintext passwords before hashing.
- Enforce critical incident lifecycle rules in the service layer.
- Generate postmortem reports directly from incident data.

## Independent Verification

Pending implementation and testing:

- Verify duplicate email handling.
- Verify password hashing and response sanitization.
- Verify incident ownership enforcement.
- Test invalid severity and status values.
- Test resolution timestamp consistency.
- Verify embedded timeline and action item operations.

## Outcome

Code0 provided the initial database design and highlighted relevant security, validation and scalability considerations.

The design was refined to match the assessment scope and reduce unnecessary architectural complexity.

Implementation and runtime verification are pending.
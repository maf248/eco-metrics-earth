## ADDED Requirements

### Requirement: The web app does not announce its framework

Responses of the web app SHALL NOT carry an `X-Powered-By` header.

#### Scenario: No X-Powered-By

- **WHEN** `/` is requested
- **THEN** the response has no `X-Powered-By` header

# ADR 0001 · MERN with TypeScript

**Accepted by the product owner · 12 December 2026**

## Context

One intermediate MERN developer will build the competition release in small, testable increments. The same membership or application can look different to a member, owner and administrator. Changes to those data shapes can easily affect more than one screen.

## Decision

Retain MongoDB, Express, React and Node.js. Use TypeScript for the frontend and backend. The choice applies to future application code. No framework or dependency has been initialized.

## Trade-offs

JavaScript would reduce setup and type-definition work. TypeScript adds a checking step and some learning overhead. It lets the developer catch mismatches across callers when changing a status, form or response shape. For example, a pending payment and an active membership require different information. Explicit states help a reviewer see where each can appear.

We propose strict checking and separate public and private response types. Agreement on the language does not settle those settings. External input still needs runtime validation, and every operation needs authorization. A declared role in a frontend type grants no real permissions.

## Remaining choices

[ADR 0002](0002-frontend.md) records the frontend build and styling decisions. The [approved backend architecture](../backend-architecture.md) covers workspaces, Mongoose and sessions. The [implementation plan](../implementation-plan.md) covers supporting tools and build order.

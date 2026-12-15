# ADR 0002 · React, Vite, TypeScript and Tailwind CSS

**Accepted by the product owner · 12 December 2026**

## Decision

Use React for the browser interface, Vite for development and frontend builds, TypeScript for application code and Tailwind CSS for styling. [ADR 0001](0001-mern-typescript.md) still governs MERN and the backend language. The owner chose Tailwind CSS after comparing it with CSS Modules and Material UI.

Use React Router for navigation, React Hook Form for conditional forms and Zod to validate submitted data. Express validates each request at runtime and enforces access. Start with local React state, Context for shared UI and session values, and native Fetch for API requests. Revisit TanStack Query when several screens need the same server records or coordinated refreshes after writes. Before introducing a shared cache, verify that signing out or switching gyms clears or isolates private results.

## Dashboard implementation · 15 December 2026

Desktop and mobile share the [same navigation model](../../apps/web/src/features/dashboard/navigation.ts). Router search parameters keep the tab, active gym, application filter and log editor addressable. Only the desktop sidebar preference is added to browser storage. The owner changed the original 30% target to an adjustable layout. CSS Grid uses a 244–284px open sidebar and reflows summaries with container queries. A native dialog provides the mobile menu below 1024px. Transitions honor reduced motion. No new UI dependencies.

## Why this fits EasyFitTrack

The same conditional forms, navigation and status indicators will appear in several roles. Tailwind utilities can express responsive layout and theme choices directly in reusable React components. CSS Modules would place more of those rules in component stylesheets. A complete UI kit would supply prebuilt controls but also require adapting its appearance to EasyFitTrack.

The main maintenance risk is repeating long class lists across screens. For design review, start with shared form fields, buttons and status indicators. Give colors a purpose such as surface, text, action or focus, then define the values for each theme. This keeps neon green accents consistent without assuming the same shade works for text on white and black.

## Checks proposed for the first UI slice

- Check light and dark modes, keyboard focus and visible error text. Show membership status in words as well as color.
- On a narrow screen, choose home training and skip distance. Change the answer to gym discovery and check that the distance question is available.
- Switch member and trainer views and verify that personal history remains available. The server still decides access to each resource.

The [backend architecture](../backend-architecture.md) records the approved project structure. Theme values and package versions remain [open for review](../technology-options.md).

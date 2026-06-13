# Static Web App Constitution

## Core Principles

### I. Simplicity First
The app must remain a static website with no server-side rendering or custom backend logic. All features must be built using static assets, HTML, CSS, and client-side JavaScript only.

### II. Minimal Dependencies
Use only necessary front-end dependencies. Prefer vanilla JavaScript, CSS, and the existing template tooling over adding new frameworks or libraries.

### III. Deployable as Static Site
The application must be deployable to a static hosting provider (Netlify, Vercel, GitHub Pages, or equivalent) without server configuration.

### IV. Accessibility and Performance
Pages should load quickly and work on modern browsers with basic accessibility support. Avoid heavy assets and ensure the UI is usable without extra runtime complexity.

### V. Configured by Template
The project should follow the template’s default structure and build commands. Customization is limited to the app content, styling, and simple client-side behavior.

## Deployment Requirements
- Build must produce a static output directory (e.g. `dist`, `build`, or `public`).
- Deployment must not require runtime server code.
- Static routes should work with the chosen host’s default support or with a simple redirect rule.

## Development Workflow
- Local development uses the existing template commands (`npm install`, `npm run dev`, `npm run build` or equivalent).
- Changes should be tested in a local static preview before deployment.
- Pull requests should verify that the app still builds and serves as a static site.

## Governance
This constitution defines the minimum requirements for the static web app. Any change that introduces backend logic, dynamic server rendering, or non-static deployment must be reviewed and justified.

**Version**: 1.0.0 | **Ratified**: 2026-04-09 | **Last Amended**: 2026-04-09

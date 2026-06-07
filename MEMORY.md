# GCP Candidate Tracker Memory

## Project Overview
This project is a React-based CRM/Dashboard for tracking candidates ("GCP Candidate Tracker").
It uses Google Sheets as a backend database via a Google Apps Script API (`Unified_API.js`).
The frontend is built with Vite, React, and a predominantly single-file architecture for the main UI (`src/candidate-tracker.jsx`).

## Architecture
- **Frontend**: React 19, Vite, custom inline styles/CSS (no heavy UI frameworks). The main application logic and UI views (Dashboard, Pipeline, Candidates, Interviews, Analytics, Settings) reside in `src/candidate-tracker.jsx`.
- **Backend/Database**: Google Sheets (`Candidates`, `Interviews`, `Deleted` sheets). The `Unified_API.js` script handles interactions with the Google Sheets and exposes HTTP GET/POST endpoints.
- **Authentication**: Client-side simple hash-based authentication with local storage (`window.storage`).

## Current State & Recent Context
- Replaced "Source" column with "Referred By" across the UI and data layer.
- Added "Naukri Phone Number" column to the Candidate tracking.
- Stabilized the layout and restored authentication flow/session management.
- Refined Interview Log logic and metrics.

## Memory Update Protocol
**For AI Agent (Antigravity):**
Whenever making architectural changes, adding new features, modifying the Google Sheets schema, or fixing major bugs, update this `MEMORY.md` file with a brief summary of the changes under the "Recent Changes" or relevant section to maintain a continuous, persistent project context.

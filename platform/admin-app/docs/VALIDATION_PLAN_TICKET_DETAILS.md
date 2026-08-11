# Validation Plan: Ticket Deep View and Command Center

This document outlines the robust test matrix designed to validate the architectural expansion of the Ticket Triage system, including Velocity Metrics, Deep Linking, Threaded Comments, and Assignment Tracking.

## Environment Constraints
- **Target URL:** `http://localhost:11401/admin/support`
- **Application Context:** `admin-app`
- **Authentication Required:** Yes (Super Admin)
  - `Email: superadmin@example.com`
  - `Password: password123`

---

## Test Execution Matrix

| Test ID | Feature | Description | Steps to Reproduce | Expected Result |
|---|---|---|---|---|
| **CMD-001** | Dashboard Velocity Metrics | Validate that top-level quantitative insight components exist | 1. Navigate to `http://localhost:11401/admin/support` <br>2. Visually scan the top horizontal row | Assert presence of UI Cards (Active Issues, 7d Velocity, Config Queue, Code Queue) with numerical values. |
| **CMD-002** | Ticket Detail Navigation | Ensure individual active tickets route correctly to details view. | 1. Ensure at least one active ticket resolves on Dashboard feed.<br>2. Click **"View full detailed report"** | Browser routes to `/admin/support/:id` rendering specific `TicketDetailsPage` context successfully without 404. |
| **CMD-003** | Human Comment Threading | Validate a human operator can explicitly comment on a bug. | 1. Enter details page.<br>2. Type "Looking into this now" in comment textarea.<br>3. Click "Post Comment" | UI clears textarea, network POST resolves `201`, and the thread re-renders instantly showing "Me" avatar via WebSockets or Query Invalidation. |
| **CMD-004** | Assignment Tracker Toggle | Ensure explicit control handoff from Human `<->` AI. | 1. In details view Right Sidebar, click **"Self Assign"**.<br>2. Verify Badge flips to "Human Triager".<br> 3. Click **"Hand to AI"**. | Badge updates dynamically to "Automatic IDE Agent", Network PATCH succeeds updating `assignedUserId` / `assignedAgentId`. |
| **CMD-005** | Autonomous AI Auto-Comment | Validate AI Triage background process drops initial automated reasoning. | 1. Open app header bug reporter and submit **NEW BUG**.<br>2. Let Triager process for 10 seconds.<br>3. Navigate to its deep details page `/support/:id`. | The Activity Thread contains a pre-populated comment from 'AI Triage Agent' outlining Track, Risk Level, Confidence, and Reasoning payload. |

---

## Verification Strategy
We will launch the `browser_subagent` configured to systematically follow each of these deterministic paths and visually assert UI components, network status codes, and structural rendering integrity across `admin-app`.

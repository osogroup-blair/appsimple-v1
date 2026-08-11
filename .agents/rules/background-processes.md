# Background Processes and Terminal Execution

When executing terminal commands, the agent must avoid stalling the session on long-running processes (like dev servers, database connections, or watchers).

## 1. Short Wait Times
For commands that start a server (e.g., `npm run dev`, `node server.js`), **never** set `WaitMsBeforeAsync` higher than 2000ms. These commands are meant to run indefinitely; blocking on them will cause the agent to stall.

## 2. Proper DB Connection Teardown
When running inline database scripts or quick DB operations (like Prisma one-liners), ensure the connection is explicitly closed and properly awaited. Avoid complex inline `node -e "..."` PowerShell scripts with tricky callback strings that fail to exit the core Node event loop. Instead, use standalone `.ts` script files that execute a strict `process.exit(0)` when done.

## 3. Pre-emptive Session Cleanup
Before starting a dev server or an application on a specific port, actively find and terminate any existing lingering processes on that port (or previous hanging background iterations of your script). This prevents silent port collisions and zombie process accumulation which compound stalling issues.

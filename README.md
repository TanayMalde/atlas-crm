# atlas-crm
Personal CRM
### Backlog.md

Backlog.md is the source of truth for milestones, features, tasks, approvals,
dependencies, progress, review and test evidence, attempts, and blockers.
The repository is initialized; make the Backlog.md CLI available before using
these agents. See [Backlog.md](https://backlog.md/) for installation.

Follow [AGENTS.md](AGENTS.md): read the overview at the start of a
conversation, then the relevant lifecycle guide before creating, executing,
or finalizing work. Use the CLI for backlog changes, existing configuration
and statuses; do not invent status names or edit backlog records directly.
On Windows, if PowerShell blocks the `backlog` script, use the installed
`backlog.cmd` shim for the same commands.

Represent a feature as a task linked to its milestone and its implementation
tasks as subtasks. Record explicit user approvals, plans and execution
evidence in the relevant backlog item. Never mark incomplete, blocked,
unreviewed, or untested work complete. Require user approval for feature
completion, scope changes, destructive actions, and externally consequential
operations. If the CLI or initialized backlog is unavailable, stop and ask the
user to set it up; do not silently install or initialize it.

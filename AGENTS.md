
<!-- BACKLOG.MD GUIDELINES START -->
<!-- backlog.md-instructions-version: 1.57.4 -->
<CRITICAL_INSTRUCTION>

## Backlog.md Workflow

This project uses Backlog.md for task and project management.

**At the beginning of each conversation in this project, run `backlog instructions overview` before answering or taking action. Re-read it only if you have not read it yet in the current conversation.**

Use the overview to decide whether to search, read, create, or update Backlog tasks.

Before task lifecycle actions, read the matching detailed guide:
- `backlog instructions task-creation` before creating or splitting tasks
- `backlog instructions task-execution` before planning, changing status or assignee, adding a plan or implementation notes, or implementing task work
- `backlog instructions task-finalization` before checking acceptance criteria, writing final summaries, or moving tasks to terminal statuses

Use `backlog <command> --help` before running unfamiliar commands. Help shows options, fields, and examples.

Do not edit Backlog task, draft, document, decision, or milestone markdown files directly. Use the `backlog` CLI so metadata, relationships, and history stay consistent.

</CRITICAL_INSTRUCTION>
<!-- BACKLOG.MD GUIDELINES END -->

## Backlog worktree

The authoritative Backlog.md checkout is the sibling folder `atlas-crm-backlog` on the `backlog` branch. Run Backlog CLI commands from that worktree, not from the code checkout. In PowerShell, from the root of the code checkout, use `Push-Location` and `Pop-Location` so commands run against the backlog worktree and return to the code directory afterward. Use `backlog.cmd` if PowerShell blocks `backlog.ps1`.

```powershell
Push-Location ..\atlas-crm-backlog
try {
    backlog.cmd task list --plain
} finally {
    Pop-Location
}
```

## Backlog write ownership

Among agents, only the Coordinator may create, edit, archive, restore, or delete Backlog.md records. This includes features, tasks, milestones, documents, decisions, statuses, plans, notes, approvals, and final summaries. The Coordinator must make all backlog changes through the Backlog CLI from the sibling worktree.

Product and Planner return proposals; Implementer returns plans and progress; Reviewer and Tester return findings and evidence. These agents may read backlog records, but must not run mutating Backlog CLI commands or edit backlog files. The Coordinator serializes all backlog changes and must not run overlapping backlog-writing workflows.

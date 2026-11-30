---
name: collect-test-context
description: Collect scoped QA sources from issue, page, design, API, TMS, chat, files or saved context. Also use for direct requests to show, save or correct a project's QA links, rules or testing history. Return evidence and gaps for downstream QA work.
---

# Collect test context

Return a traceable context bundle to the calling QA skill.

Read [the common contract](../../rules/core.md) once per task. Follow conditional rule links only when their condition applies.

## Read the source of truth

Before retrieval, read:

- [`../../rules/integration-rules.md`](../../rules/integration-rules.md)

Read [`../../integrations/README.md`](../../integrations/README.md) only when connection capability or adapter behavior needs explanation.

## Accept input

Accept:

- a Jira issue key or URL plus a QA intent;
- a [GitLab reference](../../integrations/profiles/gitlab.md) via MCP, REST or Git;
- a Figma node URL, Postman object URL, or scoped log/server reference;
- an exact release version, Jira project/connection, and Test Run intent;
- a Confluence or knowledge-page link;
- a TMS case, run, folder or scoped search;
- a [QA Report](../../integrations/profiles/qa-report.md) URL or checklist search, chat or files.

Preserve the caller's selected intent and requested output. Do not select or load downstream skills during collection. When directly invoked without a clear result intent, return collected context and material gaps.

For estimates, read the full task, parent story, in-scope linked tasks and siblings, and their requirements. Map their changes and dependencies separately before estimating. Preserve the target's testing boundary and report source gaps.

## Discover capabilities

Match live tool schemas to the needed source. When previous checklists matter, search personal QA Report by the scoped key or title. A supplied one-off session selects its report. For shell reads follow [terminal access](../../rules/terminal-access-rules.md).

Apply [read priority](../../rules/source-reading-rules.md) before browser/auth recovery; use [session reuse](../../rules/browser-session-rules.md) for permitted browser reads.

When setup selected QA Tools, use its `testops_find_*`, `testops_get_*`, or `testops_list_*` capabilities for scoped TMS reads. When setup selected Zephyr Scale / Test Management for Jira, use only the Zephyr-compatible capabilities from the Jira connection. Do not search an unselected second TMS.

A QA Tools UI URL matching `/project/{projectId}/test-cases/{testCaseId}` is a direct TMS scope anchor. Unless the user explicitly selected browser reading, extract both identifiers and call `testops_find_testcases` once with the exact project and case scope accepted by its live schema. Do not broaden to a library search, try WebFetch first, or ask for a manual export while `testdocs_qa_tools` read tools are available.

When more than one Jira or company connection could satisfy the same key, stop before retrieval and request the intended instance. Never choose a company environment from key shape alone.

## Saved context and model roles

Use [project memory](../../rules/project-memory-rules.md) after the current task material, including automatic link recovery and relevant past runs. For a direct memory request, resolve the exact project, complete the requested local operation, and return its result without a QA artifact.

For continuation or related tasks, follow [saved-context rules](../../rules/context-reuse-rules.md) and [the helper contract](../../docs/context-reuse.md). Confirm the task/feature first, verify selected saved sources and retrieve gaps. Save substantive reuse when identity permits. For explicit delegation, follow [model roles](../../rules/model-routing-rules.md).

## Workflow

1. Record the request intent, supplied references, and requested scope.
2. For a release Test Run request, resolve the exact version only in the supplied Jira project/connection, retrieve its release issues, and preserve the user-specified TMS folder, platform, launch kind, coverage depth, and tester list. Search no broader TMS scope than that folder.
3. If a Jira/GitLab issue, merge request, commit or link is supplied, retrieve that exact object as the primary anchor. Do not broaden to a project-wide or group-wide search by default.
4. A standalone knowledge-page URL anchors scope without Jira. For in-scope knowledge, run [knowledge discovery](../../rules/knowledge-discovery-rules.md): inspect hierarchy, search feature/title and task-key candidates, read applicable changes and record completeness before drafting or reusing a bundle.
5. Retrieve only relevant parent, child, linked issue, comment, attachment, and knowledge-page content needed to understand the requested behavior. In comments, identify decisions, corrections, unresolved questions, and recognizable previous tester checklists or execution notes.
6. Inventory URLs in the primary issue and scoped knowledge pages under `integration-rules.md`. Follow materially relevant requirements, designs, API contracts, attachments and decisions; preserve each URL's purpose, source location and retrieval status. Do not crawl unrelated navigation.
7. For a supplied Figma selection link, preserve the exact file/node identity and retrieve only that node and materially required supported states. For a supplied Postman workspace/collection/request, retrieve only that API scope. For logs, require an environment plus a time or correlation boundary before querying.
8. Before summarizing, build the complete structured-source inventory required by `integration-rules.md`, preserving exact values and conditions. Mark each item retrieved, ambiguous or unavailable; never collapse unprocessed fields.
9. When existing coverage matters, use targeted discovery in this order: directly linked cases; cases explicitly named in sources; cases associated with a relevant parent, epic, or affected function when supported; focused search by stable page, function, block, or scenario terms; a confirmed folder or TMS area. Preserve raw product fields and stable identifiers. If a case key is known, read it directly. Do not use project-wide `get all` by default. For release Test Run selection, the confirmed folder is a hard search boundary, but every case inside it may be inspected when semantic fallback is required.
10. Without an external anchor, use supplied material and explicitly scoped sources. Look up local memory only for a confirmed project.
11. Preserve relevant comment evidence with its link or ID, author, date, and evidence type when available. Keep a previous checklist distinct from approved requirements and permanent TMS coverage; preserve its useful scenario text, but do not promote its expected results or execution status to facts without corroboration.
12. Separate facts, source conflicts, missing permissions, missing capabilities, and missing behavioral information. Use `PARTIAL_CONTEXT` when a page, attachment, table, field list, comment checklist, or relevant linked target was truncated or only partly retrieved.
13. Normalize the evidence into the context bundle from `integration-rules.md`.
14. Return applicable bundle fields without duplicate raw payloads, keeping facts lossless. The caller decides artifact sufficiency.

## Failure and fallback

- `AUTH_REQUIRED`: follow [read recovery](../../rules/source-reading-rules.md).
- `NOT_FOUND`: for a needed saved link, try scoped replacement per project memory. Report the exact reference and instance if the gap remains.
- `PERMISSION_DENIED`: request access to the exact resource or usable manual content; do not claim absence.
- `CAPABILITY_UNAVAILABLE`: name the missing capability and request manual content or an export.
- `AMBIGUOUS_INSTANCE`: list the candidate connections without opening either one further.
- `INSUFFICIENT_CONTEXT`: list the missing behavioral facts required by the downstream skill.

Continue with sufficient available evidence. Return execution gaps immediately under [access rules](../../rules/execution-access-rules.md) and, for visual scope, [design rules](../../rules/execution-design-rules.md). Collection cannot silently reduce scope. Missing Confluence/TMS access does not block a workflow with adequate manual context.

## Output and boundary

Use the neutral context bundle from [integration rules](../../rules/integration-rules.md), with `CONTEXT_READY`, `PARTIAL_CONTEXT`, or `INSUFFICIENT_CONTEXT`. In an ordinary artifact workflow this bundle stays internal; expose only material source gaps in the final requested result. A direct context-collection request can return the bundle itself.

Return to the caller after retrieval. Never invoke a downstream skill or an external write from this helper.

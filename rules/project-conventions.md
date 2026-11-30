# Project-convention isolation

**Status:** portable cross-project rule.

The shared skill pack must remain company-, tenant-, and project-neutral. Project conventions are runtime context, not portable policy.

## Isolation boundary

- Do not store company names, internal domains, Jira project keys, direction or brand names, user identities, component lists, label formats, environment URLs, sprint rules, custom-field IDs, or team routing in shared rules, skills, examples, installer defaults, or client configuration.
- Obtain project-specific values from context explicitly supplied for the current request, an anchored source in the selected tracker or knowledge base, live destination metadata, or private project memory with verified scope and provenance.
- Scope every persisted convention to the exact tracker, its configured base URL and the stable project ID confirmed by that tracker. Reset project assumptions on every change of target, including within the same chat. Linked tasks supply evidence in their authorized scope but do not change the target project.
- Resolve Jira keys through the existing connection routing and confirm the project ID from current task/project metadata. For Eva use the project's returned ID. A name, key prefix, topic match or last-used project alone cannot select memory. With more than one possible instance, request the exact link; with no verified tracker anchor use a local namespace only when the user explicitly identifies it. Continue available manual work without a lookup when identity remains unresolved.
- Do not reveal conventions discovered in one tenant while working in another tenant.

## Runtime convention inventory

When relevant to the request, record only source-backed values for the current scope:

```text
Jira instance and project: ...
Source and stated scope: ...
Issue and subtask types: ...
Required fields and custom-field IDs: ...
Environment names and exact URLs: ...
Components, labels, priorities, and allowed values: ...
Assignment or specialist rules: ...
Product directions, brands, streams, aliases, and precedence: ...
Release, parent/subtask, sprint, and escalation rules: ...
Source conflicts or missing decisions: ...
```

Keep the task-specific inventory in the current task context. Use [project memory](project-memory-rules.md) for durable links, conventions, relevant observations and run pointers.

## Portable behavior

- Keep one base case for behavior shared across supported product directions or variants.
- Create delta-only cases for source-backed differences and link the common base case first.
- Use direction, brand, stream, environment, component, and label names exactly as supplied for the current project; never substitute a name learned elsewhere.
- For bug reports, treat environment categories such as development, staging, and production as portable concepts, but resolve their exact names and URLs from the current project.
- Read live Jira metadata before creation even when a project instruction supplies field names; the connected Jira schema is authoritative for writable field IDs and allowed values.

If a material convention cannot be resolved from the current scope, omit optional routing or request the missing value before a required write. Never fill the gap from another company's configuration.

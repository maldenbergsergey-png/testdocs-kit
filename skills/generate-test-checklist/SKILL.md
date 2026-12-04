---
name: generate-test-checklist
description: Generate a scope-level QA checklist from a scoped task, Confluence page, document, file, or supplied requirements. Return copy-ready Jira Wiki Markup by default or deliver through an explicitly requested API. Use for checklist or formal test plan requests. Advice-only "what/how should I test?" uses explain-task-testing; actual verification uses execute-task-testing. Do not turn every check into a permanent test case.
---

# Generate test checklist

Create only the requested scope-level checklist. Do not perform permanent coverage classification unless the caller separately requests it.

Read [the common contract](../../rules/core.md) once per task. Follow conditional rule links only when their condition applies.

## Read the source of truth

Before generating, read:

- [`../../rules/test-checklist-standard.md`](../../rules/test-checklist-standard.md)
- [Focused test design and rule questions](../../rules/execution-test-design-rules.md)
- [`../../rules/integration-rules.md`](../../rules/integration-rules.md) when external context or delivery is requested

## Workflow

1. Accept normalized task or document context from chat, files, or `collect-test-context`. Select the delivery mode before formatting: default chat output or explicitly requested [direct API delivery](../../rules/checklist-delivery-rules.md#direct-api-delivery). For the latter, read the destination contract, preflight the target and [initialize the task workspace](../../docs/project-memory.md#рабочая-папка-задачи) before saving the canonical plan/payloads. This does not authorize test execution.
2. Inventory requirements, criteria, fields, roles, states, errors and supported surfaces within the requested scope. Follow the [requirements-to-checks sequence](../../rules/test-checklist-standard.md#проверки-в-порядке-требований) when drafting and reconciling rows.
3. Classify relevant comments as decisions, clarifications, unresolved questions, or previous tester checklists/execution evidence. Treat previous checklists as practitioner evidence, validate their scenarios against current requirements, and preserve the comment link or ID plus author/date when available.
4. Select applicable test techniques and sufficient data under the test design rules. Decompose the selected requirements under the standard's source-wording and one-outcome rules; merge duplicate criteria and split independently assessed outcomes.
5. Use the documented step, branch or field order when present. Otherwise group rows by the affected behavior. Choose section names from the actual content; for a small homogeneous checklist use one section.
6. Place source references in `Комментарий` under the standard, including the required provenance for a previous Jira-comment checklist. When capturing or reusing a design image for the expected result, first read [design capture rules](../../rules/execution-evidence-rules.md#снимок-конкретного-макета), even without test execution. Leave actual result and status empty in executable plan rows.
7. For genuine conflicts or missing expected behavior, fill `Требует уточнения` using the [clarification row format](../../rules/test-checklist-standard.md#jira-wiki-markup). Omit the section when context is sufficient.
8. Run the language, completeness, decomposition and provenance self-check from the standard. Validate all seven logical fields, including source comments. Apply its Jira Wiki checks and format validator when serializing to Jira; direct API delivery uses the documented destination schema.
9. By default return the copy-ready checklist in one fenced `text` block with [environment details when available](../../rules/execution-report-rules.md#краткие-вводные), then finish the preparation turn. Direct API delivery instead writes the validated plan under the destination rules and returns its link and any delivery gaps. The separate Jira review sequence in [delivery rules](../../rules/checklist-delivery-rules.md) still applies to Jira publication.

If context supports only part of the task, generate that safe part and put unresolved expected behavior in `Требует уточнения`. Do not emit Test Cases or internal orchestration narration.

## Requested delivery

Showing the checklist is the default and performs no write. For either requested destination, read [external write rules](../../rules/external-write-rules.md) and [delivery rules](../../rules/checklist-delivery-rules.md) before writing.

- After the user authorizes publication of the displayed checklist to the anchored Jira issue, use `jira_publish_checklist_comment` with the exact issue key, exact displayed Jira Wiki content, and `confirmed: true`, respecting the client's tool approval. Do not use generic `add_comment`. Return the confirmed comment ID or URL.
- For QA Report follow the [channel selection and tool contract](../../integrations/profiles/qa-report.md). A supplied temporary session selects its report. Otherwise use the configured personal MCP to find, read and fill the requested target. Use checklist-import for a requested new editor import. Direct API delivery does not require a prior displayed copy. Complete the [final review](../../rules/checklist-delivery-rules.md#final-qa-report-review) before returning the QA Report link.
- When QA Report returns its editor URL and the user asked to open it, open it only through an available browser capability in a separate external tab/window. Never embed it. If opening is unavailable, return the clickable URL.
- Treat the two destinations independently. For temporary API retries, follow the profile's batch receipt and idempotency contract; never duplicate an uncertain write.

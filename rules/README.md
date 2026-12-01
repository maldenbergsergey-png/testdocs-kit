# Shared rules

This directory is the source of truth for QA test-documentation policy. Skills define procedures; these files define standards and decision criteria.

Read [core.md](core.md) once per task. This index is for discovery; follow only the rules relevant to the selected workflow.

[Shared quality criteria](core.md#качество-всех-qa-артефактов) apply to every artifact: minimum sufficient detail, reproducibility, confirmed facts and a content check before delivery.

[Writing style](writing-style-rules.md) is part of the common contract for every QA artifact and accompanying text; read it once per task. The [source pattern catalog](../docs/generated-text-patterns.md) is optional reference material.

## Rule files

- [`test-case-standard.md`](test-case-standard.md) — test-case content and writing standard.
- [`test-checklist-standard.md`](test-checklist-standard.md) — task- or document-scoped Jira checklist contract.
- [`bug-report-standard.md`](bug-report-standard.md) — bug summary/content contract, live Jira field mapping, defaults, and creation boundary.
- [`task-testing-rules.md`](task-testing-rules.md) — intent routing for checklist, full-package, cases-only, task-scoped, optimization, review, and targeted workflows.
- [`qa-task-estimation-rules.md`](qa-task-estimation-rules.md) - QA effort estimation, platform scope, base work, regression, retest, risk reserve, and package totals.
- [`qa-estimation-team-rules.md`](qa-estimation-team-rules.md) - scoped team criteria, private persistence, recalculation, and estimate-versus-actual comparisons.
- [`qa-estimation-profile.md`](qa-estimation-profile.md) - published starting process for component checks, documentation, AI validation, environments, and risk analysis.
- [`qa-estimation-platform-matrix.md`](qa-estimation-platform-matrix.md) - scoped desktop/mobile web, design breakpoints, and native iOS/Android coverage from the supplied matrices.
- [`task-execution-rules.md`](task-execution-rules.md) — execution workflow with conditional surface, report and evidence contracts.
- [`execution-scope-rules.md`](execution-scope-rules.md) - change checks, app smoke/regression, supplied runs and exploratory scope without an issue key.
- [`mobile-automation-rules.md`](mobile-automation-rules.md) - reusable mobile flows, runtime data selection and saved-run evidence.
- [`test-case-type-rules.md`](test-case-type-rules.md) — E2E, overview, block, cross-page, integration, and platform classification.
- [`test-case-lifecycle-rules.md`](test-case-lifecycle-rules.md) — lifecycle statuses, review readiness, and task linkage.
- [`reusable-setup-rules.md`](reusable-setup-rules.md) — shared preparation procedures, administration content, dependency outputs, and cleanup.
- [`integration-rules.md`](integration-rules.md) — optional issue, knowledge, and TMS capability contract plus read/write boundaries.
- [`coverage-rules.md`](coverage-rules.md) — permanent coverage decision rules.
- [`coverage-matrix-rules.md`](coverage-matrix-rules.md) — functionality decomposition and scenario-to-case mapping.
- [`regression-model-rules.md`](regression-model-rules.md) — construction and maintenance of a traceable regression coverage model.
- [`test-run-rules.md`](test-run-rules.md) — release Test Run discovery, eligibility, depth, assignment, creation and existing-run management rules.
- [`update-rules.md`](update-rules.md) — safe changes to existing cases.
- [`postman-collection-rules.md`](postman-collection-rules.md) - contract provenance, request/schema deltas, required/types dialect and collection publication.
- [`postman-workflow-rules.md`](postman-workflow-rules.md) - dependency-aware insertion, variable handoff, acquired/external auth and restricted endpoint inclusion.
- [`review-rules.md`](review-rules.md) — review criteria and finding severity.
- [`standard-derivation-rules.md`](standard-derivation-rules.md) — evidence and approval rules for deriving shared policy from a documentation corpus.
- [`project-conventions.md`](project-conventions.md) — cross-company isolation rules for runtime-only project conventions.


## Conditional rule modules

- [task-explanation-rules.md](task-explanation-rules.md): advice-only requests.
- [test-case-format.md](test-case-format.md): rendering complete cases; [test-case-setup-rules.md](test-case-setup-rules.md): administration assertions and property-specific hints.
- [test-case-image-rules.md](test-case-image-rules.md): optional implementation/design screenshots, source selection, capture and step attachments.
- [test-data-rules.md](test-data-rules.md): domain-appropriate values for new test records and traceability to the run.
- [execution-web-rules.md](execution-web-rules.md), [execution-native-rules.md](execution-native-rules.md), [execution-media-rules.md](execution-media-rules.md): selected surface only.
- [mobile-automation-structure-rules.md](mobile-automation-structure-rules.md): suite layout, shared configuration, selectors and independent test state when creating or reorganizing mobile automation.
- [terminal-access-rules.md](terminal-access-rules.md): macOS/Windows terminals, SSH test-server diagnostics, command scope and credentials.
- [source-reading-rules.md](source-reading-rules.md): optional assistant, matching MCP and existing browser priority for source reads.
- [browser-session-rules.md](browser-session-rules.md): browser selection, reuse of readable sources and necessary authentication recovery.
- [context-reuse-rules.md](context-reuse-rules.md): scoped saved context, source freshness and cross-platform applicability.
- [project-memory-rules.md](project-memory-rules.md): sources first, isolated project conventions, link recovery and run history.
- [knowledge-discovery-rules.md](knowledge-discovery-rules.md): scoped base/change document discovery, applicability and reconciliation before QA documentation.
- [model-routing-rules.md](model-routing-rules.md): explicitly enabled model roles and bounded delegation.
- [execution-access-rules.md](execution-access-rules.md): test-environment action authorization, missing access/materials, pending scope and independent checks.
- [execution-test-design-rules.md](execution-test-design-rules.md): risk-based scenario selection, focused test techniques, exact boundaries and timely business-rule questions.
- [execution-web-quality-rules.md](execution-web-quality-rules.md), [execution-api-quality-rules.md](execution-api-quality-rules.md): applicable frontend, backend and integration risks when selecting scenarios.
- [execution-design-rules.md](execution-design-rules.md): design sources and basic visual assessment when designs are missing or partial.
- [execution-mobile-quality-rules.md](execution-mobile-quality-rules.md): mobile coverage by risk and run scope, test techniques, platform conditions and limits of evidence.
- [execution-state-rules.md](execution-state-rules.md): UI checks in one visit per state, capture before transitions and deferred design comparison without redundant functional runs.
- [execution-report-rules.md](execution-report-rules.md): statuses and report; [execution-evidence-rules.md](execution-evidence-rules.md): capture, readable images/annotations for all QA artifacts, reuse and local history.
- [tms-integration-rules.md](tms-integration-rules.md): TMS compatibility; [external-write-rules.md](external-write-rules.md): requested writes; [checklist-delivery-rules.md](checklist-delivery-rules.md): requested Jira/QA Report delivery.

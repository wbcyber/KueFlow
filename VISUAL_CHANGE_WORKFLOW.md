# Safe Visual Change Workflow

Use this workflow for future interface redesigns that must preserve application behavior.

## 1. Establish the baseline

- Inspect the current screen, themes, responsive states, and secondary windows before editing.
- Review `git status` and the working diff first. Preserve changes already present in the project.
- Map every relevant HTML `id`, class, `data-*` attribute, inline handler, JavaScript selector, and listener.
- Record the existing brand palette, typography fallbacks, and visible feature set.

## 2. Set the change boundary

- Prefer CSS for visual changes. Change HTML structure only when it improves hierarchy or accessibility.
- Keep all IDs and attributes used by JavaScript, and retain every current control and workflow.
- Leave timer calculations, storage, settings behavior, backend routes, and integrations untouched.
- If a requested display behavior needs JavaScript, keep it isolated to the display layer, avoid altering the primary timer state machine, and record the reason in the completion report.
- Do not add a framework, dependency, or product feature as part of a visual pass.

## 3. Implement the design

- Keep the established brand colors and identity. Use neutral surfaces, borders, spacing, and type scale to improve hierarchy.
- Apply shared styles consistently across the operator screen, dialogs, settings, dynamic list items, and projector output.
- Keep controls legible at the app's normal window size and at a narrow responsive width.
- Preserve existing content and options. Use semantic labels and focus states where they improve clarity without changing behavior.

### Viewport and projector preview rules

- For a fixed-window operator screen, lock the document shell to the viewport and give vertical overflow to the activity list only. Wrap compact background choices instead of adding another scroll region.
- Keep the control card content-sized. Let the preview follow it with the normal panel gap; do not stretch the control card to consume unused height or shrink its inputs when the window is short. The preview may continue below the viewport.
- If the operator's embedded projector preview needs a size correction, scope it to the preview's small viewport with a media query. Keep projector-sized windows outside that rule.
- Preserve timer state classes and events. Change alert presentation in CSS only unless the requested behavior requires a display transition; then keep its timing and dismissal state in `projector.js` without changing the primary countdown.

## 4. Verify existing behavior

- Exercise the current create, edit, delete, search, folder, settings, timer, and projector flows that are present in the app.
- Use disposable test records and preferences. Restore the original settings and remove only the test data afterward.
- Check both theme states, the main window, the projector/preview, and a narrow viewport.
- Review the browser or app console. Trace reported errors to project source before treating them as redesign regressions.
- Check that the final HTML hooks still match the JavaScript selectors and that no functional script changed unintentionally.

## 5. Review and report

- Review the final diff and run syntax/whitespace checks that fit the project.
- Do not reset, revert, or clean unrelated user changes.
- Complete `PROJECT_COMPLETION_REPORT.md` with the sections below before calling the redesign complete.

## Project completion report format

1. **Scope and files** — screens and files changed.
2. **Visual result** — hierarchy, layout, components, responsiveness, and palette retained.
3. **Behavior boundary** — JavaScript or backend files changed, with the reason if any.
4. **Verification** — interaction checks performed and their outcomes.
5. **Console and limitations** — errors observed, source attribution, and anything not verified.
6. **Cleanup** — confirmation that temporary test data and settings were restored.

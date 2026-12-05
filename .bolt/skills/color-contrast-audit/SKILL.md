---
name: color-contrast-audit
description: Use when building, reviewing, or debugging accessibility color contrast checks. Capture rendered styles when available, calculate WCAG contrast ratios from effective foreground/background colors, distinguish confirmed findings from uncertain cases, and keep manual review limited to genuinely unmeasurable content.
---

# Color Contrast Audit

Use this workflow whenever an accessibility scan reports color contrast or when a page needs a contrast review.

## Workflow

1. Analyze the fully rendered page, not only the original HTML. CSS classes, inherited styles, media queries, and theme variables can change the effective colors.
2. Read the effective text color, background color, font size, font weight, opacity, and visibility for each visible text element. Walk ancestors to resolve inherited foreground and background values.
3. Composite alpha colors over the nearest known background before calculating the ratio. Do not treat a transparent background as white unless white is actually established.
4. Use WCAG thresholds: 4.5:1 for normal text, 3:1 for large text, and 3:1 for graphical or large-text cases where applicable.
5. Report a confirmed finding only when the effective colors and text size are known. Report a pass only when the relevant styles were measured. Use manual review only for gradients, images, unresolved CSS variables, complex effects, or missing rendered style data.
6. Keep contrast findings independent from WAVE results and other checks. Never change unrelated rule classifications, scores, or page counts.
7. Include the page, selector, ratio, and a short reason in every reported result.

## Quality bar

- A stylesheet rule such as `.muted { color: #777; background: #fff; }` must be measured after rendering rather than automatically labeled manual review.
- A decorative background image or gradient whose effective background cannot be reduced to a reliable color must remain manual review.
- A hidden element must not create a contrast result.
- Confirmed violations should include the measured ratio and whether normal or large-text criteria failed.

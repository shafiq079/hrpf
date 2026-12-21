# HRPF public and admin UI review — 3 December 2026

The existing frontend refresh has been reviewed across every route template in the repository. This update fixes the remaining issues found in that review. Work remains on `development`; `main` has not been changed.

## Coverage and method

- 29 public route templates, eight admin modules and the `/admin` redirect.
- 248 initial viewport captures across expanded public pages and populated admin lists/editors/review details, at 320, 390, 768 and 1440 CSS pixels.
- Additional interactive checks cover menus, filters, pagination, empty results, previews, uploads, review steps, long filenames, keyboard focus and reduced motion.
- Actual frontend components and Express routes were used with an isolated disposable MongoDB database. Clearly labeled synthetic articles, projects, images, PDFs, people, memberships and complaints supplied populated states. A local storage adapter served test files; no email worker ran.
- Staging super-admin sign-in, project editing, project preview and draft saving were also verified using the owner's supplied account.

Screenshots were inspected alongside DOM measurements for overflow, input labels and image loading. Automated accessibility checks supplement the visual and keyboard review; they do not establish complete accessibility conformance.

## Corrections made

| Finding | Result |
| --- | --- |
| News cards and article dates exposed full API timestamps. | Display dates now accept API timestamps and retain their calendar day. Invalid values remain readable; regression tests cover timestamp/date-only/leap-day/invalid-month cases. |
| Several admin fields required the user to infer which answers were mandatory. | Shared admin labels now show `(required)` when the existing native control is required. Existing optional and conditional rules remain intact. |
| Membership review explanatory paragraphs were invalid children of a definition-list group. | Instructions and answers now sit inside the corresponding definition, preserving their visible order and wording. The repeated accessibility check passes. |
| Long complaint attachment filenames expanded a 320-pixel page to 1201 pixels. | Attachment links wrap within the panel, with file size on its own line. The same long-filename case now remains 320 pixels wide. |
| Success notification text had a measured 4.25:1 contrast ratio. | A darker success foreground is scoped to light notifications. The repeated notification accessibility check passes. |
| Menu close/submenu controls and nested links were 36–40 pixels high; shared medium calls to action were 40 pixels high. | These controls and shared calls to action now provide a minimum 44-pixel height. Submenu indentation uses logical spacing for RTL layouts. |

No API contracts, backend source, content fields, field ordering, validation rules, publication rules, permissions or email workflows were changed in this update.

## Public pages

All rows below received the four-width layout review. Dynamic templates use clearly labeled fixture records.

| Route template | Reviewed content or state |
| --- | --- |
| `/` | Existing hero/media, focus areas, populated projects and news, footer |
| `/about` | Overview, existing content and navigation |
| `/about/[section]` | All nine sections: who-we-are, profile, mission-and-vision, aims-and-objectives, message-of-ceo, board-of-directors, our-team, registration-and-certificates, progress-reports |
| `/about/people/[slug]` | Populated profile, photograph, biography and sections |
| `/our-work` | Overview and all field links |
| `/our-work/[slug]` | All eight fields: womens-rights, childrens-rights, access-to-justice, minority-rights, education-and-awareness, research-and-advocacy, refugees-and-migrants, community-development |
| `/projects` | Populated cards, filters, pagination and no-result state |
| `/projects/[slug]` | Project story, gallery, timeline, metrics, documents and navigation |
| `/programmes` | Existing collection route |
| `/programmes/[slug]` | Existing project detail route |
| `/blogs` | Featured article and populated collection |
| `/blogs/[slug]` | Article sections, sources, share actions, related articles and dates |
| `/gallery` | Gallery overview |
| `/gallery/media-coverage` | Archive cards, viewer, zoom, Escape and focus return |
| `/gallery/tv-interviews` | Populated interview card and player area |
| `/impact` | Existing content, evidence links and calls to action |
| `/become-a-member` | All existing questions, validation summary, selected uploads, payment details, review screen at all four widths and return to answers |
| `/file-a-complaint` | Personal details, conditional document step, selected files and final review step |
| `/contact` | Form, contact details and map area |
| `/complaints` | Existing feedback form and explanatory content |
| `/partner-with-us` | Existing partnership form and explanatory content |
| `/donate` | Existing payment information, copy controls and enquiry links |
| `/faq` | Question groups and expandable answers |
| `/search` | Initial, populated and no-result states using the actual search control |
| `/newsletter` | Subscription-link guidance state |
| `/accessibility` | Existing contents links and policy layout |
| `/privacy-policy` | Existing contents links and policy layout |
| `/terms-of-use` | Existing contents links and policy layout |
| `/safeguarding-policy` | Existing contents links and policy layout |

The not-found page and the existing `/admin`, contact, membership, news, reports, team, media and complaint legacy redirects were also checked. Redirect checks wait for the final destination, including streamed client redirects.

## Administration

Every module received populated list and editor/detail checks at all four widths. Role guards and existing actions remain unchanged.

| Module | Additional checks |
| --- | --- |
| Projects | Existing project editor, required indicators, page preview, Escape/focus return and manual Urdu fields; staging draft save |
| Blogs | Existing article editor, required indicators, page preview and Escape/focus return |
| Gallery | Archive image editor/preview plus alternate Videos collection and video editor |
| Documents | Report editor, alternate Registration and certificates collection, certificate editor and public-card preview |
| Board of Directors | Existing biography/section/photo editor and profile preview |
| Operational Team | Existing member editor, isolated photo replacement and card preview |
| Membership | Answers, documents, private image preview, review controls, internal-note save, notes/history areas and empty filtered list |
| Complaints | Details, assignment/status controls, private attachments, long-filename stress case, notes/history areas and empty filtered list |

Keyboard checks cover menu focus containment and Escape, native dialog focus return, the skip link and reduced-motion homepage behaviour. Urdu editor fields and a locally simulated RTL document layout were inspected; external translation quality was not assessed.

## Verification

- `npm run check` passed: ESLint, route/type generation, TypeScript and the optimized Next.js production build.
- `npm run test:home` passed: 30 tests plus the existing server-rendered route, metadata, navigation, content, security-header and empty/offline checks.
- All nine final targeted interaction groups passed, including the long-filename stress case, certificate preview, photo upload, Urdu/RTL layout, empty admin filters and redirects.
- Membership validation, selected files, review at all four widths and return to answers passed.
- The repeated menu and shared-button checks passed; every measured menu action is at least 44 pixels high.
- Repeated affected accessibility scans report no remaining detected violations, including membership definitions and success notification contrast.

The temporary fixture API, browser packages, viewport harness and test accounts were kept outside the committed application. No review-only routes or synthetic public records are included in this change.

## What remains

1. Owner review of the development frontend and any requested visual adjustments.
2. Owner-controlled release to `main` after that review. This audit does not merge or deploy production.

The staging upload endpoint returned `503`, so the media and casework UI checks used isolated test files. Real Cloudinary uploads, Turnstile verification and email delivery were not reconfigured or certified by this UI review. Existing staging setup commits remain separate history on development; this update contains frontend changes, regression tests and review documentation only.

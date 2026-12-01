# HRPF interface design

HRPF Pakistan publishes its human rights work, institutional information, projects, articles and media. Visitors use the site to contact the organisation, report a violation, apply for membership and support its work. Administrators publish content and handle applications or complaints within their assigned roles.

## Foundations

| Element | Direction |
|---|---|
| Brand | Use the existing logo, flags and photography. Use dark navy `#0b2a3a` for the institutional shell and brand blue `#009edb` for accents. Use gold `#f2a900` with navy text for donation actions. |
| Accessible foregrounds | Use deep blue `#00648c` for text links and white-on-blue actions. Use dark red `#a92532` for urgent actions and error text on light surfaces. Choose foregrounds and focus outlines for each surface. |
| Type | Use Lora for public editorial headings, Inter for UI and reading text, and the existing Arabic-script font for Urdu. Use Inter for administration and public typography inside article previews. |
| Layout | Prefer 4 px spacing increments, comfortable reading widths, and clear section boundaries. Use one-column forms and wrapping controls on narrow screens. Preserve logical order in right-to-left layouts. |
| Interaction | Keep visible keyboard focus and labels. Prefer 44 px targets for standalone actions. Put mobile save controls in normal flow when a sticky bar would obscure content. Retain native dialogs, accessible names, Escape and focus return. Respect reduced motion. |

## Public homepage and Blogs administration

The homepage pairs the original hero media with a solid navy reading area and the existing two calls to action. On narrow screens the media sits above the reading area. Preserve the original poster and its reduced-motion and Save-Data behaviour.

The admin navigation wraps at narrow widths and identifies the current page. The Blogs list groups the existing actions with the existing record information. Add blog and Edit blog use the inline form. The named Blog page preview remains a native dialog with the existing article rendering. Preserve fields, required and conditional behaviour, save and publish semantics, and any confirmation steps when changing presentation.

## Public routes

Use the shared photo header and keep the existing responsive image crops. Put page titles, context and existing actions over a readable navy overlay. Use the shared filter panel, visible input outlines and logical spacing in both writing directions. Keep collection filters and pagination in their existing URLs.

Use the public form panel on contact, feedback, membership and complaint pages. Keep the shared field labels and inline messages paired with their controls. Allow complaint steps and form controls to reflow with the available panel width. In the gallery, keep the native image dialog and give its zoom and close actions comfortable touch targets.

## Administration modules

Use the shared record and action styles on content lists. Let categories, record actions and search controls wrap on mobile. Use the admin panel for editor groups, filters and review details. The native Projects and Blogs previews share a presentation. Preserve the gallery dialog and inline previews where those are already part of the workflow.

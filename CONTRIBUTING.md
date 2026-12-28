# Contributing to MindGrid

Thank you for your interest in contributing to **MindGrid**! Whether this is your very first open-source pull request or your hundredth, you are welcome here.

MindGrid is designed to be approachable for students, educators, and developers alike.

---

## 1. Local Development Setup

1. **Fork** the repository on GitHub by clicking the **Fork** button at the top right.
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/vishallpanwarr/mindgrid.git
   cd mindgrid
   ```
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Start the development server:**
   ```bash
   npm run dev
   ```
5. **Run checks before opening a PR:**
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

---

## 2. Branch Naming Conventions

Always create a new branch from `main` using a descriptive prefix:

| Prefix | When to use it | Example |
| :--- | :--- | :--- |
| `feat/...` | New feature or user-facing capability | `feat/mermaid-export` |
| `fix/...` | Bug fix or visual glitch | `fix/minimap-pan-offset` |
| `template/...` | Adding or improving a mind map template | `template/cornell-notes` |
| `docs/...` | README, guides, or inline doc updates | `docs/screenshot-guidelines` |
| `a11y/...` | Accessibility improvements | `a11y/high-contrast-rings` |

```bash
git checkout -b template/cornell-notes
```

---

## 3. How to Add a New Mind Map Template

Adding a starter template is one of the easiest and highest-impact contributions you can make! All templates live in [`src/data/templates.ts`](./src/data/templates.ts).

### Exact `MindMapTemplate` Schema

```ts
{
  id: 'cornell-notes',                 // Unique kebab-case identifier
  title: 'Cornell Notes Revision',     // Short, clear title shown in gallery
  subtitle: 'Structured cues, notes, and 2-sentence summary for active recall.',
  category: 'exam-revision',           // One of TemplateCategory in src/types/mindmap.ts
  icon: 'BookOpen',                    // Icon key mapped in TemplateGalleryModal.tsx
  accent: 'emerald',                   // slate | indigo | violet | emerald | amber | rose | cyan | orange
  tags: ['Active Recall', 'Study'],    // 2–3 concise tags
  recommendedLayout: 'tree-right',     // radial | tree-right | tree-down | compact
  build: () =>
    buildMapFromSpecs({
      idPrefix: 'cornell',
      title: 'Cornell Notes: Topic Title',
      description: 'Short explanation of what this map helps users plan or revise.',
      category: 'exam-revision',
      layoutMode: 'tree-right',
      specs: [
        {
          id: 'root',
          parentId: null,              // Exactly one root node must have parentId: null
          title: 'Main Lecture Topic',
          emoji: '📓',
          accent: 'emerald',
          note: 'Optional markdown note with **bold** or `code`.',
        },
        {
          id: 'cues',
          parentId: 'root',
          title: 'Cues & Key Questions',
          emoji: '❓',
          accent: 'indigo',
          tag: 'exam-key',             // todo | in-progress | reviewed | exam-key | idea | risk | source
          checklist: ['Write 3 recall prompts', 'Hide notes and self-test'],
          doneChecks: [0],
        },
      ],
      crossLinks: [
        {
          id: 'cl-example',
          fromId: 'cues',
          toId: 'root',
          label: 'reinforces',
          color: '#6366f1',
          dashed: true,
        },
      ],
    }),
}
```

### Checklist for New Templates
- Make every node realistic and immediately useful (avoid `"TODO"` or `"Item 1"` placeholders).
- If you add a brand-new `icon` name, also import and register it in `ICON_MAP` inside `src/components/TemplateGalleryModal.tsx`.
- If you add a new `TemplateCategory`, update the union type in `src/types/mindmap.ts`.
- Open the Template Gallery inside the running app and test **both light and dark mode**.

---

## 4. Code Style & Quality Rules

- **Strict TypeScript:** Avoid `any`; type props, store actions, and utilities explicitly.
- **Tailwind Consistency:** Reuse design tokens and utility classes in `src/index.css` (`glass-panel`, `icon-btn`, `kbd-chip`).
- **Keyboard Accessibility:** Interactive controls must be real `<button>` elements with clear `aria-label` or visible text, proper focus rings, and no keyboard traps.
- **Keep Changes Focused:** One feature or fix per pull request makes review fast and friendly.

---

## 5. Pull Request Workflow

1. Sync your branch with the latest `main` if needed.
2. Verify `npm run typecheck`, `npm run lint`, and `npm run build` all pass cleanly.
3. Push your branch to your fork and open a Pull Request using the PR template.
4. For UI changes, attach a quick screenshot or short GIF (ideally showing light & dark mode).
5. Maintainers aim to review PRs within a few days — we give kind, constructive feedback and love helping first-time contributors land their changes!

Please follow our [Code of Conduct](./CODE_OF_CONDUCT.md) in all project spaces.

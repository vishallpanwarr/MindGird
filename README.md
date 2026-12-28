# MindGrid

> A smooth, keyboard-first, open-source mind mapping studio crafted for students, educators, and makers.

![License: MIT](https://img.shields.io/badge/License-MIT-6366f1.svg)
![React 18](https://img.shields.io/badge/React-18-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6.svg)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-10b981.svg)

MindGrid combines the tactile speed of **Linear**, the spatial freedom of **tldraw / Excalidraw**, and the polish of **Figma** — running 100% locally in your browser with zero accounts, zero paywalls, and instant `localStorage` persistence.

---

## Feature Matrix

| Capability | Included |
| :--- | :--- |
| Light & Dark theme with frosted glass UI & scalable dot grid | Yes |
| Smooth rAF inertia panning & cursor-anchored zoom | Yes |
| Interactive Minimap Radar (click/drag to pan) | Yes |
| Command Palette (`⌘K` / `Ctrl+K`) & Focus / Zen Mode | Yes |
| Keyboard-first authoring (`Tab`, `Shift+Enter`, Arrows, `Delete`) | Yes |
| Collapse / expand subtrees with hidden descendant count badges | Yes |
| Rich metadata: emojis, color accents, priority tags, checklists, Markdown notes | Yes |
| Multi-select (drag box & `Shift+Click`) with align, distribute, bulk recolor & delete | Yes |
| Connectors: Curved Bezier, Orthogonal Elbow, Straight + arrows + labels + cross-links | Yes |
| Auto-Layout Engine: Radial, Left-to-Right Tree, Top-Down Hierarchy, Compact | Yes |
| Search & Tag Filter bar with dimmed non-matches & jump controls | Yes |
| Presentation / Study Walkthrough mode | Yes |
| Undo / Redo stack (60 snapshots) | Yes |
| Multi-map workspace (create, rename, duplicate, delete, switch) | Yes |
| Export: **JSON** (validated import), **SVG**, **PNG** (2× & 3× transparent), **Markdown** | Yes |
| 8 curated starter templates for study, writing, labs, NEA, and planning | Yes |

---

## Starter Templates Included

1. **Project Planning** — Milestones, owners, deliverables, risks, and dependencies
2. **Essay Planning & Structuring** — Thesis, evidence, counterarguments, transitions, and conclusion
3. **Required Practical Planning** — Aim, variables, apparatus, safety/risks, controls, and uncertainty
4. **Exam Revision** — High-yield topics, formulas, past-paper traps, and spaced-repetition queue
5. **Mapping Links Between Curriculum Topics** — Cross-unit bridges, prerequisites, and shared concepts
6. **Introducing or Summarising Topics** — Big picture, core mechanics, analogies, and 3-bullet recap
7. **Plan Research & Early Stages of NEA** — Research question, stakeholders, sources, prototyping, and ethics
8. **Quick Initial Thoughts Capture** — Rapid capture hub, wild ideas, open questions, and next 15-min action

---

## Quickstart

```bash
git clone https://github.com/vishallpanwarr/mindgrid.git
cd mindgrid
npm install
npm run dev
```

Then open `http://localhost:5173`.

### Useful Scripts

```bash
npm run dev        # Start Vite dev server
npm run typecheck  # Strict TypeScript check
npm run lint       # Unused locals & parameters check via tsc
npm run build      # Typecheck + production build into dist/
npm run preview    # Preview the production bundle locally
```

---

## Architecture Overview

```text
src/
├── types/mindmap.ts               # Core schemas, color palette & tag metadata
├── store/useMindMapStore.ts       # Zustand workspace store + 60-step undo/redo
├── utils/
│   ├── layout.ts                  # Radial, tree-right, tree-down & compact layout engine
│   ├── exportMap.ts               # JSON, SVG, PNG (2x/3x), and Markdown exporters
│   └── importExportValidation.ts  # Runtime schema validation for JSON imports
├── data/
│   ├── templates.ts               # 8 rich starter templates
│   └── contributorIssues.ts       # Interactive Good First Issues data
└── components/                    # Canvas, MindNode, ConnectorLayer, Minimap, modals & bars
```

---

## Contributing

Contributions are warmly welcomed — whether you are fixing a tiny typo, proposing a new student template, or adding an export format.

Read our full **[CONTRIBUTING.md](./CONTRIBUTING.md)** guide to get started, and check out the built-in **Contributor Hub** inside MindGrid (branch icon in the top-right toolbar).

## License

Released under the **[MIT License](./LICENSE)**.

import { ContributorIssue } from '../types/mindmap';

export const CONTRIBUTOR_ISSUES: ContributorIssue[] = [
  {
    id: 'issue-101',
    number: 101,
    title: 'Add a Cornell Notes Revision Template',
    area: 'Templates',
    difficulty: 'Good First Issue',
    description:
      'Add a 9th starter template structuring Cues, Main Notes, Self-Test Questions, and a 2-line Summary inside src/data/templates.ts.',
    files: ['src/data/templates.ts'],
    estimate: '~20 mins',
  },
  {
    id: 'issue-102',
    number: 102,
    title: 'Support Mermaid Mindmap Export Format',
    area: 'Export',
    difficulty: 'Starter',
    description:
      'Implement exportAsMermaid() alongside JSON, SVG, PNG, and Markdown so users can paste diagrams directly into GitHub READMEs.',
    files: ['src/utils/exportMap.ts', 'src/components/TopBar.tsx'],
    estimate: '~45 mins',
  },
  {
    id: 'issue-103',
    number: 103,
    title: 'Add High-Contrast Focus Ring Theme Option',
    area: 'Accessibility',
    difficulty: 'Good First Issue',
    description:
      'Provide a high-contrast toggle in the canvas toolbar that thickens connector strokes and strengthens keyboard focus indicators.',
    files: ['src/index.css', 'src/components/MindNode.tsx'],
    estimate: '~30 mins',
  },
  {
    id: 'issue-104',
    number: 104,
    title: 'Add Double-Click Fit-to-Screen on Zoom Pill',
    area: 'UI',
    difficulty: 'Good First Issue',
    description:
      'Let users double-click the zoom percentage indicator to reset zoom to 100% and smoothly center on the root node.',
    files: ['src/components/LeftToolbar.tsx', 'src/components/Canvas.tsx'],
    estimate: '~15 mins',
  },
  {
    id: 'issue-105',
    number: 105,
    title: 'Add Keyboard-Only Cross-Link Creation Shortcut',
    area: 'Accessibility',
    difficulty: 'Intermediate',
    description:
      'Allow pressing L on a selected node to enter link-target selection mode using arrow keys and Enter, with live ARIA announcements.',
    files: ['src/components/Canvas.tsx', 'src/store/useMindMapStore.ts'],
    estimate: '~1.5 hrs',
  },
  {
    id: 'issue-106',
    number: 106,
    title: 'Write a Short GIF/Screenshot Guide in CONTRIBUTING.md',
    area: 'Docs',
    difficulty: 'Good First Issue',
    description:
      'Document recommended viewport dimensions and light/dark capture tips so UI pull requests include crisp before/after previews.',
    files: ['CONTRIBUTING.md'],
    estimate: '~15 mins',
  },
  {
    id: 'issue-107',
    number: 107,
    title: 'Add Lab Report Write-Up Template (Post-Practical)',
    area: 'Templates',
    difficulty: 'Good First Issue',
    description:
      'Create a companion template for turning raw practical data into Discussion, Error Analysis, Evaluation, and Conclusion branches.',
    files: ['src/data/templates.ts'],
    estimate: '~25 mins',
  },
  {
    id: 'issue-108',
    number: 108,
    title: 'Add OPML Export for Academic Outliners',
    area: 'Export',
    difficulty: 'Starter',
    description:
      'Export the mind map hierarchy as clean OPML XML so students can import outlines into external writing and note apps.',
    files: ['src/utils/exportMap.ts', 'src/components/CommandPalette.tsx'],
    estimate: '~40 mins',
  },
];

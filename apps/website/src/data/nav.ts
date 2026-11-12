import { galleryPath, REPO_URL, withBase } from '../lib/site.ts';

export interface NavItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly external?: boolean;
}

/** Header navigation. Area links come from the area registry. */
export function headerNav(): readonly NavItem[] {
  return [
    { id: 'areas', label: 'Build', href: withBase('/areas/') },
    { id: 'gallery', label: 'Gallery', href: galleryPath() },
    { id: 'docs', label: 'Docs', href: galleryPath('docs/') },
    { id: 'cloud', label: 'Cloud', href: withBase('/cloud/') },
  ];
}

export function footerNav(): readonly {
  readonly title: string;
  readonly items: readonly NavItem[];
}[] {
  return [
    {
      title: 'Product',
      items: [
        { id: 'areas', label: 'What you can build', href: withBase('/areas/') },
        { id: 'play', label: 'Try in your browser', href: galleryPath('play/') },
        { id: 'gallery', label: 'Gallery', href: galleryPath() },
        { id: 'marketplace', label: 'Marketplace', href: galleryPath('marketplace/') },
        { id: 'cloud', label: 'Protoyard Cloud', href: withBase('/cloud/') },
      ],
    },
    {
      title: 'Learn',
      items: [
        { id: 'docs', label: 'Docs', href: galleryPath('docs/') },
        { id: 'perf', label: 'Performance budgets', href: withBase('/perf/') },
        { id: 'llms', label: 'llms.txt', href: withBase('/llms.txt') },
      ],
    },
    {
      title: 'Open source',
      items: [
        { id: 'github', label: 'GitHub', href: REPO_URL, external: true },
        {
          id: 'npm',
          label: 'npm',
          href: 'https://www.npmjs.com/package/protoyard',
          external: true,
        },
        { id: 'texuli', label: 'Texuli', href: 'https://texuli.com', external: true },
      ],
    },
  ];
}

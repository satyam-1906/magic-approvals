export interface TutorialItem {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  durationLabel: string;
  videoUrl: string;
  posterUrl?: string;
}

const ENV = import.meta.env as Record<string, string | undefined>;

export const ANDROID_APK_URL =
  'https://github.com/satyam-1906/magic-approvals/releases/download/v1.2.0/app-release.apk';

export const TUTORIAL_ITEMS: TutorialItem[] = [
  {
    id: 'category-workflow',
    step: '01',
    title: 'Getting Started — Create Your First Approval Workflow',
    subtitle: 'Category & Chain Builder',
    description:
      'Define institutional approval categories, assign ordered or parallel reviewer stages, and lock clear escalation rules before a single request is submitted.',
    highlights: [
      'Sequential & parallel reviewer stages',
      'Role-based access categories',
      'Reusable templates per organization',
    ],
    durationLabel: '01:45',
    videoUrl: ENV.VITE_TUTORIAL_VIDEO_1_URL || '/media/Category%20creation%20workflow.mp4',
    posterUrl: ENV.VITE_TUTORIAL_POSTER_1_URL || undefined,
  },
  {
    id: 'new-approval-creation',
    step: '02',
    title: 'Submitting Requests — Upload Documents & Track Approvals Live',
    subtitle: 'New Approval Creation & Review',
    description:
      'Upload supporting PDFs for automatic requirement extraction, publish approvals directly to your organization, and monitor every reviewer decision in real time.',
    highlights: [
      'Automatic document requirement extraction',
      'Threaded clarification comments',
      '6-digit reviewer passcode & RSA-PSS sign-off',
    ],
    durationLabel: '02:05',
    videoUrl: ENV.VITE_TUTORIAL_VIDEO_2_URL || '/media/New%20Approval%20Creation.mp4',
    posterUrl: ENV.VITE_TUTORIAL_POSTER_2_URL || undefined,
  },
];

export const TRUST_CAPABILITIES = [
  {
    title: 'Centralized Approval Management',
    detail: 'Every document, requirement, and decision lives in one verifiable thread.',
  },
  {
    title: 'Customizable Workflows',
    detail: 'Configure multi-stage sequential or parallel chains tailored to each category.',
  },
  {
    title: 'Team Collaboration',
    detail: 'Fine-grained access categories, threaded comments, and instant notifications.',
  },
  {
    title: 'Transparent Approval Tracking',
    detail: 'Chronological activity logs, RSA-PSS signatures, and 6-digit reviewer passcode verification.',
  },
] as const;

export interface SocialLinkConfig {
  id: string;
  label: string;
  href: string;
}

export function getConfiguredSocialLinks(): SocialLinkConfig[] {
  const candidates: Array<{ id: string; label: string; value?: string }> = [
    { id: 'github', label: 'GitHub', value: ENV.VITE_SOCIAL_GITHUB_URL },
    { id: 'linkedin', label: 'LinkedIn', value: ENV.VITE_SOCIAL_LINKEDIN_URL },
    { id: 'x', label: 'X / Twitter', value: ENV.VITE_SOCIAL_X_URL },
    { id: 'youtube', label: 'YouTube', value: ENV.VITE_SOCIAL_YOUTUBE_URL },
  ];
  return candidates
    .filter((c): c is { id: string; label: string; value: string } => Boolean(c.value?.trim()))
    .map((c) => ({ id: c.id, label: c.label, href: c.value.trim() }));
}

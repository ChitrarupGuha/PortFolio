import { PortfolioProject, ProjectCategory } from '../data/portfolioData';

export interface ContactFormInput {
  name: string;
  email: string;
  scope: string;
  brief: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  brief?: string;
}

export function filterProjects(
  projects: PortfolioProject[],
  category: ProjectCategory
): PortfolioProject[] {
  if (category === 'All') {
    return projects;
  }
  return projects.filter((project) => project.category === category);
}

export function validateContactForm(input: ContactFormInput): ContactFormErrors {
  const errors: ContactFormErrors = {};

  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }

  const emailTrimmed = input.email.trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailTrimmed || !emailPattern.test(emailTrimmed)) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!input.brief.trim() || input.brief.trim().length < 15) {
    errors.brief = 'Tell us a little about your timeline or goals (min. 15 characters).';
  }

  return errors;
}

export function getActiveChapterLabel(scrollProgress: number): string {
  if (scrollProgress < 0.14) return 'Entrance';
  if (scrollProgress < 0.92) return 'Spatial Archive';
  return 'Selected Works';
}

export interface TimelinePeriod {
  year: number;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  months: string;
  label: string;
}

const TIMELINE_QUARTERS: readonly TimelinePeriod[] = [
  { year: 2026, quarter: 'Q4', months: 'Oct–Dec', label: '2026 Q4 · Oct–Dec' },
  { year: 2026, quarter: 'Q3', months: 'Jul–Sep', label: '2026 Q3 · Jul–Sep' },
  { year: 2026, quarter: 'Q2', months: 'Apr–Jun', label: '2026 Q2 · Apr–Jun' },
  { year: 2026, quarter: 'Q1', months: 'Jan–Mar', label: '2026 Q1 · Jan–Mar' },
  { year: 2025, quarter: 'Q4', months: 'Oct–Dec', label: '2025 Q4 · Oct–Dec' },
  { year: 2025, quarter: 'Q3', months: 'Jul–Sep', label: '2025 Q3 · Jul–Sep' },
  { year: 2025, quarter: 'Q2', months: 'Apr–Jun', label: '2025 Q2 · Apr–Jun' },
  { year: 2025, quarter: 'Q1', months: 'Jan–Mar', label: '2025 Q1 · Jan–Mar' },
];

export function getTimelinePeriod(scrollProgress: number): TimelinePeriod {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(scrollProgress) ? scrollProgress : 0));
  const index = Math.min(
    TIMELINE_QUARTERS.length - 1,
    Math.floor(clamped * TIMELINE_QUARTERS.length)
  );
  return TIMELINE_QUARTERS[index];
}

export function getTimelineLabel(scrollProgress: number): string {
  return getTimelinePeriod(scrollProgress).label;
}

export function getTimelineYear(scrollProgress: number): number {
  return getTimelinePeriod(scrollProgress).year;
}


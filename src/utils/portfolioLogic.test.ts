import test from 'node:test';
import assert from 'node:assert/strict';
import { PORTFOLIO_PROJECTS } from '../data/portfolioData';
import {
  filterProjects,
  validateContactForm,
  getActiveChapterLabel,
  getTimelineLabel,
  getTimelinePeriod,
  getTimelineYear,
} from './portfolioLogic';

test('filterProjects returns all items for All and subsets for specific categories', () => {
  const all = filterProjects(PORTFOLIO_PROJECTS, 'All');
  assert.equal(all.length, PORTFOLIO_PROJECTS.length);

  const clinical = filterProjects(PORTFOLIO_PROJECTS, 'Clinical & AI');
  assert.ok(clinical.length > 0);
  assert.ok(clinical.every((p) => p.category === 'Clinical & AI'));

  const games = filterProjects(PORTFOLIO_PROJECTS, 'Games & Labs');
  assert.equal(games.length, 7);
  assert.ok(games.every((p) => p.category === 'Games & Labs'));
});

test('validateContactForm rejects empty or invalid input and accepts valid submission', () => {
  const invalid = validateContactForm({
    name: 'A',
    email: 'not-an-email',
    scope: 'Data Analytics & EDA',
    brief: 'Short',
  });
  assert.ok(invalid.name);
  assert.ok(invalid.email);
  assert.ok(invalid.brief);

  const valid = validateContactForm({
    name: 'Priya Sharma',
    email: 'priya@clinic.org',
    scope: 'Data Analytics & EDA',
    brief: 'Looking to collaborate on clinical laboratory reporting dashboards.',
  });
  assert.deepEqual(valid, {});
});

test('timeline quarters and active chapter map smoothly from 2026 Q4 to 2025 Q1', () => {
  assert.equal(getActiveChapterLabel(0), 'Entrance');
  assert.equal(getActiveChapterLabel(0.5), 'Spatial Archive');
  assert.equal(getActiveChapterLabel(0.95), 'Selected Works');

  assert.equal(getTimelineYear(0), 2026);
  assert.equal(getTimelineLabel(0), '2026 Q4 · Oct–Dec');
  assert.deepEqual(getTimelinePeriod(0.2), {
    year: 2026,
    quarter: 'Q3',
    months: 'Jul–Sep',
    label: '2026 Q3 · Jul–Sep',
  });
  assert.equal(getTimelineLabel(0.42), '2026 Q1 · Jan–Mar');
  assert.equal(getTimelineLabel(0.55), '2025 Q4 · Oct–Dec');
  assert.equal(getTimelineYear(1), 2025);
  assert.equal(getTimelineLabel(1), '2025 Q1 · Jan–Mar');
  assert.equal(getTimelineLabel(Number.NaN), '2026 Q4 · Oct–Dec');
});

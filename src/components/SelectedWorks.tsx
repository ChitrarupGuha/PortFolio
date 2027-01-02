import { useState } from 'react';
import { ArrowUpRight, Gamepad2 } from 'lucide-react';
import {
  MORE_REPOS,
  PortfolioProject,
  ProjectCategory,
} from '../data/portfolioData';
import { filterProjects } from '../utils/portfolioLogic';
import GamePreviewCanvas from './games/GamePreviewCanvas';

interface SelectedWorksProps {
  projects: PortfolioProject[];
  onSelectProject: (project: PortfolioProject) => void;
}

const CATEGORIES: ProjectCategory[] = [
  'All',
  'Clinical & AI',
  'Creative Web',
  'Games & Labs',
];

export default function SelectedWorks({
  projects,
  onSelectProject,
}: SelectedWorksProps) {
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleProjects = filterProjects(projects, activeCategory);
  const featuredBuilds = visibleProjects.filter((p) => !p.playableId);
  const gamesAndLabs = visibleProjects.filter((p) => Boolean(p.playableId));

  const renderCard = (project: PortfolioProject, isFullRowHighlight = false) => {
    const showCanvasPreview = Boolean(project.playableId);
    const showFallback = !showCanvasPreview && (!project.image || failedImages[project.id]);

    return (
      <article
        key={project.id}
        className={isFullRowHighlight ? 'md:col-span-2 lg:col-span-3' : 'col-span-1'}
      >
        <button
          type="button"
          onClick={() => onSelectProject(project)}
          className={`group w-full h-full text-left rounded-xl overflow-hidden border border-black/10 dark:border-white/12 bg-white dark:bg-[#0E0F14] transition-all duration-200 hover:border-[#2563EB]/60 dark:hover:border-[#60A5FA]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] flex ${
            isFullRowHighlight ? 'flex-col md:flex-row' : 'flex-col'
          }`}
        >
          <div
            className={`relative overflow-hidden bg-[#080B10] dark:bg-[#12151C] shrink-0 ${
              isFullRowHighlight
                ? 'w-full md:w-72 aspect-[16/10] md:aspect-auto md:min-h-[175px]'
                : 'w-full aspect-[16/10]'
            }`}
          >
            {showCanvasPreview && project.playableId ? (
              <GamePreviewCanvas gameId={project.playableId} />
            ) : !showFallback ? (
              <img
                src={project.image}
                alt={project.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                }
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            ) : (
              <div className="w-full h-full p-6 flex flex-col justify-between bg-gradient-to-br from-[#0F172A] via-[#090B10] to-[#1E293B] text-white">
                <span className="text-xs font-mono-tabular text-white/60">
                  {project.index} · {project.year}
                </span>
                <p className="font-editorial italic text-2xl text-white">
                  {project.title}
                </p>
                <div className="h-px w-full bg-white/15" />
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />

            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
              <span className="font-mono-tabular text-[11px] text-white/90">
                {project.index} · {project.year}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/95 group-hover:translate-x-0.5 transition-transform">
                {showCanvasPreview ? (
                  <>
                    <Gamepad2 className="w-3.5 h-3.5 text-[#32C766]" aria-hidden="true" />
                    <span>Play & Inspect</span>
                  </>
                ) : (
                  <>
                    <span>Inspect</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
            <div>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate">
                <span>{project.client}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{project.discipline}</span>
              </p>
              <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[#0C0D10] dark:text-[#F4F4F6] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors">
                {project.title}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA] line-clamp-3">
                {project.summary}
              </p>
            </div>

            <div className="pt-3 border-t border-black/8 dark:border-white/10 flex items-center justify-between text-[11px] font-mono-tabular text-[#52525B] dark:text-[#A1A1AA]">
              <span>{project.metrics[0]?.label}</span>
              <span className="font-semibold text-[#0C0D10] dark:text-[#F4F4F6]">
                {project.metrics[0]?.value}
              </span>
            </div>
          </div>
        </button>
      </article>
    );
  };

  return (
    <section
      id="selected"
      className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto border-t border-black/8 dark:border-white/10"
    >
      {/* Header + Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-xl">
          <p className="text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA] mb-2">
            Selected Works · 2024–2026
          </p>
          <h2
            style={{ textWrap: 'balance' }}
            className="text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#0C0D10] dark:text-[#F4F4F6]"
          >
            Clinical AI, computer vision & playable games.
          </h2>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter projects by discipline"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-black/10 dark:border-white/12 bg-[#ECEAE4]/70 dark:bg-[#0E0F14]"
          >
            {CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    isSelected
                      ? 'bg-[#FFFFFF] dark:bg-[#1B1E28] text-[#0C0D10] dark:text-[#F4F4F6] shadow-sm'
                      : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-[#F4F4F6]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
          <span
            data-testid="project-count"
            className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA] ml-1"
          >
            {visibleProjects.length} {visibleProjects.length === 1 ? 'work' : 'works'}
          </span>
        </div>
      </div>

      {/* Balanced Grid with Zero Empty Gaps */}
      {visibleProjects.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E0F14]">
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
            No archived works match this filter.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {featuredBuilds.length > 0 && (
            <div>
              {activeCategory === 'All' && (
                <p className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA] mb-4">
                  Featured Software & AI Builds
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {featuredBuilds.map((project) => renderCard(project, false))}
              </div>
            </div>
          )}

          {gamesAndLabs.length > 0 && (
            <div>
              {activeCategory === 'All' && (
                <p className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA] mb-4">
                  Playable Browser Games & Physics Labs
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {gamesAndLabs.map((project, idx) => {
                  // Make the 7th item fill the remaining full width seamlessly so zero gap exists
                  const isTrailingOdd =
                    gamesAndLabs.length % 3 === 1 && idx === gamesAndLabs.length - 1;
                  return renderCard(project, isTrailingOdd);
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Additional Repositories Index */}
      <div className="mt-12 pt-7 border-t border-black/8 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <p className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA]">
          Additional Repositories on GitHub
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
          {MORE_REPOS.map((repo) => (
            <a
              key={repo.name}
              href={repo.url}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#0C0D10] dark:text-[#F4F4F6] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors"
            >
              <span>{repo.name}</span>
              <span className="text-xs text-[#52525B] dark:text-[#A1A1AA] font-normal">
                · {repo.note}
              </span>
              <ArrowUpRight
                className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

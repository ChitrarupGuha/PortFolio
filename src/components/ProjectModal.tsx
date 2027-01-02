import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  FileText,
  Gamepad2,
  Globe,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PortfolioProject } from '../data/portfolioData';
import PrismLightMini from './games/PrismLightMini';
import MemoryMatchMini from './games/MemoryMatchMini';
import WindTunnelMini from './games/WindTunnelMini';
import BugHunterMini from './games/BugHunterMini';
import GravityFlipMini from './games/GravityFlipMini';
import MagneticBallMini from './games/MagneticBallMini';
import SnakeMini from './games/SnakeMini';

interface ProjectModalProps {
  project: PortfolioProject | null;
  projects: PortfolioProject[];
  onClose: () => void;
  onNavigate: (project: PortfolioProject) => void;
}

type ModalTab = 'overview' | 'mini' | 'live';

export default function ProjectModal({
  project,
  projects,
  onClose,
  onNavigate,
}: ProjectModalProps) {
  const [tab, setTab] = useState<ModalTab>('overview');
  const [muted, setMuted] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    if (!project) return;
    setTab(project.playableId ? 'mini' : 'overview');
    setResetSignal(0);
    setIframeLoaded(false);
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && tab === 'overview') {
        const idx = projects.findIndex((p) => p.id === project.id);
        if (idx !== -1) {
          onNavigate(projects[(idx + 1) % projects.length]);
        }
      } else if (e.key === 'ArrowLeft' && tab === 'overview') {
        const idx = projects.findIndex((p) => p.id === project.id);
        if (idx !== -1) {
          onNavigate(projects[(idx - 1 + projects.length) % projects.length]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, projects, tab, onClose, onNavigate]);

  if (!project) return null;

  const currentIdx = projects.findIndex((p) => p.id === project.id);
  const prevProject =
    projects[(currentIdx - 1 + projects.length) % projects.length];
  const nextProject = projects[(currentIdx + 1) % projects.length];

  const isPlayable = Boolean(project.playableId);
  const embedUrl = project.standaloneUrl || project.linkUrl;
  const hasSound =
    project.playableId !== undefined && project.playableId !== 'wind-tunnel';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-black/15 dark:border-white/15 bg-[#F5F4F0] dark:bg-[#0E0F14] text-[#0C0D10] dark:text-[#F4F4F6] shadow-2xl"
      >
        {/* Top Modal Bar */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-3 border-b border-black/10 dark:border-white/10 bg-[#F5F4F0]/95 dark:bg-[#0E0F14]/95 backdrop-blur-md">
          <div className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA] min-w-0 truncate max-w-full sm:max-w-[40%]">
            <span>{project.index}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{project.title}</span>
            <span className="hidden sm:inline">
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{project.year}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto">
            {isPlayable && (
              <div
                role="tablist"
                aria-label="Project view mode"
                className="inline-flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-lg bg-black/5 dark:bg-white/5 border border-black/8 dark:border-white/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'mini'}
                  onClick={() => setTab('mini')}
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer touch-manipulation ${
                    tab === 'mini'
                      ? 'bg-white dark:bg-[#1B1E28] text-[#2563EB] dark:text-[#60A5FA] shadow-sm'
                      : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play Mini</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'live'}
                  onClick={() => {
                    setIframeLoaded(false);
                    setTab('live');
                  }}
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer touch-manipulation ${
                    tab === 'live'
                      ? 'bg-white dark:bg-[#1B1E28] text-[#2563EB] dark:text-[#60A5FA] shadow-sm'
                      : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Full Build</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'overview'}
                  onClick={() => setTab('overview')}
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer touch-manipulation ${
                    tab === 'overview'
                      ? 'bg-white dark:bg-[#1B1E28] text-[#2563EB] dark:text-[#60A5FA] shadow-sm'
                      : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Notes</span>
                </button>
              </div>
            )}
            <div className="flex items-center gap-1.5 sm:gap-2">

            {tab === 'mini' && isPlayable && (
              <>
                {hasSound && (
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? 'Unmute game audio' : 'Mute game audio'}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-black/12 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  >
                    {muted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setResetSignal((n) => n + 1)}
                  aria-label="Reset current game"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-black/12 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close project detail modal"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-black/12 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <X className="w-4 h-4" />
            </button>
            </div>
          </div>
        </div>

        {/* Body */}
        {isPlayable && tab === 'mini' ? (
          <div className="p-4 sm:p-6 space-y-5">
            <h2 id="project-modal-title" className="sr-only">
              {project.title}
            </h2>
            {project.playableId === 'prism-light' && (
              <PrismLightMini muted={muted} resetSignal={resetSignal} />
            )}
            {project.playableId === 'memory-match' && (
              <MemoryMatchMini muted={muted} resetSignal={resetSignal} />
            )}
            {project.playableId === 'wind-tunnel' && (
              <WindTunnelMini resetSignal={resetSignal} />
            )}
            {project.playableId === 'bug-hunter' && (
              <BugHunterMini muted={muted} resetSignal={resetSignal} />
            )}
            {project.playableId === 'gravity-flip' && (
              <GravityFlipMini muted={muted} resetSignal={resetSignal} />
            )}
            {project.playableId === 'magnetic-ball' && (
              <MagneticBallMini muted={muted} resetSignal={resetSignal} />
            )}
            {project.playableId === 'canvas-snake' && (
              <SnakeMini muted={muted} resetSignal={resetSignal} />
            )}
          </div>
        ) : isPlayable && tab === 'live' ? (
          <div className="p-4 sm:p-6 space-y-3">
            <h2 id="project-modal-title" className="sr-only">
              {project.title}
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <span>Updated standalone HTML build</span>
              <div className="flex items-center gap-3">
                {project.pagesUrl && (
                  <a
                    href={project.pagesUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>GitHub Pages</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                <a
                  href={embedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Open Fullscreen</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="relative w-full h-[min(62vh,440px)] sm:h-[540px] rounded-xl overflow-hidden border border-black/12 dark:border-white/15 bg-[#06080D]">
              {!iframeLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-[#A1A1AA] pointer-events-none">
                  <Globe className="w-6 h-6 text-[#60A5FA]" aria-hidden="true" />
                  <p className="text-sm font-medium text-white">Loading interactive build…</p>
                </div>
              )}
              <iframe
                key={embedUrl}
                src={embedUrl}
                title={`${project.title} full playable build`}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                onLoad={() => setIframeLoaded(true)}
                className="relative z-10 w-full h-full border-0 bg-[#06080D]"
              />
            </div>
          </div>
        ) : (
          <>
            {project.image && (
              <div className="w-full aspect-[16/9] bg-[#ECEAE4] dark:bg-[#15171E] overflow-hidden">
                <img
                  src={project.image}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-5 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#2563EB] dark:text-[#60A5FA] font-medium">
                    {project.discipline}
                  </p>
                  <h2
                    id="project-modal-title"
                    className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight"
                  >
                    {project.title}
                  </h2>
                  <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                    {project.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <a
                    href={project.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0C0D10] text-white dark:bg-[#F4F4F6] dark:text-[#060608] hover:bg-[#2563EB] hover:text-white dark:hover:bg-[#3B82F6] dark:hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{project.linkLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-black/15 dark:border-white/15 hover:border-[#2563EB] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Source</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-black/10 dark:border-white/10">
                <div>
                  <h3 className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                    Challenge
                  </h3>
                  <p className="text-sm leading-relaxed text-[#0C0D10]/90 dark:text-[#F4F4F6]/90">
                    {project.challenge}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA] mb-1.5">
                    Solution & Execution
                  </h3>
                  <p className="text-sm leading-relaxed text-[#0C0D10]/90 dark:text-[#F4F4F6]/90">
                    {project.outcome}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-black/10 dark:border-white/10">
                {project.metrics.map((metric) => (
                  <div key={metric.label}>
                    <p className="text-lg sm:text-2xl font-semibold font-mono-tabular tracking-tight">
                      {metric.value}
                    </p>
                    <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">
                      {metric.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Footer Nav */}
        <div className="px-4 sm:px-6 py-4 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate(prevProject)}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{prevProject.title}</span>
          </button>

          <div className="flex items-center gap-2.5">
            {project.pagesUrl && (
              <a
                href={project.pagesUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA] hover:underline"
              >
                GitHub Pages
              </a>
            )}
            <button
              type="button"
              onClick={() => onNavigate(nextProject)}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>{nextProject.title}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

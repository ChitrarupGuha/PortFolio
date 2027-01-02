import { useEffect } from 'react';
import { ArrowUpRight, Award, FileText, Mail, X } from 'lucide-react';
import { OwnerProfile } from '../data/portfolioData';

interface CredentialModalProps {
  open: boolean;
  tab: 'resume' | 'certificate';
  profile: OwnerProfile;
  onTabChange: (tab: 'resume' | 'certificate') => void;
  onClose: () => void;
}

const LAB_PROCEDURES = [
  'CBC (Complete Blood Count) machine operation & verification',
  'HbA1c glycemic testing & analyzer workflow',
  'Blood grouping & typing',
  'Peripheral smear preparation & Leishman staining',
  'Microbiology culture processing (urine, stool, sputum)',
  'Prothrombin Time (PT) coagulation assays',
  'Centrifuge operation & specimen separation',
  'WBC morphology reading, structured data entry & clinical reporting',
];

const CERTIFICATIONS = [
  'Cisco · Introduction to Data Science (2026)',
  'Cisco · Introduction to Modern AI (2026)',
  'Cisco · Data Analytics Essentials (2026)',
  'Cisco · Data Careers (2026)',
  'Cisco · AI & Machine Learning (2026)',
  'Google · Crash Course on Python (Active)',
  'FSB · Python Fundamentals',
];

export default function CredentialModal({
  open,
  tab,
  profile,
  onTabChange,
  onClose,
}: CredentialModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tab === 'resume' ? 'Resume Summary' : 'AccuHealth Lab Internship Record'}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#F5F4F0] dark:bg-[#0E0F14] border border-black/15 dark:border-white/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#F5F4F0]/95 dark:bg-[#0E0F14]/95 backdrop-blur-md border-b border-black/10 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onTabChange('resume')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'resume'
                  ? 'bg-[#2563EB] text-white dark:bg-[#3B82F6] dark:text-white'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Resume Summary</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange('certificate')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === 'certificate'
                  ? 'bg-[#2563EB] text-white dark:bg-[#3B82F6] dark:text-white'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lab Record</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-black/12 dark:border-white/12 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-6">
          {tab === 'resume' ? (
            <>
              <div className="space-y-1">
                <h3 className="text-xl sm:text-2xl font-bold text-[#0C0D10] dark:text-[#F4F4F6]">
                  {profile.name} ({profile.brand})
                </h3>
                <p className="text-sm text-[#2563EB] dark:text-[#60A5FA] font-medium">
                  BCA Student · DMLT Student · Aspiring Data Analyst
                </p>
                <p className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA]">
                  {profile.location} · {profile.email}
                </p>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-black/10 dark:border-white/10">
                <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                  Education (Dual Track since 2024)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="p-3.5 rounded-xl bg-white dark:bg-[#15171E] border border-black/10 dark:border-white/12">
                    <div className="font-semibold text-[#0C0D10] dark:text-[#F4F4F6]">
                      BCA — SVIMS
                    </div>
                    <div className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                      Software engineering, algorithms, databases &amp; web systems
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white dark:bg-[#15171E] border border-black/10 dark:border-white/12">
                    <div className="font-semibold text-[#0C0D10] dark:text-[#F4F4F6]">
                      DMLT — George Telegraph
                    </div>
                    <div className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                      Diagnostic pathology, hematology &amp; clinical lab workflows
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  Prior foundation: Madhyamik (2022) · Higher Secondary PCB (2024).
                </p>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-black/10 dark:border-white/10">
                <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                  Highlighted Builds
                </div>
                <ul className="space-y-2 text-sm text-[#3F3F46] dark:text-[#CBD5E1]">
                  <li>
                    <strong className="text-[#0C0D10] dark:text-white">NucleiMapper</strong> — 10-class
                    WBC CNN (ResNet18 + FastAPI), 89.81% val accuracy on real smears.
                  </li>
                  <li>
                    <strong className="text-[#0C0D10] dark:text-white">Gesturizer</strong> — Browser
                    ASL A–Z + 0–9 tracker with MediaPipe &amp; Web Speech (2nd Place, TechZeathon
                    HackFest).
                  </li>
                  <li>
                    <strong className="text-[#0C0D10] dark:text-white">Symmetry Canvas</strong> —
                    Generative mandala canvas (2–12 axes, mirror reflections, PNG export).
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-black/10 dark:border-white/10">
                <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                  Certifications (7)
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#3F3F46] dark:text-[#CBD5E1]">
                  {CERTIFICATIONS.map((cert) => (
                    <li key={cert} className="flex items-center gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{cert}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <div className="text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA]">
                  Verified Clinical Experience
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#0C0D10] dark:text-[#F4F4F6]">
                  AccuHealth Diagnostics — 2 Internships
                </h3>
                <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
                  6 months total hands-on laboratory training alongside DMLT &amp; BCA coursework.
                </p>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-black/10 dark:border-white/10">
                <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                  Procedures &amp; Lab Operations
                </div>
                <ul className="space-y-2 text-sm text-[#3F3F46] dark:text-[#CBD5E1]">
                  {LAB_PROCEDURES.map((proc) => (
                    <li key={proc} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{proc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-[#15171E] border border-black/10 dark:border-white/12 text-xs leading-relaxed text-[#52525B] dark:text-[#CBD5E1]">
                This clinical foundation directly informs software builds like{' '}
                <strong className="text-[#0C0D10] dark:text-white">NucleiMapper</strong>—ensuring
                model classes, smear preparation quality checks, and reporting terminology match real
                bench standards.
              </div>
            </>
          )}

          {/* Footer actions */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-black/10 dark:border-white/10">
            <a
              href={`mailto:${profile.email}?subject=${encodeURIComponent(
                'Requesting Full CV — ' + profile.name
              )}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0C0D10] text-[#F5F4F0] dark:bg-[#F4F4F6] dark:text-[#060608] hover:bg-[#2563EB] hover:text-white dark:hover:bg-[#3B82F6] dark:hover:text-white text-xs font-semibold transition-colors"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Request Full PDF via Email</span>
            </a>
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-black/15 dark:border-white/15 text-xs font-medium text-[#0C0D10] dark:text-[#F4F4F6] hover:border-[#2563EB] dark:hover:border-[#60A5FA] transition-colors"
            >
              <span>GitHub Profile</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

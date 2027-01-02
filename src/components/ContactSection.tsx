import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Github,
  Mail,
  Send,
} from 'lucide-react';
import { OwnerProfile } from '../data/portfolioData';
import { ContactFormErrors, validateContactForm } from '../utils/portfolioLogic';

interface ContactSectionProps {
  profile: OwnerProfile;
  onToast: (title: string, message: string, isError?: boolean) => void;
  onOpenCredentials: (tab: 'resume' | 'certificate') => void;
}

const MESSAGE_PROMPTS = [
  "Hi! Let's build something cool together...",
  'Interested in a clinical AI or computer vision collaboration...',
  "Let's discuss a data analytics internship or healthcare role...",
];

const ROLE_PHRASES = [
  'BCA & DMLT Student',
  'Aspiring Data Analyst',
  'Healthcare Technology Builder',
];

export default function ContactSection({
  profile,
  onToast,
  onOpenCredentials,
}: ContactSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [topic, setTopic] = useState<'Internship' | 'Clinical AI' | 'Web Build' | 'General'>('Internship');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [brief, setBrief] = useState('');
  const [briefFocused, setBriefFocused] = useState(false);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const [roleText, setRoleText] = useState(ROLE_PHRASES[0]);
  const [promptText, setPromptText] = useState(MESSAGE_PROMPTS[0]);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries.some((entry) => entry.isIntersecting));
      },
      { rootMargin: '120px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Typewriter cycling through verified roles & interactive message prompts while visible
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setRoleText(ROLE_PHRASES[0]);
      setPromptText(MESSAGE_PROMPTS[0]);
      return;
    }
    if (!isVisible) return;

    let roleIdx = 0;
    let roleChar = ROLE_PHRASES[0].length;
    let roleDeleting = true;
    let roleTimer = 0;

    const tickRole = () => {
      if (document.hidden) {
        roleTimer = window.setTimeout(tickRole, 500);
        return;
      }
      const word = ROLE_PHRASES[roleIdx];
      if (!roleDeleting) {
        roleChar += 1;
        setRoleText(word.slice(0, roleChar));
        if (roleChar >= word.length) {
          roleDeleting = true;
          roleTimer = window.setTimeout(tickRole, 1900);
          return;
        }
        roleTimer = window.setTimeout(tickRole, 68);
      } else {
        roleChar = Math.max(0, roleChar - 1);
        setRoleText(word.slice(0, roleChar));
        if (roleChar === 0) {
          roleDeleting = false;
          roleIdx = (roleIdx + 1) % ROLE_PHRASES.length;
          roleTimer = window.setTimeout(tickRole, 320);
          return;
        }
        roleTimer = window.setTimeout(tickRole, 36);
      }
    };
    roleTimer = window.setTimeout(tickRole, 1600);

    let msgIdx = 0;
    let msgChar = MESSAGE_PROMPTS[0].length;
    let msgDeleting = true;
    let msgTimer = 0;

    const tickMsg = () => {
      if (document.hidden || brief.length > 0 || briefFocused) {
        msgTimer = window.setTimeout(tickMsg, 450);
        return;
      }
      const phrase = MESSAGE_PROMPTS[msgIdx];
      if (!msgDeleting) {
        msgChar += 1;
        setPromptText(phrase.slice(0, msgChar));
        if (msgChar >= phrase.length) {
          msgDeleting = true;
          msgTimer = window.setTimeout(tickMsg, 2200);
          return;
        }
        msgTimer = window.setTimeout(tickMsg, 54);
      } else {
        msgChar = Math.max(0, msgChar - 1);
        setPromptText(phrase.slice(0, msgChar));
        if (msgChar === 0) {
          msgDeleting = false;
          msgIdx = (msgIdx + 1) % MESSAGE_PROMPTS.length;
          msgTimer = window.setTimeout(tickMsg, 280);
          return;
        }
        msgTimer = window.setTimeout(tickMsg, 28);
      }
    };
    msgTimer = window.setTimeout(tickMsg, 2000);

    return () => {
      window.clearTimeout(roleTimer);
      window.clearTimeout(msgTimer);
    };
  }, [isVisible, brief.length, briefFocused]);

  const handleCopyEmail = async () => {
    let copiedOk = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(profile.email);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    if (!copiedOk) {
      try {
        const ta = document.createElement('textarea');
        ta.value = profile.email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copiedOk = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copiedOk = false;
      }
    }

    if (copiedOk) {
      setCopied(true);
      onToast('Email Copied', `${profile.email} copied to your clipboard.`);
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      setCopied(false);
      onToast('Clipboard unavailable', `Copy ${profile.email} manually.`, true);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateContactForm({
      name,
      email,
      scope: topic,
      brief,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }
    setSubmitted(true);
    onToast('Draft Ready', `Open your mail app to send directly to ${profile.email}.`);
  };

  const handleReset = () => {
    setName('');
    setEmail('');
    setBrief('');
    setErrors({});
    setSubmitted(false);
  };

  const TOPICS: Array<'Internship' | 'Clinical AI' | 'Web Build' | 'General'> = [
    'Internship',
    'Clinical AI',
    'Web Build',
    'General',
  ];

  const mailtoHref = `mailto:${profile.email}?subject=${encodeURIComponent(
    `[${topic}] Portfolio Inquiry from ${name || 'Visitor'}`
  )}&body=${encodeURIComponent(`${brief}\n\nTopic: ${topic}\nFrom: ${name} (${email})`)}`;

  return (
    <footer
      id="contact"
      ref={sectionRef}
      className="relative z-10 scroll-mt-16 border-t border-black/8 dark:border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="rounded-2xl bg-white/95 dark:bg-[#0E0F14]/92 border border-black/10 dark:border-white/12 p-6 sm:p-8 lg:p-12 shadow-sm">
          {/* Header */}
          <div className="pb-7 border-b border-black/10 dark:border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA]">
                <span>04</span>
                <span aria-hidden="true">/</span>
                <span>Contact</span>
              </div>
              <h2
                style={{ textWrap: 'balance' }}
                className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0C0D10] dark:text-[#F4F4F6]"
              >
                Let&apos;s Connect
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#52525B] dark:text-[#A1A1AA] max-w-[56ch]">
                Open to healthcare tech internships, creative web builds, and data analytics
                collaborations from {profile.location}.
              </p>
            </div>

            <div
              aria-live="polite"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-mono-tabular text-[#2563EB] dark:text-[#60A5FA] shrink-0"
            >
              <span>{roleText}</span>
              <span className="typewriter-cursor font-normal" aria-hidden="true">
                |
              </span>
            </div>
          </div>

          {/* 2-Section Balanced Split */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
            {/* Left Section: Direct Channels + Focus & Availability */}
            <div
              data-testid="contact-left-section"
              className="lg:col-span-5 flex flex-col justify-between gap-6 lg:pr-8 lg:border-r lg:border-black/10 dark:lg:border-white/10"
            >
              <div className="space-y-3">
                <h3 className="text-xs font-mono-tabular uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                  Direct Channels
                </h3>

                {/* Email Row */}
                <div className="rounded-xl bg-[#F5F4F0]/65 dark:bg-[#15171E] border border-black/10 dark:border-white/12 p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA]">
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Email</span>
                    </div>
                    <a
                      href={`mailto:${profile.email}`}
                      className="mt-1 block text-sm font-semibold text-[#0C0D10] dark:text-[#F4F4F6] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors truncate"
                    >
                      {profile.email}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-black/15 dark:border-white/15 text-[#0C0D10] dark:text-[#F4F4F6] hover:border-[#2563EB] dark:hover:border-[#60A5FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                  >
                    {copied ? (
                      <>
                        <Check
                          className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {/* GitHub Row */}
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#F5F4F0]/65 dark:bg-[#15171E] border border-black/10 dark:border-white/12 hover:border-[#2563EB] dark:hover:border-[#60A5FA] p-4 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA]">
                      <Github className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>GitHub</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0C0D10] dark:text-[#F4F4F6] truncate">
                      ChitrarupGuha
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap shrink-0">
                    <span>Repos</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </a>

                {/* Credentials Row */}
                <div className="rounded-xl bg-[#F5F4F0]/65 dark:bg-[#15171E] border border-black/10 dark:border-white/12 p-4 flex flex-col gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA]">
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Credentials</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0C0D10] dark:text-[#F4F4F6]">
                      Resume &amp; AccuHealth Record
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenCredentials('resume')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                    >
                      <span>Open Summary</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCredentials('certificate')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#2563EB] dark:hover:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                    >
                      <span>Lab Record</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Added Value: Collaboration Focus & Availability */}
              <div className="pt-5 border-t border-black/10 dark:border-white/10 space-y-3">
                <h3 className="text-xs font-mono-tabular uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                  Collaboration Details
                </h3>
                <dl className="divide-y divide-black/8 dark:divide-white/8 text-xs">
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#52525B] dark:text-[#A1A1AA] shrink-0">Open For</dt>
                    <dd className="text-right font-medium text-[#0C0D10] dark:text-[#F4F4F6]">
                      Internships · Clinical AI · Web Builds
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#52525B] dark:text-[#A1A1AA] shrink-0">Response</dt>
                    <dd className="text-right font-medium text-[#0C0D10] dark:text-[#F4F4F6]">
                      Typically within 24 hours
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#52525B] dark:text-[#A1A1AA] shrink-0">Time Zone</dt>
                    <dd className="text-right font-medium text-[#0C0D10] dark:text-[#F4F4F6]">
                      IST (UTC+5:30)
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#52525B] dark:text-[#A1A1AA] shrink-0">Tracks</dt>
                    <dd className="text-right font-medium text-[#0C0D10] dark:text-[#F4F4F6]">
                      BCA @ SVIMS · DMLT @ George Telegraph
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Right Section: Interactive Inquiry Form */}
            <div data-testid="contact-right-section" className="lg:col-span-7 flex flex-col justify-between">
              {submitted ? (
                <div
                  data-testid="contact-confirmation"
                  className="h-full flex flex-col justify-center gap-4 p-6 sm:p-8 rounded-xl bg-[#F5F4F0]/65 dark:bg-[#15171E] border border-[#2563EB]/35 dark:border-[#60A5FA]/35"
                >
                  <div className="inline-flex items-center gap-2 text-[#2563EB] dark:text-[#60A5FA] text-xs font-mono-tabular">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Draft Ready · {topic}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-semibold text-[#0C0D10] dark:text-[#F4F4F6]">
                    Thanks, {name} — your note is ready.
                  </h3>
                  <p className="text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA] max-w-[56ch]">
                    Click below to open your drafted message straight in your email client addressed
                    to <strong className="text-[#0C0D10] dark:text-[#F4F4F6]">{profile.email}</strong>.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0C0D10] text-[#F5F4F0] dark:bg-[#F4F4F6] dark:text-[#060608] hover:bg-[#2563EB] hover:text-white dark:hover:bg-[#3B82F6] dark:hover:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open in Email App</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-4 py-2.5 rounded-lg text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-[#F4F4F6] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Write another note
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="h-full flex flex-col justify-between gap-5" noValidate>
                  <div className="space-y-4">
                    <div>
                      <span className="block text-xs font-mono-tabular uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] mb-2">
                        Inquiry Topic
                      </span>
                      <div
                        role="group"
                        aria-label="Inquiry topic"
                        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                      >
                        {TOPICS.map((item) => (
                          <button
                            key={item}
                            type="button"
                            aria-pressed={topic === item}
                            onClick={() => setTopic(item)}
                            className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer touch-manipulation ${
                              topic === item
                                ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                                : 'bg-[#F5F4F0]/60 dark:bg-[#15171E] text-[#52525B] dark:text-[#A1A1AA] border-black/12 dark:border-white/12 hover:border-[#2563EB] dark:hover:border-[#60A5FA] hover:text-[#0C0D10] dark:hover:text-white'
                            }`}
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5"
                        >
                          Your Name
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Name or Organization"
                          aria-invalid={Boolean(errors.name)}
                          className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#F5F4F0]/60 dark:bg-[#15171E] border border-black/15 dark:border-white/12 text-[#0C0D10] dark:text-[#F4F4F6] placeholder:text-[#71717A] dark:placeholder:text-[#71717A] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none transition-colors"
                        />
                        {errors.name && (
                          <p role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                            {errors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5"
                        >
                          Email Address
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          aria-invalid={Boolean(errors.email)}
                          className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#F5F4F0]/60 dark:bg-[#15171E] border border-black/15 dark:border-white/12 text-[#0C0D10] dark:text-[#F4F4F6] placeholder:text-[#71717A] dark:placeholder:text-[#71717A] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none transition-colors"
                        />
                        {errors.email && (
                          <p role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                            {errors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-brief"
                        className="block text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1.5"
                      >
                        Message
                      </label>
                      <div className="relative">
                        {!brief && !briefFocused && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-3.5 top-2.5 text-sm text-[#71717A] dark:text-[#71717A] leading-relaxed select-none"
                          >
                            <span>{promptText}</span>
                            <span className="typewriter-cursor ml-0.5 font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                              |
                            </span>
                          </div>
                        )}
                        <textarea
                          id="contact-brief"
                          rows={6}
                          value={brief}
                          onFocus={() => setBriefFocused(true)}
                          onBlur={() => setBriefFocused(false)}
                          onChange={(e) => setBrief(e.target.value)}
                          placeholder={briefFocused ? MESSAGE_PROMPTS[0] : ''}
                          aria-invalid={Boolean(errors.brief)}
                          className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#F5F4F0]/60 dark:bg-[#15171E] border border-black/15 dark:border-white/12 text-[#0C0D10] dark:text-[#F4F4F6] placeholder:text-[#71717A] dark:placeholder:text-[#71717A] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none transition-colors resize-none"
                        />
                      </div>
                      {errors.brief && (
                        <p role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                          {errors.brief}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-black/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0C0D10] text-[#F5F4F0] dark:bg-[#F4F4F6] dark:text-[#060608] hover:bg-[#2563EB] hover:text-white dark:hover:bg-[#3B82F6] dark:hover:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Email Draft</span>
                    </button>
                    <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      Subject: <strong className="text-[#0C0D10] dark:text-[#F4F4F6]">[{topic}]</strong> · Draft opens in your mail app
                    </span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Quiet Editorial Footer Bar */}
        <div className="mt-14 pt-6 border-t border-black/8 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#52525B] dark:text-[#A1A1AA]">
          <p>
            © 2026 {profile.brand} · {profile.name} · BCA @ SVIMS &amp; DMLT @ George Telegraph
          </p>

          <div className="flex flex-wrap items-center gap-5 sm:gap-6">
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0C0D10] dark:hover:text-white transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://github.com/ChitrarupGuha/NucleiMapper"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0C0D10] dark:hover:text-white transition-colors"
            >
              NucleiMapper
            </a>
            <a
              href="https://chitrarupguha.github.io/TechZeathon/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0C0D10] dark:hover:text-white transition-colors"
            >
              Gesturizer
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors"
            >
              {profile.email}
            </a>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 text-[#0C0D10] dark:text-[#F4F4F6] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
            >
              <span>Back to top</span>
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

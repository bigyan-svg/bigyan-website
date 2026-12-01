import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import type { AriaAttributes, ComponentType } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Code2,
  Cpu,
  Database,
  Download,
  FileText,
  GraduationCap,
  Layers,
  Mail,
  Sparkles,
  Terminal,
  Wrench,
} from "lucide-react";
import "./homepage.css";
import {
  GitHubIcon,
  LinkedInIcon,
} from "@/components/ui/BrandIcons";
import {
  SKILL_GROUPS as CV_SKILL_GROUPS,
  CV_FILE_PATH,
} from "@/lib/profile";
import { getCmsContent } from "@/lib/cms-content";
import { db } from "@/prisma/db";
import HomepageHeroTypewriter from "@/components/homepage/HomepageHeroTypewriter";
import ScrollReveal from "@/components/ui/ScrollReveal";

interface IconProps {
  className?: string;
  "aria-hidden"?: AriaAttributes["aria-hidden"];
}

interface SocialLink {
  label: string;
  href: string;
  icon: ComponentType<IconProps>;
}

interface MetricItem {
  index: string;
  value: string;
  label: string;
  detail: string;
}

interface FeaturedProject {
  index: string;
  slug: string;
  category: string;
  title: string;
  summary: string;
  metric: string;
  highlights: readonly string[];
  tags: readonly string[];
  githubUrl: string | null;
  liveUrl: string | null;
  thumbnailUrl: string;
}

interface SkillGroup {
  code: string;
  title: string;
  icon: ComponentType<IconProps>;
  level: string;
  accentBar: string;
  iconStyle: string;
  skills: readonly string[];
}

interface ExperienceItem {
  role: string;
  organization: string;
  period: string;
  current?: boolean;
  highlight: string;
}

interface EducationItem {
  degree: string;
  institution: string;
  period: string;
  highlight: string;
}

interface BlogPostPreview {
  code: string;
  slug: string;
  category: string;
  readTime: string;
  title: string;
  excerpt: string;
}

const MONO = "[font-family:var(--font-geist-mono),ui-monospace,monospace]";

const SOCIAL_ICONS: Record<string, ComponentType<IconProps>> = {
  github: GitHubIcon,
  linkedin: LinkedInIcon,
  website: ArrowUpRight,
};

const DOSSIER_LAYERS = [
  { code: "L1", name: "Programming", spec: "C / C++ / Java / Python" },
  { code: "L2", name: "Web Development", spec: "React / Next.js / TypeScript" },
  { code: "L3", name: "Backend & Data", spec: "Node.js / Flask / SQL" },
] as const;

const SKILL_GROUPS: readonly SkillGroup[] = [
  {
    code: "01",
    title: CV_SKILL_GROUPS[0].title,
    icon: Code2,
    level: "Listed on CV",
    accentBar: "from-sky-500 to-cyan-400",
    iconStyle: "border-sky-200 bg-sky-50 text-sky-600",
    skills: CV_SKILL_GROUPS[0].skills,
  },
  {
    code: "02",
    title: CV_SKILL_GROUPS[1].title,
    icon: Code2,
    level: "Listed on CV",
    accentBar: "from-cyan-500 to-indigo-500",
    iconStyle: "border-cyan-200 bg-cyan-50 text-cyan-700",
    skills: CV_SKILL_GROUPS[1].skills,
  },
  {
    code: "03",
    title: CV_SKILL_GROUPS[2].title,
    icon: Database,
    level: "Listed on CV",
    accentBar: "from-indigo-500 to-sky-500",
    iconStyle: "border-indigo-200 bg-indigo-50 text-indigo-600",
    skills: CV_SKILL_GROUPS[2].skills,
  },
  {
    code: "04",
    title: CV_SKILL_GROUPS[3].title,
    icon: Wrench,
    level: "Listed on CV",
    accentBar: "from-indigo-500 to-sky-500",
    iconStyle: "border-indigo-200 bg-indigo-50 text-indigo-600",
    skills: CV_SKILL_GROUPS[3].skills,
  },
  {
    code: "05",
    title: CV_SKILL_GROUPS[4].title,
    icon: Layers,
    level: "Listed on CV",
    accentBar: "from-cyan-500 to-indigo-500",
    iconStyle: "border-cyan-200 bg-cyan-50 text-cyan-700",
    skills: CV_SKILL_GROUPS[4].skills,
  },
];

async function HomePageContent() {
  const content = await getCmsContent();
  const blogPosts = await db.orm.public.BlogPost
    .select("slug", "title", "category", "readTime", "excerpt")
    .where({ published: true })
    .orderBy((post) => post.createdAt.desc())
    .limit(2)
    .all();
  const recentPosts: BlogPostPreview[] = blogPosts.map((post, index) => ({
    code: `NOTE // ${String(index + 1).padStart(2, "0")}`,
    slug: post.slug,
    category: post.category,
    readTime: post.readTime,
    title: post.title,
    excerpt: post.excerpt,
  }));
  const socialLinks: SocialLink[] = content.hero.socialLinks
    .filter((link) => link.enabled && link.url)
    .map((link) => ({
      label: link.label,
      href: link.url,
      icon: SOCIAL_ICONS[link.id.toLowerCase()] ?? ArrowUpRight,
    }));
  const metrics: MetricItem[] = content.about.metrics.map((metric, index) => ({
    index: String(index + 1).padStart(2, "0"),
    value: metric.value,
    label: metric.label,
    detail: metric.detail,
  }));
  const featuredProjects: FeaturedProject[] = content.projects
    .filter((project) => project.published && project.featured)
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((project, index) => ({
      index: String(index + 1).padStart(2, "0"),
      slug: project.slug,
      category: project.category,
      title: project.title,
      summary: project.summary,
      metric: project.metric,
      highlights: project.architecture,
      tags: project.tags,
      githubUrl: project.githubUrl,
      liveUrl: project.liveUrl,
      thumbnailUrl: project.thumbnailUrl,
    }));
  const skillGroups: SkillGroup[] = content.skills.map((group, index) => ({
    ...(SKILL_GROUPS[index % SKILL_GROUPS.length] ?? SKILL_GROUPS[0]),
    code: String(index + 1).padStart(2, "0"),
    title: group.title,
    skills: group.skills,
  }));
  const experiencePreview: ExperienceItem[] = content.experience.filter((item) => item.displayOnSite).slice(0, 3).map((item) => ({
    role: item.role,
    organization: item.organization,
    period: item.period,
    current: item.current,
    highlight: item.summary,
  }));
  const educationPreview: EducationItem[] = content.education.filter((item) => item.visible).map((item) => ({
    degree: item.degree,
    institution: item.institution,
    period: item.period,
    highlight: item.summary,
  }));
  const principles = content.about.principles.map((principle, index) => ({
    index: String(index + 1).padStart(2, "0"),
    title: principle.title,
    text: principle.text,
  }));

  return (
    <div className="homepage-theme px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-7xl space-y-16">
        {/* 1. HERO SECTION */}
        <ScrollReveal direction="up" delay={80}>
        <section
          aria-labelledby="hero-heading"
          className="homepage-hero relative overflow-hidden rounded-3xl p-6 sm:p-9 lg:p-12"
        >
          {/* Ambient Luminous Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 h-88 w-88 rounded-full bg-linear-to-br from-cyan-400/15 via-sky-400/10 to-indigo-500/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-sky-400/8 blur-3xl"
          />

          {/* Subtle Blueprint Corner Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-4 h-4 w-4 rounded-tl-md border-t border-l border-sky-500/35"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-4 right-4 h-4 w-4 rounded-tr-md border-t border-r border-sky-500/35"
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Intro, Value Proposition & CTAs */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-sky-200/90 bg-sky-50/90 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-sky-800 shadow-2xs">
                  <Sparkles
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-sky-600"
                  />
                  <span>{content.hero.availability}</span>
                </span>

                <span
                  className={`${MONO} inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-[11px] font-medium tracking-wider text-slate-500 uppercase`}
                >
                  <Terminal
                    aria-hidden="true"
                    className="h-3 w-3 text-sky-600"
                  />
                  <span>WEB DEVELOPMENT</span>
                </span>
              </div>

              <HomepageHeroTypewriter />

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {content.hero.valueProposition}
              </p>

              {/* Primary & Secondary Actions */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/projects"
                  className="group inline-flex items-center gap-2 rounded-xl bg-slate-950 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/15 transition hover:bg-sky-600 hover:shadow-sky-600/25 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <span>Explore Projects</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>

                <Link
                  href="/cv"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/90 px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-sky-300 hover:bg-sky-50/60 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <span>View CV</span>
                  <FileText aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>

              {/* Authentic Brand Network Links */}
              <div className="mt-10 border-t border-slate-200/80 pt-6">
                <p
                  className={`${MONO} mb-3 text-[11px] font-medium tracking-widest text-slate-400 uppercase`}
                >
                  Connect Profiles
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {socialLinks.map(({ label, href, icon: Icon }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-sky-300 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                    >
                      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Engineering Dossier & Architecture Telemetry Card */}
            <div className="lg:col-span-5">
              <div className="home-dossier tech-surface-inset relative overflow-hidden rounded-2xl p-5 sm:p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-sky-500 via-cyan-400 to-indigo-500"
                />

                <div className="home-hero-visual relative mx-auto mb-5 w-full overflow-hidden rounded-xl border border-cyan-300/20">
                  <Image
                    src={content.hero.portraitUrl || "/images/profile-photo.jpeg"}
                    alt={`${content.profile.name} portrait`}
                    fill
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 35vw"
                    unoptimized
                    loading="eager"
                    fetchPriority="high"
                    className="object-contain"
                  />
                </div>

                {/* Identity Header */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-200/90 bg-linear-to-br from-sky-50 via-white to-cyan-100/80 text-sm font-extrabold text-sky-700 shadow-2xs">
                      BS
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-950">
                        {content.profile.name}
                      </p>
                      <p className="text-xs font-medium text-slate-500">
                        {content.profile.title}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                    <span>{content.hero.statusLabel}</span>
                  </span>
                </div>

                {/* System Specs */}
                <dl className="mt-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/60 bg-slate-50/80 px-3.5 py-2.5">
                    <dt className="font-medium text-slate-500">Primary Focus</dt>
                    <dd className="text-right font-semibold text-slate-900">
                      Web Development &amp; Databases
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/60 bg-slate-50/80 px-3.5 py-2.5">
                    <dt className="font-medium text-slate-500">Core Stack</dt>
                    <dd className="text-right font-semibold text-slate-900">
                      Next.js &bull; Node.js &bull; PostgreSQL
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/60 bg-slate-50/80 px-3.5 py-2.5">
                    <dt className="font-medium text-slate-500">Collaboration</dt>
                    <dd className="text-right font-semibold text-sky-700">
                      Internship
                    </dd>
                  </div>
                </dl>

                {/* Architecture Layers Mini-Blueprint */}
                <div className="mt-4 rounded-xl border border-slate-200/70 bg-white/90 p-3.5">
                  <p
                    className={`${MONO} text-[10px] font-semibold tracking-widest text-slate-400 uppercase`}
                  >
                    Skills Snapshot
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {DOSSIER_LAYERS.map((layer) => (
                      <div
                        key={layer.code}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`${MONO} rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-700`}
                          >
                            {layer.code}
                          </span>
                          <span className="font-semibold text-slate-800">
                            {layer.name}
                          </span>
                        </div>
                        <span
                          className={`${MONO} text-[11px] text-slate-500`}
                        >
                          {layer.spec}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Direct Contact CTA */}
                <div className="mt-5 border-t border-slate-200/70 pt-4">
                  <Link
                    href="/contact"
                    className="group flex w-full items-center justify-between rounded-xl border border-sky-200/90 bg-linear-to-r from-sky-50 to-cyan-50/70 px-4 py-2.5 text-xs font-semibold text-sky-800 transition hover:border-sky-300 hover:from-sky-100/80 hover:to-cyan-100/70 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
                  >
                    <span>Discuss an Internship</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
        </ScrollReveal>

        {/* 2. METRICS & ABOUT SECTION */}
        <ScrollReveal direction="up" delay={80}>
        <section
          id="about"
          aria-labelledby="about-heading"
          className="scroll-mt-28 grid gap-5 lg:grid-cols-12"
        >
          <div className="home-about-copy tech-panel rounded-2xl p-6 sm:p-8 lg:col-span-6">
            <p
              className={`${MONO} text-xs font-bold tracking-widest text-sky-600 uppercase`}
            >
              01 / About Me
            </p>
            <h2
              id="about-heading"
              className="mt-2.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
            >
              Learning by building.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              {content.about.biography}
            </p>

            <div className="mt-6 border-l-2 border-cyan-400/60 pl-4">
              <p className="text-xs font-bold text-cyan-300">Current Focus</p>
              <ul className="mt-2 space-y-2">
                {principles.map((principle) => (
                  <li
                    key={principle.index}
                    className="text-xs leading-relaxed text-slate-600 sm:text-sm"
                  >
                    <span className="font-semibold text-slate-900">
                      {principle.title}.
                    </span>{" "}
                    {principle.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2 lg:col-span-6">
            {metrics.map((item) => (
              <div
                key={item.label}
                className="home-metric tech-panel tech-panel-hover relative overflow-hidden rounded-2xl p-5 sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    {item.label}
                  </dt>
                  <span
                    className={`${MONO} text-[11px] font-semibold text-slate-400`}
                  >
                    /{item.index}
                  </span>
                </div>
                <dd className="text-gradient-premium mt-3 text-4xl font-extrabold tracking-tight">
                  {item.value}
                </dd>
                <p className="mt-1.5 text-xs font-medium text-slate-600">
                  {item.detail}
                </p>
              </div>
            ))}
          </dl>
        </section>

        {/* 3. FEATURED PROJECTS SECTION */}
        </ScrollReveal>
        <ScrollReveal direction="up" delay={80}>
        <section
          id="projects"
          aria-labelledby="projects-heading"
          className="scroll-mt-28"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p
                className={`${MONO} text-xs font-bold tracking-widest text-sky-600 uppercase`}
              >
                02 / Featured Projects
              </p>
              <h2
                id="projects-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
              >
                Selected Projects
              </h2>
            </div>
            <Link
              href="/projects"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 transition hover:text-sky-700"
            >
              <span>View All Projects</span>
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredProjects.map((project) => {
              const ProjectIcon =
                project.index === "01"
                  ? Cpu
                  : project.index === "02"
                    ? Database
                    : Layers;

              return (
                <article
                  key={project.slug}
                  className="home-project-card tech-panel tech-panel-hover flex flex-col rounded-2xl p-4"
                >
                  <div className="home-project-art relative flex h-36 items-center justify-center overflow-hidden rounded-xl border border-cyan-300/20">
                    {project.thumbnailUrl && (
                      <Image
                        src={project.thumbnailUrl}
                        alt=""
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        unoptimized
                        className="object-cover opacity-50"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="home-project-grid absolute inset-0"
                    />
                    <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/30 bg-slate-950/60 text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.12)]">
                      <ProjectIcon
                        aria-hidden="true"
                        className="h-8 w-8 stroke-[1.4]"
                      />
                    </div>
                    <span className={`${MONO} absolute top-3 left-3 rounded-md border border-cyan-300/20 bg-slate-950/75 px-2 py-1 text-[9px] tracking-wider text-cyan-200`}>
                      PROJECT // {project.index}
                    </span>
                    <span className={`${MONO} absolute right-3 bottom-3 text-[9px] tracking-wider text-cyan-100/70`}>
                      {project.category.toUpperCase()}
                    </span>
                    <div
                      aria-hidden="true"
                      className="absolute right-4 bottom-4 flex h-8 items-end gap-1 opacity-70"
                    >
                      <span className="h-2 w-1.5 rounded-t bg-cyan-400/70" />
                      <span className="h-5 w-1.5 rounded-t bg-cyan-300/80" />
                      <span className="h-3 w-1.5 rounded-t bg-sky-300/70" />
                      <span className="h-7 w-1.5 rounded-t bg-cyan-200/90" />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <span                       className="text-[11px] font-semibold text-cyan-300">
                        {project.category}
                      </span>
                      <span className={`${MONO} text-[10px] text-slate-400`}>
                        {project.index} / 03
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-slate-950">
                      {project.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                      {project.summary}
                    </p>
                    <p className="mt-3 rounded-lg border border-cyan-300/15 bg-cyan-400/5 px-3 py-2 text-[11px] font-semibold text-cyan-200">
                      Status: {project.metric.replace(/^Completed · /, "").replace(/^Under development · /, "")}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {project.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-slate-200/80 bg-white/90 px-2 py-1 text-[10px] font-medium text-slate-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-4">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 transition hover:text-sky-700"
                      >
                        Read Case Study
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </Link>
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} GitHub repository`}
                          className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-cyan-300"
                        >
                          <GitHubIcon aria-hidden="true" className="h-3.5 w-3.5" />
                          Source
                        </a>
                      )}
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} live website`}
                          className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-cyan-300"
                        >
                          <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                          Live Website
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        </ScrollReveal>

        {/* 4. CORE SKILLS MATRIX */}
        <ScrollReveal direction="up" delay={80}>
        <section
          id="skills"
          aria-labelledby="skills-heading"
          className="scroll-mt-28"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p
                className={`${MONO} text-xs font-bold tracking-widest text-sky-600 uppercase`}
              >
                03 / Technical Stack
              </p>
              <h2
                id="skills-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
              >
                Core Capabilities &amp; Technologies
              </h2>
            </div>
            <Link
              href="/skills"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 transition hover:text-sky-700"
            >
              <span>Full Skills Matrix</span>
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {skillGroups.map(
              ({
                code,
                title,
                icon: Icon,
                level,
                accentBar,
                iconStyle,
                skills,
              }) => (
                <div
                  key={title}
                  className="tech-panel tech-panel-hover relative overflow-hidden rounded-3xl p-6 sm:p-7"
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-6 top-0 h-0.5 rounded-full bg-linear-to-r ${accentBar}`}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${iconStyle}`}
                    >
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`${MONO} text-[11px] font-semibold text-slate-400`}
                      >
                        {code}
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
                        {level}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-950">
                    {title}
                  </h3>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-xl border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-sky-300 hover:text-sky-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        </section>
        </ScrollReveal>

        {/* 5. EXPERIENCE & EDUCATION SNAPSHOT */}
        <ScrollReveal direction="up" delay={80}>
        <section
          aria-label="Project work and education"
          className="grid gap-8 lg:grid-cols-2"
        >
          {/* Experience Column */}
          <div className="tech-panel rounded-3xl p-7 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-600">
                  <Briefcase aria-hidden="true" className="h-4 w-4" />
                </div>
                <h2 className="text-xl font-bold text-slate-950">
                  <span className="text-cyan-300">04.</span> Project Experience
                </h2>
              </div>
              <Link
                href="/experience"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                <span>Projects &amp; Training</span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>

            <div className="relative mt-6 space-y-5 border-l border-slate-200/90 pl-5">
              {experiencePreview.map((item) => (
                <div
                  key={item.role}
                  className="tech-surface-inset relative rounded-2xl p-5"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute top-6 -left-6.5 h-3 w-3 rounded-full border-2 border-white shadow-xs ${
                      item.current ? "bg-sky-500" : "bg-slate-300"
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-950">
                      {item.role}
                    </h3>
                    <span
                      className={`${MONO} rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700`}
                    >
                      {item.period}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {item.organization}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {item.highlight}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Education & Credentials Column */}
          <div className="tech-panel rounded-3xl p-7 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-600">
                  <GraduationCap aria-hidden="true" className="h-4 w-4" />
                </div>
                <h2 className="text-xl font-bold text-slate-950">
                  <span className="text-cyan-300">05.</span> Education
                    &amp; Background
                </h2>
              </div>
              <Link
                href="/education"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                <span>View Credentials</span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>

            <div className="relative mt-6 space-y-5 border-l border-slate-200/90 pl-5">
              {educationPreview.map((item) => (
                <div
                  key={item.degree}
                  className="tech-surface-inset relative rounded-2xl p-5"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-6 -left-6.5 h-3 w-3 rounded-full border-2 border-white bg-cyan-500 shadow-xs"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-950">
                      {item.degree}
                    </h3>
                    <span
                      className={`${MONO} inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700`}
                    >
                      <Award
                        aria-hidden="true"
                        className="h-3 w-3 text-sky-600"
                      />
                      {item.period}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {item.institution}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {item.highlight}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
        </ScrollReveal>

        {(content.publications.length > 0 || content.endorsements.length > 0) && (
          <ScrollReveal direction="up" delay={80}>
          <section aria-label="Publications and endorsements" className="grid gap-6 lg:grid-cols-2">
            {content.publications.length > 0 && (
              <div className="tech-panel rounded-3xl p-6 sm:p-8">
                <p className={`${MONO} text-xs font-bold tracking-widest text-sky-600 uppercase`}>PUBLICATIONS</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Selected writing &amp; research</h2>
                <div className="mt-5 space-y-3">
                  {content.publications.map((publication) => (
                    <article key={publication.id} className="rounded-2xl border border-slate-200/80 bg-white/80 p-4">
                      <h3 className="font-bold text-slate-900">{publication.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">{[publication.authors, publication.venue, publication.year].filter(Boolean).join(" · ")}</p>
                      {publication.abstract && <p className="mt-3 text-sm leading-relaxed text-slate-600">{publication.abstract}</p>}
                      {(publication.citationUrl || publication.fileUrl) && (
                        <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-sky-700">
                          {publication.citationUrl && <a href={publication.citationUrl} target="_blank" rel="noopener noreferrer">Citation <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" /></a>}
                          {publication.fileUrl && <a href={publication.fileUrl} target="_blank" rel="noopener noreferrer">Read paper <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" /></a>}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}
            {content.endorsements.length > 0 && (
              <div className="tech-panel rounded-3xl p-6 sm:p-8">
                <p className={`${MONO} text-xs font-bold tracking-widest text-sky-600 uppercase`}>ENDORSEMENTS</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Recommendations</h2>
                <div className="mt-5 space-y-3">
                  {content.endorsements.map((endorsement) => (
                    <article key={endorsement.id} className="rounded-2xl border border-slate-200/80 bg-white/80 p-4">
                      <blockquote className="text-sm leading-relaxed text-slate-600">“{endorsement.quote}”</blockquote>
                      <div className="mt-4 flex items-center gap-3">
                        {endorsement.avatarUrl ? (
                          <span className="relative h-10 w-10 overflow-hidden rounded-full bg-slate-100">
                            <Image src={endorsement.avatarUrl} alt="" fill sizes="40px" unoptimized className="object-cover" />
                          </span>
                        ) : (
                          <span className="grid h-10 w-10 place-items-center rounded-full bg-sky-50 text-xs font-bold text-sky-700">{endorsement.name.slice(0, 1)}</span>
                        )}
                        <div>
                          <p className="text-sm font-bold text-slate-900">{endorsement.name}</p>
                          <p className="text-xs text-slate-500">{[endorsement.role, endorsement.organization].filter(Boolean).join(" · ")}</p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
          </ScrollReveal>
        )}

        {/* 6. TECHNICAL BLOG PREVIEW */}
        <ScrollReveal direction="up" delay={80}>
        <section
          id="blog"
          aria-labelledby="blog-heading"
          className="scroll-mt-28"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p
                className={`${MONO} text-xs font-bold tracking-widest text-sky-600 uppercase`}
              >
                06 / Engineering Notes
              </p>
              <h2
                id="blog-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
              >
                Latest Technical Articles
              </h2>
            </div>
            <Link
              href="/blog"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 transition hover:text-sky-700"
            >
              <span>Explore All Articles</span>
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {recentPosts.map((post) => (
              <article
                key={post.slug}
                className="tech-panel tech-panel-hover group flex flex-col justify-between rounded-3xl p-7"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700">
                      <Layers aria-hidden="true" className="h-3.5 w-3.5" />
                      {post.category}
                    </span>
                    <div className="flex items-center gap-3">
                      <span
                        className={`${MONO} text-[11px] font-medium text-slate-400`}
                      >
                        {post.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                        {post.readTime}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-slate-950 transition-colors group-hover:text-sky-700 sm:text-xl">
                    <Link
                      href={`/blog/${encodeURIComponent(post.slug)}`}
                      className="focus-visible:outline-none"
                    >
                      {post.title}
                    </Link>
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {post.excerpt}
                  </p>
                </div>

                <div className="mt-6">
                  <hr className="tech-divider mb-4" />
                  <Link
                    href={`/blog/${encodeURIComponent(post.slug)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 transition hover:text-sky-700"
                  >
                    <span>Read Article</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>
              </article>
            ))}
            {recentPosts.length === 0 && (
              <p className="rounded-3xl border border-slate-200/80 bg-white/80 p-6 text-sm text-slate-600">
                No articles have been published yet. Visit the blog later for new posts.
              </p>
            )}
          </div>
        </section>
        </ScrollReveal>

        <ScrollReveal direction="scale" delay={80}>

        {/* 7. CV & COLLABORATION FINALE CTA */}
        <section
          id="download-cv"
          aria-labelledby="cta-heading"
          className="relative scroll-mt-28 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-8 text-white shadow-2xl shadow-slate-950/15 sm:p-12"
        >
          {/* Ambient Sapphire & Cyan Aurora Backlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-transparent via-cyan-400/70 to-transparent"
          />

          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/15 px-3.5 py-1 text-xs font-semibold text-sky-300">
                <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                <span>07 / Curriculum Vitae &amp; Collaboration</span>
              </span>
              <h2
                id="cta-heading"
                className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl"
              >
                Looking for a Computer Engineering Intern?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                View my education, skills, projects, and training, or download
                the original CV for your internship application.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 focus-visible:outline-none"
              >
                <Mail aria-hidden="true" className="h-4 w-4" />
                <span>Get in Touch</span>
              </Link>

              <a
                href={content.cv.currentUrl || CV_FILE_PATH}
                download
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-6 py-3.5 text-sm font-semibold text-slate-100 transition hover:border-sky-400/60 hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 focus-visible:outline-none"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                <span>Download CV (DOCX)</span>
              </a>
            </div>
          </div>
        </section>
        </ScrollReveal>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="homepage-theme min-h-96 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl animate-pulse rounded-3xl bg-slate-100 p-12" />
        </div>
      }
    >
      <HomePageContent />
    </Suspense>
  );
}
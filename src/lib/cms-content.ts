import "server-only";
import { z } from "zod";
import { connection } from "next/server";
import {
  CV_FILE_PATH,
  EDUCATION,
  LANGUAGES,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
  TRAINING,
} from "@/lib/profile";
import { db } from "@/prisma/db";

const text = z.string().trim().max(10000);
const shortText = z.string().trim().max(300);
const url = z.union([
  z.literal(""),
  z.string().trim().max(2048).refine((value) => {
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Enter an HTTP(S) URL or a root-relative path."),
]);
const nullableUrl = z.union([z.literal(""), z.string().url().max(2048), z.null()]);
const stringList = z.array(shortText).max(100);
const timeZone = shortText.refine((value) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value.split(" ")[0] });
    return true;
  } catch {
    return false;
  }
}, "Enter a valid IANA time zone, such as Asia/Kathmandu.");

const profileSchema = z.object({
  name: shortText.min(1),
  title: shortText.min(1),
  email: z.string().trim().email().max(254),
  phone: shortText,
  address: shortText,
  website: url,
  github: url,
  linkedin: url,
  summary: text.min(1),
});

const heroSchema = z.object({
  headline: shortText.min(1),
  subheadline: shortText.min(1),
  valueProposition: text.min(1),
  availability: shortText,
  statusLabel: shortText,
  portraitUrl: url,
  heroVisualUrl: url,
  socialLinks: z.array(
    z.object({
      id: shortText.min(1),
      label: shortText.min(1),
      url,
      enabled: z.boolean(),
    })
  ).max(20),
});

const aboutSchema = z.object({
  biography: text.min(1),
  spotlightMediaUrl: url,
  metrics: z.array(
    z.object({
      id: shortText.min(1),
      value: shortText.min(1),
      label: shortText.min(1),
      detail: shortText,
    })
  ).max(12),
  principles: z.array(
    z.object({
      id: shortText.min(1),
      title: shortText.min(1),
      text,
    })
  ).max(20),
});

const projectSchema = z.object({
    id: shortText.min(1),
    slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: shortText.min(1),
    category: shortText.min(1),
    year: shortText.min(1),
    role: shortText,
    duration: shortText.default(""),
    collaborationLab: shortText.default(""),
    featured: z.boolean(),
    published: z.boolean(),
    summary: text.min(1),
    teaserSubtitle: shortText.default(""),
    metric: shortText,
    problem: text,
    solution: text.default(""),
    architecture: stringList,
    architectureImageUrl: url.default(""),
    architectureCaption: shortText.default(""),
    architectureAlt: shortText.default(""),
    components: stringList.default([]),
    highlights: stringList.default([]),
    statistics: z.array(
      z.object({
        id: shortText.min(1),
        value: shortText.min(1),
        label: shortText.min(1),
      })
    ).max(20).default([]),
    challenges: z.array(
      z.object({
        id: shortText.min(1),
        title: shortText.min(1),
        solution: text.min(1),
      })
    ).max(30).default([]),
    gallery: z.array(
      z.object({
        id: shortText.min(1),
        imageUrl: url,
        alt: shortText,
        caption: text,
      })
    ).max(30).default([]),
    documents: z.array(
      z.object({
        id: shortText.min(1),
        name: shortText.min(1),
        format: shortText.min(1),
        url: url,
      })
    ).max(30).default([]),
    tags: stringList,
    githubUrl: nullableUrl,
    liveUrl: nullableUrl,
    thumbnailUrl: url,
    sortOrder: z.number().int().min(0).max(10000),
    showPreviousProject: z.boolean().default(true),
    previousProjectSlug: z.string().trim().max(120).default(""),
    showNextProject: z.boolean().default(true),
    nextProjectSlug: z.string().trim().max(120).default(""),
  });

const projectsSchema = z.array(projectSchema).max(100).superRefine((projects, context) => {
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();

  projects.forEach((project, index) => {
    if (seenIds.has(project.id)) {
      context.addIssue({
        code: "custom",
        message: "Project IDs must be unique.",
        path: [index, "id"],
      });
    }
    if (seenSlugs.has(project.slug)) {
      context.addIssue({
        code: "custom",
        message: "Project slugs must be unique.",
        path: [index, "slug"],
      });
    }
    seenIds.add(project.id);
    seenSlugs.add(project.slug);
  });
});

const skillItemSchema = z.object({
  id: shortText.min(1),
  name: shortText.min(1),
  level: shortText.default(""),
  description: text.default(""),
  logoUrl: url.default(""),
});

const skillResourceSchema = z.object({
  id: shortText.min(1),
  title: shortText.min(1),
  format: shortText.min(1),
  url,
});

const skillsSchema = z.array(
  z.object({
    id: shortText.min(1),
    title: shortText.min(1),
    skills: stringList,
    items: z.array(skillItemSchema).max(100).default([]),
    attachments: z.array(skillResourceSchema).max(30).default([]),
  })
).max(40);

const skillStudioSchema = z.object({
  metrics: z.array(
    z.object({
      id: shortText.min(1),
      value: shortText.min(1),
      label: shortText.min(1),
      detail: shortText,
    })
  ).max(12),
  radar: z.array(
    z.object({
      id: shortText.min(1),
      label: shortText.min(1),
      value: z.number().int().min(0).max(100).nullable(),
    })
  ).max(40),
  resources: z.array(skillResourceSchema).max(50),
});

const experienceSchema = z.array(
  z.object({
    id: shortText.min(1),
    role: shortText.min(1),
    organization: shortText.min(1),
    organizationLogoUrl: url.default(""),
    period: shortText.min(1),
    location: shortText.default(""),
    type: shortText,
    summary: text.min(1),
    details: stringList,
    stack: stringList,
    current: z.boolean(),
    displayOnSite: z.boolean().default(true),
    documents: z.array(skillResourceSchema).max(30).default([]),
  })
).max(100);

const experienceStudioSchema = z.object({
  metrics: z.array(
    z.object({
      id: shortText.min(1),
      value: shortText.min(1),
      label: shortText.min(1),
      detail: shortText,
    })
  ).max(12),
  resources: z.array(skillResourceSchema).max(50),
});

const educationSchema = z.array(
  z.object({
    id: shortText.min(1),
    degree: shortText.min(1),
    field: shortText,
    institution: shortText.min(1),
    period: shortText.min(1),
    status: shortText,
    affiliation: shortText,
    location: shortText,
    summary: text.min(1),
    highlights: stringList,
    coursework: stringList,
    institutionLogoUrl: url.default(""),
    studyStartDate: shortText.default(""),
    studyEndDate: shortText.default(""),
    ongoing: z.boolean().default(false),
    gpa: shortText.default(""),
    capstoneTitle: shortText.default(""),
    capstoneSummary: text.default(""),
    skillsApplied: stringList.default([]),
    visible: z.boolean().default(true),
    documents: z.array(skillResourceSchema).max(30).default([]),
  })
).max(50);

const educationStudioSchema = z.object({
  metrics: z.array(
    z.object({
      id: shortText.min(1),
      value: shortText.min(1),
      label: shortText.min(1),
      detail: shortText,
    })
  ).max(12),
  research: z.array(
    z.object({
      id: shortText.min(1),
      title: shortText.min(1),
      organization: shortText,
      period: shortText,
      location: shortText,
      summary: text,
      skills: stringList,
      logoUrl: url,
      visible: z.boolean(),
      documents: z.array(skillResourceSchema).max(20),
    })
  ).max(50),
  certifications: z.array(
    z.object({
      id: shortText.min(1),
      title: shortText.min(1),
      issuer: shortText,
      date: shortText,
      description: text,
      credentialId: shortText,
      credentialUrl: url,
      fileUrl: url,
      visible: z.boolean(),
    })
  ).max(100),
  awards: z.array(
    z.object({
      id: shortText.min(1),
      title: shortText.min(1),
      issuer: shortText,
      date: shortText,
      description: text,
      documentUrl: url,
      visible: z.boolean(),
    })
  ).max(100),
  performance: z.object({
    focusAreas: z.array(
      z.object({
        id: shortText.min(1),
        label: shortText.min(1),
        weight: z.number().int().min(0).max(100),
      })
    ).max(20),
    grades: z.array(
      z.object({
        id: shortText.min(1),
        period: shortText.min(1),
        grade: z.number().min(0).max(4.3),
      })
    ).max(30),
  }),
  verification: z.object({
    registrarUrl: url,
    assets: z.array(skillResourceSchema).max(50),
  }),
});

const blogStudioSchema = z.object({
  posts: z.array(
    z.object({
      postId: shortText.min(1),
      coverImageUrl: url,
      attachments: z.array(skillResourceSchema).max(30),
    })
  ).max(500),
  resources: z.array(skillResourceSchema).max(100),
});

const contactStudioSchema = z.object({
  responseTime: shortText,
  officeHours: shortText,
  timeZone,
  showLocalTime: z.boolean(),
  calendar: z.object({
    provider: shortText,
    bookingUrl: url,
  }),
  bookingSlots: z.array(
    z.object({
      id: shortText.min(1),
      label: shortText.min(1),
      enabled: z.boolean(),
    })
  ).max(20),
  workflow: z.array(
    z.object({
      id: shortText.min(1),
      title: shortText.min(1),
      subtitle: shortText,
      description: text,
      assetTitle: shortText,
      assetFormat: shortText,
      assetUrl: url,
    })
  ).max(20),
  links: z.array(
    z.object({
      id: shortText.min(1),
      platform: shortText.min(1),
      title: shortText.min(1),
      url,
      category: shortText,
    })
  ).max(30),
  assets: z.array(skillResourceSchema).max(50),
});

const publicationsSchema = z.array(
  z.object({
    id: shortText.min(1),
    title: shortText.min(1),
    authors: shortText,
    venue: shortText,
    year: shortText,
    abstract: text,
    citationUrl: nullableUrl,
    fileUrl: nullableUrl,
  })
).max(100);

const endorsementsSchema = z.array(
  z.object({
    id: shortText.min(1),
    name: shortText.min(1),
    role: shortText,
    organization: shortText,
    quote: text.min(1),
    profileUrl: nullableUrl,
    avatarUrl: url,
  })
).max(100);

const cvSchema = z.object({
  currentUrl: url,
  currentFormat: shortText,
  versions: z.array(
    z.object({
      id: shortText.min(1),
      name: shortText.min(1),
      url: url,
      format: shortText.min(1),
      uploadedAt: shortText,
      active: z.boolean(),
    })
  ).max(50),
});

export const CMS_SCHEMAS = {
  profile: profileSchema,
  hero: heroSchema,
  about: aboutSchema,
  projects: projectsSchema,
  skills: skillsSchema,
  skillStudio: skillStudioSchema,
  experience: experienceSchema,
  experienceStudio: experienceStudioSchema,
  education: educationSchema,
  educationStudio: educationStudioSchema,
  blogStudio: blogStudioSchema,
  contactStudio: contactStudioSchema,
  publications: publicationsSchema,
  endorsements: endorsementsSchema,
  cv: cvSchema,
};

export type CmsSection = keyof typeof CMS_SCHEMAS;
export const CMS_SECTION_KEYS = [
  "profile",
  "hero",
  "about",
  "projects",
  "skills",
  "skillStudio",
  "experience",
  "experienceStudio",
  "education",
  "educationStudio",
  "blogStudio",
  "contactStudio",
  "publications",
  "endorsements",
  "cv",
] as const satisfies readonly CmsSection[];

export type CmsContent = {
  [Section in CmsSection]: z.infer<(typeof CMS_SCHEMAS)[Section]>;
};

export const CMS_DEFAULTS: CmsContent = {
  profile: {
    name: PROFILE.name,
    title: PROFILE.title,
    email: PROFILE.email,
    phone: PROFILE.phone,
    address: PROFILE.address,
    website: PROFILE.website,
    github: PROFILE.github,
    linkedin: PROFILE.linkedin,
    summary: PROFILE.summary,
  },
  hero: {
    headline: `Hi, I'm ${PROFILE.name} —`,
    subheadline: `${PROFILE.title} & Internship Candidate`,
    valueProposition: PROFILE.summary,
    availability: PROFILE.availability,
    statusLabel: "Available for internship opportunities",
    portraitUrl: "",
    heroVisualUrl: "",
    socialLinks: [
      { id: "github", label: "GitHub", url: PROFILE.github, enabled: true },
      { id: "linkedin", label: "LinkedIn", url: PROFILE.linkedin, enabled: true },
      { id: "website", label: "Website", url: PROFILE.website, enabled: true },
    ],
  },
  about: {
    biography: PROFILE.summary,
    spotlightMediaUrl: "",
    metrics: [
      { id: "projects", value: String(PROJECTS.length), label: "Projects", detail: "Personal and academic" },
      { id: "semester", value: "5th", label: "Semester", detail: "Computer Engineering" },
      { id: "training", value: String(TRAINING.length), label: "Workshops", detail: "Completed training" },
      { id: "languages", value: String(LANGUAGES.length), label: "Languages", detail: "Languages listed on CV" },
    ],
    principles: [
      { id: "useful-work", title: "Build useful applications", text: "Create responsive websites and practical projects with modern tools." },
      { id: "data", title: "Connect applications to data", text: "Work with relational databases and application tooling." },
      { id: "learning", title: "Keep learning collaboratively", text: "Contribute to academic projects and continue building technical foundations." },
    ],
  },
  projects: PROJECTS.map((project, index) => ({
    ...project,
    architecture: [...project.architecture],
    tags: [...project.tags],
    duration: "",
    collaborationLab: "",
    published: true,
    thumbnailUrl: "",
    teaserSubtitle: "",
    solution: "",
    architectureImageUrl: "",
    architectureCaption: "",
    architectureAlt: "",
    components: [],
    highlights: [],
    statistics: [],
    challenges: [],
    gallery: [],
    documents: [],
    showPreviousProject: true,
    previousProjectSlug: "",
    showNextProject: true,
    nextProjectSlug: "",
    sortOrder: index,
  })),
  skills: SKILL_GROUPS.map((group, index) => ({
    id: `skill-group-${index + 1}`,
    title: group.title,
    skills: [...group.skills],
    items: group.skills.map((name, skillIndex) => ({
      id: `skill-${index + 1}-${skillIndex + 1}`,
      name,
      level: "",
      description: "",
      logoUrl: "",
    })),
    attachments: [],
  })),
  skillStudio: {
    metrics: [],
    radar: SKILL_GROUPS.map((group, index) => ({
      id: `skill-domain-${index + 1}`,
      label: group.title,
      value: null,
    })),
    resources: [],
  },
  experience: [
    ...PROJECTS.map((project) => ({
      id: `project-experience-${project.id}`,
      role: project.role,
      organization: project.title,
      organizationLogoUrl: "",
      period: project.year,
      location: "",
      type: project.category,
      summary: project.summary,
      details: [...project.architecture],
      stack: [...project.tags],
      current: false,
      displayOnSite: true,
      documents: [],
    })),
    ...TRAINING.map((training, index) => ({
      id: `training-${index + 1}`,
      role: training.title,
      organization: training.provider,
      organizationLogoUrl: "",
      period: "Completed",
      location: "",
      type: "Training & workshop",
      summary: training.detail,
      details: [training.detail],
      stack: [] as string[],
      current: false,
      displayOnSite: true,
      documents: [],
    })),
  ],
  experienceStudio: {
    metrics: [],
    resources: [],
  },
  education: EDUCATION.map((item) => ({
    id: item.id,
    degree: item.degree,
    field: item.field,
    institution: item.institution,
    period: item.period,
    status: "status" in item ? item.status : "",
    affiliation: "affiliation" in item ? item.affiliation : "",
    location: "location" in item ? item.location : "",
    summary: item.summary,
    highlights: [...item.highlights],
    coursework: [...item.coursework],
    institutionLogoUrl: "",
    studyStartDate: "",
    studyEndDate: "",
    ongoing: item.summary.toLowerCase().includes("currently pursuing"),
    gpa: "",
    capstoneTitle: "",
    capstoneSummary: "",
    skillsApplied: [],
    visible: true,
    documents: [],
  })),
  educationStudio: {
    metrics: [],
    research: [],
    certifications: [],
    awards: [],
    performance: {
      focusAreas: [],
      grades: [],
    },
    verification: {
      registrarUrl: "",
      assets: [],
    },
  },
  blogStudio: {
    posts: [],
    resources: [],
  },
  contactStudio: {
    responseTime: "Typically within 24 hours",
    officeHours: "Monday - Friday, 9:00 AM - 6:00 PM",
    timeZone: "Asia/Kathmandu (NPT)",
    showLocalTime: false,
    calendar: {
      provider: "",
      bookingUrl: "",
    },
    bookingSlots: [
      { id: "intro-call", label: "15-minute introduction", enabled: true },
      { id: "technical-discussion", label: "30-minute technical discussion", enabled: true },
      { id: "project-discovery", label: "Project discovery", enabled: true },
    ],
    workflow: [
      {
        id: "discovery",
        title: "Discovery & Goal Alignment",
        subtitle: "Understand the opportunity",
        description: "Share your goals, requirements, expected timeline, and the people involved.",
        assetTitle: "",
        assetFormat: "",
        assetUrl: "",
      },
      {
        id: "planning",
        title: "Planning & Design",
        subtitle: "Agree on a clear approach",
        description: "Review the proposed scope, technical direction, milestones, and deliverables.",
        assetTitle: "",
        assetFormat: "",
        assetUrl: "",
      },
      {
        id: "implementation",
        title: "Implementation & Testing",
        subtitle: "Build and review iteratively",
        description: "Work through implementation milestones with regular progress updates and testing.",
        assetTitle: "",
        assetFormat: "",
        assetUrl: "",
      },
      {
        id: "handover",
        title: "Delivery & Handover",
        subtitle: "Document the outcome",
        description: "Review the finished work, handover materials, and follow-up improvements.",
        assetTitle: "",
        assetFormat: "",
        assetUrl: "",
      },
    ],
    links: [],
    assets: [],
  },
  publications: [],
  endorsements: [],
  cv: {
    currentUrl: CV_FILE_PATH,
    currentFormat: "DOCX",
    versions: [
      {
        id: "original-cv",
        name: "Computer Engineering Internship CV",
        url: CV_FILE_PATH,
        format: "DOCX",
        uploadedAt: "",
        active: true,
      },
    ],
  },
};

export function parseCmsContent(section: CmsSection, value: unknown) {
  return CMS_SCHEMAS[section].parse(value);
}

export async function getCmsContent(): Promise<CmsContent> {
  await connection();
  const rows = await db.orm.public.CmsContent.all();
  const content = structuredClone(CMS_DEFAULTS) as CmsContent;

  for (const row of rows) {
    const section = CMS_SECTION_KEYS.find((key) => key === row.section);
    if (!section) {
      console.error(`[cms] Ignoring unknown CMS section "${row.section}".`);
      continue;
    }

    let value: unknown;

    try {
      value = JSON.parse(row.content);
    } catch (error) {
      console.error(`[cms] Invalid stored JSON for section "${section}":`, error);
      throw new Error(`Stored CMS content for "${section}" is invalid.`);
    }

    try {
      Object.assign(content, { [section]: parseCmsContent(section, value) });
    } catch (error) {
      console.error(`[cms] Invalid stored data for section "${section}":`, error);
      throw new Error(`Stored CMS content for "${section}" does not match its schema.`);
    }
  }

  return content;
}

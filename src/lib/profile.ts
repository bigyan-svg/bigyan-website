export const CV_FILE_PATH =
  "/Bigyan_Sanjyal_Computer_Engineering_Intern_CV.docx";

export const PROFILE = {
  name: "Bigyan Sanjyal",
  title: "Computer Engineering Student",
  availability: "Seeking Computer Engineering Internship",
  email: "bigyansanjyal56@gmail.com",
  phone: "+977 9769927110",
  address: "Mahalaxmi-05, Lalitpur, Nepal",
  website: "https://bigyansanjyal.com.np",
  linkedin: "https://linkedin.com/in/bigyan63",
  github: "https://github.com/bigyan-svg",
  summary:
    "Computer Engineering student at Nepal College of Information Technology (NCIT), currently in the 5th semester, with hands-on experience building web applications and a deployed personal portfolio website. Familiar with modern frontend and backend technologies, relational databases, and version control. Interested in applying technical foundations, problem-solving, and continuous learning in a Computer Engineering internship.",
} as const;

export const EDUCATION = [
  {
    id: "computer-engineering",
    degree: "Bachelor of Computer Engineering",
    field: "Computer Engineering",
    institution: "Nepal College of Information Technology (NCIT)",
    affiliation: "Affiliated with Pokhara University",
    period: "Started November 2024 · Expected graduation February 2029",
    status: "5th Semester",
    summary:
      "Currently pursuing a Bachelor of Computer Engineering at NCIT.",
    highlights: ["Affiliated with Pokhara University"],
    coursework: [],
  },
  {
    id: "higher-secondary-science",
    degree: "+2 Science",
    field: "Science",
    institution: "Shree Jana Jagriti Secondary School",
    location: "Chauri, Kailali, Nepal",
    period: "Completed 2024",
    summary: "Completed higher secondary education in Science.",
    highlights: ["Chauri, Kailali, Nepal"],
    coursework: [],
  },
] as const;

export const SKILL_GROUPS = [
  {
    title: "Programming",
    skills: ["C", "C++", "Java", "Python"],
  },
  {
    title: "Web Development",
    skills: [
      "HTML",
      "CSS",
      "JavaScript",
      "PHP",
      "React",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
    ],
  },
  {
    title: "Backend & Data",
    skills: ["Node.js", "Flask", "PostgreSQL", "MySQL", "Prisma"],
  },
  {
    title: "Tools & Platforms",
    skills: ["Git", "GitHub", "VS Code", "NetBeans", "Vercel"],
  },
  {
    title: "Development Practices",
    skills: [
      "Responsive UI development",
      "Relational database integration",
      "AI-assisted development",
    ],
  },
] as const;

export const PROJECTS = [
  {
    id: "personal-blog-portfolio-website",
    slug: "personal-blog-portfolio-website",
    category: "Web Development",
    year: "Completed",
    role: "Independently developed and deployed",
    featured: true,
    title: "Personal Blog / Portfolio Website",
    summary:
      "Designed, developed, and deployed a personal website for publishing personal content and showcasing work.",
    metric: "Completed · independently developed and deployed",
    problem:
      "Created a personal website for publishing content and presenting projects and work.",
    architecture: [
      "Built with Next.js, React, TypeScript, and Tailwind CSS.",
      "Uses Node.js, PostgreSQL, and Prisma.",
      "Deployed on Vercel.",
      "Used Codex as an AI coding assistant during development.",
    ],
    tags: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Node.js",
      "PostgreSQL",
      "Prisma",
      "Vercel",
      "Codex",
    ],
    githubUrl: null,
    liveUrl: "https://bigyansanjyal.com.np",
    sortOrder: 1,
  },
  {
    id: "ncit-sis",
    slug: "ncit-sis",
    category: "Academic Project",
    year: "Under Development",
    role: "Collaborator · four-member team",
    featured: true,
    title: "NCIT_SIS — College Student Information System",
    summary:
      "Collaborative academic project to build a college student information system. The repository includes student and academic management functionality and related modules.",
    metric: "Under development · collaborative project with four members",
    problem:
      "Developing student and academic management functionality as part of a collaborative college project.",
    architecture: [
      "Contributed to application design and coding as part of a four-member team.",
      "Project uses Python with Flask and a MySQL database.",
      "Repository includes student and academic management functionality and related modules.",
      "Used AI-assisted coding tools, including Codex, to support development.",
    ],
    tags: ["Python", "Flask", "MySQL", "Codex"],
    githubUrl: "https://github.com/bigyan-svg/NCIT_SIS",
    liveUrl: null,
    sortOrder: 2,
  },
] as const;

export const TRAINING = [
  {
    title: "AI Prompt Engineering Training",
    provider:
      "National Academy of Vocational Training (NAVT), Government of Nepal",
    detail:
      "Completed one-day training and quiz; certificate pending through the NAVT website.",
  },
  {
    title: "Git & GitHub Workshop",
    provider: "Nepal College of Information Technology (NCIT)",
    detail:
      "Completed a one-day beginner workshop conducted by senior students; certificate received.",
  },
] as const;

export const LANGUAGES = [
  { name: "Nepali", proficiency: "Fluent" },
  { name: "English", proficiency: "Good" },
  { name: "Hindi", proficiency: "Good" },
] as const;

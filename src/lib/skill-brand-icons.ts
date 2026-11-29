import {
  siApachenetbeanside,
  siC,
  siCplusplus,
  siCss,
  siFlask,
  siGit,
  siGithub,
  siHtml5,
  siJavascript,
  siMysql,
  siNextdotjs,
  siNodedotjs,
  siOpenjdk,
  siPhp,
  siPostgresql,
  siPrisma,
  siPython,
  siReact,
  siTailwindcss,
  siTypescript,
  siVercel,
} from "simple-icons";
import type { SimpleIcon } from "simple-icons";
import { DiJava } from "react-icons/di";
import { VscVscode } from "react-icons/vsc";
import type { IconType } from "react-icons";

type CustomSkillIcon = {
  slug: string;
  hex: string;
  Component: IconType;
};

const SKILL_ICONS: Record<string, SimpleIcon> = {
  c: siC,
  cplusplus: siCplusplus,
  openjdk: siOpenjdk,
  python: siPython,
  html: siHtml5,
  html5: siHtml5,
  css: siCss,
  css3: siCss,
  javascript: siJavascript,
  php: siPhp,
  react: siReact,
  nextjs: siNextdotjs,
  typescript: siTypescript,
  tailwind: siTailwindcss,
  tailwindcss: siTailwindcss,
  node: siNodedotjs,
  nodejs: siNodedotjs,
  flask: siFlask,
  postgres: siPostgresql,
  postgresql: siPostgresql,
  mysql: siMysql,
  prisma: siPrisma,
  git: siGit,
  github: siGithub,
  netbeans: siApachenetbeanside,
  apachenetbeanside: siApachenetbeanside,
  vercel: siVercel,
};

const CUSTOM_SKILL_ICONS: Record<string, CustomSkillIcon> = {
  java: { slug: "java", hex: "5382A1", Component: DiJava },
  vscode: { slug: "vscode", hex: "007ACC", Component: VscVscode },
};

const SKILL_ALIASES: Record<string, string> = {
  js: "javascript",
  ecmascript: "javascript",
  ts: "typescript",
  cpp: "cplusplus",
  reactjs: "react",
  visualstudiocode: "vscode",
};

function normalizeSkillName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\+\+/g, "plusplus")
    .replace(/#/g, "sharp")
    .replace(/[^a-z0-9]/g, "");
}

export function getSkillBrandIcon(
  name: string
): SimpleIcon | CustomSkillIcon | undefined {
  const normalizedName = normalizeSkillName(name);
  const canonicalName = SKILL_ALIASES[normalizedName] ?? normalizedName;
  return CUSTOM_SKILL_ICONS[canonicalName] ?? SKILL_ICONS[canonicalName];
}

export function getSkillIconBadgeColor(hex: string): string {
  const channels = [0, 2, 4].map((offset) =>
    Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
  );
  const [red, green, blue] = channels.map((channel) =>
    channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  );
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.45 ? "#0f172a" : "#ffffff";
}

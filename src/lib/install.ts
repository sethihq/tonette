import { toCode, type CodedSounds } from "./code";
import { packageName } from "./site";

export const managers = ["npm", "pnpm", "yarn", "bun"] as const;
export type Manager = (typeof managers)[number];

const ADD: Record<Manager, string> = {
  npm: "npm install",
  pnpm: "pnpm add",
  yarn: "yarn add",
  bun: "bun add",
};

/** How each runs a package's command without installing it first. */
const RUN: Record<Manager, string> = {
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
  bun: "bunx",
};

export const installCommand = (manager: Manager) =>
  `${ADD[manager]} ${packageName}`;

/**
 * Puts these sounds in someone's project, or updates them. Without `@latest`
 * it could be an older one the project has, or one from a cache.
 */
export const addCommand = (manager: Manager, sounds: CodedSounds) =>
  `${RUN[manager]} ${packageName}@latest add ${toCode(sounds)}`;

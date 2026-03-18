import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges conditional class names with Tailwind conflict resolution.
 *
 * @param inputs Class values passed to `clsx`.
 * @returns Merged class name string.
 */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export { cva, type VariantProps } from "class-variance-authority";

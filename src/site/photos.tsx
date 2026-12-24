import type { ReactNode } from "react";

/**
 * Photos used on the website. Put the file in public/photos and set its path here.
 * While a path is empty the drawn artwork is shown instead, or the space is left out.
 */
export const photos = {
  dock: "/photos/dock.webp",
  truck: "/photos/truck.webp",
  relief: "/photos/relief.webp",
  office: "/photos/office.webp",
};

export function Photo({ name, alt, ratio, fallback = null }: { name: keyof typeof photos; alt: string; ratio?: string; fallback?: ReactNode }) {
  const src = photos[name];
  return src ? <img className="photo" src={src} alt={alt} loading="lazy" style={ratio ? { aspectRatio: ratio } : undefined} /> : <>{fallback}</>;
}

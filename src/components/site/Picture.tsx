import type { Photo } from "@/lib/server/media";
import { asArt, asColor } from "@/lib/options";
import { Art } from "../Art";

export function PhotoImg({ photo, sizes = "100vw", className = "", eager = false }: { photo: Photo; sizes?: string; className?: string; eager?: boolean }) {
  const src = (s: string) => `/api/img/${photo.id}?s=${s}`;
  return (
    <img
      src={src("medium")}
      srcSet={`${src("small")} 480w, ${src("medium")} 1000w, ${src("large")} 1800w`}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}

// A photo when there is one, otherwise the illustration on its color block. Fills its parent.
export function Picture({ photo, art, color, sizes, eager, className = "" }: { photo?: Photo; art: string; color: string; sizes?: string; eager?: boolean; className?: string }) {
  if (photo) return <PhotoImg photo={photo} sizes={sizes} eager={eager} className={`w-full h-full object-cover ${className}`} />;
  return (
    <div className={`w-full h-full grid place-items-center overflow-hidden sh-${asColor(color)} ${className}`}>
      <Art name={asArt(art)} className="sh-art w-[78%] h-[86%]" />
    </div>
  );
}

import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { needImageUrl } from '../../services/needsService';
import { cn } from '../../utils/cn';

interface NeedImageProps {
  /** `needs.image_path` (may be null: the image is optional) */
  path: string | null;
  alt: string;
  /** Size classes, e.g. "h-40 w-full". They apply to the photo and to the placeholder alike. */
  className?: string;
  /** Storage bucket of the image; defaults to the needs bucket (initiatives use "initiative-images"). */
  bucket?: string;
}

/** The photo of a need, or a quiet placeholder when the need has no photo (or the photo cannot be loaded). */
export default function NeedImage({ path, alt, className, bucket }: NeedImageProps) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const url = needImageUrl(path, bucket);

  if (!url || failedPath === path) {
    return (
      <div className={cn('flex items-center justify-center bg-sage-100 text-forest-700/40', className)} aria-hidden>
        <ImageIcon className="h-10 w-10" />
      </div>
    );
  }
  return <img src={url} alt={alt} loading="lazy" onError={() => setFailedPath(path)} className={cn('bg-sage-100 object-cover', className)} />;
}

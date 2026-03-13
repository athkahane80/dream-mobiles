"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_PRODUCT_IMAGE, normalizeImageUrl } from "@/lib/image-utils";

export default function ProductImage({ src, alt, className, loading = "lazy" }) {
  const normalizedSrc = useMemo(() => normalizeImageUrl(src), [src]);
  const [currentSrc, setCurrentSrc] = useState(normalizedSrc);

  useEffect(() => {
    setCurrentSrc(normalizedSrc);
  }, [normalizedSrc]);

  return (
    <img
      src={currentSrc || DEFAULT_PRODUCT_IMAGE}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => {
        if (currentSrc !== DEFAULT_PRODUCT_IMAGE) {
          setCurrentSrc(DEFAULT_PRODUCT_IMAGE);
        }
      }}
    />
  );
}

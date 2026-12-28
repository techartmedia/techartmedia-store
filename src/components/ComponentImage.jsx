import React, { useState } from 'react';
import { Cpu } from 'lucide-react';

export default function ComponentImage({ src, alt, className = 'w-full h-full object-contain', iconClassName = 'w-11 h-11 text-slate-400' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <Cpu className={iconClassName} />;
  }

  return (
    <img
      src={src}
      alt={alt || 'Electronic Component'}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

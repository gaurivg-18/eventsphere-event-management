import { useEffect, useState } from 'react';

const FALLBACK_IMAGE = '/images/fallback-event.svg';

// Image wrapper that swaps to a local placeholder when the photo fails to load.
export default function SmartImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  ...rest
}) {
  const [failed, setFailed] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src || FALLBACK_IMAGE);

  useEffect(() => {
    setFailed(false);
    setCurrentSrc(src || FALLBACK_IMAGE);
  }, [src]);

  function handleError() {
    if (failed) {
      return;
    }
    setFailed(true);
    setCurrentSrc(FALLBACK_IMAGE);
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={`${className}${failed ? ' is-fallback' : ''}`.trim()}
      loading={loading}
      decoding="async"
      onError={handleError}
      {...rest}
    />
  );
}

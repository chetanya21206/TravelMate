import React, { useEffect, useState } from 'react';
import type { Destination } from '../types/travel';
import { DestinationIllustration } from './CartoonArt';

interface DestinationPhotoProps {
  destination: Destination;
  className?: string;
}

export const DestinationPhoto: React.FC<DestinationPhotoProps> = ({
  destination,
  className = 'w-full h-full object-cover',
}) => {
  const [src, setSrc] = useState(destination.imageUrl);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(destination.imageUrl);
    setAttempt(0);
    setFailed(false);
  }, [destination.id, destination.imageUrl]);

  const handleError = () => {
    // Retry with Openverse online photo if primary Wikimedia photo is missing or rate-limited
    if (attempt === 0) {
      setAttempt(1);
      const delay = 250 + Math.floor(Math.random() * 500);
      setTimeout(async () => {
        try {
          const res = await fetch(
            `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
              `${destination.name} ${destination.country}`
            )}&page_size=2`
          );
          if (res.ok) {
            const data = (await res.json()) as {
              results?: Array<{ url?: string; thumbnail?: string }>;
            };
            const altUrl = data.results?.[0]?.thumbnail || data.results?.[0]?.url;
            if (altUrl) {
              setSrc(altUrl);
              return;
            }
          }
        } catch {
          // Fall through to SVG fallback
        }
        setFailed(true);
      }, delay);
      return;
    }
    setFailed(true);
  };

  if (failed || !src) {
    return <DestinationIllustration type={destination.illustrationType} />;
  }

  return (
    <img
      src={src}
      alt={`${destination.name}, ${destination.country}`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
};

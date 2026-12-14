import { useSyncExternalStore } from 'react';

/** Phones and small tablets: the menu slides over the page instead of sitting beside it. */
export const NARROW_QUERY = '(max-width: 1023px)';

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(NARROW_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

export const useIsNarrow = () => useSyncExternalStore(subscribe, () => window.matchMedia(NARROW_QUERY).matches);

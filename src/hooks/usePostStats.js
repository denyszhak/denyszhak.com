import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

// Both stats calls answer with the post's current { views, likes }.
const readCounts = (data) => (
  Number.isFinite(data?.views) && Number.isFinite(data?.likes)
    ? { views: data.views, likes: data.likes }
    : null
);

const getStats = async (slug) => {
  const res = await fetch(`/api/stats?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`stats fetch failed: ${res.status}`);
  return readCounts(await res.json());
};

const postStats = async (slug, action) => {
  const res = await fetch('/api/stats', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug, action }),
  });
  if (!res.ok) throw new Error(`stats ${action} failed: ${res.status}`);
  return readCounts(await res.json());
};

const readLikedFromStorage = (slug) => {
  if (!slug || typeof localStorage === 'undefined') return false;
  return localStorage.getItem(`liked:${slug}`) === 'true';
};

const likedChangeEvent = (slug) => `liked:${slug}:change`;

const updateLikedStorage = (slug, liked) => {
  const key = `liked:${slug}`;
  if (liked) {
    localStorage.setItem(key, 'true');
  } else {
    localStorage.removeItem(key);
  }
  window.dispatchEvent(new Event(likedChangeEvent(slug)));
};

export const usePostStats = (slug) => {
  const viewRegistered = useRef(false);
  // null until the counts arrive, and stays null if the stats API is unavailable.
  const [counts, setCounts] = useState(null);
  const subscribeToLikedState = useCallback((callback) => {
    const handleStorage = (event) => {
      if (event.key === `liked:${slug}`) callback();
    };

    window.addEventListener(likedChangeEvent(slug), callback);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(likedChangeEvent(slug), callback);
      window.removeEventListener('storage', handleStorage);
    };
  }, [slug]);
  const readLiked = useCallback(() => readLikedFromStorage(slug), [slug]);
  const hasLiked = useSyncExternalStore(subscribeToLikedState, readLiked, () => false);

  useEffect(() => {
    if (!slug) return;

    let cancelled = false;
    const viewedKey = `viewed:${slug}`;
    const viewedThisSession = typeof sessionStorage !== 'undefined' && sessionStorage.getItem(viewedKey) === 'true';

    // One request either way: the first visit in a session counts the view and
    // gets the counts back; later visits only read them. The dev server only
    // reads (see vite.config.js), so local visits are never counted.
    let request;
    if (import.meta.env.DEV || viewedThisSession || viewRegistered.current) {
      request = getStats(slug);
    } else {
      viewRegistered.current = true;
      request = postStats(slug, 'view').then((result) => {
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(viewedKey, 'true');
        return result;
      });
    }

    request
      .then((result) => {
        if (!cancelled && result) setCounts(result);
      })
      .catch((err) => {
        console.error('Failed to load post stats:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const like = async () => {
    if (!slug || hasLiked) return;

    updateLikedStorage(slug, true);
    setCounts((current) => current && { ...current, likes: current.likes + 1 });

    try {
      const result = await postStats(slug, 'like');
      if (result) setCounts(result);
    } catch (err) {
      console.error('Failed to register like:', err);
      updateLikedStorage(slug, false);
      setCounts((current) => current && { ...current, likes: Math.max(0, current.likes - 1) });
    }
  };

  return { hasLiked, like, counts };
};

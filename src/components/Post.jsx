import { Children, cloneElement, isValidElement, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHeart } from 'react-icons/fi';
import { posts } from '../posts';
import { usePostStats } from '../hooks/usePostStats';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Formatted by hand so the prerendered HTML and the browser always agree.
const formatDate = (isoDate) => {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${day} ${months[month - 1]} ${year}`;
};

const slugify = (text) => text
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

const textOf = (node) => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement(node)) return textOf(node.props.children);
  return '';
};

/*
 * A note shows in the right margin next to the line that references it on
 * wide screens, and in the list at the end of the post on every screen.
 * Write it inline, right after the word it belongs to, with inline content only:
 *
 *   <p>...its own execution environment.<Note>Throughout this post, ...</Note> In the service, ...</p>
 *
 * PostLayout numbers the notes in reading order.
 */
export const Note = ({ number, children }) => (
  <>
    <sup className="note-ref" id={`note-ref-${number}`}>
      <a href={`#note-${number}`} aria-label={`Note ${number}`}>{number}</a>
    </sup>
    <span className="sidenote">
      <span className="sidenote-number">({number})</span> {children}
    </span>
  </>
);

// One pass over the post body: number the notes and collect h2/h3 headings for
// the contents. Notes and headings must be written directly in the post's JSX,
// not inside another component, for this pass to find them.
const annotate = (children, found) => Children.map(children, (child) => {
  if (!isValidElement(child)) return child;

  if (child.type === Note) {
    const number = found.notes.length + 1;
    found.notes.push({ number, content: child.props.children });
    return cloneElement(child, { number });
  }

  if (child.type === 'h2' || child.type === 'h3') {
    const id = child.props.id ?? slugify(textOf(child.props.children));
    found.headings.push({ id, level: child.type === 'h2' ? 2 : 3, label: child.props.children });
    return child.props.id ? child : cloneElement(child, { id });
  }

  const nested = child.props.children;
  if (nested == null || typeof nested === 'string' || typeof nested === 'number') return child;
  return cloneElement(child, undefined, annotate(nested, found));
});

const INTRO = 'top';

const useActiveHeading = (ids) => {
  const [active, setActive] = useState(INTRO);
  const key = ids.join(' ');

  useEffect(() => {
    const elements = key.split(' ').map((id) => document.getElementById(id)).filter(Boolean);
    let frame = 0;

    const update = () => {
      frame = 0;
      // A section becomes current once its heading passes the top third of the screen.
      const line = window.innerHeight / 3;
      let current = INTRO;
      for (const element of elements) {
        if (element.getBoundingClientRect().top > line) break;
        current = element.id;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom && elements.length > 0) current = elements[elements.length - 1].id;
      setActive(current);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [key]);

  return active;
};

const TocList = ({ headings, active }) => (
  <ol>
    <li>
      <a href={`#${INTRO}`} aria-current={active === INTRO ? 'location' : undefined}>Introduction</a>
    </li>
    {headings.map(({ id, level, label }) => (
      <li key={id} className={level === 3 ? 'toc-sub' : undefined}>
        <a href={`#${id}`} aria-current={active === id ? 'location' : undefined}>{label}</a>
      </li>
    ))}
  </ol>
);

const formatCount = (count) => count.toLocaleString('en-US');

const LikeButton = ({ hasLiked, like, likes }) => (
  <button
    onClick={like}
    className={`like-button ${hasLiked ? 'liked' : ''}`}
    disabled={hasLiked}
    aria-label={likes > 0 ? `Like this post (${formatCount(likes)} likes)` : 'Like this post'}
  >
    <FiHeart className="heart-icon" />
    {likes > 0 && <span>{formatCount(likes)}</span>}
  </button>
);

const PostLayout = ({ slug, readTime, subtitle, toc = false, children }) => {
  const post = posts.find((entry) => entry.slug === slug);
  const { hasLiked, like, counts } = usePostStats(slug);

  const found = { notes: [], headings: [] };
  const body = annotate(children, found);
  const headings = toc ? found.headings : [];
  const active = useActiveHeading(headings.map((heading) => heading.id));

  return (
    <div className="post">
      <div className="post-rail">
        <Link to="/writing" className="back-link">← all posts</Link>
        {toc && (
          <nav className="post-toc" aria-label="Contents">
            <TocList headings={headings} active={active} />
          </nav>
        )}
      </div>

      <article className="article-content">
        <header className="article-header" id={INTRO}>
          <h1 className="article-title">{post.title}</h1>
          {subtitle && <p className="article-subtitle">{subtitle}</p>}
          <div className="article-byline">
            <div className="post-tags">
              {post.tags.map((tag) => <span key={tag} className="post-tag">{tag}</span>)}
            </div>
            <div className="article-meta">
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              <span aria-hidden="true">·</span>
              <span>{readTime}</span>
              {counts && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatCount(counts.views)} {counts.views === 1 ? 'view' : 'views'}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <LikeButton hasLiked={hasLiked} like={like} likes={counts?.likes} />
            </div>
          </div>
          {toc && (
            <details className="post-toc-inline">
              <summary>Contents</summary>
              <TocList headings={headings} active={null} />
            </details>
          )}
        </header>

        {body}

        {found.notes.length > 0 && (
          <section className="endnotes" aria-labelledby="notes-heading">
            <h2 id="notes-heading" className="visually-hidden">Notes</h2>
            <ol>
              {found.notes.map(({ number, content }) => (
                <li key={number} id={`note-${number}`}>
                  <span className="endnote-number">( {number} )</span>
                  <span>
                    {content}{' '}
                    <a href={`#note-ref-${number}`} className="endnote-back" aria-label={`Back to note ${number} in the text`}>↩</a>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <footer className="article-footer">
          <LikeButton hasLiked={hasLiked} like={like} likes={counts?.likes} />
        </footer>
      </article>
    </div>
  );
};

export default PostLayout;

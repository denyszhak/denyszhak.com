import { Link } from 'react-router-dom';
import { posts } from '../posts';

const Writing = () => (
  <div>
    <h1 className="page-title">writing</h1>
    <p className="muted">
      Writing about systems I’ve built, open source, and technical questions I’ve tried to answer.
    </p>

    <table className="post-table post-table-detailed">
      <tbody>
        {posts.map((post) => (
          <tr key={post.slug}>
            <td className="post-date">{post.date}</td>
            <td>
              <Link to={`/writing/${post.slug}`}>{post.title}</Link>
              <div className="post-tagline">{post.tagline}</div>
              <div className="post-tags">
                {post.tags.map((tag) => <span key={tag} className="post-tag">{tag}</span>)}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default Writing;

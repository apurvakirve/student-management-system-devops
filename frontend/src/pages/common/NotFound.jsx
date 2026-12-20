import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="text-center py-5">
      <h1 className="brand-font">Page not found</h1>
      <p className="text-muted">The page you opened does not exist or has moved.</p>
      <Link to="/" className="btn btn-primary">Go to my dashboard</Link>
    </div>
  );
}

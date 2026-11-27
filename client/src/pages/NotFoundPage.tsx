// ShopSphere - 404 page

import { Link } from 'react-router-dom';
import { IconSearch } from '../components/Icons';

export default function NotFoundPage() {
    return (
        <div className="container page notfound">
            <p className="notfound__code" aria-hidden="true">
                404
            </p>
            <h1 className="notfound__title">We couldn&apos;t find that page</h1>
            <p className="notfound__message">
                The page you&apos;re looking for may have moved or never existed. Try searching
                the catalog instead.
            </p>
            <div className="notfound__actions">
                <Link to="/" className="btn btn--primary">
                    Back to home
                </Link>
                <Link to="/products" className="btn btn--secondary">
                    <IconSearch size={16} /> Browse products
                </Link>
            </div>
        </div>
    );
}

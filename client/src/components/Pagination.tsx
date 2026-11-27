// ShopSphere - pagination control (URL-driven, accessible)

import { IconChevronLeft, IconChevronRight } from './Icons';

interface Props {
    page: number;
    pages: number;
    onChange: (page: number) => void;
}

export default function Pagination({ page, pages, onChange }: Props) {
    if (pages <= 1) return null;

    // Window of page numbers around the current page.
    const start = Math.max(1, Math.min(page - 2, pages - 4));
    const end = Math.min(pages, Math.max(page + 2, 5));
    const numbers: number[] = [];
    for (let n = start; n <= end; n += 1) numbers.push(n);

    return (
        <nav className="pagination" aria-label="Product pages">
            <button
                type="button"
                className="pagination__button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
            >
                <IconChevronLeft size={16} />
            </button>

            {numbers.map((n) => (
                <button
                    key={n}
                    type="button"
                    className={`pagination__button${n === page ? ' pagination__button--current' : ''}`}
                    aria-label={`Page ${n}`}
                    aria-current={n === page ? 'page' : undefined}
                    onClick={() => onChange(n)}
                >
                    {n}
                </button>
            ))}

            <button
                type="button"
                className="pagination__button"
                aria-label="Next page"
                disabled={page >= pages}
                onClick={() => onChange(page + 1)}
            >
                <IconChevronRight size={16} />
            </button>
        </nav>
    );
}

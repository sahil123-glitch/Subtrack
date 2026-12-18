import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, STATUSES, SORT_LABELS } from '../utils/constants';

const SEARCH_DELAY_MS = 300;

/**
 * Search box + status/category/sort dropdowns. The search is debounced, so the API
 * is called once the user pauses typing, not on every keystroke.
 */
export default function SubscriptionFilters({ filters, onChange }) {
  const [search, setSearch] = useState(filters.q);
  // The last search we sent up. Lets us tell our own update coming back through the URL
  // apart from an outside change, so a late URL update can't wipe what the user is typing.
  const lastSent = useRef(filters.q);

  // Outside change (e.g. "Clear filters", back button): show it in the box.
  useEffect(() => {
    if (filters.q !== lastSent.current) {
      lastSent.current = filters.q;
      setSearch(filters.q);
    }
  }, [filters.q]);

  useEffect(() => {
    if (search === lastSent.current) return undefined;
    const timer = setTimeout(() => {
      lastSent.current = search;
      onChange({ q: search });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, onChange]);

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label htmlFor="search" className="sr-only">
          Search
        </label>
        <input
          id="search"
          type="search"
          className="input"
          placeholder="Search name, provider, owner..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <Select id="status" label="Status" value={filters.status} onChange={(status) => onChange({ status })}>
        <option value="">All statuses</option>
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {status[0].toUpperCase() + status.slice(1)}
          </option>
        ))}
      </Select>
      <Select id="category" label="Category" value={filters.category} onChange={(category) => onChange({ category })}>
        <option value="">All categories</option>
        {CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </Select>
      <Select id="sort" label="Sort by" value={filters.sort} onChange={(sort) => onChange({ sort })}>
        {Object.entries(SORT_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
    </div>
  );
}

function Select({ id, label, value, onChange, children }) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select id={id} className="input" value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </div>
  );
}

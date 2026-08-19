import { useState } from 'react';

/**
 * SearchBox
 *
 * Free-text place search backed by OpenStreetMap's Nominatim API
 * (no API key). Search only fires when the user submits — not on
 * every keystroke — to stay well within Nominatim's usage policy
 * (nominatim.org/release-docs/latest/api/Search/#usage-policy).
 */
export default function SearchBox({ onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function runSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        q
      )}&limit=5&addressdetails=0`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Search request failed');
      const data = await res.json();
      setResults(data);
      if (data.length === 0) setError('No matching places found.');
    } catch (err) {
      console.error(err);
      setError('Could not reach the search service. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  function pick(result) {
    onSelect({
      latitude: parseFloat(result.lat),
      longitude: parseFloat(result.lon),
      label: result.display_name,
    });
    setResults([]);
    setQuery(result.display_name);
  }

  return (
    <div className="search-box">
      <form className="search-box__input-row" onSubmit={runSearch}>
        <input
          type="text"
          placeholder="Search a place or address…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search location"
        />
        <button type="submit" disabled={loading}>
          {loading ? '…' : 'Search'}
        </button>
      </form>

      {(results.length > 0 || error) && (
        <div className="search-box__results">
          {error && <div className="search-box__result" style={{ color: 'var(--high)', cursor: 'default' }}>{error}</div>}
          {results.map((r) => (
            <div key={r.place_id} className="search-box__result" onClick={() => pick(r)}>
              {r.display_name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

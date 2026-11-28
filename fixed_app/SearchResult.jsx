// V5 FIXED: React escapes {q}, so markup is displayed as text.
export function SearchResult({ q }) {
  return (
    <p>
      Results for: <span id="search-reflection">{q}</span>
    </p>
  );
}

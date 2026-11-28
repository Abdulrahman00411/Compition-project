// V5 VULNERABLE: untrusted input is written into the HTML response without escaping.
export function SearchResult({ q }) {
  return (
    <p>
      Results for: <span id="search-reflection" dangerouslySetInnerHTML={{ __html: q }} />
    </p>
  );
}

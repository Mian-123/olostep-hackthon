/** Renders a source URL as a labelled link, or "No source" if null. */
export default function SourceLink({ url, title }) {
  if (!url) return <span className="source-link">No source available</span>;
  return (
    <span className="source-link">
      Source: <a href={url} target="_blank" rel="noopener noreferrer">{title || url}</a>
    </span>
  );
}

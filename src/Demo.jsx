const CDN = "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/";
const hide = e => { e.currentTarget.style.display = "none"; };

// Two-frame animated demo (start and end position) from free-exercise-db.
export default function Demo({ ex, big }) {
  if (!ex || !ex.c) return null;
  const url = n => `${CDN}${encodeURIComponent(ex.key)}/${n}.jpg`;
  return (
    <span className={"demo" + (big ? " big" : "")}>
      <img loading="lazy" src={url(0)} alt="" onError={hide} />
      {ex.c > 1 && <img loading="lazy" className="b" src={url(1)} alt="" onError={hide} />}
    </span>
  );
}

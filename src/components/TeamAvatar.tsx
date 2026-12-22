export function TeamAvatar({
  initials,
  name,
  photoSrc,
  className = "monogram",
  objectPosition = "center top",
}: {
  initials: string;
  name: string;
  photoSrc?: string;
  className?: string;
  objectPosition?: string;
}) {
  return (
    <div className={className}>
      {photoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoSrc} alt={`${name} portrait`} style={{ objectPosition }} />
      ) : (
        <span aria-label={`${name} monogram`}>{initials}</span>
      )}
    </div>
  );
}

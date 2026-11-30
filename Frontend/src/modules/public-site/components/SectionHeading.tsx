export default function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return <div className="public-section-heading">
    <p className="public-eyebrow">{eyebrow}</p>
    <h2>{title}</h2>
    {description && <p className="public-lead">{description}</p>}
  </div>;
}

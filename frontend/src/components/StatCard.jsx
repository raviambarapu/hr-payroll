export default function StatCard({ label, value, note, icon: Icon }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top"><span>{label}</span>{Icon && <Icon size={19} />}</div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

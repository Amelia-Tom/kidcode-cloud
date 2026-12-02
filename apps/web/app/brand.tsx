import { Terminal } from 'lucide-react';

export function Brand() {
  return (
    <div className="brand">
      <span>
        <Terminal size={24} strokeWidth={2.3} />
      </span>
      <div>
        <strong>童码云</strong>
        <small>KidCode Cloud</small>
      </div>
    </div>
  );
}

export function Hero({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="hero">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </section>
  );
}

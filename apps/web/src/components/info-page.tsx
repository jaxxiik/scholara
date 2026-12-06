import { PublicHeader, PublicFooter } from './public-shell';
export function InfoPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <PublicHeader />
      <main id="main-content" className="container information-page">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="information-intro">{intro}</p>
        <div className="information-content">{children}</div>
      </main>
      <PublicFooter />
    </>
  );
}

function PageLayout({ title, children }) {
  return (
    <section>
      <h1 className="text-xl font-semibold mb-4">{title}</h1>
      {children}
    </section>
  );
}

export default PageLayout;

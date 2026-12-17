interface ExploreLayoutProps {
  children: React.ReactNode;
}

const ExploreLayout = ({ children }: ExploreLayoutProps) => (
  <main className="flex flex-1 flex-col">
    <div className="group/sidebar-wrapper grid-border-color container flex min-h-min w-full flex-1 items-start border-x px-0 [--sidebar-width:19.5rem] [--top-spacing:0] has-data-[variant=inset]:bg-sidebar lg:grid lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] lg:[--top-spacing:calc(var(--spacing)*4)]">
      {children}
    </div>
  </main>
);

export default ExploreLayout;

interface SectionHeaderProps {
  label: string;
  subtitle: string;
}

export const SectionHeader = ({ label, subtitle }: SectionHeaderProps) => (
  <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-xs uppercase tracking-[0.12em]">
    <span className="rounded-full bg-foreground/5 px-2 py-1 font-lxgw-wenkai font-semibold text-foreground">
      {label}
    </span>
    <span className="font-lxgw-wenkai">{subtitle}</span>
  </div>
);

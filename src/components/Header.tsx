import ThemeToggle from "./ThemeToggle";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 glass-card border-b px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-extrabold gradient-text tracking-tight">XTMEDIA</h1>
        <span className="text-[10px] text-muted-foreground mt-1">CREATED BY:MOHAMMADAMINZAHERI</span>
      </div>
      <ThemeToggle />
    </header>
  );
}

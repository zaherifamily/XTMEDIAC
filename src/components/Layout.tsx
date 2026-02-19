import { ReactNode } from "react";
import Header from "./Header";
import BottomNav from "./BottomNav";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 pb-20 overflow-auto">{children}</main>
      <BottomNav />
    </div>
  );
}

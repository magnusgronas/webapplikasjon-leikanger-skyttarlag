import Link from "next/link";

export default function Sidebar() {
  return (
    <aside className="w-64 flex flex-col p-6 space-y-6 bg-nav h-full">
      <div className="text-2xl font-title">Leikanger Skytterlag</div>
      <nav className="flex flex-col gap-y-1">
        <Link href={"/"}>Home</Link>
        <Link href={"/dugnad"}>Dugnad</Link>
      </nav>
    </aside>
  );
}

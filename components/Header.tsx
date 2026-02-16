import "@/app/styles/globals.css"

export default function Header() {
  return (
    <header className="h-16 flex items-center justify-between px-8 bg-neutral-900">
      <div className="flex items-center gap-4">
        <div className="text-sm">Ting og tang</div>
      </div>
      <div className="flex items-center gap-4">
        <button className="text-sm bg-neutral-700 px-3 py-1 rounded-md hover:bg-neutral-300 hover:text-background cursor-pointer">Login</button>
      </div>
    </header>
  );
}

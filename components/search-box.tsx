export function SearchBox({ defaultValue = "", autoFocus = false }: { defaultValue?: string; autoFocus?: boolean }) {
  return (
    <form action="/search" role="search" className="flex gap-2">
      <label htmlFor="q" className="sr-only">Search dishes and recipes</label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        placeholder="Search dishes, recipes, ingredients…"
        className="input flex-1"
        maxLength={100}
      />
      <button className="btn">Search</button>
    </form>
  );
}

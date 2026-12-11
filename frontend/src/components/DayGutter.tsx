/** The date column of the listing, printed only when the day changes. */

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export function DayGutter({ iso, previousIso }: { iso: string; previousIso?: string }) {
  const date = new Date(iso);
  if (previousIso && sameDay(date, new Date(previousIso))) return <div className="hidden sm:block" />;
  return (
    <div className="flex items-baseline gap-2 sm:block sm:pt-4 sm:text-right">
      <p className="text-3xl leading-none font-extrabold [font-stretch:62%] sm:text-6xl">{date.getDate()}</p>
      <p className="font-semibold sm:mt-1">{date.toLocaleDateString("en-IN", { month: "short" })}</p>
      <p className="text-sm text-ink-soft">{date.toLocaleDateString("en-IN", { weekday: "long" })}</p>
    </div>
  );
}

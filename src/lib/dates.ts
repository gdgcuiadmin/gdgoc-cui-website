// Event dates are stored as plain YYYY-MM-DD days, so format them in UTC to avoid shifting a day.
export function formatEventDate(isoDate: string) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(date);
  return {
    day: part({ day: "2-digit" }),
    month: part({ month: "short" }),
    year: part({ year: "numeric" }),
    weekday: part({ weekday: "short" }),
  };
}

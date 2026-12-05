import { formatEventDate } from "@/lib/dates";

export const formatDay = (isoDate: string) => {
  const { day, month, year } = formatEventDate(isoDate);
  return `${day} ${month} ${year}`;
};

export const formatDateTime = (date: Date | string) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(new Date(date));

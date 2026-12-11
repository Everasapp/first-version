const IT_DATE = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export function formatItalianDate(date = new Date()) {
  const value = IT_DATE.format(date);
  return value.charAt(0).toUpperCase() + value.slice(1);
}

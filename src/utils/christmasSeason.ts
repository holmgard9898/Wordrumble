/**
 * Julsäsong: 1 december till och med 1 januari.
 * Snö och julbakgrund styrs av den här, så de försvinner
 * av sig själva efter nyår och kommer tillbaka nästa december.
 */
export function isChristmasSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 0 = januari, 11 = december
  const day = date.getDate();
  return month === 11 || (month === 0 && day === 1);
}

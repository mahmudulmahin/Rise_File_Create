export const getDynamicFilename = (): string => {
  // 1) Normalize current time to UTC milliseconds
  const now = new Date();
  const utcMillis = now.getTime() + now.getTimezoneOffset() * 60000;

  // 2) Shift UTC to GMT+6 (Asia/Dhaka)
  const dhakaMillis = utcMillis + 6 * 60 * 60_000;
  const dhaka = new Date(dhakaMillis);

  // 3) Determine hour and minute in Dhaka
  const hour = dhaka.getHours();
  const minute = dhaka.getMinutes().toString().padStart(2, '0');

  // 4) Pick the appropriate time slot
  let timeSlot: string;
  if (hour < 12) {
    timeSlot = 'morning';
  } else if (hour < 15) {
    timeSlot = 'noon';
  } else if (hour < 17) {
    timeSlot = 'afternoon';
  } else if (hour < 19) {
    timeSlot = 'evening';
  } else {
    timeSlot = 'night';
  }

  // 5) Format day, month, and year
  const day = dhaka.getDate().toString().padStart(2, '0');
  const month = dhaka.toLocaleString('en-US', { month: 'long', timeZone: 'Asia/Dhaka' });
  const year = dhaka.getFullYear();

  // 6) Convert hour to 12-hour format with am/pm and build time string
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? 'am' : 'pm';
  const timeStr = `${hour12}:${minute}${ampm}`;

  // 7) Construct filename: date, slot, and time
  return `${day} ${month} ${year} ${timeSlot} at ${timeStr}.csv`;
};

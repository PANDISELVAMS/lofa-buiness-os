// Counts actual working days in a month, excluding Sundays - used consistently
// by both admin-marked and employee self-marked attendance summaries.
export const getWorkingDaysInMonth = (year, month) => {
  const totalDays = new Date(year, month, 0).getDate();
  let workingDays = 0;
  for (let d = 1; d <= totalDays; d++) {
    const day = new Date(year, month - 1, d).getDay(); // 0 = Sunday
    if (day !== 0) workingDays++;
  }
  return { totalDays, workingDays };
};

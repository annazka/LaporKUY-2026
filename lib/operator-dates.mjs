import {jakartaDate} from './rules.mjs';
export function operatorTargetMin(action, startDate, reportStart, now = new Date()) {
 const today = jakartaDate(now);
 const start = action === 'verify' ? startDate : reportStart;
 return start && start > today ? start : today;
}
function validDate(value) {
 return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}
export function operatorDateError(action, startDate, targetDate, reportStart, now = new Date()) {
 if (!['verify','reschedule'].includes(action)) return '';
 if (action === 'verify' && !validDate(startDate)) return 'Enter a valid start date.';
 if (!validDate(targetDate)) return 'Enter a valid target date.';
 if (targetDate < jakartaDate(now)) return 'The target date must be today or later (Jakarta time).';
 const start = action === 'verify' ? startDate : reportStart;
 if (start && targetDate < start) return 'The target date must be on or after the repair start date.';
 return '';
}

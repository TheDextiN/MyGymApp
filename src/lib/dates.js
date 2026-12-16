// The current week, Monday first. Day indexes 0–6 match data.plan.
import { dateKey } from "../../shared/workout.js";

export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const now = new Date();
export const todayIndex = (now.getDay() + 6) % 7;

const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayIndex);
export const dateOfWeekday = i => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
export const keyOfWeekday = i => dateKey(dateOfWeekday(i));

export { dateKey, parseDateKey } from "../../shared/workout.js";

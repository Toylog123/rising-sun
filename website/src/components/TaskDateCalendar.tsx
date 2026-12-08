import { DayPicker } from "react-day-picker";
import { zhCN } from "react-day-picker/locale";
import "react-day-picker/style.css";
import "./TaskDatePicker.css";

interface TaskDateCalendarProps {
  selected?: Date;
  today: Date;
  onSelect: (date: Date) => void;
}

export default function TaskDateCalendar({ selected, today, onSelect }: TaskDateCalendarProps) {
  return (
    <DayPicker
      mode="single"
      required
      locale={zhCN}
      weekStartsOn={1}
      navLayout="around"
      showOutsideDays
      today={today}
      defaultMonth={selected ?? today}
      selected={selected}
      onSelect={(day) => day && onSelect(day)}
      autoFocus
      className="task-date-calendar"
    />
  );
}

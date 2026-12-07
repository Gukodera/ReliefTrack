"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import type { OperationOption } from "../lib/records";
import { calendarDate, shiftDay, utcDateKey } from "../lib/calendar";

const monthFormat = new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "full", timeZone: "UTC" });
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function OperationCalendar({ today, operations }: { today: string; operations: OperationOption[] }) {
  const [selected, setSelected] = useState(today);
  const month = calendarDate(selected.slice(0, 7) + "-01");
  const daysInMonth = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = month.getUTCDay();
  const operationsByDay = new Map<string, OperationOption[]>();
  for (const operation of operations) {
    const day = operation.operation_date;
    operationsByDay.set(day, [...(operationsByDay.get(day) ?? []), operation]);
  }
  const agenda = operationsByDay.get(selected) ?? [];

  function moveMonth(amount: number) {
    const next = new Date(month);
    next.setUTCMonth(month.getUTCMonth() + amount);
    const firstDay = utcDateKey(next);
    const todayInMonth = today.slice(0, 7) === firstDay.slice(0, 7);
    const scheduled = operations.find(operation => operation.operation_date.startsWith(firstDay.slice(0, 7)));
    setSelected(todayInMonth ? today : scheduled?.operation_date ?? firstDay);
  }

  return <section className="dashboard-card calendar-card" aria-labelledby="calendar-title">
    <div className="dashboard-card-heading"><div><h2 id="calendar-title">Operations calendar</h2><p>Distribution schedule</p></div><span className="metric-icon tone-blue"><CalendarDays size={19} aria-hidden /></span></div>
    <div className="calendar-heading">
      <strong aria-live="polite">{monthFormat.format(month)}</strong>
      <div className="calendar-controls">
        <button type="button" className="quiet-button" onClick={() => setSelected(today)}>Today</button>
        <button type="button" className="quiet-button" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={16} /></button>
        <button type="button" className="quiet-button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={16} /></button>
      </div>
    </div>
    <div className="calendar-grid">
      {weekdays.map(day => <span className="calendar-weekday" key={day}>{day}</span>)}
      {Array.from({ length: offset }, (_, index) => <span key={"blank-" + index} />)}
      {Array.from({ length: daysInMonth }, (_, index) => {
        const day = shiftDay(utcDateKey(month), index);
        const count = operationsByDay.get(day)?.length ?? 0;
        return <button key={day} type="button" className={"calendar-day" + (count ? " has-operations" : "")}
          aria-current={day === today ? "date" : undefined} aria-pressed={day === selected}
          aria-label={dayFormat.format(calendarDate(day)) + (count ? ", " + count + (count === 1 ? " operation" : " operations") : "")}
          onClick={() => setSelected(day)}>{index + 1}</button>;
      })}
    </div>
    <div className="calendar-agenda" aria-live="polite">
      <strong>{dayFormat.format(calendarDate(selected))}</strong>
      {agenda.length ? <ul>{agenda.map(operation => <li key={operation.id}>{operation.name}</li>)}</ul> : <p>No operations scheduled for this day.</p>}
    </div>
  </section>;
}

import type { ReactNode } from 'react';
import type { Feedback } from './actions';

export const number = (value: number) => new Intl.NumberFormat("en-PH").format(value);
export const date = (value: string) => new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric"
}).format(new Date(value));

export function Table({ columns, rows, empty }: { columns: string[]; rows: ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return <div className="scroll-table"><table>
    <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
    <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function FeedbackMessage({ feedback }: { feedback: Feedback }) {
  return feedback && <p role={feedback.kind === "error" ? "alert" : "status"} className={`notice ${feedback.kind}`}>{feedback.message}</p>;
}


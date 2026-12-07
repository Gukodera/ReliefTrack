import { PackageOpen } from "lucide-react";
import { formatDate, type OperationOption } from "../lib/records";
import type { OperationStock } from "../lib/dashboard";

const number = new Intl.NumberFormat("en-PH");

export function DashboardInventory({ operations, stock, current }: {
  operations: OperationOption[];
  stock: Map<string, OperationStock> | null;
  current?: OperationOption;
}) {
  const currentStock = current && stock?.get(current.id);
  const received = currentStock?.packs_received ?? 0;
  const distributed = currentStock?.distributed ?? 0;
  const progress = received ? Math.round(distributed / received * 100) : 0;

  return <section className="dashboard-card inventory-card" id="pack-inventory" aria-labelledby="inventory-title">
    <div className="dashboard-card-heading">
      <div><h2 id="inventory-title">Pack Inventory</h2><p>Shared stock across all puroks</p></div>
      <span className="metric-icon tone-gold"><PackageOpen size={19} aria-hidden /></span>
    </div>
    {!operations.length ? <p className="dashboard-empty">No operations yet — ask an Admin to create one.</p> : <>
      {!stock && <p className="notice error" role="alert">Pack totals could not be loaded. The Phase 4 database setup may still be pending.</p>}
      {current && <div className="operation-progress">
        <p>Current operation</p>
        <strong>{current.name}</strong>
        {currentStock && <>
          <div><span>{number.format(distributed)} of {number.format(received)} packs distributed</span><b>{progress}%</b></div>
          <progress aria-label="Current operation pack distribution" value={distributed} max={received || 1} />
        </>}
      </div>}
      <table className="dashboard-table stock-table">
        <caption className="visually-hidden">Operations and pack inventory</caption>
        <thead><tr><th scope="col">Operation</th><th scope="col">Received</th><th scope="col">Distributed</th><th scope="col">Remaining</th></tr></thead>
        <tbody>{operations.map(operation => {
          const totals = stock?.get(operation.id);
          return <tr key={operation.id}>
            <th scope="row">{operation.name}<time dateTime={operation.operation_date}>{formatDate(operation.operation_date)}</time></th>
            <td>{totals ? number.format(totals.packs_received) : "—"}</td>
            <td>{totals ? number.format(totals.distributed) : "—"}</td>
            <td><strong>{totals ? number.format(totals.packs_received - totals.distributed) : "—"}</strong></td>
          </tr>;
        })}</tbody>
      </table>
    </>}
  </section>;
}

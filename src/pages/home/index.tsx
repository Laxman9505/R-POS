import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/form-items";
import { MetricCard, PageHeading, PageLoader, Panel } from "../../components/ui";
import { loadAccountRequest } from "../../Redux/reducers/authenticationReducer";
import { useAppDispatch, useAppSelector } from "../../Redux/hooks";

const SALES = [
  { day: "Mon", height: "46%" },
  { day: "Tue", height: "62%" },
  { day: "Wed", height: "54%" },
  { day: "Thu", height: "71%" },
  { day: "Fri", height: "88%" },
  { day: "Sat", height: "100%" },
  { day: "Sun", height: "67%" },
];

const ATTENTION = [
  { title: "Below minimum stock", detail: "Six products need a reorder", count: "6" },
  { title: "Online orders waiting", detail: "Ready for the store to accept", count: "2" },
  { title: "Transfer to receive", detail: "Warehouse sent this morning", count: "1" },
];

const ORDERS = [
  ["10482", "2:14 pm", "In store", "$86.40", "Paid"],
  ["10481", "1:52 pm", "Online", "$142.00", "Paid"],
  ["10479", "1:06 pm", "In store", "$28.50", "Refund"],
  ["10476", "12:18 pm", "Online", "$64.90", "Open"],
];

function statusClass(value: string) {
  const name = value.toLowerCase();
  if (name === "refund" || name === "out") return "pill pill-bad";
  if (name === "open" || name === "low" || name === "new") return "pill pill-warn";
  return "pill";
}

const CHANNELS = [
  { name: "In store", share: "72%" },
  { name: "Online", share: "21%" },
  { name: "Other", share: "7%" },
];

export default function Home() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const account = useAppSelector((state) => state.authenticationReducer.account);
  const accountLoading = useAppSelector((state) => state.authenticationReducer.accountLoading);
  useEffect(() => {
    dispatch(loadAccountRequest());
  }, [dispatch]);

  if (accountLoading && !account) {
    return <PageLoader label="Opening your workspace" />;
  }

  return (
    <>
      <PageHeading title="Business overview" />
      <section className="metric-grid">
        <MetricCard label="Net sales" value="$18,640" detail="Up 6.8% on last week" />
        <MetricCard label="Orders" value="142" detail="118 in store · 24 online" />
        <MetricCard label="Average sale" value="$131.27" detail="Up $4.10" />
        <MetricCard label="Gross margin" value="38.4%" detail="Steady this week" />
      </section>
      <div className="dash-grid">
        <Panel title="Sales this week" note="Compared with a steady week at this location">
          <div className="bars" aria-hidden="true">
            {SALES.map((item) => (
              <span key={item.day}>
                <i style={{ height: item.height }} />
                <b>{item.day}</b>
              </span>
            ))}
          </div>
        </Panel>
        <Panel title="Needs attention" note="Open these from the matching menu">
          <div className="attention">
            {ATTENTION.map((item) => (
              <article key={item.title}>
                <div>
                  <b>{item.title}</b>
                  <small>{item.detail}</small>
                </div>
                <strong>{item.count}</strong>
              </article>
            ))}
          </div>
        </Panel>
      </div>
      <div className="dash-grid">
        <Panel
          title="Latest orders"
          note="The last tickets at this location"
          action={
            <Button variant="secondary" onClick={() => navigate("/sales")}>
              Open sales
            </Button>
          }
        >
          <table className="record-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Time</th>
                <th>Channel</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {ORDERS.map((row) => (
                <tr key={row[0]}>
                  {row.slice(0, 4).map((cell) => (
                    <td key={cell}>{cell}</td>
                  ))}
                  <td>
                    <span className={statusClass(row[4])}>{row[4]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Where sales came from" note="Share of today's net sales">
          <div className="split">
            {CHANNELS.map((item) => (
              <div key={item.name}>
                <span>{item.name}</span>
                <i>
                  <span style={{ width: item.share }} />
                </i>
                <b>{item.share}</b>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}

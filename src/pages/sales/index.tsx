import { RecordPage } from "../workspace/RecordPage";

export default function Sales() {
  return (
    <RecordPage
      title="Sales"
      columns={["Ticket", "Time", "Channel", "Total", "Status"]}
      rows={[
        ["10482", "2:14 pm", "In store", "$86.40", "Paid"],
        ["10481", "1:52 pm", "Online", "$142.00", "Paid"],
        ["10479", "1:06 pm", "In store", "$28.50", "Refund"],
        ["10476", "12:18 pm", "Online", "$64.90", "Open"],
        ["10470", "11:02 am", "In store", "$210.00", "Paid"],
      ]}
    />
  );
}

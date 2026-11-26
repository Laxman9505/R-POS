import { RecordPage } from "../workspace/RecordPage";

export default function Reports() {
  return (
    <RecordPage
      title="Reports"
      columns={["Report", "Period", "Location", "Updated", "Status"]}
      rows={[
        ["Daily sales", "Today", "Primary", "2:20 pm", "Ready"],
        ["Stock on hand", "Today", "All locations", "6:00 am", "Ready"],
        ["Tender summary", "This week", "Primary", "Yesterday", "Ready"],
      ]}
    />
  );
}

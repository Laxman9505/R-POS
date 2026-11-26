import { Link } from "react-router-dom";
import PageLayout from "../../Layouts/PageLayout";

function PageNotFound() {
  return (
    <PageLayout title="Page not found">
      <Link to="/">Back to home</Link>
    </PageLayout>
  );
}

export default PageNotFound;

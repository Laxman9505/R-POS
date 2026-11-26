import { Outlet } from "react-router-dom";
import { AppShell } from "../components/shell/AppShell";

function Layout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export default Layout;

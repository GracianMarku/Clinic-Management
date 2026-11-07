import { NavLink } from "react-router-dom";
import { sidebarItems } from "./sidebarItems";

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <h2>Clinic Management</h2>

      <nav>
        {sidebarItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              isActive ? "sidebar-link active" : "sidebar-link"
            }>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
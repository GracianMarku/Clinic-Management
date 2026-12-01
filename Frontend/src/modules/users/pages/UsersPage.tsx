import type { Role } from "@/modules/auth/permissions";
import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useState } from "react";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import UserFilters from "../components/UserFilters";
import UsersTable from "../components/UsersTable";
import { useUsers } from "../hooks/useUsers";
import CreateUserPopup from "../popups/CreateUserPopup";
import DeleteUserPopup from "../popups/DeleteUserPopup";
import EditUserPopup from "../popups/EditUserPopup";
import type { User } from "../sdk/usersTypes";

export default function UsersPage() {
  const can = usePermissions();
  const { t } = useTranslation("users");
  const usersQuery = useUsers();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
  const [popup, setPopup] = useState<{ kind: "edit" | "delete"; user: User } | null>(null);
  const [notice, setNotice] = useState<"success.updated" | "success.deleted" | null>(null);
  const query = search.trim().toLowerCase();
  const users = usersQuery.data?.filter((user) =>
    (!role || user.roles.includes(role)) &&
    (!query || user.fullName.toLowerCase().includes(query) || user.email.toLowerCase().includes(query)),
  ) ?? [];

  function clearFilters() {
    setSearch("");
    setRole("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("subtitle")}</p>
        </div>
        {can("users.create") && <Button size="lg" onClick={() => { setNotice(null); setIsCreateUserOpen(true); }}>
          <Plus aria-hidden="true" />
          {t("actions.add")}
        </Button>}
      </div>

      {notice && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800">{t(notice)}</p>}
      <section aria-label={t("table.label")} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <UserFilters search={search} role={role} onSearch={setSearch} onRole={setRole} onClear={clearFilters} />
        {usersQuery.isPending && <p role="status" className="p-6 text-sm text-slate-500">{t("loading")}</p>}
        {usersQuery.isError && (
          <div className="space-y-3 p-6">
            <p role="alert" className="text-sm text-destructive">{t("errors.load")}</p>
            <Button variant="outline" disabled={usersQuery.isFetching} onClick={() => void usersQuery.refetch()}>
              {t("actions.retry")}
            </Button>
          </div>
        )}
        {usersQuery.data && (
          <UsersTable
            users={users}
            filtered={!!(usersQuery.data.length && (query || role))}
            onClear={clearFilters}
            onEdit={(user) => { setNotice(null); setPopup({ kind: "edit", user }); }}
            onDelete={(user) => { setNotice(null); setPopup({ kind: "delete", user }); }}
          />
        )}
      </section>

      <CreateUserPopup open={isCreateUserOpen} onClose={() => setIsCreateUserOpen(false)} />
      {popup?.kind === "edit" && (
        <EditUserPopup
          key={popup.user.id}
          user={popup.user}
          onClose={() => setPopup(null)}
          onSaved={() => { setPopup(null); setNotice("success.updated"); }}
        />
      )}
      {popup?.kind === "delete" && (
        <DeleteUserPopup
          key={popup.user.id}
          user={popup.user}
          onClose={() => setPopup(null)}
          onDeleted={() => { setPopup(null); setNotice("success.deleted"); }}
        />
      )}
    </div>
  );
}

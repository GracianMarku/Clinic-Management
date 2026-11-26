import { Pencil, SearchX, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { UserRole, type User } from "../sdk/usersTypes";

const columns = ["fullName", "email", "role", "actions"] as const;
const roleStyles = new Map<string, string>([
  [UserRole.Admin, "border-amber-100 bg-amber-50 text-amber-800"],
  [UserRole.Doctor, "border-teal-100 bg-teal-50 text-teal-800"],
  [UserRole.Receptionist, "border-blue-100 bg-blue-50 text-blue-800"],
]);
const defaultRoleStyle = "border-slate-200 bg-slate-100 text-slate-700";

interface Props {
  users: User[];
  filtered: boolean;
  onClear: () => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}

export default function UsersTable({ users, filtered, onClear, onEdit, onDelete }: Props) {
  const { t } = useTranslation("users");

  if (!users.length) {
    return (
      <div className="px-5 py-16 text-center" role="status">
        <SearchX className="mx-auto size-10 text-slate-400" aria-hidden="true" />
        <h2 className="mt-4 font-semibold">{t(filtered ? "empty.noMatches" : "empty.noUsers")}</h2>
        {filtered && (
          <Button variant="outline" className="mt-5" onClick={onClear}>
            {t("filters.clear")}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={t("table.label")}
      tabIndex={0}
      className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
    >
      <table className="w-full min-w-[32rem] text-left text-sm">
        <caption className="sr-only">{t("table.caption")}</caption>
        <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-5 py-3 font-medium">
                {t(`fields.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {users.map((user) => (
            <tr key={user.id} className="hover:bg-slate-50/70">
              <th scope="row" className="px-5 py-4 font-medium text-slate-800">
                {user.fullName || t("notProvided")}
              </th>
              <td className="px-5 py-4 text-slate-600">{user.email || t("notProvided")}</td>
              <td className="px-5 py-4 text-slate-600">
                {user.roles.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {user.roles.map((role) => (
                      <span
                        key={role}
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${roleStyles.get(role) ?? defaultRoleStyle}`}
                      >
                        {t(`roles.${role}`, { defaultValue: role })}
                      </span>
                    ))}
                  </div>
                ) : t("table.noRole")}
              </td>
              <td className="px-5 py-4">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    onClick={() => onEdit(user)}
                    aria-label={t("actions.editFor", { name: user.fullName || user.email || user.id })}
                    title={t("edit.title")}
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    onClick={() => onDelete(user)}
                    aria-label={t("actions.deleteFor", { name: user.fullName || user.email || user.id })}
                    title={t("delete.title")}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

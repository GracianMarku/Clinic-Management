import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { UserRole } from "../sdk/usersTypes";

interface Props {
  search: string;
  role: UserRole | "";
  onSearch: (value: string) => void;
  onRole: (value: UserRole | "") => void;
  onClear: () => void;
}

export default function UserFilters({ search, role, onSearch, onRole, onClear }: Props) {
  const { t } = useTranslation("users");

  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-5">
      <div className="min-w-0 flex-1 basis-64">
        <label htmlFor="user-search" className="mb-2 block text-xs font-medium text-slate-600">
          {t("filters.search")}
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3 size-4 text-slate-400" aria-hidden="true" />
          <input
            id="user-search"
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={t("filters.placeholder")}
            className="h-10 w-full rounded-lg border border-input bg-white pr-3 pl-9 text-sm outline-none placeholder:text-slate-400 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
          />
        </div>
      </div>

      <div className="min-w-40">
        <label htmlFor="user-role-filter" className="mb-2 block text-xs font-medium text-slate-600">
          {t("fields.role")}
        </label>
        <select
          id="user-role-filter"
          value={role}
          onChange={(event) => onRole(event.target.value as UserRole | "")}
          className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="">{t("filters.allRoles")}</option>
          {Object.values(UserRole).map((value) => (
            <option key={value} value={value}>{t(`roles.${value}`)}</option>
          ))}
        </select>
      </div>

      {(search || role) && (
        <Button variant="ghost" className="h-10" onClick={onClear}>
          <X aria-hidden="true" />
          {t("filters.clear")}
        </Button>
      )}
    </div>
  );
}


import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Gender } from "../sdk/patientsTypes";

interface Props {
  search: string;
  gender: Gender | "";
  onSearch: (value: string) => void;
  onGender: (value: Gender | "") => void;
  onClear: () => void;
}

export default function PatientFilters({
  search,
  gender,
  onSearch,
  onGender,
  onClear,
}: Props) {
  const { t } = useTranslation("patients");

  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-5">
      {/* Search */}
      <div className="min-w-0 flex-1 basis-64">
        <label
          htmlFor="patient-search"
          className="mb-2 block text-xs font-medium text-slate-600"
        >
          {t("filters.search")}
        </label>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-3 left-3 size-4 text-slate-400"
            aria-hidden="true"
          />

          <input
            id="patient-search"
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t("filters.placeholder")}
            className="h-10 w-full rounded-lg border border-input bg-white pr-3 pl-9 text-sm outline-none placeholder:text-slate-400 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
          />
        </div>
      </div>

      {/* Gender Filter */}
      <div className="min-w-40">
        <label
          htmlFor="patient-gender"
          className="mb-2 block text-xs font-medium text-slate-600"
        >
          {t("fields.gender")}
        </label>

        <select
          id="patient-gender"
          value={gender}
          onChange={(e) => onGender(e.target.value as Gender | "")}
          className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
        >
          <option value="">
            {t("filters.allGenders")}
          </option>

          <option value={Gender.Female}>
            {t("gender.female")}
          </option>

          <option value={Gender.Male}>
            {t("gender.male")}
          </option>
        </select>
      </div>

      {/* Clear Filters */}
      {(search || gender) && (
        <Button
          variant="ghost"
          className="h-10"
          onClick={onClear}
        >
          <X aria-hidden="true" />
          {t("filters.clear")}
        </Button>
      )}
    </div>
  );
}

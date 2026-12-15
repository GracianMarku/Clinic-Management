import { usePermissions } from "@/modules/auth/hooks/usePermissions";

import { ArrowLeft, ArrowRight, Eye, Pencil, SearchX, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { Patient } from "../sdk/patientsTypes";

interface Props {
  patients: Patient[];
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onEdit: (patient: Patient) => void;
  onDelete: (patient: Patient) => void;
  onClear: () => void;
  filtered: boolean;
}

export default function PatientsTable({
  patients,
  total,
  page,
  pageSize,
  onPage,
  onEdit,
  onDelete,
  onClear,
  filtered,
}: Props) {
  const can = usePermissions();
  const { t, i18n } = useTranslation("patients");

  const dates = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  if (!total) {
    return (
      <div className="px-5 py-16 text-center" role="status">
        <SearchX
          className="mx-auto size-10 text-slate-400"
          aria-hidden="true"
        />

        <h2 className="mt-4 font-semibold">
          {t("empty.title")}
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          {t("empty.description")}
        </p>

        {filtered && (
          <Button
            variant="outline"
            className="mt-5"
            onClick={onClear}
          >
            {t("filters.clear")}
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      <div
        role="region"
        aria-label={t("table.label")}
        tabIndex={0}
        className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        <table className="w-full min-w-220 text-left text-sm">
          <caption className="sr-only">
            {t("table.caption")}
          </caption>

          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
            <tr>
              {[
                "name",
                "dateOfBirth",
                "gender",
                "phone",
                "address",
                "actions",
              ].map((field) => (
                <th
                  key={field}
                  scope="col"
                  className="px-5 py-3 font-medium"
                >
                  {t(`fields.${field}`)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {patients.map((patient) => (
              <tr
                key={patient.patientId}
                className="hover:bg-slate-50/70"
              >
                {/* Patient Name and ID */}
                <th
                  scope="row"
                  className="px-5 py-4 font-normal"
                >
                  <Link
                    to={`/patients/${patient.patientId}`}
                    className="font-medium text-slate-800 underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {patient.firstName} {patient.lastName}
                  </Link>

                  <p className="mt-1 text-xs text-slate-500">
                    {patient.patientId}
                  </p>
                </th>

                {/* Date of Birth */}
                <td className="px-5 py-4 whitespace-nowrap">
                  {patient.dateOfBirth ? (
                    <time dateTime={patient.dateOfBirth}>
                      {dates.format(new Date(`${patient.dateOfBirth.slice(0, 10)}T00:00:00Z`))}
                    </time>
                  ) : t("notProvided")}
                </td>

                {/* Gender */}
                <td className="px-5 py-4 text-slate-600">
                  {patient.gender ? t(`gender.${patient.gender.toLowerCase()}`) : t("notProvided")}
                </td>

                {/* Phone */}
                <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                  {patient.phone || t("notProvided")}
                </td>

                {/* Address */}
                <td className="px-5 py-4 text-slate-600">
                  {patient.address || t("notProvided")}
                </td>

                {/* Actions */}
                <td className="px-5 py-4">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      nativeButton={false}
                      render={
                        <Link
                          to={`/patients/${patient.patientId}`}
                        />
                      }
                      aria-label={t("actions.viewFor", {
                        name: `${patient.firstName} ${patient.lastName}`,
                      })}
                      title={t("actions.view")}
                    >
                      <Eye aria-hidden="true" />
                    </Button>

                    {can("patients.update") && <Button
                      variant="ghost"
                      size="icon-lg"
                      onClick={() => onEdit(patient)}
                      aria-label={t("actions.editFor", {
                        name: `${patient.firstName} ${patient.lastName}`,
                      })}
                      title={t("actions.edit")}
                    >
                      <Pencil aria-hidden="true" />
                    </Button>}
                    {can("patients.delete") && <Button variant="ghost" size="icon-lg" onClick={() => onDelete(patient)}
                      aria-label={t("actions.deleteFor", { name: `${patient.firstName} ${patient.lastName}` })}
                      title={t("actions.delete")}><Trash2 aria-hidden="true" /></Button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
        <p className="text-xs text-slate-500" role="status">
          {t("pagination.summary", {
            start: (page - 1) * pageSize + 1,
            end: Math.min(page * pageSize, total),
            total,
          })}
        </p>

        <nav
          aria-label={t("pagination.label")}
          className="flex items-center gap-3"
        >
          <Button
            variant="outline"
            size="icon-lg"
            disabled={page === 1}
            onClick={() => onPage(page - 1)}
            aria-label={t("pagination.previous")}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>

          <span className="text-xs text-slate-600">
            {t("pagination.page", {
              page,
              total: Math.ceil(total / pageSize),
            })}
          </span>

          <Button
            variant="outline"
            size="icon-lg"
            disabled={page * pageSize >= total}
            onClick={() => onPage(page + 1)}
            aria-label={t("pagination.next")}
          >
            <ArrowRight aria-hidden="true" />
          </Button>
        </nav>
      </div>
    </>
  );
}

import { useState } from "react";
import { Outlet } from "react-router-dom";
import { mockPatients } from "../data/mockPatients";
import { PatientsContext } from "../hooks/usePatients";
import { localDateString } from "../patientUtils";
import type { Patient, PatientFormValues } from "../types";

export default function PatientsProvider() {
  const [patients, setPatients] = useState<Patient[]>(() => structuredClone(mockPatients));

  function createPatient(values: PatientFormValues) {
    if (!values.gender) return;
    const patient: Patient = {
      ...values, gender: values.gender, id: `DEMO-${crypto.randomUUID().slice(0, 8)}`,
      registeredAt: localDateString(), allergies: [],
    };
    setPatients((current) => [patient, ...current]);
  }

  function updatePatient(id: string, values: PatientFormValues) {
    if (!values.gender) return;
    const gender = values.gender;
    setPatients((current) => current.map((patient) => patient.id === id ? { ...patient, ...values, gender } : patient));
  }

  return <PatientsContext.Provider value={{ patients, createPatient, updatePatient }}><Outlet /></PatientsContext.Provider>;
}

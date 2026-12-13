import { nextNumber } from '../../../utils/ids';
import { useState, useCallback, useMemo } from 'react';
import { LocalStorageAdapter } from '../../../services/adapters/localStorageAdapter';
import { Student, AdmissionStatus, Status } from '../../../types';

const newStudentId = (all: Student[]) => {
  const prefix = `ADV-${new Date().getFullYear()}-`;
  return prefix + nextNumber(all.map((s) => s.studentId), prefix);
};

export function useStudents() {
  const adapter = useMemo(() => new LocalStorageAdapter<Student>('advance_students'), []);
  const [students, setStudents] = useState<Student[]>(() => adapter.getAll());

  const refresh = useCallback(() => {
    setStudents(adapter.getAll());
  }, [adapter]);

  const getStudentById = useCallback((id: string) => {
    return adapter.getById(id);
  }, [adapter]);

  const enrollStudent = useCallback((studentData: Omit<Student, 'id' | 'studentId' | 'status' | 'admissionDate'>) => {
    const studentId = newStudentId(adapter.getAll());
    const newStudent: Student = {
      ...studentData,
      id: `stu_${crypto.randomUUID()}`,
      studentId,
      status: 'enrolled',
      admissionDate: new Date().toISOString(),
    };
    
    // We bypass Omit since we are building it directly
    adapter.seed([...adapter.getAll(), newStudent]);
    refresh();
    return newStudent;
  }, [adapter, refresh]);

  const createAdmissionApplication = useCallback((studentData: Omit<Student, 'id' | 'studentId' | 'status' | 'admissionDate'>) => {
    const studentId = `ADV-APP-${nextNumber(adapter.getAll().map((s) => s.studentId), 'ADV-APP-')}`;
    const newStudent: Student = {
      ...studentData,
      id: `stu_${crypto.randomUUID()}`,
      studentId,
      status: 'applied',
      admissionDate: new Date().toISOString(),
    };
    
    adapter.seed([...adapter.getAll(), newStudent]);
    refresh();
    return newStudent;
  }, [adapter, refresh]);

  const updateStudent = useCallback((id: string, updates: Partial<Student>) => {
    adapter.update(id, updates);
    refresh();
  }, [adapter, refresh]);

  const deleteStudent = useCallback((id: string) => {
    const success = adapter.delete(id);
    if (success) {
      refresh();
    }
    return success;
  }, [adapter, refresh]);

  const updateAdmissionStatus = useCallback((id: string, status: AdmissionStatus | Status) => {
    const student = adapter.getById(id);
    if (!student) return;

    const updates: Partial<Student> = { status };
    // If transitioning to enrolled, generate official studentId
    if (status === 'enrolled' && student.studentId.startsWith('ADV-APP')) {
      updates.studentId = newStudentId(adapter.getAll());
      updates.admissionDate = new Date().toISOString();
    }

    adapter.update(id, updates);
    refresh();
  }, [adapter, refresh]);

  return {
    students,
    refresh,
    getStudentById,
    enrollStudent,
    createAdmissionApplication,
    updateStudent,
    deleteStudent,
    updateAdmissionStatus,
  };
}

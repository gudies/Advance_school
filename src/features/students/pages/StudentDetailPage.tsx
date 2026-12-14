import { can } from '../../../constants/access';
import { useAuthStore } from '../../../stores/authStore';
import { feeDebts } from '../../../services/fees';
import { money } from '../../../types/finance';
import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStudents } from '../hooks/useStudents';
import { PageWrapper } from '../../../components/layout/PageWrapper';
import { Card, CardBody, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Tabs } from '../../../components/ui/Tabs';
import { LocalStorageAdapter } from '../../../services/adapters/localStorageAdapter';
import { Status, AttendanceRecord, Assessment, ExamResult } from '../../../types';
import { EditStudentModal } from '../components/EditStudentModal';
import { useConfirmationStore } from '../../../stores/confirmationStore';
import { 
  ArrowLeft, 
  User, 
  BookOpen, 
  Calendar, 
  Pencil, 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  UserX 
} from 'lucide-react';

export default function StudentDetailPage() {
  const viewer = useAuthStore((state) => state.user);
  const canOpenFinance = !!viewer && can(viewer, 'finance');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getStudentById, updateAdmissionStatus, updateStudent } = useStudents();
  const { askConfirm } = useConfirmationStore();
  
  const [student, setStudent] = useState(() => (id ? getStudentById(id) : null));
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('bio');

  const attendance = useMemo(() => new LocalStorageAdapter<AttendanceRecord>('advance_student_attendance')
    .getWhere((a) => a.studentId === id)
    .sort((a, b) => b.date.localeCompare(a.date)), [id]);

  const results = useMemo(() => {
    const assessments = new LocalStorageAdapter<Assessment>('advance_assessments').getAll();
    return new LocalStorageAdapter<ExamResult>('advance_exam_results')
      .getWhere((r) => r.studentId === id)
      .map((r) => ({ ...r, assessment: assessments.find((a) => a.id === r.assessmentId) }));
  }, [id]);

  if (!student) {
    return (
      <PageWrapper title="Student Details">
        <Card>
          <CardBody className="py-12 text-center text-slate-400">
            Student record not found.
            <div className="mt-4">
              <Button variant="outline" onClick={() => navigate('/students')}>
                <ArrowLeft className="h-4 w-4 mr-2" /> Back to Directory
              </Button>
            </div>
          </CardBody>
        </Card>
      </PageWrapper>
    );
  }

  const handleStatusChange = (newStatus: 'active' | 'suspended' | 'inactive') => {
    askConfirm({
      title: 'Update Student Status',
      message: `Are you sure you want to change the student status to "${newStatus}"?`,
      confirmLabel: 'Update Status',
      type: newStatus === 'suspended' ? 'danger' : 'warning',
      onConfirm: () => {
        updateAdmissionStatus(student.id, newStatus as Status);
        setStudent(getStudentById(student.id));
      }
    });
  };

  const tabs = [
    { id: 'bio', label: 'Bio Profile', icon: <User className="h-4 w-4" /> },
    { id: 'academics', label: 'Academics', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'attendance', label: 'Attendance', icon: <Calendar className="h-4 w-4" /> },
  ];

  const owed = feeDebts().get(student.id);

  return (
    <PageWrapper
      title={`${student.firstName} ${student.lastName}`}
      subtitle={`Profile registry of ${student.firstName} including contact credentials and school history.`}
      breadcrumbs={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Students', path: '/students' },
        { label: 'Profile' },
      ]}
      action={
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/students')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          {canOpenFinance && (
          <Button variant="outline" size="sm" onClick={() => navigate(`/finance?student=${student.id}`)}>
            Fee Records
          </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
            <Pencil className="h-4 w-4 mr-2" />
            Edit
          </Button>
          {student.status === 'active' || student.status === 'enrolled' ? (
            <Button variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50 border border-rose-200" onClick={() => handleStatusChange('suspended')}>
              <UserX className="h-4 w-4 mr-2" />
              Suspend Student
            </Button>
          ) : (
            <Button variant="primary" size="sm" className="bg-success-600 hover:bg-success-700 text-white shadow-success" onClick={() => handleStatusChange('active')}>
              Re-activate
            </Button>
          )}
        </div>
      }
    >
      {owed !== undefined && (
        <div role="alert" className="mb-6 p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 font-semibold">
          Fees owing: {money(owed)}
        </div>
      )}
      <div className="grid grid-3 gap-6">
        {/* Left Side: Summary Card */}
        <div className="min-w-0 md:col-span-1 space-y-6">
          <Card>
            <CardBody className="flex flex-col items-center text-center p-6 space-y-4">
              <div className="w-24 h-24 rounded-full bg-primary-100 text-primary-700 flex-center font-bold text-2xl select-none shadow-sm">
                {student.firstName[0]}{student.lastName[0]}
              </div>
              
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                  {student.firstName} {student.lastName}
                </h3>
                <p className="text-xs text-secondary font-light">{student.studentId}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge variant="primary">{student.classLevel}</Badge>
                <Badge variant={student.status === 'active' || student.status === 'enrolled' ? 'success' : 'neutral'} className="capitalize">
                  {student.status}
                </Badge>
              </div>

              <div className="w-full border-t border-slate-100 dark:border-slate-800 pt-4 text-left space-y-3">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="text-xs truncate font-medium">{student.address}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="text-xs font-light">Enrolled: {new Date(student.admissionDate).toLocaleDateString()}</span>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Guardian Quick Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Guardian Information</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="space-y-0.5">
                <p className="text-xs text-slate-400 font-light">Full Name:</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{student.guardian.name} ({student.guardian.relationship})</p>
              </div>

              <div className="space-y-0.5">
                <p className="text-xs text-slate-400 font-light">Primary Contacts:</p>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 mt-1">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="text-xs font-medium">{student.guardian.phone}</span>
                </div>
                {student.guardian.email && (
                  <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 mt-1">
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="text-xs font-medium truncate">{student.guardian.email}</span>
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Right Side: Tab Details Panel */}
        <div className="min-w-0 md:col-span-2 space-y-6">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

          {/* TAB 1: BIO */}
          {activeTab === 'bio' && (
            <Card>
              <CardBody className="space-y-6">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Detailed Bio</h4>
                  <div className="grid grid-2 gap-y-4 gap-x-6">
                    <div>
                      <p className="text-xs text-slate-400 font-light">First Name</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{student.firstName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-light">Last Name</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{student.lastName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-light">Gender</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{student.gender}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-light">Date of Birth</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {new Date(student.dateOfBirth).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Extended Info</h4>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-slate-400 font-light">Previous School</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{student.previousSchool || 'None Recorded'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-light">Medical Info</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{student.healthInfo || 'No health conditions reported'}</p>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {/* TAB 2: ACADEMICS */}
          {activeTab === 'academics' && (
            <Card>
              <CardBody className="space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400">Assessment Results</h4>
                {results.length === 0 && <p className="text-sm text-secondary">No results recorded yet.</p>}
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {results.map((r) => (
                    <div key={r.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{r.assessment?.subject ?? 'General'}</p>
                        <p className="text-xs text-secondary font-light">{r.assessment?.title ?? 'Assessment'}</p>
                      </div>
                      <Badge variant="primary">{r.score} / {r.assessment?.maxScore ?? 100}</Badge>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}

          {/* TAB 3: ATTENDANCE */}
          {activeTab === 'attendance' && (
            <Card>
              <CardBody className="space-y-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400">Attendance Log</h4>
                {attendance.length === 0 && <p className="text-sm text-secondary">No attendance recorded yet.</p>}
                {attendance.map((rec) => (
                  <div key={rec.id} className="flex items-center justify-between p-3 border border-slate-200 dark:border-slate-800 rounded-xl">
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{new Date(rec.date).toLocaleDateString('en-GB')}</p>
                      <p className="text-[10px] text-secondary font-light">{rec.notes}</p>
                    </div>
                    <Badge variant={rec.status === 'present' ? 'success' : rec.status === 'late' ? 'warning' : 'neutral'} className="capitalize">{rec.status}</Badge>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
      </div>
      {isEditing && (
        <EditStudentModal
          student={student}
          onClose={() => setIsEditing(false)}
          onSave={(updates) => {
            updateStudent(student.id, updates);
            setStudent(getStudentById(student.id));
            setIsEditing(false);
          }}
        />
      )}
    </PageWrapper>
  );
}

import { can } from '../../../constants/access';
import { isCurrent } from '../../../types/student';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../stores/authStore';
import { Card, CardHeader, CardTitle, CardBody } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Users, GraduationCap, Plus, FileText, CalendarCheck, ClipboardList, Sparkles } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, PieChart, Pie, Cell } from 'recharts';
import { LocalStorageAdapter } from '../../../services/adapters/localStorageAdapter';
import { ActivityLog } from '../../admin/hooks/useAdmin';
import { Student, Staff, CLASS_LEVELS } from '../../../types';

import { FeesAlert } from '../../finance/FeesAlert';

const COLORS = ['var(--color-primary-500)', 'var(--color-success-500)'];

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const students = useMemo(() => new LocalStorageAdapter<Student>('advance_students').getAll(), []);
  const staff = useMemo(() => new LocalStorageAdapter<Staff>('advance_staff').getAll(), []);
  const logs = useMemo(() => new LocalStorageAdapter<ActivityLog>('advance_activity_logs').getAll()
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 5), []);

  // Applicants and rejected applications are not pupils
  const onRoll = students.filter((s) => isCurrent(s.status));

  const classData = CLASS_LEVELS
    .map((level) => ({ name: level, students: onRoll.filter((s) => s.classLevel === level).length }))
    .filter((c) => c.students > 0);
  const genderData = [
    { name: 'Female', value: onRoll.filter((s) => s.gender === 'Female').length },
    { name: 'Male', value: onRoll.filter((s) => s.gender === 'Male').length },
  ];
  const applications = students.filter((s) => s.status === 'applied' || s.status === 'under_review').length;

  if (!user) return null;

  return (
      <div className="animate-fade-in-up space-y-8" style={{ animation: 'fadeInUp 0.5s ease forwards' }}>
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-primary-900 via-primary-800 to-indigo-900 text-white rounded-2xl shadow-xl overflow-hidden relative"
             style={{ 
               background: 'linear-gradient(135deg, var(--color-primary-900) 0%, var(--color-primary-800) 50%, var(--color-primary-900) 100%)',
               boxShadow: 'var(--shadow-lg)'
             }}>
          <div className="space-y-2 relative z-10">
            <h1 className="text-3xl font-extrabold font-heading tracking-tight flex items-center gap-2 text-white">
              Hello, {user.firstName} <Sparkles className="h-6 w-6 text-amber-400 animate-pulse" />
            </h1>
            <p className="text-white/85 font-light text-sm max-w-xl">
              Welcome back to Camied Behills International School Portal. Here is your overview of enrollment and school records.
            </p>
          </div>
          {user.role === 'super_admin' && (
            <div className="flex gap-3 relative z-10 shrink-0">
              <Button variant="outline" size="sm" className="bg-white/10 hover:bg-white/20 border-white/20 text-white hover:text-white" onClick={() => navigate('/admin/activity-log')}>
                View Audit Log
              </Button>
              <Button variant="primary" size="sm" className="bg-success-600 hover:bg-success-700 text-white shadow-success" onClick={() => navigate('/admin/settings')}>
                System Settings
              </Button>
            </div>
          )}
          {/* Subtle geometric overlay decoration */}
          <div className="absolute right-0 top-0 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        </div>

        {(user.role === 'super_admin' || user.role === 'admin') && can(user, 'finance') && <FeesAlert />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardBody className="flex items-center gap-4">
              <div className="p-3 bg-primary-100 dark:bg-primary-950/30 text-primary-600 dark:text-primary-400 rounded-xl shrink-0">
                <GraduationCap size={24} />
              </div>
              <div>
                <p className="text-xs text-secondary font-medium uppercase tracking-wider">Total Students</p>
                <h3 className="text-2xl font-bold font-heading">{onRoll.length}</h3>
                <p className="text-[10px] text-secondary font-light mt-0.5">On the school roll</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center gap-4">
              <div className="p-3 bg-success-100 dark:bg-success-950/30 text-success-600 dark:text-success-400 rounded-xl shrink-0">
                <Users size={24} />
              </div>
              <div>
                <p className="text-xs text-secondary font-medium uppercase tracking-wider">Total Staff</p>
                <h3 className="text-2xl font-bold font-heading">{staff.length}</h3>
                <p className="text-[10px] text-secondary font-light mt-0.5">Academic and auxiliary</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center gap-4">
              <div className="p-3 bg-warning-100 dark:bg-warning-950/30 text-warning-600 dark:text-warning-400 rounded-xl shrink-0">
                <CalendarCheck size={24} />
              </div>
              <div>
                <p className="text-xs text-secondary font-medium uppercase tracking-wider">Classes</p>
                <h3 className="text-2xl font-bold font-heading">{classData.length}</h3>
                <p className="text-[10px] text-secondary font-light mt-0.5">With students</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center gap-4">
              <div className="p-3 bg-danger-100 dark:bg-danger-950/30 text-danger-600 dark:text-danger-400 rounded-xl shrink-0">
                <ClipboardList size={24} />
              </div>
              <div>
                <p className="text-xs text-secondary font-medium uppercase tracking-wider">Applications</p>
                <h3 className="text-2xl font-bold font-heading">{applications}</h3>
                <p className="text-[10px] text-secondary font-light mt-0.5">Awaiting a decision</p>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="min-h-[22rem]">
            <CardHeader className="flex-between">
              <CardTitle>Students per Class</CardTitle>
              <Badge variant="primary">All Levels</Badge>
            </CardHeader>
            <CardBody className="h-64 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border-secondary)" />
                  <XAxis dataKey="name" stroke="var(--color-text-tertiary)" fontSize={11} tickLine={false} />
                  <YAxis allowDecimals={false} stroke="var(--color-text-tertiary)" fontSize={11} tickLine={false} />
                  <ChartTooltip />
                  <Bar dataKey="students" fill="var(--color-primary-600)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>

          <Card className="min-h-[22rem]">
            <CardHeader className="flex-between">
              <div>
                <CardTitle>Student Gender Distribution</CardTitle>
                <p className="text-xs text-secondary font-light mt-1">Breakdown of girls vs boys currently enrolled</p>
              </div>
              <Badge variant="success">All Levels</Badge>
            </CardHeader>
            <CardBody className="h-64 flex items-center justify-center pt-4">
              <div className="w-1/2 h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={genderData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {genderData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip 
                      contentStyle={{ 
                        backgroundColor: 'var(--color-surface-elevated)', 
                        borderColor: 'var(--color-border-primary)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text-primary)'
                      }} 
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-1/2 space-y-3 pl-4">
                {genderData.map((item, index) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{item.name}:</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{item.value}</span>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardBody className="grid grid-cols-2 gap-3">
              <Button variant="outline" size="sm" className="flex-col gap-2 p-4 h-auto text-center" onClick={() => navigate('/students/enroll')}>
                <Plus className="h-5 w-5 text-primary-600" />
                <span className="text-xs font-semibold">Enroll Student</span>
              </Button>
              <Button variant="outline" size="sm" className="flex-col gap-2 p-4 h-auto text-center" onClick={() => navigate('/staff/register')}>
                <Plus className="h-5 w-5 text-primary-600" />
                <span className="text-xs font-semibold">Register Staff</span>
              </Button>
              <Button variant="outline" size="sm" className="flex-col gap-2 p-4 h-auto text-center" onClick={() => navigate('/staff/attendance')}>
                <CalendarCheck className="h-5 w-5 text-primary-600" />
                <span className="text-xs font-semibold">Staff Attendance</span>
              </Button>
              <Button variant="outline" size="sm" className="flex-col gap-2 p-4 h-auto text-center" onClick={() => navigate('/academics/report-cards')}>
                <FileText className="h-5 w-5 text-primary-600" />
                <span className="text-xs font-semibold">Report Cards</span>
              </Button>
            </CardBody>
          </Card>

          {user.role === 'super_admin' && <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardBody className="p-0 divide-y divide-slate-100 dark:divide-slate-800">
              {logs.length === 0 && <p className="p-4 text-sm text-secondary">No activity recorded yet.</p>}
              {logs.map((log) => (
                <div key={log.id} className="flex justify-between gap-4 p-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{log.details}</p>
                    <p className="text-xs text-secondary font-light">{log.userName}</p>
                  </div>
                  <span className="text-[10px] text-tertiary shrink-0">{new Date(log.timestamp).toLocaleString('en-GB')}</span>
                </div>
              ))}
            </CardBody>
          </Card>}
        </div>
      </div>
  );
}

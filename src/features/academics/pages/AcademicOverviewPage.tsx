import { gradebook } from '../hooks/useAcademics';
import { SUBJECTS } from '../../../services/grades';
import { classOptions } from '../../../services/settings';
import { ClassLevel } from '../../../types/common';
import { PageWrapper } from '../../../components/layout/PageWrapper';
import { Card, CardHeader, CardTitle, CardBody } from '../../../components/ui/Card';
import { StatCard } from '../../../components/data-display/StatCard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BookOpen, GraduationCap, Award, Percent } from 'lucide-react';

const average = (list: number[]) => Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10;

/** This term's totals for every pupil and subject that has marks. */
function marks() {
  return classOptions().flatMap(({ value }) =>
    SUBJECTS.flatMap((subject) =>
      gradebook(value as ClassLevel, subject)
        .filter((row) => row.hasResult)
        .map((row) => ({ classLevel: value as string, subject, total: row.totalScore }))
    )
  );
}

export default function AcademicOverviewPage() {
  const rows = marks();
  const classAverages = classOptions()
    .map(({ value }) => ({ class: value as string, totals: rows.filter((r) => r.classLevel === value).map((r) => r.total) }))
    .filter((c) => c.totals.length > 0)
    .map((c) => ({ class: c.class, average: average(c.totals) }));
  const best = [...classAverages].sort((a, b) => b.average - a.average)[0];
  const passRate = rows.length ? `${Math.round((rows.filter((r) => r.total >= 50).length / rows.length) * 1000) / 10}%` : 'No marks';
  const subjectCount = new Set(rows.map((r) => r.subject)).size;

  const breadcrumbs = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Academics' },
    { label: 'Overview' }
  ];

  return (
    <PageWrapper 
      title="Academic Analytics Overview" 
      subtitle="Examine student metrics, view passing rates, and analyze average grades across grade levels."
      breadcrumbs={breadcrumbs}
    >
      <div className="space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="School Passing Rate" value={passRate} icon={<Percent />} description="Subject totals of 50% or more" />
          <StatCard title="Average Score" value={rows.length ? `${average(rows.map((r) => r.total))} / 100` : 'No marks'} icon={<Award />} description="This term, all classes" />
          <StatCard title="Subjects Marked" value={`${subjectCount} of ${SUBJECTS.length}`} icon={<BookOpen />} description="With marks this term" />
          <StatCard title="Top Performing Class" value={best?.class ?? 'No marks'} icon={<GraduationCap />} description={best ? `${best.average} average score` : 'Enter marks to compare classes'} />
        </div>

        {/* Averages Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Average Scores by Class Level (this term)</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classAverages} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
                  <XAxis dataKey="class" className="text-xs text-slate-500" />
                  <YAxis className="text-xs text-slate-500" domain={[0, 100]} />
                  <Tooltip 
                    formatter={(value) => `${value}%`}
                    contentStyle={{ 
                      backgroundColor: 'var(--color-surface-primary)', 
                      borderColor: 'var(--color-border-primary)',
                      borderRadius: 'var(--radius-lg)'
                    }} 
                  />
                  <Bar dataKey="average" name="Class Average" fill="var(--color-primary-500)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>
    </PageWrapper>
  );
}

import type { GradeSection } from '../services/registrationService';

export const classGrades = [7, 8, 9, 10] as const;
export const classLabel = (item: GradeSection) => `Grade ${item.grade} · ${item.section || 'No section'}`;

export function TeachingClassFields({ classes, onChange, disabled, locked = [] }: {
  classes: GradeSection[];
  onChange: (classes: GradeSection[]) => void;
  disabled?: boolean;
  locked?: GradeSection[];
}) {
  function change(index: number, update: Partial<GradeSection>) {
    onChange(classes.map((item, position) => position === index ? { ...item, ...update } : item));
  }

  return (
    <fieldset disabled={disabled} className="space-y-3 rounded-xl border border-slate-200 p-3">
      <legend className="px-1 text-sm font-bold">Teaching assignments</legend>
      {classes.map((item, index) => {
        const occupied = locked.some(entry => entry.grade === item.grade && entry.section === item.section);
        return (
          <div key={index} className="grid items-end gap-2 sm:grid-cols-[8rem_1fr_auto]">
            <label className="text-sm font-semibold">Grade
              <select value={item.grade} disabled={occupied} onChange={event => change(index, { grade: Number(event.target.value) as GradeSection['grade'] })}
                className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2">
                {classGrades.map(grade => <option key={grade} value={grade}>Grade {grade}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Section (optional)
              <input value={item.section} readOnly={occupied} maxLength={80} placeholder={occupied ? 'No section' : 'e.g. Rizal'}
                onChange={event => change(index, { section: event.target.value })}
                className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" />
            </label>
            <button type="button" disabled={occupied} onClick={() => onChange(classes.filter((_, position) => position !== index))}
              className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold disabled:opacity-45">Remove</button>
          </div>
        );
      })}
      <button type="button" onClick={() => onChange([...classes, { grade: 7, section: '' }])}
        disabled={classes.length >= 80} className="min-h-11 rounded-lg border border-sky-300 px-3 text-sm font-bold text-sky-900">Add grade</button>
    </fieldset>
  );
}

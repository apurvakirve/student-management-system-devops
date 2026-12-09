/**
 * Institutional grading rules based on percentage.
 */
const DEFAULT_GRADE_RULES = [
  { minPercentage: 90, grade: 'A+' },
  { minPercentage: 80, grade: 'A' },
  { minPercentage: 70, grade: 'B+' },
  { minPercentage: 60, grade: 'B' },
  { minPercentage: 50, grade: 'C' },
  { minPercentage: 40, grade: 'D' },
  { minPercentage: 0, grade: 'F' },
];

const calculateGrade = (percentage) => {
  for (const rule of DEFAULT_GRADE_RULES) {
    if (percentage >= rule.minPercentage) {
      return rule.grade;
    }
  }
  return 'F';
};

const calculateAcademicTotals = ({
  internal_marks = 0,
  max_internal_marks = 40,
  external_marks = 0,
  max_external_marks = 60,
}) => {
  const internal = Number(internal_marks);
  const maxInternal = Number(max_internal_marks);
  const external = Number(external_marks);
  const maxExternal = Number(max_external_marks);

  const total_marks = Number((internal + external).toFixed(2));
  const max_total_marks = Number((maxInternal + maxExternal).toFixed(2));
  const percentage = max_total_marks > 0 ? Number(((total_marks / max_total_marks) * 100).toFixed(2)) : 0;
  const grade = calculateGrade(percentage);

  return {
    total_marks,
    max_total_marks,
    percentage,
    grade,
  };
};

module.exports = {
  calculateGrade,
  calculateAcademicTotals,
  DEFAULT_GRADE_RULES,
};

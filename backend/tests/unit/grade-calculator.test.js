const { calculateGrade, calculateAcademicTotals } = require('../../src/utils/grade-calculator');

describe('Grade Calculator', () => {
  test('calculates correct grade for percentage thresholds', () => {
    expect(calculateGrade(95)).toBe('A+');
    expect(calculateGrade(85)).toBe('A');
    expect(calculateGrade(75)).toBe('B+');
    expect(calculateGrade(65)).toBe('B');
    expect(calculateGrade(55)).toBe('C');
    expect(calculateGrade(45)).toBe('D');
    expect(calculateGrade(30)).toBe('F');
  });

  test('calculates total_marks, percentage, and grade', () => {
    const result = calculateAcademicTotals({
      internal_marks: 35,
      max_internal_marks: 40,
      external_marks: 50,
      max_external_marks: 60,
    });
    expect(result).toEqual({
      total_marks: 85,
      max_total_marks: 100,
      percentage: 85,
      grade: 'A',
    });
  });
});

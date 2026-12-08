import { describe, expect, it } from 'vitest';
import { partName } from './parts';

describe('part names', () => {
  it('reads naturally', () => {
    expect(partName('back', 'Back', ['lower'])).toBe('Lower back');
    expect(partName('back', 'Back', ['lower', 'upper'])).toBe('Upper and lower back');
    expect(partName('hips', 'Hips', ['right'])).toBe('Right hip');
    expect(partName('knees', 'Knees', ['left', 'right'])).toBe('Both knees');
    expect(partName('neck', 'Neck', undefined)).toBe('Neck');
  });
});

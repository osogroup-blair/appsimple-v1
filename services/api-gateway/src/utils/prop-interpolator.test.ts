import { describe, it, expect } from 'vitest';
import { interpolateJSON } from './prop-interpolator';

describe('prop-interpolator', () => {
  const context = {
    user: {
      id: '123',
      name: 'Test User'
    },
    flags: {
      isActive: true
    }
  };

  it('should interpolate an exact string match keeping types', () => {
    const result = interpolateJSON('{{flags.isActive}}', context);
    expect(result).toBe(true);
  });

  it('should interpolate strings embedded within text', () => {
    const result = interpolateJSON('Hello {{user.name}}!', context);
    expect(result).toBe('Hello Test User!');
  });

  it('should recursively interpolate objects', () => {
    const payload = {
      greeting: 'Hi {{user.name}}',
      meta: {
        userId: '{{user.id}}',
        active: '{{flags.isActive}}'
      }
    };
    
    const result = interpolateJSON(payload, context);
    expect(result.greeting).toBe('Hi Test User');
    expect(result.meta.userId).toBe('123');
    expect(result.meta.active).toBe(true);
  });

  it('should return empty string if key not found in embedded text', () => {
    const result = interpolateJSON('Hello {{user.missing}}!', context);
    expect(result).toBe('Hello !');
  });
});

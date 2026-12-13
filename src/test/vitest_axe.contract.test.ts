import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

describe('accessibility adapter positive control', () => {
  it('detects an image missing alternative text', async () => {
    const container = document.createElement('div');
    container.innerHTML = '<img src="/fixture.png">';
    document.body.append(container);
    try {
      const result = await axe(container, { runOnly: ['image-alt'] });
      expect(result.violations.some(violation => violation.id === 'image-alt')).toBe(true);
    } finally { container.remove(); }
  });
});

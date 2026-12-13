import axeCore from 'axe-core';
import type { ElementContext, RunOptions } from 'axe-core';

/** Actual accessibility engine; JSDOM cannot establish browser layout/contrast compliance. */
export function axe(container: ElementContext = document, options?: RunOptions) {
  return axeCore.run(container, options ?? {});
}

const accessibilityTest = { axe };
export default accessibilityTest;

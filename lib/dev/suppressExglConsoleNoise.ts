const EXGL_PIXELSTORE = /EXGL: gl\.pixelStorei\(\)/;

let patched = false;

/** expo-gl logs unsupported `pixelStorei` on every three.js texture upload — noise only. */
export function suppressExglConsoleNoise(): void {
  if (!__DEV__ || patched) return;
  patched = true;

  (['log', 'warn', 'info'] as const).forEach((method) => {
    const original = console[method].bind(console);
    console[method] = (...args: unknown[]) => {
      const first = args[0];
      if (typeof first === 'string' && EXGL_PIXELSTORE.test(first)) return;
      original(...args);
    };
  });
}

suppressExglConsoleNoise();

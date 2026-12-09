// Node-test-only hook for legacy CPU solver reference mirrors.
// Production browser/WebGPU builds contain ZERO CPU solver mirror bodies and
// always fail closed if any retired CPU mirror entrypoint is invoked.

const registeredCpuTestMirrors = new Map();

export function registerSphCpuTestMirror(name, impl) {
  if (typeof process === 'undefined' || !process.versions?.node) {
    throw new Error('CPU solver mirror registration is disallowed outside Node host tests');
  }
  if (typeof name !== 'string' || !name || typeof impl !== 'function') {
    throw new TypeError('registerSphCpuTestMirror requires (string name, function impl)');
  }
  registeredCpuTestMirrors.set(name, impl);
}

export function invokeSphCpuTestMirror(name, ...args) {
  if (typeof process !== 'undefined' && process.versions?.node) {
    const impl = registeredCpuTestMirrors.get(name);
    if (typeof impl === 'function') {
      return impl(...args);
    }
  }
  throw new Error(`CPU solver mirror retired in production WebGPU build (${name})`);
}

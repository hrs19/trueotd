import { STATES } from './states';
export * from './states';
export * from './zip';
export * from './rates';

export const stateByCode = (code: string) => STATES.find((s) => s.code === code);
export * from './vehicles';
export * from './trims';

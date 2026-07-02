export function logStep(step: string, message: string): void {
  console.log(`[${step}] ${message}`);
}

export function logCount(step: string, entity: string, count: number): void {
  console.log(`[${step}] ${entity}: ${count} registros`);
}

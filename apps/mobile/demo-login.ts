// Preview-only gate. Never persist or send credentials to the OCR service.
export function demoLogin(name:string, password:string) {
  return name === 'admin' && password === 'admin';
}

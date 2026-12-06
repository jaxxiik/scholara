import { handleLogin } from '@/lib/login-handler';
export async function POST(req: Request) {
  return handleLogin(req);
}

import request from 'supertest';

type Client = { post(url: string): request.Test };

export type RegisterBody = { phone: string; password: string; fullName: string; role: string };

export function registerUser(client: Client, body: RegisterBody): request.Test {
  return client.post('/api/auth/register').send(body);
}

export async function signedIn(server: Parameters<typeof request.agent>[0], body: RegisterBody) {
  const agent = request.agent(server);
  const res = await registerUser(agent, body);
  if (res.status !== 201) throw new Error(`register failed: ${res.status}`);
  return { agent, id: res.body.user.id as number };
}

export const customerA = { phone: '+998901234567', password: 'parol12345', fullName: 'Ali Valiyev', role: 'CUSTOMER' };
export const customerB = { phone: '+998907654321', password: 'parol12345', fullName: 'Vali Aliyev', role: 'CUSTOMER' };
export const masterA = { phone: '+998901112233', password: 'parol12345', fullName: 'Jasur Karimov', role: 'MASTER' };

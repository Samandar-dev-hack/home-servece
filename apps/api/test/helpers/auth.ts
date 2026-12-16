import request from 'supertest';

type Client = { post(url: string): request.Test };

export type RegisterBody = { phone: string; password: string; fullName: string; role: string };

export function registerUser(client: Client, body: RegisterBody): request.Test {
  return client.post('/api/auth/register').send(body);
}

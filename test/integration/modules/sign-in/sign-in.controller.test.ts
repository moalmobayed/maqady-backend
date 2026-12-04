import type { Response } from 'supertest';
import { TestClock } from '../../../support/clock';
import { blockCustomer, registerCustomer } from '../../../support/customer-auth';
import { createStaffMember } from '../../../support/staff-auth';
import { createTestApp } from '../../../support/test-app';
import type { TestApp } from '../../../support/types';

// These suites hash real passwords with scrypt, so they set their own timeout.
jest.setTimeout(60_000);

const SIGN_IN = '/api/v1/auth/sessions';
const ME = '/api/v1/me';
const ADMIN_ME = '/api/v1/admin/me';
const DAY_SECONDS = 24 * 60 * 60;

function expectError(response: Response, status: number, code: string): void {
  expect({ status: response.status, code: response.body?.error?.code }).toEqual({ status, code });
}

/** Whole seconds from the clock's now to an instant the API answered (it drops milliseconds, so round up). */
function secondsFromNow(clock: TestClock, isoInstant: string): number {
  return Math.ceil((Date.parse(isoInstant) - clock.now().getTime()) / 1000);
}

describe('POST /auth/sessions: one sign-in for customers and staff (integration)', () => {
  let testApp: TestApp;
  const clock = new TestClock();

  beforeAll(async () => {
    testApp = await createTestApp({ clock });
  });

  afterAll(async () => {
    await testApp.close();
  });

  beforeEach(() => {
    clock.set(new Date());
  });

  const signIn = (body: Record<string, unknown>) => testApp.http().post(SIGN_IN).send(body);
  const get = (path: string, accessToken: string) =>
    testApp.http().get(path).set('Authorization', `Bearer ${accessToken}`);

  it('signs a customer in as `customer`: a token for the customer routes only', async () => {
    const customer = await registerCustomer(testApp);
    const response = await signIn({ email: customer.email, password: customer.password });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      kind: 'customer',
      staff: null,
      customer: { id: customer.customerId, email: customer.email },
    });
    expect((await get(ME, response.body.accessToken)).status).toBe(200);
    expectError(await get(ADMIN_ME, response.body.accessToken), 401, 'UNAUTHENTICATED');
  });

  it('signs a staff member in as `staff`: a token for the dashboard routes only', async () => {
    const member = await createStaffMember(testApp, { role: 'box_office' });
    const response = await signIn({ email: member.email, password: member.password });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      kind: 'staff',
      customer: null,
      staff: { id: member.id, email: member.email, role: 'box_office' },
    });
    expect((await get(ADMIN_ME, response.body.accessToken)).status).toBe(200);
    expectError(await get(ME, response.body.accessToken), 401, 'UNAUTHENTICATED');
  });

  it('gives an access token of 1 day, and a session of 1 day, or 30 days with "Remember me"', async () => {
    const customer = await registerCustomer(testApp);
    const member = await createStaffMember(testApp, { role: 'admin' });

    for (const account of [customer, member]) {
      const plain = await signIn({ email: account.email, password: account.password });
      expect(secondsFromNow(clock, plain.body.accessTokenExpiresAt)).toBe(DAY_SECONDS);
      expect(secondsFromNow(clock, plain.body.refreshTokenExpiresAt)).toBe(DAY_SECONDS);

      const remembered = await signIn({
        email: account.email,
        password: account.password,
        rememberMe: true,
      });
      expect(secondsFromNow(clock, remembered.body.accessTokenExpiresAt)).toBe(DAY_SECONDS);
      expect(secondsFromNow(clock, remembered.body.refreshTokenExpiresAt)).toBe(30 * DAY_SECONDS);
    }
  });

  it('keeps a remembered session alive past its first access token, through a refresh', async () => {
    const member = await createStaffMember(testApp, { role: 'admin' });
    const remembered = await signIn({
      email: member.email,
      password: member.password,
      rememberMe: true,
    });

    clock.advance({ hours: 48 });
    expectError(await get(ADMIN_ME, remembered.body.accessToken), 401, 'UNAUTHENTICATED');
    const refreshed = await testApp
      .http()
      .post('/api/v1/admin/auth/tokens')
      .send({ refreshToken: remembered.body.refreshToken });
    expect(refreshed.status).toBe(201);
    expect((await get(ADMIN_ME, refreshed.body.accessToken)).status).toBe(200);
  });

  it('signs in as staff when a customer account has the same email and password', async () => {
    const customer = await registerCustomer(testApp);
    const member = await createStaffMember(testApp, {
      role: 'admin',
      email: customer.email,
      password: customer.password,
    });

    const response = await signIn({ email: customer.email, password: customer.password });
    expect(response.body).toMatchObject({ kind: 'staff', staff: { id: member.id } });
  });

  it('signs in as the customer when only the customer password matches the shared email', async () => {
    const customer = await registerCustomer(testApp);
    await createStaffMember(testApp, {
      role: 'admin',
      email: customer.email,
      password: 'Another-staff-pass1',
    });

    const response = await signIn({ email: customer.email, password: customer.password });
    expect(response.body).toMatchObject({
      kind: 'customer',
      customer: { id: customer.customerId },
    });
  });

  it('signs in the customer of a deactivated staff member with the same email and password', async () => {
    const customer = await registerCustomer(testApp);
    const member = await createStaffMember(testApp, {
      role: 'admin',
      email: customer.email,
      password: customer.password,
    });
    await testApp.knex('staff_users').update({ status: 'deactivated' }).where({ id: member.id });

    const response = await signIn({ email: customer.email, password: customer.password });
    expect(response.body).toMatchObject({ kind: 'customer' });
  });

  it('answers ACCOUNT_DEACTIVATED and ACCOUNT_BLOCKED once the password matched, and opens no session', async () => {
    const member = await createStaffMember(testApp, { role: 'box_office' });
    await testApp.knex('staff_users').update({ status: 'deactivated' }).where({ id: member.id });
    expectError(
      await signIn({ email: member.email, password: member.password }),
      403,
      'ACCOUNT_DEACTIVATED',
    );

    const customer = await registerCustomer(testApp);
    await blockCustomer(testApp, customer.customerId);
    expectError(
      await signIn({ email: customer.email, password: customer.password }),
      403,
      'ACCOUNT_BLOCKED',
    );

    const sessions = await testApp
      .knex('sessions')
      .count<{ count: string }[]>({ count: '*' })
      .where({ staff_user_id: member.id })
      .whereNull('revoked_at');
    expect(Number(sessions[0]?.count)).toBe(0);
  });

  it('answers INVALID_CREDENTIALS for a wrong password and an unknown email alike', async () => {
    const customer = await registerCustomer(testApp);
    const member = await createStaffMember(testApp, { role: 'admin' });

    for (const body of [
      { email: customer.email, password: 'Wrong-password-1' },
      { email: member.email, password: 'Wrong-password-1' },
      { email: 'nobody@test.maqady.local', password: 'Wrong-password-1' },
    ]) {
      expectError(await signIn(body), 401, 'INVALID_CREDENTIALS');
    }
  });

  it('refuses a `rememberMe` that is not a boolean', async () => {
    const customer = await registerCustomer(testApp);
    expectError(
      await signIn({ email: customer.email, password: customer.password, rememberMe: 'yes' }),
      400,
      'VALIDATION_FAILED',
    );
  });

  it('no longer serves the old staff sign-in route', async () => {
    const member = await createStaffMember(testApp, { role: 'admin' });
    const response = await testApp
      .http()
      .post('/api/v1/admin/auth/sessions')
      .send({ email: member.email, password: member.password });
    expect(response.status).toBe(404);
  });
});

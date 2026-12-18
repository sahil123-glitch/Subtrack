import { validateLogin, validateRegister, validateSubscription } from './validation';

describe('validateLogin', () => {
  it('requires a valid email and a password', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'Email is required',
      password: 'Password is required',
    });
    expect(validateLogin({ email: 'nope', password: 'x' })).toEqual({
      email: 'Enter a valid email address',
    });
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });
});

describe('validateRegister', () => {
  const valid = { name: 'Asha', email: 'a@b.co', password: 'password1', confirmPassword: 'password1' };

  it('accepts valid input', () => {
    expect(validateRegister(valid)).toEqual({});
  });

  it('checks length, byte length and confirmation', () => {
    expect(validateRegister({ ...valid, password: 'short', confirmPassword: 'short' }).password).toBe(
      'Password must be at least 8 characters',
    );
    const accented = 'é'.repeat(40); // 80 bytes
    expect(validateRegister({ ...valid, password: accented, confirmPassword: accented }).password).toBe(
      'Password is too long',
    );
    expect(validateRegister({ ...valid, confirmPassword: 'different' }).confirmPassword).toBe(
      'Passwords do not match',
    );
  });
});

describe('validateSubscription', () => {
  const valid = { name: 'AWS', cost: '100', billingCycle: 'monthly', nextRenewalDate: '2027-01-15', url: '' };

  it('accepts valid input', () => {
    expect(validateSubscription(valid)).toEqual({});
  });

  it('flags each invalid field', () => {
    expect(
      validateSubscription({
        name: ' ',
        cost: '-1',
        billingCycle: '',
        nextRenewalDate: '',
        url: 'javascript:alert(1)',
      }),
    ).toEqual({
      name: 'Name is required',
      cost: 'Cost cannot be negative',
      billingCycle: 'Billing cycle is required',
      nextRenewalDate: 'Pick the next renewal date',
      url: 'Enter a valid http(s) URL',
    });
    expect(validateSubscription({ ...valid, cost: 'abc' }).cost).toBe('Cost must be a number');
  });
});

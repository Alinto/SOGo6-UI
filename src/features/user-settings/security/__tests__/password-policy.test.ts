import {
  getPasswordPolicy,
  getPolicyRules,
  getPolicyViolations,
  type PasswordPolicy,
} from '../password-policy'

const policy = (rules: Partial<PasswordPolicy> = {}): PasswordPolicy => ({
  lenMin: 1,
  lenMax: 0,
  uppercaseMin: -1,
  lowercaseMin: -1,
  digitsMin: -1,
  specialMin: -1,
  specialAllowed: '%$&*(){}[]!?\\/@#.,:;+=<>-_',
  ...rules,
})

// Same cases as the backend (SOGo6-server tests/test_utils/test_password_policy.py)
describe('getPolicyViolations', () => {
  it.each<[Partial<PasswordPolicy>, string, string[]]>([
    [{}, 'aB1!', []],
    [{ lenMin: 5 }, 'aB1!', ['len_min']],
    [{ lenMin: 4 }, 'aB1!', []],
    [{ lenMax: 3 }, 'aB1!', ['len_max']],
    [{ uppercaseMin: 2 }, 'Abc', ['uppercase_min']],
    [{ uppercaseMin: 1 }, 'Éa', []],
    [{ uppercaseMin: 0 }, 'Abc', ['uppercase_forbidden']],
    [{ lowercaseMin: 1 }, 'ABC', ['lowercase_min']],
    [{ digitsMin: 0 }, 'a1', ['digits_forbidden']],
    [{ digitsMin: 2 }, 'a1', ['digits_min']],
    [{ specialMin: 1 }, 'abc', ['special_min']],
    [{ specialMin: 0 }, 'a!', ['special_forbidden']],
    [{}, 'a b', ['special_not_allowed']],
    [{}, 'a€', ['special_not_allowed']],
    [{ lenMin: 2 }, '😀', ['len_min', 'special_not_allowed']],
    [
      { uppercaseMin: 1, lowercaseMin: 1 },
      '密码',
      ['uppercase_min', 'lowercase_min'],
    ],
    [
      { lenMin: 8, uppercaseMin: 1, digitsMin: 1 },
      'abc',
      ['len_min', 'uppercase_min', 'digits_min'],
    ],
  ])('%j with %s gives %j', (rules, password, expected) => {
    expect(getPolicyViolations(password, policy(rules))).toEqual(expected)
  })
})

describe('getPasswordPolicy', () => {
  it('is null when the policy is off or unknown', () => {
    expect(getPasswordPolicy(undefined)).toBeNull()
    expect(
      getPasswordPolicy({ US_DB_PWD_POLICY: false, US_DB_PWD_LEN_MIN: 9 })
    ).toBeNull()
  })

  it('reads the settings of the user source', () => {
    expect(
      getPasswordPolicy({ US_DB_PWD_POLICY: true, US_DB_PWD_LEN_MIN: 9 })
    ).toEqual(policy({ lenMin: 9, specialAllowed: '' }))
  })
})

describe('getPolicyRules', () => {
  it('lists only the rules that apply', () => {
    expect(getPolicyRules(policy())).toEqual(['len_min', 'special_not_allowed'])
    expect(
      getPolicyRules(policy({ lenMax: 20, uppercaseMin: 1, specialMin: 0 }))
    ).toEqual(['len_min', 'len_max', 'uppercase_min', 'special_forbidden'])
  })
})

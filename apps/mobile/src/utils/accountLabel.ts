import type { BankAccount } from '../types/wealth';

/** "Cartão final 1234", "Conta" */
export function accountLabel(account: Pick<BankAccount, 'type' | 'ending'>): string {
  const kind = account.type === 'CREDIT_CARD' ? 'Cartão' : 'Conta';
  return account.ending ? `${kind} final ${account.ending}` : kind;
}

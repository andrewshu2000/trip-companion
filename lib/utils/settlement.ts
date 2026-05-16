import type { DebtRecord, MemberBalance, Member, ExpenseWithSplits } from '@/lib/types'

/**
 * Calculate each member's balance (paid vs owed)
 */
export function calculateMemberBalances(
  members: Member[],
  expenses: ExpenseWithSplits[]
): MemberBalance[] {
  const balances = new Map<string, { paid: number; owed: number }>()

  // Initialize balances for all members
  members.forEach((member) => {
    balances.set(member.id, { paid: 0, owed: 0 })
  })

  // Process each expense
  expenses.forEach((expense) => {
    // Add to payer's paid amount
    if (expense.payer_member_id) {
      const payer = balances.get(expense.payer_member_id)
      if (payer) {
        payer.paid += Number(expense.amount)
      }
    }

    // Add to each member's owed amount based on splits
    expense.expense_splits.forEach((split) => {
      if (split.member_id) {
        const member = balances.get(split.member_id)
        if (member) {
          member.owed += Number(split.amount_owed)
        }
      }
    })
  })

  return members.map((member) => {
    const balance = balances.get(member.id) || { paid: 0, owed: 0 }
    return {
      memberId: member.id,
      memberName: member.name,
      paid: balance.paid,
      owed: balance.owed,
      balance: balance.paid - balance.owed,
    }
  })
}

/**
 * Simplify debts using greedy algorithm
 * This reduces the number of transactions needed to settle all debts
 */
export function simplifyDebts(balances: MemberBalance[]): DebtRecord[] {
  // Separate creditors (positive balance) and debtors (negative balance)
  const creditors: { id: string; name: string; amount: number }[] = []
  const debtors: { id: string; name: string; amount: number }[] = []

  balances.forEach((balance) => {
    if (balance.balance > 0.01) {
      creditors.push({
        id: balance.memberId,
        name: balance.memberName,
        amount: balance.balance,
      })
    } else if (balance.balance < -0.01) {
      debtors.push({
        id: balance.memberId,
        name: balance.memberName,
        amount: Math.abs(balance.balance),
      })
    }
  })

  // Sort by amount (descending)
  creditors.sort((a, b) => b.amount - a.amount)
  debtors.sort((a, b) => b.amount - a.amount)

  const settlements: DebtRecord[] = []

  // Match debtors with creditors
  let i = 0
  let j = 0

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i]
    const creditor = creditors[j]
    const settleAmount = Math.min(debtor.amount, creditor.amount)

    if (settleAmount > 0.01) {
      settlements.push({
        from: debtor.name,
        to: creditor.name,
        amount: Math.round(settleAmount * 100) / 100,
      })
    }

    debtor.amount -= settleAmount
    creditor.amount -= settleAmount

    if (debtor.amount < 0.01) i++
    if (creditor.amount < 0.01) j++
  }

  return settlements
}

/**
 * Format currency amount
 */
export function formatCurrency(amount: number, currency = '¥'): string {
  return `${currency}${amount.toFixed(2)}`
}

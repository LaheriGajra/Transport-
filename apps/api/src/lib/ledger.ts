import { prisma } from '../db.js'
import { formatInr } from './money.js'

function todayLabel() {
  return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export async function addLedgerEntry(input: {
  companyId: string
  party: string
  partyType?: string
  reference: string
  debit?: number
  credit?: number
  balanceHint?: number
}) {
  const count = await prisma.ledgerEntry.count({ where: { companyId: input.companyId } })
  const entryNumber = `LED-${String(count + 1).padStart(3, '0')}`
  const debit = input.debit ? formatInr(input.debit) : '—'
  const credit = input.credit ? formatInr(input.credit) : '—'
  const balance = formatInr(input.balanceHint ?? input.debit ?? input.credit ?? 0)

  return prisma.ledgerEntry.create({
    data: {
      companyId: input.companyId,
      entryNumber,
      entryDate: todayLabel(),
      party: input.party,
      partyType: input.partyType ?? 'CUSTOMER',
      reference: input.reference,
      debit,
      credit,
      balance
    }
  })
}

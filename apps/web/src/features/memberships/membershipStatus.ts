import { useEffect } from 'react'
import type { MembershipView } from '@easyfittrack/profiles/gyms'

export const membershipLabels = {
  requested: 'Requested', awaitingPayment: 'Awaiting payment', active: 'Active', expired: 'Expired', rejected: 'Rejected',
}

export function useMembershipExpiry(rows: MembershipView[] | undefined, setVersion: React.Dispatch<React.SetStateAction<number>>) {
  useEffect(() => {
    if (!rows) return
    const next = Math.min(...rows.filter(r => r.access && r.endsAt).map(r => Date.parse(r.endsAt!)))
    if (!Number.isFinite(next)) return
    const timer = window.setTimeout(() => setVersion(v => v + 1), Math.max(1000, Math.min(next - Date.now(), 86400000)))
    return () => clearTimeout(timer)
  }, [rows, setVersion])
}

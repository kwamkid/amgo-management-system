// Public customer plan pages — no login (owner 9 Dec 2569). /p/hape/central/jadore-plan · /p/hape/b2s/jadore-plan
// Pages are listed in lib/plans/customerPlans.ts; links go out to store buyers, so keep them out of search.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CustomerPlanView } from '@/components/plans/CustomerPlanView'
import { CUSTOMER_PLANS } from '@/lib/plans/customerPlans'

type Props = { params: Promise<{ path: string[] }> }

export function generateStaticParams() {
  return Object.keys(CUSTOMER_PLANS).map(p => ({ path: p.split('/') }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const plan = CUSTOMER_PLANS[(await params).path.join('/')]
  return {
    title: plan ? `${plan.title} · ${plan.partner ?? plan.customer}` : 'ไม่พบหน้า',
    robots: { index: false, follow: false },
  }
}

export default async function CustomerPlanPage({ params }: Props) {
  const plan = CUSTOMER_PLANS[(await params).path.join('/')]
  if (!plan) notFound()
  return <CustomerPlanView plan={plan} />
}

'use client'

import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { trackZaiusEvent } from '@/services/analytics/zaius'

type TrackedLinkProps = Omit<
  ComponentProps<typeof Link>,
  'href' | 'onClick' | 'children'
> & {
  href: string
  eventType: string
  eventProperties: Record<string, string | number | boolean>
  children: ReactNode
}

export function TrackedLink({
  href,
  eventType,
  eventProperties,
  children,
  ...linkProps
}: TrackedLinkProps) {
  return (
    <Link
      href={href}
      onClick={() => trackZaiusEvent(eventType, eventProperties)}
      {...linkProps}
    >
      {children}
    </Link>
  )
}

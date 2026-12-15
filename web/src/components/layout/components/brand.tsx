/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { DEFAULT_LOGO } from '@/lib/constants'
import { cn } from '@/lib/utils'

/** The CocaAPI mark, drawn in the current text color as on the public site. */
export function BrandMark(props: { className?: string }) {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 96 96'
      fill='none'
      stroke='currentColor'
      className={cn('size-6 shrink-0', props.className)}
    >
      <circle
        cx='48'
        cy='48'
        r='34'
        strokeWidth='13'
        strokeLinecap='round'
        strokeDasharray='150 64'
        transform='rotate(54 48 48)'
      />
      <path d='M48 48 H88' strokeWidth='8' strokeLinecap='round' />
      <circle cx='48' cy='48' r='11' fill='currentColor' stroke='none' />
    </svg>
  )
}

type BrandLogoProps = {
  /** The configured system logo URL. */
  src?: string
  alt: string
  className?: string
}

/**
 * The system logo. The stock logo and the CocaAPI brand files under
 * /site/brand/ are drawn as the theme-aware mark; any other configured logo
 * is shown as an image.
 */
export function BrandLogo(props: BrandLogoProps) {
  const src = props.src
  if (!src || src === DEFAULT_LOGO || src.startsWith('/site/brand/')) {
    return <BrandMark className={props.className} />
  }
  return (
    <img
      src={src}
      alt={props.alt}
      className={cn('shrink-0 rounded-md object-cover', props.className)}
    />
  )
}

/** The system name as the site's wordmark: a trailing "API" is set lighter. */
export function BrandName(props: { name: string; className?: string }) {
  const prefix = props.name.endsWith('API') ? props.name.slice(0, -3) : null
  return (
    <span
      className={cn(
        'truncate font-semibold tracking-[-0.04em]',
        props.className
      )}
    >
      {prefix === null ? (
        props.name
      ) : (
        <>
          {prefix}
          <span className='text-muted-foreground font-medium'>API</span>
        </>
      )}
    </span>
  )
}

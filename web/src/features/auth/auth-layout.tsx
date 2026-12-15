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
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '@/components/language-switcher'
import { BrandLogo, BrandName } from '@/components/layout/components/brand'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'

type AuthLayoutProps = {
  children: React.ReactNode
}

/**
 * Sign-in, sign-up and recovery pages, laid out like the public CocaAPI site:
 * its navigation bar over a dark canvas with a soft violet glow, and the form
 * in a hairline card.
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()
  // The site's own navigation: every link but the console, which needs a session.
  const siteLinks = useTopNavLinks().filter(
    (link) => link.href !== '/dashboard'
  )

  return (
    <div className='coca-auth-glow text-foreground flex min-h-svh flex-col'>
      <header className='bg-background/70 sticky top-0 z-10 border-b backdrop-blur-md'>
        <div className='mx-auto flex h-16 w-full max-w-[1280px] items-center gap-8 px-4 sm:px-8'>
          <a
            href='/'
            aria-label={t('Go to home')}
            className='flex items-center gap-2 transition-opacity hover:opacity-80'
          >
            {loading ? (
              <Skeleton className='h-6 w-28' />
            ) : (
              <>
                <BrandLogo src={logo} alt={t('Logo')} className='size-6' />
                <BrandName name={systemName} className='text-lg' />
              </>
            )}
          </a>
          <nav className='hidden items-center gap-6 text-sm md:flex'>
            {siteLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
                className='text-muted-foreground hover:text-foreground transition-colors'
              >
                {link.title}
              </a>
            ))}
          </nav>
          <div className='ms-auto flex items-center gap-2'>
            <LanguageSwitcher />
            <ThemeSwitch />
            <Button
              variant='outline'
              size='sm'
              className='h-8 px-3'
              render={<Link to='/sign-in' />}
            >
              {t('Sign in')}
            </Button>
            <Button
              size='sm'
              className='h-8 px-3'
              render={<Link to='/sign-up' />}
            >
              {t('Sign up')}
            </Button>
          </div>
        </div>
      </header>
      <main className='flex flex-1 items-center justify-center px-4 py-10 sm:py-16'>
        <div className='bg-card/80 w-full max-w-[440px] rounded-xl border p-6 shadow-[0_24px_60px_-32px_rgb(0_0_0/0.2)] backdrop-blur-sm sm:p-8 dark:shadow-[0_30px_70px_-24px_rgb(0_0_0/0.6)]'>
          {children}
        </div>
      </main>
    </div>
  )
}

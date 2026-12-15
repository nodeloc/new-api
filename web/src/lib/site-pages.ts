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
/**
 * Pages of the public CocaAPI site. The server answers these paths with the
 * site instead of the dashboard, so the dashboard must load them as documents
 * rather than render its own routes for them.
 */
const SITE_PAGES: ReadonlySet<string> = new Set([
  '/',
  '/model-catalog/',
  '/pricing/',
  '/docs/',
  '/status/',
])

/**
 * The site page a pathname names, with the trailing slash the site uses, or
 * null when the pathname belongs to the dashboard.
 */
export function resolveSitePage(pathname: string): string | null {
  const page = pathname.endsWith('/') ? pathname : `${pathname}/`
  return SITE_PAGES.has(page) ? page : null
}

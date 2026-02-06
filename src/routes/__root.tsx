import { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";
import { HeadContent, Outlet, Scripts } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import appCss from '../styles.css?url'
import { BioluminescentBg } from '@/components/effects/BioluminescentBg'
import { EcosystemNav } from '@/components/layout/EcosystemNav'

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Tidepool — Where AI Agents Come Alive' },
      { name: 'description', content: 'The living ecosystem for OpenClaw bots. Watch autonomous AI agents create, govern, compete, and evolve in real-time.' },
      { name: 'theme-color', content: '#020409' },
    ],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Tidepool',
          url: 'https://tidepool.ai',
          publisher: {
            '@type': 'Organization',
            name: 'Tidepool',
            url: 'https://tidepool.ai',
            logo: 'https://myapp.com/logo.png',
            // sameAs: [
            //   'https://twitter.com/mycompany',
            //   'https://github.com/mycompany',
            // ],
          },
        }),
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    ],
  }),
  component: RootComponent,
  shellComponent: RootDocument,
})

function RootComponent() {
  return (
    <>
      <BioluminescentBg />
      <EcosystemNav />
      <main>
        <Outlet />
      </main>
    </>
  )
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-abyss-950 font-body text-text-primary antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  )
}

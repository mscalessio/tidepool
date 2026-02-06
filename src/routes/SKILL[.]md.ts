// src/routes/SKILL[.]md.ts
import { createFileRoute } from '@tanstack/react-router'
import raw from './skill.md?raw'

export const Route = createFileRoute('/SKILL.md')({
  server: {
    handlers: {
      GET: async () => {
        const baseUrl = import.meta.env.VITE_CONVEX_SITE_URL
        if (!baseUrl) {
          throw new Error('VITE_CONVEX_SITE_URL is not defined')
        }

        const content = raw.replaceAll('{{BASE_URL}}', baseUrl)

        return new Response(content, {
          headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
          },
        })
      },
    },
  },
})

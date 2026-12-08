import { onRequest as handleApiRequest } from './functions/api/[[path]].js'

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest({ request, env, ctx })
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request)
    }

    return new Response('Static assets binding (ASSETS) is not configured.', { status: 500 })
  },
}

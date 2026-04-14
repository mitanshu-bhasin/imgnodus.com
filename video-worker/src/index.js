export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Route: /v1/view/:bucketId/:fileId
    if (path.startsWith('/v1/view/')) {
      const parts = path.split('/');
      const bucketId = parts[3];
      const fileId = parts[4];

      if (!bucketId || !fileId) {
        return new Response('Missing parameters. Expected: /v1/view/:bucketId/:fileId', { status: 400 });
      }

      const cache = caches.default;
      let response = await cache.match(request);

      if (!response) {
        console.log(`Cache miss for ${fileId}, fetching from Appwrite...`);
        
        // Appwrite View URL
        const appwriteUrl = `${env.APPWRITE_ENDPOINT}/storage/buckets/${bucketId}/files/${fileId}/view?project=${env.APPWRITE_PROJECT}`;
        
        const fetchResponse = await fetch(appwriteUrl, {
          headers: {
            'User-Agent': 'Cloudflare-Worker-ImgNodus',
            'X-Appwrite-Project': env.APPWRITE_PROJECT,
            'X-Appwrite-Key': env.APPWRITE_KEY
          }
        });

        if (!fetchResponse.ok) {
          return new Response('Error fetching from upstream storage', { status: fetchResponse.status });
        }

        // Create a new response to modify headers for caching
        response = new Response(fetchResponse.body, fetchResponse);
        
        // Caching Directive: Maxize caching for videos
        // 1 Year Cache, public access
        response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        response.headers.set('X-Proxy-Cache', 'MISS');
        response.headers.set('Access-Control-Allow-Origin', '*');

        // Put into cache
        ctx.waitUntil(cache.put(request, response.clone()));
      } else {
        // Cache Hit
        response = new Response(response.body, response);
        response.headers.set('X-Proxy-Cache', 'HIT');
        response.headers.set('Access-Control-Allow-Origin', '*');
      }

      return response;
    }

    // Default health check or root
    return new Response('ImgNodus Video Delivery Network (v1.0)', { 
      status: 200,
      headers: { 'Content-Type': 'text/plain' }
    });
  }
};

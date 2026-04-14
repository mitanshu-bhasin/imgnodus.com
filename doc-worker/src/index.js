/**
 * ImgNodus Document & DC Infrastructure Proxy
 * Routes dc.imgnodus.com -> Appwrite Storage
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cache = caches.default;
    
    // Support /v1/view/:bucketId/:fileId
    const pathParts = url.pathname.split('/').filter(p => p);
    
    // We expect /v1/view/bucketId/fileId or just /view/bucketId/fileId
    let bucketId, fileId;
    
    if (pathParts[0] === 'v1' && pathParts[1] === 'view') {
      bucketId = pathParts[2];
      fileId = pathParts[3];
    } else if (pathParts[0] === 'view') {
      bucketId = pathParts[1];
      fileId = pathParts[2];
    }

    if (!bucketId || !fileId) {
      return new Response('ImgNodus DC Infrastructure - Missing Asset Params', { status: 400 });
    }

    // Attempt to serve from cache
    let cachedResponse = await cache.match(request);
    if (cachedResponse) return cachedResponse;

    try {
      // Fetch from Appwrite
      const appwriteUrl = `${env.APPWRITE_ENDPOINT}/storage/buckets/${bucketId}/files/${fileId}/view`;
      
      const fetchResponse = await fetch(appwriteUrl, {
        headers: {
          'User-Agent': 'Cloudflare-Worker-ImgNodus-DC',
          'X-Appwrite-Project': env.APPWRITE_PROJECT,
          'X-Appwrite-Key': env.APPWRITE_KEY
        }
      });

      if (!fetchResponse.ok) {
        return new Response('Error fetching from private storage cluster', { status: fetchResponse.status });
      }

      // Prepare response for caching
      const response = new Response(fetchResponse.body, fetchResponse);
      response.headers.set('Cache-Control', 'public, max-age=604800'); // Cache for 1 week
      response.headers.set('X-Proxy-Origin', 'ImgNodus-DC');
      
      // Store in cache and return
      await cache.put(request, response.clone());
      return response;

    } catch (e) {
      return new Response('DC Infrastructure Error: ' + e.message, { status: 500 });
    }
  }
};

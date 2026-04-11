export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.slice(1); // Remove leading slash

    // Ignore root and favicon
    if (!path || path === 'favicon.ico') {
      return new Response('ImgNodus S3 Masking Service Active', { status: 200 });
    }

    // Must be 7 characters
    if (path.length !== 7) {
      return new Response('Invalid Image ID', { status: 400 });
    }

    try {
      // Query Firestore REST API
      const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/short_urls/${path}`;
      
      const response = await fetch(firestoreUrl);
      
      if (!response.ok) {
        if (response.status === 404) {
          return new Response('Image Not Found', { status: 404 });
        }
        throw new Error('Firestore Error');
      }

      const data = await response.json();
      const realUrl = data.fields.fullUrl.stringValue;

      // Option 2: Proxy (better masking and allows Cloudflare caching)
      const imageResponse = await fetch(realUrl, {
        cf: {
          cacheTtl: 31536000, // 1 year
          cacheEverything: true,
        }
      });

      // Clone the response to add custom caching headers
      const proxiedResponse = new Response(imageResponse.body, imageResponse);
      proxiedResponse.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      proxiedResponse.headers.set('X-ImgNodus-Proxy', 'True');
      
      return proxiedResponse;

    } catch (err) {
      return new Response('Internal Server Error: ' + err.message, { status: 500 });
    }
  }
}

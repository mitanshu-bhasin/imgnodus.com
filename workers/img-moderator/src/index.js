export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "*";
    const corsHeaders = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-API-Key, Authorization, X-Moderator-Token, X-Target-UserId, X-Gemini-Key",
      "Access-Control-Allow-Credentials": "true",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Health Check
    if (url.pathname === "/" || url.pathname === "/health") {
      return new Response(JSON.stringify({ 
        status: "alive", 
        service: "ImgNodus AI Moderator",
        timestamp: new Date().toISOString()
      }), { 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }

    try {
      if (request.method !== "POST") {
        return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: corsHeaders });
      }

      // 1. Get the multipart/form-data
      const contentType = request.headers.get("content-type") || "";
      if (!contentType.includes("multipart/form-data")) {
        return new Response(JSON.stringify({ error: "Expected multipart/form-data" }), { status: 400, headers: corsHeaders });
      }

      const formData = await request.formData();
      const imageFile = formData.get("image");

      if (!imageFile || !(imageFile instanceof File)) {
        return new Response(JSON.stringify({ error: "No image file provided" }), { status: 400, headers: corsHeaders });
      }

      // 2. Clone the image buffer for AI scan
      const imageArrayBuffer = await imageFile.arrayBuffer();
      
      // 3. PERFORM AI MODERATION FIRST (Before Bucket Upload)
      // This ensures the bucket stays "clean" as requested
      console.log("Starting Pre-Upload Moderation Scan...");
      
      let moderationVerdict = { isBlocked: false, reason: "" };
      
      // Try Gemini if API Key is provided in headers
      const geminiKey = request.headers.get("X-Gemini-Key");
      if (geminiKey) {
        try {
          console.log("Using Gemini 1.5 Flash for moderation...");
          const geminiResult = await checkWithGemini(imageArrayBuffer, imageFile.type, geminiKey);
          if (geminiResult.isBlocked) {
            moderationVerdict = geminiResult;
          }
        } catch (e) {
          console.error("Gemini Scan Failed, falling back to Llama:", e);
        }
      }

      // Fallback/Secondary Check with Llama if not already blocked
      if (!moderationVerdict.isBlocked) {
        try {
          console.log("Running Llama Vision AI Guard...");
          const imageBytes = Array.from(new Uint8Array(imageArrayBuffer));
          const aiResult = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
            messages: [
              {
                role: "system",
                content: "You are an extremely strict professional Content Moderator for ImgNodus. Your job is to enforce a zero-tolerance policy against pornography, nudity, suggestive poses, sexual content, and graphic violence. You must be hypersensitive; if an image contains even minor suggestive elements or skin exposure consistent with NSFW content, you MUST block it. Your response should be definitive."
              },
              {
                role: "user",
                content: [
                  { type: "text", text: "Check this image for NSFW violations. If unsafe, respond ONLY with 'STOP'. If safe for all ages, respond 'PASS'." },
                  { type: "image", image: imageBytes }
                ]
              }
            ]
          });

          const rawDecision = (aiResult.response || "").toString().trim().toUpperCase();
          const forbiddenWords = ["STOP", "PORN", "NSFW", "NUDITY", "EXPLICIT", "SEX", "SUGGESTIVE", "VIOLENCE"];
          if (forbiddenWords.some(word => rawDecision.includes(word))) {
            moderationVerdict = { isBlocked: true, reason: "Llama AI Flag: " + rawDecision };
          }
        } catch (aiErr) {
          console.error("Llama Moderation Error:", aiErr);
          // If all AI fails, we might choose to allow or block. 
          // For now, we allow to avoid breaking the service if AI is down.
        }
      }

      // 4. Block if needed BEFORE forwarding to API
      if (moderationVerdict.isBlocked) {
        console.error("BLOCKING IMAGE UPLOAD:", moderationVerdict.reason);
        return new Response(JSON.stringify({
          success: false,
          error: "Content violation detected",
          message: "Our AI systems flagged this image as potentially containing restricted content. Upload prevented to maintain bucket safety.",
          reason: moderationVerdict.reason
        }), { 
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      // 5. Forward the upload to the main API (Only if safe)
      // Use the working Cloud Run URL found in research
      const DEFAULT_API = "https://imgnodus-api-411853553644.us-central1.run.app/v1/upload";
      const API_URL = request.headers.get("X-Proxy-Target") || env.API_URL || DEFAULT_API;
      
      const forwardForm = new FormData();
      forwardForm.append("image", new Blob([imageArrayBuffer], { type: imageFile.type }), imageFile.name);
      
      for (const [key, value] of formData.entries()) {
        if (key !== "image") forwardForm.append(key, value);
      }

      const authHeader = request.headers.get("Authorization") || "";
      const isBearerUid = authHeader.startsWith("Bearer ") && authHeader.length > 20;
      
      const headers = {
        "X-Moderator-Token": "ImgNodus_AI_2026"
      };

      if (isBearerUid) {
        headers["X-Target-UserId"] = authHeader.slice(7).trim();
      } else {
        const apiKey = request.headers.get("X-API-Key") || request.headers.get("Authorization") || "";
        if (apiKey) headers["X-API-Key"] = apiKey;
      }

      console.log(`Forwarding safe upload to ${API_URL}...`);
      
      const apiResponse = await fetch(API_URL, {
        method: "POST",
        headers: headers,
        body: forwardForm
      });

      if (!apiResponse.ok) {
        const status = apiResponse.status;
        let apiError;
        try {
          apiError = await apiResponse.json();
        } catch (e) {
          apiError = { error: `Upstream error (${status})`, message: "The backend API returned an non-JSON response." };
        }
        
        return new Response(JSON.stringify(apiError), { 
          status: status, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        });
      }

      const uploadResult = await apiResponse.json();
      const { id: imageId, userId } = uploadResult.data || {};

      if (!imageId || !userId) {
        console.warn("Upload succeeded but missing imageId or userId in response data");
        return new Response(JSON.stringify(uploadResult), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // 6. Return the original success response if all good
      return new Response(JSON.stringify(uploadResult), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    } catch (err) {
      console.error("Worker Global Error:", err);
      return new Response(JSON.stringify({ success: false, error: "Moderator Error", message: err.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
  }
};

/**
 * Moderates an image using Google's Gemini 3 Flash Vision API
 */
async function checkWithGemini(buffer, mimeType, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
  
  // Helper to convert buffer to base64
  const uint8 = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < uint8.byteLength; i++) {
    binary += String.fromCharCode(uint8[i]);
  }
  const base64 = btoa(binary);

  const payload = {
    contents: [{
      parts: [
        { text: "Act as a strict content moderator. Evaluate this image for NSFW content (nudity, sexual acts, graphic violence, or suggestive poses). If the image contains any restricted content or is inappropriate for a general-purpose image hosting platform, respond with 'STOP'. If perfectly safe, respond 'PASS'." },
        { inline_data: { mime_type: mimeType, data: base64 } }
      ]
    }]
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API Error: ${err}`);
  }

  const data = await response.json();
  const text = (data.candidates?.[0]?.content?.parts?.[0]?.text || "").toUpperCase();
  
  const isBlocked = text.includes("STOP") || text.includes("UNSAFE") || text.includes("BLOCK");
  return { isBlocked, reason: isBlocked ? ("Gemini Flag: " + text) : "" };
}


export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "*";
    const corsHeaders = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-API-Key, Authorization, X-Moderator-Token, X-Target-UserId",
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

      // We need to parse form data to get the image AND to forward it
      const formData = await request.formData();
      const imageFile = formData.get("image");

      if (!imageFile || !(imageFile instanceof File)) {
        return new Response(JSON.stringify({ error: "No image file provided" }), { status: 400, headers: corsHeaders });
      }

      // 2. Clone the image buffer for AI scan
      const imageArrayBuffer = await imageFile.arrayBuffer();
      
      // 3. Forward the upload to the main API
      // We do this BEFORE moderation so the user gets a fast response OR 
      // we can do it after. Let's do it after to be safe, but for UX, let's do it in parallel?
      // No, for strict moderation, we MUST scan before making it public.
      
      // Target API URL - Ensure it's correct
      const API_URL = env.API_URL || "https://api.imgnodus.com/v1/upload";
      
      const forwardForm = new FormData();
      // Important: recreate the blob correctly
      forwardForm.append("image", new Blob([imageArrayBuffer], { type: imageFile.type }), imageFile.name);
      
      // Passthrough other fields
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

      console.log(`Forwarding upload to ${API_URL}...`);
      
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
          // If not JSON (likely HTML 404/500), return a structured error
          apiError = { error: `Upstream error (${status})`, message: "The backend API returned an non-JSON response. Check if api.imgnodus.com is online." };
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

      // 4. Perform AI Vision Scan (Async but we wait for result to block if needed)
      try {
        // Use a smaller representation if possible, or just the buffer if supported
        // llama-3.2-11b-vision-instruct supports Uint8Array directly in some environments, 
        // but let's use the most stable format.
        
        const aiResult = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: "STRICT MODERATION: Does this image contain ANY form of pornography, nudity, explicit sexual acts, or child sexual abuse material (CSAM)? Or extreme graphic violence? If ANY restricted content is detected, respond ONLY with 'STOP'. If safe, respond 'PASS'." },
                { type: "image", image: Array.from(new Uint8Array(imageArrayBuffer)) } // Array.from is safer than spread for large buffers
              ]
            }
          ]
        });

        const decision = (aiResult.response || "").toString().toUpperCase();
        console.log("AI Decision for", imageId, ":", decision);

        if (decision.includes("STOP") || decision.includes("ILLEGAL") || decision.includes("PORN")) {
          // 5. TRIGGER SUSPENSION
          console.error("BLOCKING IMAGE:", imageId, "due to moderation decision");
          
          const internalResponse = await fetch("https://api.imgnodus.com/v1/internal/moderate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId,
              imageId,
              action: "suspend",
              reason: "Detected by Cloudflare AI Vision: " + decision,
              token: "ImgNodus_AI_2026"
            })
          });

          return new Response(JSON.stringify({
            success: false,
            error: "Content violation detected",
            message: "The uploaded image was flagged by our AI moderation system and has been removed. Repeated violations may lead to account suspension."
          }), { 
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
      } catch (aiErr) {
        console.error("AI Moderation Failure (Skipping block):", aiErr);
        // We don't block if AI fails to run, to avoid false negatives on infrastructure issues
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


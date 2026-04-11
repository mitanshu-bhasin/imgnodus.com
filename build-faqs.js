const fs = require('fs');
const path = require('path');

const faqPath = path.join(__dirname, 'faq');
if (!fs.existsSync(faqPath)) {
    fs.mkdirSync(faqPath);
}

// 55 sample FAQs
const faqs = [
  { q: "What is ImgNodus?", a: "ImgNodus is a high-performance image hosting and nodal infrastructure platform." },
  { q: "How do I upload an image?", a: "You can upload images via our Dashboard or using our Developer API." },
  { q: "Is WebP conversion automatic?", a: "Yes, we automatically convert supported image formats to WebP for optimal delivery." },
  { q: "What is the maximum file size for uploads?", a: "The maximum file size per upload is 5MB." },
  { q: "How many edge nodes do you have?", a: "We have over 200+ global edge nodes to serve your images quickly." },
  { q: "What is the free tier?", a: "The free tier includes 100MB of storage and 10GB of bandwidth." },
  { q: "How much does the Pro tier cost?", a: "The Pro tier costs ₹1,999/month, providing 50GB storage and 1TB bandwidth." },
  { q: "How do I generate an API key?", a: "You can generate an API key from the Settings section of your ImgNodus Dashboard." },
  { q: "Can I use ImgNodus commercially?", a: "Yes, both our Free and Pro tiers support commercial usage within their respective limits." },
  { q: "Is there an SDK available?", a: "ImgNodus provides developer-friendly SDKs for multiple languages, starting with JavaScript and Node.js." },
  { q: "Do you support custom domains?", a: "Custom domains are supported on the Pro tier." },
  { q: "What payment methods do you accept?", a: "We accept PayPal, credit cards, and UPI via Razorpay." },
  { q: "How secure are my uploaded images?", a: "All images are stored on secure Cloud Storage buckets with encrypted transfer (HTTPS)." },
  { q: "Can I delete an uploaded image?", a: "Yes, you can manage and delete your images via the dashboard or API at any time." },
  { q: "Are there rate limits on the API?", a: "Yes, the Free tier has a limit of 100 uploads per hour." },
  { q: "How do I reset my password?", a: "You can reset your password using the 'Forgot Password' link on the login page." },
  { q: "Do you provide analytics?", a: "Yes, we provide bandwidth and bandwidth usage analytics in your dashboard." },
  { q: "Can I resize images automatically?", a: "We currently offer automatic WebP conversion, but dynamic resizing is on our roadmap." },
  { q: "Is my data backed up?", a: "Yes, we ensure redundant backups across our cloud infrastructure." },
  { q: "Do you support GIF files?", a: "Yes, we support uploading animated GIFs." },
  { q: "What happens if I exceed my bandwidth limit?", a: "You will be notified, and you may need to upgrade to continue serving images without interruption." },
  { q: "How do I cancel my subscription?", a: "You can cancel your subscription from the Billing section of the dashboard at any time." },
  { q: "Is there a refund policy?", a: "We offer a 7-day money-back guarantee for unused bandwidth on Pro plans." },
  { q: "Do I need to sign a contract?", a: "No, ImgNodus offers a pay-as-you-go and highly flexible monthly subscription model." },
  { q: "Can ImgNodus handle high traffic?", a: "Yes! Our CDN is designed specifically for handling heavy traffic loads efficiently." },
  { q: "Do you provide customer support?", a: "Yes, we provide email and chat support. Pro users get priority response times." },
  { q: "How do I report abuse?", a: "Please use the 'Report' button on any hosted image, or contact our support team directly." },
  { q: "What image formats are supported?", a: "We support PNG, JPEG, GIF, WEBP, BMP, and SVG." },
  { q: "Does WebP conversion reduce quality?", a: "Our WebP conversion optimizes for the best balance of visual quality and file size." },
  { q: "Can I prevent direct linking to my images (Hotlink Protection)?", a: "Hotlink protection can be configured via your dashboard settings." },
  { q: "How to integrate with React?", a: "We provide an npm package! Simply `npm i imgnodus-sdk` and start using it in your React app." },
  { q: "How to integrate with Next.js?", a: "The exact same way as React, but you can utilize our SDK within your server-side API routes as well." },
  { q: "Do you support AVIF format?", a: "AVIF support is currently in beta and will be rolled out to all users soon." },
  { q: "How long does a file stay on ImgNodus?", a: "As long as your account is active and you remain within your storage limits." },
  { q: "Can I organize images into folders?", a: "Folders and tags are supported in our Pro-tier Dashboard." },
  { q: "What is Explyra?", a: "Explyra is the parent organization behind the creation and maintenance of ImgNodus." },
  { q: "Do you offer an enterprise plan?", a: "Yes, please contact our sales team at sales@explyra.com for enterprise inquiries." },
  { q: "How can I verify the status of my API request?", a: "Our API responses always return standard HTTP status codes along with a JSON body." },
  { q: "Can I upload multiple files at once?", a: "Our Dashboard supports bulk uploading. The API supports concurrent upload requests." },
  { q: "Is ImgNodus GDPR compliant?", a: "Yes, we are actively following data protection laws including GDPR." },
  { q: "Where are the servers located?", a: "Our core nodes are in the US and India, with Edge caching across 200+ cities globally." },
  { q: "Can I disable public access to certain images?", a: "Private images are a feature exclusive to the Pro plan." },
  { q: "Does ImgNodus use Firebase?", a: "Yes, we orchestrate some of our storage pipelines through secure Firebase instances." },
  { q: "Is there a status page?", a: "Yes, you can view our platform's uptime at status.imgnodus.com." },
  { q: "Can I change the email attached to my account?", a: "Yes, this can be changed in your profile settings." },
  { q: "Are there any hidden fees?", a: "None. We believe in transparent pricing." },
  { q: "How do I upgrade from Free to Pro?", a: "Click on 'Upgrade' in your dashboard, select the Pro plan, and complete checkout via Razorpay." },
  { q: "Do I get a receipt for my payment?", a: "Yes, invoices are emailed after successful transactions and are always available in your billing tab." },
  { q: "How frequently is the CDN cache cleared?", a: "We respect standard cache-headers. You can also manually purge the CDN cache via the dashboard." },
  { q: "What should I do if my image doesn't upload?", a: "Check your internet connection, ensure the file is under 5MB, and that your API key is correct." },
  { q: "Do you support image watermarking?", a: "Image watermarking API endpoints are coming in Q3 2026." },
  { q: "What happens if I delete an image?", a: "Deleting an image immediately removes it from our primary storage, and it will drop from CDN caches within 24 hours." },
  { q: "Can I recover a deleted image?", a: "No, deletion is permanent. Please ensure you have backups of important assets." },
  { q: "Is the documentation helpful?", a: "Yes! Our documentation covers APIs, best practices, and integration guides." },
  { q: "Where can I find the API key?", a: "Inside your ImgNodus Dashboard, navigate to the 'Developers' tab to copy your API key." },
  { q: "Are there any limits on image dimensions?", a: "While file size is capped at 5MB, we recommend keeping dimensions below 4K resolution (3840x2160) for optimal processing." }
];

// Write individual FAQ pages
faqs.forEach((faq, index) => {
    const id = index + 1;
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>FAQ ${id} - ImgNodus</title>
    <link rel="stylesheet" href="../css/index.css">
    <style>
        body { background: #fafafa; color: #333; font-family: 'Inter', sans-serif; display: flex; flex-direction: column; align-items: center; padding: 50px 20px; }
        .faq-card { background: #fff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.05); max-width: 600px; width: 100%; border-top: 4px solid #2563eb; }
        h1 { font-size: 1.5rem; color: #1e293b; margin-bottom: 20px; }
        p { font-size: 1.1rem; color: #475569; line-height: 1.6; }
        .back-link { margin-top: 30px; display: inline-block; color: #2563eb; text-decoration: none; font-weight: 500; }
        .back-link:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class="faq-card">
        <h1>${faq.q}</h1>
        <p>${faq.a}</p>
        <a href="index.html" class="back-link">&larr; Back to FAQ Hub</a>
    </div>
</body>
</html>`;
    
    fs.writeFileSync(path.join(faqPath, `faq-${id}.html`), htmlContent);
});

// Also create a JSON context file for the AI
const faqContext = { faqs };
fs.writeFileSync(path.join(faqPath, 'faq-data.json'), JSON.stringify(faqContext, null, 2));

console.log('FAQs generated successfully!');

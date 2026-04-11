# Imagerazor Developer API (v1)

Welcome to the Imagerazor API. This documentation will help you integrate our high-performance image infrastructure into your own applications.

## Authentication

All API requests require an API key passed in the `Authorization` header as a Bearer token. You can find your API key in your [Imagerazor Dashboard](dashboard.html).

```bash
Authorization: Bearer YOUR_API_KEY
```

## Upload Image

Upload an image and receive an optimized WebP URL.

**Endpoint:** `POST https://api.imagerazor.com/v1/upload`

### Parameters

| Name | Type | Description |
| :--- | :--- | :--- |
| `file` | `file` | The image file to upload (Max 5MB) |
| `convert` | `boolean` | (Optional) Defaults to `true`. Whether to convert to WebP. |

### Example Request (JavaScript)

```javascript
const formData = new FormData();
formData.append('file', imageFile);

const response = await fetch('https://api.imagerazor.com/v1/upload', {
    method: 'POST',
    headers: {
        'Authorization': 'Bearer YOUR_API_KEY'
    },
    body: formData
});

const result = await response.json();
console.log(result.url); // https://firebasestorage.googleapis.com/...
```

### Response

```json
{
  "status": "success",
  "url": "https://imagerazor.com/assets/u/12345.webp",
  "size": 45678,
  "original_name": "photo.jpg"
}
```

## Quotas & Limits

- **Storage**: 100MB per account.
- **Bandwidth**: 10GB per month.
- **Rate Limit**: 100 uploads per hour.

---
© 2026 Imagerazor by Explyra

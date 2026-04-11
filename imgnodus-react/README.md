# @imgnodus/imgnodus-react

The official React SDK for **ImgNodus**, the AI-native image infrastructure for modern developers.

## Features

- 🚀 **Seamless Uploads**: Easy-to-use hooks for uploading images to ImgNodus.
- 🎨 **Auto-Optimization**: Built-in support for WebP conversion and intelligent delivery.
- 🛡️ **Type Safe**: Fully written in TypeScript with robust definitions.
- 🔌 **Context Driven**: Manage your API keys globally with a single provider.

## Installation

```bash
npm install @imgnodus/imgnodus-react
# or
yarn add @imgnodus/imgnodus-react
```

## Quick Start

### 1. Wrap your app with `ImgNodusProvider`

```tsx
import { ImgNodusProvider } from '@imgnodus/imgnodus-react';

function App() {
  return (
    <ImgNodusProvider config={{ apiKey: 'YOUR_API_KEY' }}>
      <YourAppContent />
    </ImgNodusProvider>
  );
}
```

### 2. Use the `useImgNodus` hook to upload images

```tsx
import { useImgNodus } from '@imgnodus/imgnodus-react';

function UploadComponent() {
  const { upload, isUploading, error } = useImgNodus();

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const result = await upload(file);
        console.log('Optimized URL:', result.url);
      } catch (err) {
        console.error('Upload failed:', err);
      }
    }
  };

  return (
    <div>
      <input type="file" onChange={handleFileChange} disabled={isUploading} />
      {isUploading && <p>Uploading to ImgNodus...</p>}
      {error && <p style={{ color: 'red' }}>{error.message}</p>}
    </div>
  );
}
```

### 3. Display images with `ImgNodusImage`

```tsx
import { ImgNodusImage } from '@imgnodus/imgnodus-react';

function Gallery() {
  return (
    <ImgNodusImage 
      src="https://api.imgnodus.com/u/abc1234.webp" 
      alt="Optimized Image"
      className="rounded-lg shadow-md"
    />
  );
}
```

## API Reference

### `ImgNodusProvider`
Configures the SDK with your account details.
- `config.apiKey`: Your ImgNodus Bearer token.
- `config.baseUrl`: (Optional) Defaults to `https://api.imgnodus.com/v1`.

### `useImgNodus()`
Returns an object containing:
- `upload(file: File, options?: { convert: boolean })`: Function to upload an image.
- `isUploading`: Boolean state indicating active upload.
- `error`: Error object if the last upload failed.

### `ImgNodusImage`
An optimized image component. Supports all standard `<img>` attributes.

## License

MIT © [ImgNodus](https://imgnodus.com)

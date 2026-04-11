import React, { createContext, useContext, ReactNode, useState } from 'react';

// Types
export interface ImgNodusConfig {
  apiKey: string;
  baseUrl?: string;
}

export interface UploadResponse {
  status: string;
  url: string;
  size: number;
  original_name: string;
  shortId?: string;
}

export interface ImgNodusState {
  apiKey: string;
  baseUrl: string;
}

// Context
const ImgNodusContext = createContext<ImgNodusState | undefined>(undefined);

// Provider Component
export const ImgNodusProvider: React.FC<{ config: ImgNodusConfig; children: ReactNode }> = ({ config, children }) => {
  const state: ImgNodusState = {
    apiKey: config.apiKey,
    baseUrl: config.baseUrl || 'https://api.imgnodus.com/v1',
  };

  return (
    <ImgNodusContext.Provider value={state}>
      {children}
    </ImgNodusContext.Provider>
  );
};

// Hook
export const useImgNodus = () => {
  const context = useContext(ImgNodusContext);
  if (!context) {
    throw new Error('useImgNodus must be used within an ImgNodusProvider');
  }

  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const upload = async (file: File, options?: { convert?: boolean }): Promise<UploadResponse> => {
    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (options?.convert !== undefined) {
        formData.append('convert', String(options.convert));
      }

      const response = await fetch(`${context.baseUrl}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${context.apiKey}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result: UploadResponse = await response.json();
      setIsUploading(false);
      return result;
    } catch (err: any) {
      const errorObj = err instanceof Error ? err : new Error(err.message || 'Unknown error');
      setError(errorObj);
      setIsUploading(false);
      throw errorObj;
    }
  };

  return { upload, isUploading, error };
};

// Component
export interface ImgNodusImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  optimize?: boolean;
}

export const ImgNodusImage: React.FC<ImgNodusImageProps> = ({ src, optimize = true, ...props }) => {
  return (
    <img 
      src={src} 
      loading="lazy"
      style={{ maxWidth: '100%', height: 'auto', ...props.style }}
      {...props} 
    />
  );
};

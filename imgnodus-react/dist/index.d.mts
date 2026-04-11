import React, { ReactNode } from 'react';

interface ImgNodusConfig {
    apiKey: string;
    baseUrl?: string;
}
interface UploadResponse {
    status: string;
    url: string;
    size: number;
    original_name: string;
    shortId?: string;
}
interface ImgNodusState {
    apiKey: string;
    baseUrl: string;
}
declare const ImgNodusProvider: React.FC<{
    config: ImgNodusConfig;
    children: ReactNode;
}>;
declare const useImgNodus: () => {
    upload: (file: File, options?: {
        convert?: boolean;
    }) => Promise<UploadResponse>;
    isUploading: boolean;
    error: Error | null;
};
interface ImgNodusImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    src: string;
    optimize?: boolean;
}
declare const ImgNodusImage: React.FC<ImgNodusImageProps>;

export { type ImgNodusConfig, ImgNodusImage, type ImgNodusImageProps, ImgNodusProvider, type ImgNodusState, type UploadResponse, useImgNodus };

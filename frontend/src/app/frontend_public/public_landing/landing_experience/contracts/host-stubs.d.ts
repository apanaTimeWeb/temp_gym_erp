// SUBMODULE OWNERSHIP: Ambient fallback declarations for isolated module checks only.
// Real project types must come from the host. This file is not a runtime implementation.
declare module '@/lib/api' {
  export interface ValidationErrorItem { field: string; message: string }
  export interface ApiSuccess<T> { success: true; message: string; data: T; requestId: string; meta?: { total:number; page:number; limit:number; totalPages:number; hasNextPage:boolean; hasPrevPage:boolean } }
  export interface ApiFailure { success: false; message: string; data: null; errorCode: string; statusCode: number; requestId: string; error?: string; validationErrors?: ValidationErrorItem[] }
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
  export function apiFetch(endpoint: string, options?: RequestInit): Promise<Response>;
  export function apiFetch<T>(endpoint: string, options?: RequestInit & {auth?:boolean}): Promise<T>;
}
declare module '@/config/env' {
  export interface AppEnv {
    NODE_ENV: string;
    NEXT_PUBLIC_API_URL: string;
    NEXT_PUBLIC_AUTH_DEMO_MODE: 'true' | 'false';
    NEXT_PUBLIC_API_DEMO_MODE: 'true' | 'false';
    NEXT_PUBLIC_LANDING_FACEBOOK_URL: string;
    NEXT_PUBLIC_LANDING_INSTAGRAM_URL: string;
    NEXT_PUBLIC_LANDING_X_URL: string;
    NEXT_PUBLIC_LANDING_YOUTUBE_URL: string;
    NEXT_PUBLIC_LANDING_EMAIL: string;
    NEXT_PUBLIC_LANDING_PHONE: string;
    NEXT_PUBLIC_LANDING_ADDRESS: string;
    NEXT_PUBLIC_GYM_NAME: string;
    NEXT_PUBLIC_GYM_PHONE: string;
  }
  export const env: Readonly<AppEnv>;
  export default env;
}
declare module '@/lib/logger' {
  export const logger: {info(message:string,...args:unknown[]):void; warn(message:string,...args:unknown[]):void; error(message:string,...args:unknown[]):void;debug(message:string,...args:unknown[]):void};
}
declare module '@/lib/socket' {
  export const socketService: {subscribe<T>(event:string,cb:(data:T)=>void):()=>void;emit(event:string,payload:unknown):void};
}
declare module '@/lib/display_value' { export function displayValue(value:unknown):string }
declare module '@/components/ThemeToggle' {
  import type React from 'react';
  export function ThemeToggle(): React.JSX.Element;
  export default ThemeToggle;
}
declare module '@/components/ui/*' {
  import type React from 'react';
  export type StubComponentProps = React.PropsWithChildren<Record<string,unknown>>;
  const Component: React.FC<StubComponentProps>;
  export default Component;
  export const Button: React.FC<StubComponentProps>;
  export const Dialog: React.FC<StubComponentProps>;
  export const Input: React.FC<StubComponentProps>;
  export const Card: React.FC<StubComponentProps>;
}

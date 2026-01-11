import type { Request } from 'express';

// Authenticated request with user info
export interface AuthenticatedRequest extends Request {
  user: {
    uid: string;
    email?: string;
  };
  requestId: string;
}

// Standard API response types
export interface ApiResponse<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

export type ApiResult<T> = ApiResponse<T> | ApiError;

// Error codes
export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'GONE'
  | 'PAYLOAD_TOO_LARGE'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

// Pagination
export interface PaginationParams {
  limit: number;
  cursor?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    nextCursor: string | null;
    hasMore: boolean;
    total?: number;
  };
}

// Domain models (API representations with ISO strings)
export interface Note {
  id: string;
  title: string;
  content: string;
  frontmatter: Record<string, unknown>;
  collectionIds: string[];
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
  trashedAt?: string;
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  storagePath: string;
  url: string;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  defaultTemplateId?: string;
  frontmatterSchema?: FrontmatterField[];
  createdAt: string;
  updatedAt: string;
  noteCount?: number;
}

export interface FrontmatterField {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'array';
  required: boolean;
  defaultValue?: unknown;
}

export interface Template {
  id: string;
  name: string;
  content: string;
  collectionId?: string;
  createdAt: string;
  updatedAt: string;
}

// Health check
export interface HealthStatus {
  status: 'ok' | 'degraded' | 'unhealthy';
  timestamp: string;
  version?: string;
}

// Metrics
export interface Metrics {
  uptime: number;
  requests: {
    total: number;
    successful: number;
    failed: number;
  };
  latency: {
    avg: number;
    p95: number;
    p99: number;
  };
}

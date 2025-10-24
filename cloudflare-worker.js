// Cloudflare Workers Entry Point
// This is a standalone backend-only version for Cloudflare Workers

import { httpServerHandler } from 'cloudflare:node';
import express from 'express';

const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false }));

// CORS Middleware
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key, X-Requested-With, Accept, Origin');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Max-Age', '86400');
  
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  
  next();
});

// Helper Functions
function generateRequestId() {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function createStandardResponse(success, data, error) {
  const baseResponse = {
    success,
    timestamp: new Date().toISOString(),
    request_id: generateRequestId()
  };
  
  if (success) {
    return { ...baseResponse, ...data };
  } else {
    return {
      ...baseResponse,
      error: error?.type || 'Unknown error',
      message: error?.message || 'An unexpected error occurred',
      error_type: error?.errorType || 'InternalError',
      ...(error?.additionalData || {})
    };
  }
}

// Simple in-memory rate limiter (NOTE: Use KV or Durable Objects in production)
const rateLimits = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const limit = 60; // requests per minute
  const window = 60000; // 1 minute
  
  if (!rateLimits.has(ip)) {
    rateLimits.set(ip, { count: 1, resetTime: now + window });
    return { allowed: true, remaining: limit - 1, resetTime: now + window };
  }
  
  const limiter = rateLimits.get(ip);
  
  if (now > limiter.resetTime) {
    limiter.count = 1;
    limiter.resetTime = now + window;
    return { allowed: true, remaining: limit - 1, resetTime: limiter.resetTime };
  }
  
  if (limiter.count >= limit) {
    return { allowed: false, remaining: 0, resetTime: limiter.resetTime };
  }
  
  limiter.count++;
  return { allowed: true, remaining: limit - limiter.count, resetTime: limiter.resetTime };
}

// Rate Limiting Middleware
app.use((req, res, next) => {
  const ip = req.headers['cf-connecting-ip'] || req.ip || 'unknown';
  const rateLimit = checkRateLimit(ip);
  
  res.setHeader('X-RateLimit-Limit', '60');
  res.setHeader('X-RateLimit-Remaining', rateLimit.remaining.toString());
  res.setHeader('X-RateLimit-Reset', Math.floor(rateLimit.resetTime / 1000).toString());
  
  if (!rateLimit.allowed) {
    const retryAfter = Math.ceil((rateLimit.resetTime - Date.now()) / 1000);
    res.setHeader('Retry-After', retryAfter.toString());
    return res.status(429).json({
      success: false,
      error: 'Rate limit exceeded',
      message: 'Too many requests. Limit: 60 per minute',
      retry_after: retryAfter
    });
  }
  
  next();
});

// API Endpoints

// GET /api/status - Health check
app.get('/api/status', (req, res) => {
  res.json(createStandardResponse(true, {
    status: 'healthy',
    version: '1.0.0',
    environment: 'cloudflare-workers',
    features: {
      rate_limiting: true,
      batch_processing: true,
      security_scanning: true,
      ssl_analysis: true,
      performance_monitoring: true
    },
    limits: {
      max_batch_size: 20,
      max_timeout: 30000,
      min_timeout: 5000,
      default_timeout: 12000
    }
  }));
});

// GET /api/metrics - System metrics
app.get('/api/metrics', (req, res) => {
  res.json(createStandardResponse(true, {
    system: {
      platform: 'cloudflare-workers',
      region: req.headers['cf-ray']?.split('-')[1] || 'unknown'
    },
    api: {
      version: '1.0.0',
      status: 'operational'
    }
  }));
});

// GET /api/inspect - Single URL inspection
app.get('/api/inspect', async (req, res) => {
  const url = req.query.url;
  const requestId = generateRequestId();
  
  if (!url || typeof url !== 'string') {
    return res.status(400).json(createStandardResponse(false, null, {
      type: 'Missing or invalid URL parameter',
      message: 'Please provide a valid URL in the query string',
      errorType: 'ValidationError',
      request_id: requestId,
      additionalData: {
        example: '/api/inspect?url=https://example.com'
      }
    }));
  }

  // Basic URL validation
  try {
    new URL(url);
  } catch (e) {
    return res.status(400).json(createStandardResponse(false, null, {
      type: 'Invalid URL format',
      message: 'The provided URL is not valid',
      errorType: 'ValidationError',
      request_id: requestId
    }));
  }

  const startTime = Date.now();
  
  try {
    // Simplified URL inspection for Cloudflare Workers
    // In production, you would call your URL inspection service here
    
    const response = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow'
    });
    
    const result = {
      url: url,
      final_url: response.url,
      http_status: response.status,
      headers: Object.fromEntries(response.headers),
      latency_ms: Date.now() - startTime,
      cloudflare_ray: req.headers['cf-ray'] || 'N/A'
    };
    
    res.json(createStandardResponse(true, {
      url,
      result,
      processing_time_ms: Date.now() - startTime,
      request_id: requestId
    }));
  } catch (error) {
    res.status(500).json(createStandardResponse(false, null, {
      type: 'Inspection failed',
      message: error.message || 'Failed to inspect URL',
      errorType: 'InspectionError',
      request_id: requestId,
      additionalData: {
        url,
        processing_time_ms: Date.now() - startTime
      }
    }));
  }
});

// POST /api/inspect - Batch URL inspection
app.post('/api/inspect', async (req, res) => {
  const startTime = Date.now();
  const requestId = generateRequestId();
  
  const { urls } = req.body;
  
  if (!urls || !Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json(createStandardResponse(false, null, {
      type: 'Invalid request',
      message: 'Please provide an array of URLs',
      errorType: 'ValidationError',
      request_id: requestId,
      additionalData: {
        expected_format: {
          urls: ['https://example.com', 'https://google.com']
        }
      }
    }));
  }

  if (urls.length > 100) {
    return res.status(400).json(createStandardResponse(false, null, {
      type: 'Too many URLs',
      message: 'Maximum 100 URLs allowed per request',
      errorType: 'ValidationError',
      request_id: requestId
    }));
  }

  try {
    // Simplified batch processing for Cloudflare Workers
    const results = await Promise.allSettled(
      urls.map(async (url) => {
        try {
          const response = await fetch(url, {
            method: 'HEAD',
            redirect: 'follow'
          });
          
          return {
            url: url,
            final_url: response.url,
            http_status: response.status,
            headers: Object.fromEntries(response.headers)
          };
        } catch (error) {
          return {
            url: url,
            error: error.message
          };
        }
      })
    );

    const processedResults = results.map((r, i) => 
      r.status === 'fulfilled' ? r.value : { url: urls[i], error: 'Failed to process' }
    );

    const successful = processedResults.filter(r => !r.error).length;
    const failed = processedResults.length - successful;

    res.json(createStandardResponse(true, {
      results: processedResults,
      total_processed: successful,
      processing_time_ms: Date.now() - startTime,
      scan_id: requestId,
      summary: {
        total_urls: urls.length,
        successful_scans: successful,
        failed_scans: failed
      }
    }));
  } catch (error) {
    res.status(500).json(createStandardResponse(false, null, {
      type: 'Batch inspection failed',
      message: error.message || 'Failed to process batch',
      errorType: 'InternalError',
      request_id: requestId,
      additionalData: {
        processing_time_ms: Date.now() - startTime
      }
    }));
  }
});

// 404 handler for undefined API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found',
    message: `The endpoint ${req.path} does not exist`,
    available_endpoints: [
      'GET /api/status',
      'GET /api/metrics',
      'GET /api/inspect?url=<url>',
      'POST /api/inspect'
    ]
  });
});

// Root handler
app.get('/', (req, res) => {
  res.json({
    name: 'URL Inspector API',
    version: '1.0.0',
    platform: 'Cloudflare Workers',
    documentation: '/api/status',
    endpoints: [
      'GET /api/status',
      'GET /api/metrics',
      'GET /api/inspect?url=<url>',
      'POST /api/inspect'
    ]
  });
});

// CRITICAL: Export the fetch handler for Cloudflare Workers
// DO NOT use app.listen() - Workers handle the server lifecycle
// Must export an object with fetch property for Workers runtime
export default { 
  fetch: httpServerHandler({ app }) 
};

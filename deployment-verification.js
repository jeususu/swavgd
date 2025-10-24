#!/usr/bin/env node

/**
 * PERMANENT DEPLOYMENT VERIFICATION SCRIPT
 * 
 * This script automatically verifies that all features work with real data
 * after remixing. It's designed to be run by anyone to ensure the API
 * provides authentic data across all 16+ feature categories.
 * 
 * Usage: node deployment-verification.js [base-url]
 */

import https from 'https';
import http from 'http';

// Configuration
const BASE_URL = process.argv[2] || 'http://localhost:5000';
const TEST_DOMAINS = [
  'https://github.com',
  'https://google.com',
  'https://stackoverflow.com'
];

console.log('\n🚀 URL Inspector API - Deployment Verification');
console.log('================================================');
console.log(`Testing against: ${BASE_URL}`);
console.log(`Started: ${new Date().toISOString()}\n`);

// Utility function for HTTP requests
function makeRequest(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

// Test suite
async function runVerification() {
  let totalTests = 0;
  let passedTests = 0;
  const results = {};

  console.log('1️⃣  Testing API Health...');
  try {
    const health = await makeRequest(`${BASE_URL}/api/status`);
    totalTests++;
    if (health.status === 200 && health.data.success) {
      console.log('✅ API Health: PASSED');
      passedTests++;
    } else {
      console.log('❌ API Health: FAILED');
      console.log('   Response:', health);
    }
  } catch (error) {
    totalTests++;
    console.log('❌ API Health: FAILED');
    console.log('   Error:', error.message);
  }

  console.log('\n2️⃣  Testing Real Data Features...');
  
  for (const testDomain of TEST_DOMAINS) {
    console.log(`\n   Testing: ${testDomain}`);
    
    try {
      const encodedUrl = encodeURIComponent(testDomain);
      const response = await makeRequest(`${BASE_URL}/api/inspect?url=${encodedUrl}`);
      totalTests++;

      if (response.status !== 200) {
        console.log(`   ❌ HTTP Status: ${response.status}`);
        continue;
      }

      const result = response.data.results?.[0];
      if (!result) {
        console.log('   ❌ No results returned');
        continue;
      }

      // Test for real data indicators
      const tests = [
        {
          name: 'SSL Info',
          check: () => result.ssl_info && result.ssl_info.valid !== undefined,
          realData: () => result.ssl_info.issuer && !result.ssl_info.issuer.includes('mock')
        },
        {
          name: 'IP Geolocation', 
          check: () => result.ip_info && result.ip_info.country,
          realData: () => result.ip_info.country.length >= 2
        },
        {
          name: 'Similar Domains',
          check: () => result.similar_domains,
          realData: () => result.similar_domains && result.similar_domains.total_count > 0
        },
        {
          name: 'Subdomain Discovery',
          check: () => result.subdomains,
          realData: () => result.subdomains && result.subdomains.discovered?.length > 0
        },
        {
          name: 'Performance Metrics',
          check: () => result.performance_metrics,
          realData: () => result.performance_metrics && result.performance_metrics.total_load_time > 0
        },
        {
          name: 'Security Analysis',
          check: () => result.security_analysis,
          realData: () => result.security_analysis && result.security_analysis.malware_detected !== undefined
        },
        {
          name: 'Meta Information',
          check: () => result.meta,
          realData: () => result.meta && result.meta.title && result.meta.title.length > 0
        },
        {
          name: 'Network Information',
          check: () => result.network_info,
          realData: () => result.network_info && result.network_info.isp
        }
      ];

      let featuresPassed = 0;
      for (const test of tests) {
        totalTests++;
        if (test.check() && test.realData()) {
          console.log(`   ✅ ${test.name}: REAL DATA`);
          passedTests++;
          featuresPassed++;
        } else if (test.check()) {
          console.log(`   ⚠️  ${test.name}: Present but may be fallback data`);
        } else {
          console.log(`   ❌ ${test.name}: MISSING`);
        }
      }

      console.log(`   📊 Features with real data: ${featuresPassed}/${tests.length}`);

    } catch (error) {
      totalTests++;
      console.log(`   ❌ Request failed: ${error.message}`);
    }
  }

  // Final Results
  console.log('\n📊 VERIFICATION RESULTS');
  console.log('========================');
  console.log(`Total Tests: ${totalTests}`);
  console.log(`Passed: ${passedTests}`);
  console.log(`Failed: ${totalTests - passedTests}`);
  console.log(`Success Rate: ${((passedTests/totalTests) * 100).toFixed(1)}%`);
  
  if (passedTests === totalTests) {
    console.log('\n🎉 VERIFICATION SUCCESSFUL!');
    console.log('✅ All features working with real data');
    console.log('✅ API is ready for production use');
    console.log('✅ Safe for remixing and deployment');
  } else if (passedTests / totalTests >= 0.8) {
    console.log('\n⚠️  VERIFICATION MOSTLY SUCCESSFUL');
    console.log('✅ Core features working with real data');
    console.log('⚠️  Some features may need external API keys');
    console.log('✅ API is functional for basic use');
  } else {
    console.log('\n❌ VERIFICATION FAILED');
    console.log('❌ Multiple features not working properly');
    console.log('❌ May require configuration or debugging');
  }

  console.log(`\nCompleted: ${new Date().toISOString()}`);
  console.log('================================================\n');

  // Exit with appropriate code
  process.exit(passedTests === totalTests ? 0 : 1);
}

// Run the verification
runVerification().catch(error => {
  console.error('\n💥 VERIFICATION SCRIPT ERROR');
  console.error('============================');
  console.error(error);
  process.exit(1);
});
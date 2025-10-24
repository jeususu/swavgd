// Performance testing script
const URLs_TO_TEST = [
  'https://example.com',
  'https://github.com',  
  'https://google.com'
];

async function testPerformance() {
  console.log('🚀 Testing URL Inspector Performance...\n');
  
  const results = [];
  
  for (const url of URLs_TO_TEST) {
    const start = Date.now();
    
    try {
      const response = await fetch('http://localhost:5000/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          urls: [url],
          timeout: 2000,
          deep_scan: false, // Faster for performance test
          security_scan: true
        })
      });
      
      const data = await response.json();
      const totalTime = Date.now() - start;
      
      results.push({
        url,
        responseTime: totalTime,
        serverTime: data.processing_time_ms,
        success: data.success,
        status: data.results[0]?.http_status
      });
      
      console.log(`✅ ${url}`);
      console.log(`   Response Time: ${totalTime}ms`);
      console.log(`   Server Processing: ${data.processing_time_ms}ms`);
      console.log(`   Status: ${data.results[0]?.http_status}`);
      console.log('');
      
    } catch (error) {
      console.log(`❌ ${url} - Error: ${error.message}`);
    }
  }
  
  // Performance Summary
  const avgResponseTime = results.reduce((sum, r) => sum + r.responseTime, 0) / results.length;
  const avgServerTime = results.reduce((sum, r) => sum + r.serverTime, 0) / results.length;
  
  console.log('📊 PERFORMANCE SUMMARY');
  console.log('=' .repeat(40));
  console.log(`Average Response Time: ${Math.round(avgResponseTime)}ms`);
  console.log(`Average Server Processing: ${Math.round(avgServerTime)}ms`);
  console.log(`Success Rate: ${(results.filter(r => r.success).length / results.length * 100).toFixed(1)}%`);
  console.log(`Target (<1s): ${results.filter(r => r.responseTime < 1000).length}/${results.length} passed`);
  
  // Performance Grade
  if (avgResponseTime < 1000) {
    console.log(`🏆 GRADE: A+ (Excellent - Under 1s target)`);
  } else if (avgResponseTime < 2000) {
    console.log(`🥉 GRADE: B (Good - Close to target)`);
  } else {
    console.log(`⚠️  GRADE: C (Needs optimization)`);
  }
}

testPerformance().catch(console.error);
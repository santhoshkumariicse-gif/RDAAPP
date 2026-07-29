/**
 * Render API Deployment Script
 * Run: node deploy-render.js <YOUR_RENDER_API_KEY>
 * Get API key from: https://dashboard.render.com/u/settings#api-keys
 */

const https = require('https');

const SERVICE_ID = 'srv-d9kphaid0e5s73e59ib0';
const API_KEY = process.argv[2];

if (!API_KEY) {
  console.error('Usage: node deploy-render.js <RENDER_API_KEY>');
  console.error('Get your API key from: https://dashboard.render.com/u/settings#api-keys');
  process.exit(1);
}

const ENV_VARS = [
  { key: 'DATABASE_URL', value: 'postgresql://postgres:RDA2026!Secure@db.rqwtnrazutwyiloyyegl.supabase.co:5432/postgres?sslmode=require' },
  { key: 'REDIS_URL', value: 'rediss://default:gQAAAAAAApJEAAIgcDE2ODQ3NWE1YmIxMzk0NGQxYTYwYmFiY2RiNjlhZDdjNg@correct-sponge-168516.upstash.io:6379' },
  { key: 'JWT_SECRET', value: 'RDA2026ProductionJWTSecretKeyThatIsAtLeast32Characters' },
  { key: 'ADMIN_EMAIL', value: 'admin@rda.com' },
  { key: 'ADMIN_PASSWORD', value: 'ChangeMe123!' },
  { key: 'NODE_ENV', value: 'production' },
  { key: 'ALLOW_START_WITHOUT_DB', value: 'false' },
];

function apiRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.render.com',
      port: 443,
      path,
      method,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function main() {
  console.log('🔧 Render Deployment Automation\n');

  // Step 1: Update build command
  console.log('Step 1: Updating build command...');
  const updateRes = await apiRequest('PATCH', `/v1/services/${SERVICE_ID}`, {
    serviceDetails: {
      buildCommand: 'npm install && npx prisma generate && npx prisma db push --skip-generate',
      startCommand: 'node src/server.js',
    }
  });
  console.log(`  Status: ${updateRes.status}`, updateRes.status === 200 ? '✅' : '❌');
  if (updateRes.status !== 200) console.log('  Response:', JSON.stringify(updateRes.body, null, 2));

  // Step 2: Set environment variables
  console.log('\nStep 2: Setting environment variables...');
  const envRes = await apiRequest('PUT', `/v1/services/${SERVICE_ID}/env-vars`, ENV_VARS);
  console.log(`  Status: ${envRes.status}`, envRes.status === 200 ? '✅' : '❌');
  if (envRes.status !== 200) console.log('  Response:', JSON.stringify(envRes.body, null, 2));

  // Step 3: Trigger deploy
  console.log('\nStep 3: Triggering deployment...');
  const deployRes = await apiRequest('POST', `/v1/services/${SERVICE_ID}/deploys`, {
    clearCache: 'do_not_clear',
  });
  console.log(`  Status: ${deployRes.status}`, deployRes.status === 201 ? '✅' : '❌');
  if (deployRes.status === 201) {
    console.log(`\n🚀 Deploy triggered! Deploy ID: ${deployRes.body.id}`);
    console.log(`   View logs: https://dashboard.render.com/web/${SERVICE_ID}/deploys/${deployRes.body.id}`);
  } else {
    console.log('  Response:', JSON.stringify(deployRes.body, null, 2));
  }
}

main().catch(console.error);
